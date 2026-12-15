// Floating 3D Polaroid Collectible Viewer Module
// Auto-discovers photos inside assets/polaroids/ (1..200 or manifest.json) while honoring
// optional per-number overrides below for titles, dates, and locations.

import { discoverFolderPhotos, loadImageElement, IMAGE_EXTENSIONS } from "./photo-discovery.js";
import { extractPhotoExif, resolveLocationFromCoords } from "./exif-reader.js";
import { clamp, createGyroTracker, createSpringGimbal } from "./tilt-gimbal.js";

export const POLAROID_OVERRIDES = {
  1: {
    id: "polaroid-1",
    title: "golden hour with you",
    date: "2026 · 10 · 14",
    location: "mangalore",
  },
  2: {
    id: "polaroid-2",
    title: "my favorite place",
    date: "2026 · 11 · 02",
    location: "mangalore",
  },
  4: {
    id: "polaroid-4",
    title: "first time at a temple together",
  },
  7: {
    id: "polaroid-7",
    title: "bleh",
  },
  8: {
    id: "polaroid-8",
    title: "Your Vava",
  },
  9: {
    id: "polaroid-9",
    title: "My Vava",
    date: "oct 20, 2026 · 10:30 am",
    location: "mangalore",
  },
  10: {
    id: "polaroid-10",
    title: "wifey",
    date: "oct 17, 2026 · 04:34 pm",
    location: "mangalore",
    film: "vintage",
  },
  11: {
    id: "polaroid-11",
    date: "oct 18, 2026 · 06:10 pm",
    location: "mangalore",
  },
};

export const POLAROIDS_DATA = [
  {
    ...POLAROID_OVERRIDES[1],
    src: "assets/polaroids/1.jpg",
  },
  {
    ...POLAROID_OVERRIDES[2],
    src: "assets/polaroids/2.jpg",
  },
];

function normalizeFilmLook(look) {
  if (!look) return null;
  const v = String(look).trim().toLowerCase();
  if (v === "bw" || v === "b&w") return "bw";
  if (v === "vintage") return "vintage";
  if (v === "colour" || v === "color") return "colour";
  return null;
}

function buildCandidateUrls(src) {
  const clean = String(src || "").trim();
  if (!clean) return [];
  const stripped = clean.replace(/\.(?:jpg\.jpeg|jpe?g|png|webp)$/i, "");
  const list = [clean];
  for (const ext of IMAGE_EXTENSIONS) {
    const candidate = stripped + ext;
    if (!list.includes(candidate)) list.push(candidate);
  }
  return list;
}

async function resolveExplicitEntries(entries) {
  const results = await Promise.all(
    entries.map(async (item) => {
      for (const url of buildCandidateUrls(item.src)) {
        const img = await loadImageElement(url);
        if (img) {
          return {
            ...item,
            resolvedSrc: url,
            naturalWidth: img.naturalWidth,
            naturalHeight: img.naturalHeight,
          };
        }
      }
      return null;
    })
  );
  return results.filter(Boolean);
}

export async function resolvePolaroidsList(entries = null) {
  if (Array.isArray(entries) && entries.length) {
    return resolveExplicitEntries(entries);
  }

  const found = await discoverFolderPhotos("assets/polaroids/", { overrides: POLAROID_OVERRIDES });
  if (!found.length) {
    return resolveExplicitEntries(POLAROIDS_DATA);
  }

  return found.map(({ numIndex, src, img, override, manifestMeta }) => ({
    id: override?.id || manifestMeta?.id || `polaroid-${numIndex}`,
    numIndex,
    src,
    resolvedSrc: src,
    override: override || null,
    manifestMeta: manifestMeta || null,
    exif: null,
    exifPromise: null,
    title: override?.title ?? manifestMeta?.title ?? "",
    date: override?.date ?? manifestMeta?.date ?? "",
    location: override?.location ?? manifestMeta?.location ?? "",
    camera: override?.camera ?? manifestMeta?.camera ?? "",
    caption: override?.caption ?? manifestMeta?.caption ?? "",
    film: normalizeFilmLook(override?.film ?? manifestMeta?.film) || "",
    naturalWidth: img.naturalWidth,
    naturalHeight: img.naturalHeight,
  }));
}

/**
 * Interactive 3D Collectible Polaroid Controller
 * Separates #polaroid-slide-wrap (slide swap transitions), #polaroid-gimbal (60-120Hz spring-damper
 * tilt & low-pass filtered gyro), and #polaroid-card (180-deg flip animation).
 */
export function createPolaroidViewer(elements, options = {}) {
  const {
    stageEl,
    slideWrapEl,
    gimbalEl,
    cardEl,
    cardFrontEl,
    cardBackEl,
    photoEl,
    sheenEl,
    backSheenEl,
    shadowEl,
    backStampLineEl,
    backDateEl,
    backLocationEl,
    backCaptionEl,
    backCameraEl,
    titleEl,
  } = elements;

  let slides = [];
  let activeIndex = 0;
  let isFlipped = false;
  let filmLook = "colour"; // "colour" | "bw" | "vintage"
  let baseFilmLook = "colour";
  let isTransitioning = false;
  let transitionTimer = 0;
  let titleShowTimer = 0;
  let titleHideTimer = 0;

  const MAX_TILT = 24;
  const gimbal = createSpringGimbal({
    maxTiltX: MAX_TILT,
    maxTiltY: MAX_TILT,
    dragStiffness: 205,
    dragDamping: 19,
    restStiffness: 118,
    restDamping: 14,
  });

  const gyro = createGyroTracker({
    onStateChange: (enabled) => options.onGyroChange?.(enabled),
  });

  // Pointer drag / flick inertia / hover micro-tilt state
  const drag = {
    active: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    lastMoveTime: 0,
    velTiltX: 0,
    velTiltY: 0,
    anchorTiltX: 0,
    anchorTiltY: 0,
    targetTiltX: 0,
    targetTiltY: 0,
    totalTravel: 0,
    startTime: 0,
    startedOnCard: false,
  };
  let lastTap = null;

  let hoverTiltX = 0;
  let hoverTiltY = 0;
  let hoverActive = false;

  let running = false;
  let rafId = 0;
  let lastTimestamp = 0;
  let elapsed = 0;
  let avgCpuMs = 0;

  function applyCardLooks() {
    if (!slideWrapEl || !cardFrontEl || !cardBackEl) return;
    slideWrapEl.classList.toggle("is-bw", filmLook === "bw");
    slideWrapEl.classList.toggle("is-vintage", filmLook === "vintage");
    options.onLookChange?.({
      filmLook,
      colorMode: filmLook === "bw" ? "bw" : "colour",
      isVintage: filmLook === "vintage",
      isFlipped,
    });
  }

  function showFloatingTitle(text) {
    if (!titleEl) return;
    if (titleShowTimer) {
      clearTimeout(titleShowTimer);
      titleShowTimer = 0;
    }
    if (titleHideTimer) {
      clearTimeout(titleHideTimer);
      titleHideTimer = 0;
    }

    titleEl.classList.remove("is-visible", "is-vanishing");
    if (!text) {
      titleEl.textContent = "";
      return;
    }

    titleEl.textContent = text;
    void titleEl.offsetWidth;

    titleShowTimer = window.setTimeout(() => {
      titleShowTimer = 0;
      titleEl.classList.add("is-visible");
    }, 60);

    titleHideTimer = window.setTimeout(() => {
      titleHideTimer = 0;
      titleEl.classList.remove("is-visible");
      titleEl.classList.add("is-vanishing");
    }, 4850);
  }

  function getResolvedMeta(item) {
    const ov = item?.override || null;
    const mf = item?.manifestMeta || null;
    const ex = item?.exif || null;
    return {
      date: String(ov?.date ?? mf?.date ?? ex?.dateText ?? item?.date ?? "").trim(),
      location: String(ov?.location ?? mf?.location ?? ex?.location ?? item?.location ?? "").trim(),
      camera: String(ov?.camera ?? mf?.camera ?? ex?.camera ?? item?.camera ?? "").trim(),
      caption: String(ov?.caption ?? mf?.caption ?? item?.caption ?? "").trim(),
    };
  }

  function ensureBackStampStyles() {
    const STYLE_ID = "polaroid-back-stamp-fix-styles";
    if (typeof document === "undefined" || document.getElementById(STYLE_ID)) return;
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = `
      #polaroid-back.polaroid-face {
        padding: 14px 16px 72px;
      }
      #polaroid-back .polaroid-back-backing {
        width: 100%;
        aspect-ratio: auto;
        flex: 1 1 auto;
        min-height: 0;
      }
      #polaroid-back .polaroid-back-stamp {
        left: 16px;
        right: 16px;
        bottom: 12px;
        gap: 3px;
      }
      #polaroid-back .stamp-line {
        font-size: 10.5px;
        line-height: 1.32;
        letter-spacing: 0.12em;
      }
      #polaroid-back .stamp-line.is-stacked {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 2px;
      }
      #polaroid-back .stamp-line.is-stacked #back-date,
      #polaroid-back .stamp-line.is-stacked #back-location {
        display: block;
      }
      #polaroid-back .stamp-line.is-stacked .stamp-sep {
        display: none;
      }
      #polaroid-back .stamp-caption {
        font-size: 9px;
        line-height: 1.28;
      }
      #polaroid-back .stamp-camera {
        font-size: 8.4px;
        line-height: 1.24;
      }
      @media (max-width: 640px) {
        #polaroid-back.polaroid-face {
          padding: 12px 14px 66px;
        }
        #polaroid-back .polaroid-back-stamp {
          left: 14px;
          right: 14px;
          bottom: 10px;
          gap: 2px;
        }
        #polaroid-back .stamp-line {
          font-size: 9.8px;
          line-height: 1.32;
          letter-spacing: 0.11em;
        }
        #polaroid-back .stamp-caption {
          font-size: 8.8px;
          line-height: 1.26;
        }
        #polaroid-back .stamp-camera {
          font-size: 8.1px;
          line-height: 1.24;
        }
      }
    `;
    (document.head || document.documentElement).appendChild(style);
  }

  ensureBackStampStyles();

  function renderBackStamp(item) {
    if (!item) return;
    const { date: dateText, location: locText, camera: camText, caption: capText } = getResolvedMeta(item);
    if (backDateEl) backDateEl.textContent = dateText;
    if (backLocationEl) backLocationEl.textContent = locText;
    if (backStampLineEl) {
      const hasBoth = Boolean(dateText && locText);
      const shouldStack =
        hasBoth &&
        (dateText.includes(":") || dateText.length + locText.length > 24);
      backStampLineEl.classList.toggle("is-stacked", shouldStack);
      const sep = backStampLineEl.querySelector(".stamp-sep");
      if (sep) sep.hidden = !hasBoth || shouldStack;
      backStampLineEl.hidden = !(dateText || locText);
    }
    if (backCaptionEl) {
      backCaptionEl.textContent = capText;
      backCaptionEl.hidden = !capText;
    }
    if (backCameraEl) {
      backCameraEl.textContent = camText;
      backCameraEl.hidden = !camText;
    }
  }

  function ensureSlideExif(item) {
    if (!item) return Promise.resolve(null);
    if (item.exif) return Promise.resolve(item.exif);
    if (item.exifPromise) return item.exifPromise;

    const src = item.resolvedSrc || item.src;
    item.exifPromise = (async () => {
      const parsed = await extractPhotoExif(src);
      const result = parsed ? { ...parsed } : {};
      // Resolve manifest GPS coords if live EXIF had none and no manual location override exists
      if (
        !result.location &&
        item.manifestMeta?.gps &&
        Number.isFinite(item.manifestMeta.gps.lat) &&
        Number.isFinite(item.manifestMeta.gps.lon)
      ) {
        result.location = await resolveLocationFromCoords(
          item.manifestMeta.gps.lat,
          item.manifestMeta.gps.lon
        );
      }
      item.exif = result;
      if (slides[activeIndex] === item) {
        renderBackStamp(item);
      }
      return result;
    })();
    return item.exifPromise;
  }

  function applySlideContent(item) {
    if (!item) return;
    photoEl.src = item.resolvedSrc || item.src;
    photoEl.alt = item.title || "Polaroid memory";

    renderBackStamp(item);
    ensureSlideExif(item);
    options.onSlideChange?.(item, activeIndex, slides.length);
  }

  function setFlipped(nextFlipped) {
    lastTap = null;
    const flippedBool = Boolean(nextFlipped);
    const shouldPlayFlip = running && !isTransitioning && flippedBool !== isFlipped;
    isFlipped = flippedBool;
    if (shouldPlayFlip) {
      window.GardenSound?.playCardFlip?.();
    }
    if (cardEl) {
      cardEl.classList.toggle("is-flipped", isFlipped);
      cardEl.setAttribute("aria-pressed", isFlipped ? "true" : "false");
    }
    options.onLookChange?.({
      filmLook,
      colorMode: filmLook === "bw" ? "bw" : "colour",
      isVintage: filmLook === "vintage",
      isFlipped,
    });
  }

  function toggleFlip() {
    setFlipped(!isFlipped);
  }

  function getSlideDefaultFilm(item) {
    return normalizeFilmLook(item?.film ?? item?.override?.film ?? item?.manifestMeta?.film);
  }

  function applySlideFilm(item) {
    filmLook = getSlideDefaultFilm(item) || baseFilmLook;
    applyCardLooks();
  }

  function setFilmLook(look) {
    const normalized = normalizeFilmLook(look) || "colour";
    filmLook = normalized;
    if (!getSlideDefaultFilm(slides[activeIndex])) {
      baseFilmLook = normalized;
    }
    applyCardLooks();
  }

  function stepSlide(delta) {
    if (slides.length <= 1 || isTransitioning) return;
    window.GardenSound?.playCardSlide?.();
    lastTap = null;
    isTransitioning = true;
    const nextIdx = ((activeIndex + delta) % slides.length + slides.length) % slides.length;
    const dir = delta >= 0 ? 1 : -1;

    if (transitionTimer) clearTimeout(transitionTimer);

    slideWrapEl.classList.remove("is-entering-left", "is-entering-right");
    slideWrapEl.classList.add(dir > 0 ? "is-exiting-left" : "is-exiting-right");

    transitionTimer = window.setTimeout(() => {
      activeIndex = nextIdx;
      setFlipped(false);
      gimbal.reset(0.2);

      const nextItem = slides[activeIndex];
      applySlideFilm(nextItem);
      applySlideContent(nextItem);

      slideWrapEl.classList.remove("is-exiting-left", "is-exiting-right");
      slideWrapEl.classList.add(dir > 0 ? "is-entering-right" : "is-entering-left");
      void slideWrapEl.offsetWidth;

      requestAnimationFrame(() => {
        slideWrapEl.classList.remove("is-entering-right", "is-entering-left");
      });

      showFloatingTitle(nextItem.title || "");

      window.setTimeout(() => {
        isTransitioning = false;
      }, 280);
    }, 240);
  }

  function paintSheen(el, maxAlpha, baseAlpha) {
    if (!el) return;
    const normY = clamp(gimbal.curY / MAX_TILT, -1, 1);
    const normX = clamp(gimbal.curX / MAX_TILT, -1, 1);
    const tiltMag = Math.hypot(normX, normY);
    const angle = 126 + normY * 28 - normX * 18;
    const shiftPct = 50 + normY * 34 - normX * 26;
    const sheenAlpha = clamp(baseAlpha + tiltMag * maxAlpha, baseAlpha * 0.85, baseAlpha + maxAlpha);

    el.style.background = `linear-gradient(${angle.toFixed(1)}deg, rgba(255,255,255,0) ${(
      shiftPct - 28
    ).toFixed(1)}%, rgba(255,253,247,${(sheenAlpha * 0.45).toFixed(3)}) ${(shiftPct - 7).toFixed(
      1
    )}%, rgba(255,255,255,${sheenAlpha.toFixed(3)}) ${shiftPct.toFixed(1)}%, rgba(255,253,247,${(
      sheenAlpha * 0.35
    ).toFixed(3)}) ${(shiftPct + 8).toFixed(1)}%, rgba(255,255,255,0) ${(shiftPct + 29).toFixed(
      1
    )}%)`;
  }

  function stepPhysics(dt) {
    elapsed += dt;
    gyro.step(dt);
    const gyroState = gyro.getState();

    // Gentle idle floating sine-bob & ±1.45 deg micro-sway
    const idleBobY = Math.sin(elapsed * 1.15) * 6.0;
    const idleTiltX = Math.sin(elapsed * 0.85) * 1.45;
    const idleTiltY = Math.cos(elapsed * 0.68) * 1.45;

    const goalX = drag.active ? drag.targetTiltX : idleTiltX + (hoverActive ? hoverTiltX : 0);
    const goalY = drag.active ? drag.targetTiltY : idleTiltY + (hoverActive ? hoverTiltY : 0);
    gimbal.step(dt, goalX + gyroState.tiltX, goalY + gyroState.tiltY, drag.active);

    if (gimbalEl) {
      gimbalEl.style.transform = `translate3d(0, ${idleBobY.toFixed(2)}px, 0) rotateX(${gimbal.curX.toFixed(
        2
      )}deg) rotateY(${gimbal.curY.toFixed(2)}deg) scale(${gimbal.scale.toFixed(4)})`;
    }

    paintSheen(sheenEl, 0.3, 0.16);
    if (isFlipped && backSheenEl) {
      paintSheen(backSheenEl, 0.14, 0.05);
    }

    if (shadowEl) {
      const shX = -gimbal.curY * 1.15;
      const shScaleX = 1 - Math.abs(gimbal.curY) * 0.005 - idleBobY * 0.004;
      const shAlpha = clamp(0.66 - idleBobY * 0.012, 0.45, 0.8);
      shadowEl.style.transform = `translateX(${shX.toFixed(1)}px) scaleX(${shScaleX.toFixed(3)})`;
      shadowEl.style.opacity = shAlpha.toFixed(3);
    }
  }

  function frame(timestamp) {
    if (!running) return;
    if (!lastTimestamp) lastTimestamp = timestamp;
    const dt = clamp((timestamp - lastTimestamp) / 1000, 0.001, 0.033);
    lastTimestamp = timestamp;

    const t0 = performance.now();
    stepPhysics(dt);
    const cpu = performance.now() - t0;
    avgCpuMs = avgCpuMs ? avgCpuMs * 0.92 + cpu * 0.08 : cpu;

    rafId = requestAnimationFrame(frame);
  }

  function onStagePointerDown(e) {
    // Background drags still tilt the gimbal, but cannot start a card tap.
    if (!gimbalEl.contains(e.target)) onPointerDown(e);
  }

  function onPointerDown(e) {
    if (e.button !== 0 || e.target.closest?.("button, a, .bottom-dock, .film-menu")) return;
    if (drag.active) {
      drag.startedOnCard = false;
      lastTap = null;
      return;
    }

    // Capture retargets pointerup, so remember the surface before capture.
    drag.startedOnCard = e.currentTarget === gimbalEl;
    if (!drag.startedOnCard) lastTap = null;
    drag.active = true;
    drag.pointerId = e.pointerId;
    drag.startX = e.clientX;
    drag.startY = e.clientY;
    drag.lastX = e.clientX;
    drag.lastY = e.clientY;
    drag.lastMoveTime = performance.now();
    drag.velTiltX = 0;
    drag.velTiltY = 0;
    // The frame loop adds live tilt, so capture only the pointer's part of the pose.
    const { tiltX, tiltY } = gyro.getState();
    drag.anchorTiltX = drag.targetTiltX = gimbal.curX - tiltX;
    drag.anchorTiltY = drag.targetTiltY = gimbal.curY - tiltY;
    drag.totalTravel = 0;
    drag.startTime = drag.lastMoveTime;
    gimbal.targetScale = 1.028;

    try {
      e.currentTarget.setPointerCapture?.(e.pointerId);
    } catch {
      // The window listeners can still finish a gesture without capture.
    }
  }

  function onPointerMove(e) {
    if (drag.active && e.pointerId === drag.pointerId) {
      const now = performance.now();
      const dt = Math.max(0.004, (now - drag.lastMoveTime) / 1000);
      const dx = e.clientX - drag.startX;
      const dy = e.clientY - drag.startY;
      const stepDx = e.clientX - drag.lastX;
      const stepDy = e.clientY - drag.lastY;
      drag.totalTravel += Math.hypot(stepDx, stepDy);
      drag.lastX = e.clientX;
      drag.lastY = e.clientY;
      drag.lastMoveTime = now;

      const sensitivity = window.innerWidth < 640 ? 0.16 : 0.125;
      const nextY = clamp(drag.anchorTiltY + dx * sensitivity, -MAX_TILT, MAX_TILT);
      const nextX = clamp(drag.anchorTiltX - dy * sensitivity, -MAX_TILT, MAX_TILT);

      // Track instantaneous angular velocity for smooth release inertia
      if (dt < 0.12) {
        drag.velTiltY = drag.velTiltY * 0.45 + ((stepDx * sensitivity) / dt) * 0.55;
        drag.velTiltX = drag.velTiltX * 0.45 + ((-stepDy * sensitivity) / dt) * 0.55;
      }

      drag.targetTiltY = nextY;
      drag.targetTiltX = nextX;
      return;
    }

    if (e.pointerType !== "touch") {
      const vw = window.innerWidth || 1280;
      const vh = window.innerHeight || 720;
      const nx = (e.clientX / vw - 0.5) * 2;
      const ny = (e.clientY / vh - 0.5) * 2;
      hoverActive = true;
      hoverTiltY = clamp(nx * 6.5, -7, 7);
      hoverTiltX = clamp(-ny * 5.5, -6, 6);
    }
  }

  function onPointerUp(e) {
    if (!drag.active || e.pointerId !== drag.pointerId) return;
    const now = performance.now();
    const elapsedMs = now - drag.startTime;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;

    drag.active = false;
    drag.pointerId = null;
    gimbal.targetScale = 1.0;

    if (e.type === "pointercancel") {
      lastTap = null;
      return;
    }

    const travel = drag.totalTravel + Math.hypot(e.clientX - drag.lastX, e.clientY - drag.lastY);
    if (drag.startedOnCard && !isTransitioning && elapsedMs < 320 && travel < 16) {
      if (lastTap && lastTap.type === e.pointerType && now - lastTap.time <= 320 &&
          Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 28) {
        if (e.cancelable) e.preventDefault();
        toggleFlip();
      } else {
        lastTap = { time: now, x: e.clientX, y: e.clientY, type: e.pointerType };
      }
      return;
    }
    lastTap = null;

    if (
      slides.length > 1 &&
      elapsedMs < 320 &&
      Math.abs(dx) > 72 &&
      Math.abs(dx) > Math.abs(dy) * 2.1
    ) {
      stepSlide(dx < 0 ? 1 : -1);
      return;
    }

    // Impart gentle damped angular inertia on drag release
    if (drag.totalTravel >= 12) {
      gimbal.injectVelocity(
        clamp(drag.velTiltX * 0.28, -85, 85),
        clamp(drag.velTiltY * 0.28, -85, 85)
      );
    }
  }

  function onPointerLeave() {
    hoverActive = false;
    hoverTiltX = 0;
    hoverTiltY = 0;
    if (drag.active) {
      lastTap = null;
      drag.active = false;
      gimbal.targetScale = 1.0;
    }
  }

  gimbalEl.addEventListener("pointerdown", onPointerDown);
  stageEl.addEventListener("pointerdown", onStagePointerDown);
  window.addEventListener("pointermove", onPointerMove, { passive: true });
  window.addEventListener("pointerup", onPointerUp);
  window.addEventListener("pointercancel", onPointerUp);
  stageEl.addEventListener("pointerleave", onPointerLeave);

  gyro.start();

  async function start() {
    slides = await resolvePolaroidsList();
    if (!slides.length) {
      slides = [{ ...POLAROIDS_DATA[0], resolvedSrc: POLAROIDS_DATA[0].src }];
    }
    activeIndex = 0;
    setFlipped(false);
    applySlideFilm(slides[0]);
    await ensureSlideExif(slides[0]);
    applySlideContent(slides[0]);
    showFloatingTitle(slides[0].title || "");

    if (!running) {
      running = true;
      lastTimestamp = 0;
      rafId = requestAnimationFrame(frame);
    }
  }

  function destroy() {
    running = false;
    if (rafId) cancelAnimationFrame(rafId);
    gimbalEl.removeEventListener("pointerdown", onPointerDown);
    stageEl.removeEventListener("pointerdown", onStagePointerDown);
    window.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("pointerup", onPointerUp);
    window.removeEventListener("pointercancel", onPointerUp);
    stageEl.removeEventListener("pointerleave", onPointerLeave);
    gyro.destroy();
  }

  return {
    start,
    destroy,
    toggleFlip,
    setFlipped,
    setFilmLook,
    setColorMode: (mode) => setFilmLook(mode === "bw" ? "bw" : "colour"),
    toggleVintage: (force) =>
      setFilmLook(typeof force === "boolean" ? (force ? "vintage" : "colour") : filmLook === "vintage" ? "colour" : "vintage"),
    next: () => stepSlide(1),
    prev: () => stepSlide(-1),
    enableGyro: () => gyro.requestEnable(),
    setSyntheticTilt: (tx, ty) => {
      hoverActive = true;
      hoverTiltX = clamp(tx, -MAX_TILT, MAX_TILT);
      hoverTiltY = clamp(ty, -MAX_TILT, MAX_TILT);
      drag.targetTiltX = hoverTiltX;
      drag.targetTiltY = hoverTiltY;
    },
    getState: () => {
      const gyroState = gyro.getState();
      return {
        activeIndex,
        activeId: slides[activeIndex]?.id || null,
        slideCount: slides.length,
        resolvedSrcs: slides.map((s) => s.resolvedSrc),
        isFlipped,
        filmLook,
        colorMode: filmLook === "bw" ? "bw" : "colour",
        isVintage: filmLook === "vintage",
        curTiltX: +gimbal.curX.toFixed(2),
        curTiltY: +gimbal.curY.toFixed(2),
        gyroSupported: gyroState.supported,
        gyroEnabled: gyroState.enabled,
        avgCpuMs: +avgCpuMs.toFixed(2),
        titleText: titleEl?.textContent || "",
        titleClasses: titleEl ? [...titleEl.classList] : [],
        backMeta: slides[activeIndex] ? getResolvedMeta(slides[activeIndex]) : null,
      };
    },
  };
}
