// Floating 3D Polaroid Collectible Viewer Module
// Edit POLAROIDS_DATA below to add, reorder, or customize photos, titles, dates, and locations.

export const POLAROIDS_DATA = [
  {
    id: "polaroid-1",
    src: "assets/memory-1.jpg",
    title: "golden hour with you",
    date: "2026 · 10 · 14",
    location: "mangalore",
  },
  {
    id: "polaroid-2",
    src: "assets/memory-2.jpg",
    title: "my favorite place",
    date: "2026 · 11 · 02",
    location: "vellore",
  },
];

const FALLBACK_EXTS = [".jpg", ".jpeg", ".jpg.jpeg", ".png", ".webp"];

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function buildCandidateUrls(src) {
  const clean = String(src || "").trim();
  if (!clean) return [];
  const stripped = clean.replace(/\.(?:jpg\.jpeg|jpe?g|png|webp)$/i, "");
  const list = [clean];
  for (const ext of FALLBACK_EXTS) {
    const candidate = stripped + ext;
    if (!list.includes(candidate)) {
      list.push(candidate);
    }
  }
  return list;
}

function probeFirstImage(candidates) {
  return new Promise((resolve) => {
    let idx = 0;
    const tryNext = () => {
      if (idx >= candidates.length) {
        resolve(null);
        return;
      }
      const url = candidates[idx++];
      const img = new Image();
      img.onload = () => resolve({ url, width: img.naturalWidth, height: img.naturalHeight });
      img.onerror = tryNext;
      img.src = url;
    };
    tryNext();
  });
}

export async function resolvePolaroidsList(entries = POLAROIDS_DATA) {
  const results = await Promise.all(
    entries.map(async (item) => {
      const resolved = await probeFirstImage(buildCandidateUrls(item.src));
      if (!resolved) return null;
      return {
        ...item,
        resolvedSrc: resolved.url,
        naturalWidth: resolved.width,
        naturalHeight: resolved.height,
      };
    })
  );
  return results.filter(Boolean);
}

/**
 * Interactive 3D Collectible Polaroid Controller
 * Handles idle float physics, drag/touchpad spring-damper 3D tilt, mobile gyroscope tilt,
 * specular sheen updates, 180-deg flip state, film look modes, and smooth card transitions.
 */
export function createPolaroidViewer(elements, options = {}) {
  const {
    stageEl,
    slideEl,
    floatEl,
    flipperEl,
    cardFrontEl,
    cardBackEl,
    photoEl,
    sheenEl,
    shadowEl,
    backDateEl,
    backLocationEl,
    backCaptionEl,
    titleEl,
  } = elements;

  let slides = [];
  let activeIndex = 0;
  let isFlipped = false;
  let colorMode = "colour"; // "colour" | "bw"
  let isVintage = false;
  let isTransitioning = false;
  let transitionTimer = 0;
  let titleShowTimer = 0;
  let titleHideTimer = 0;

  // 3D spring-damper tilt state (in degrees)
  const MAX_TILT = 24;
  let targetTiltX = 0;
  let targetTiltY = 0;
  let curTiltX = 0;
  let curTiltY = 0;
  let velTiltX = 0;
  let velTiltY = 0;
  let grabScale = 1;
  let targetScale = 1;

  // Drag / hover / swipe tracking
  const drag = {
    active: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    anchorTiltX: 0,
    anchorTiltY: 0,
    totalTravel: 0,
    startTime: 0,
    isHorizontalFlick: false,
    lastTapAt: 0,
  };

  // Hover micro-tilt when not dragging
  let hoverTiltX = 0;
  let hoverTiltY = 0;
  let hoverActive = false;

  // Device gyroscope tilt (calibrated around first resting orientation)
  const gyro = {
    supported: typeof window !== "undefined" && "DeviceOrientationEvent" in window,
    needsPermission:
      typeof DeviceOrientationEvent !== "undefined" &&
      typeof DeviceOrientationEvent.requestPermission === "function",
    enabled: false,
    calibrated: false,
    baseBeta: 0,
    baseGamma: 0,
    tiltX: 0,
    tiltY: 0,
  };

  let running = false;
  let rafId = 0;
  let lastTimestamp = 0;
  let elapsed = 0;
  let avgCpuMs = 0;

  function applyCardLooks() {
    if (!slideEl || !cardFrontEl || !cardBackEl) return;
    slideEl.classList.toggle("is-bw", colorMode === "bw");
    slideEl.classList.toggle("is-vintage", isVintage);
    options.onLookChange?.({ colorMode, isVintage, isFlipped });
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

    // Smooth auto-vanish matching flower subtitles (~2.8s total arc)
    titleHideTimer = window.setTimeout(() => {
      titleHideTimer = 0;
      titleEl.classList.remove("is-visible");
      titleEl.classList.add("is-vanishing");
    }, 2350);
  }

  function applySlideContent(item) {
    if (!item) return;
    photoEl.src = item.resolvedSrc || item.src;
    photoEl.alt = item.title || "Polaroid memory";

    if (backDateEl) backDateEl.textContent = item.date || "";
    if (backLocationEl) backLocationEl.textContent = item.location || "";
    if (backCaptionEl) {
      backCaptionEl.textContent = item.caption || "";
      backCaptionEl.hidden = !item.caption;
    }

    options.onSlideChange?.(item, activeIndex, slides.length);
  }

  function setFlipped(nextFlipped) {
    isFlipped = Boolean(nextFlipped);
    if (flipperEl) {
      flipperEl.classList.toggle("is-flipped", isFlipped);
      flipperEl.setAttribute("aria-pressed", isFlipped ? "true" : "false");
    }
    options.onLookChange?.({ colorMode, isVintage, isFlipped });
  }

  function toggleFlip() {
    setFlipped(!isFlipped);
  }

  function setColorMode(mode) {
    colorMode = mode === "bw" ? "bw" : "colour";
    applyCardLooks();
  }

  function toggleVintage(force) {
    isVintage = typeof force === "boolean" ? force : !isVintage;
    applyCardLooks();
  }

  function stepSlide(delta) {
    if (slides.length <= 1 || isTransitioning) return;
    isTransitioning = true;
    const nextIdx = ((activeIndex + delta) % slides.length + slides.length) % slides.length;
    const dir = delta >= 0 ? 1 : -1;

    if (transitionTimer) clearTimeout(transitionTimer);

    // Slide out cleanly in opposite direction
    slideEl.classList.remove("is-entering-left", "is-entering-right");
    slideEl.classList.add(dir > 0 ? "is-exiting-left" : "is-exiting-right");

    transitionTimer = window.setTimeout(() => {
      activeIndex = nextIdx;
      setFlipped(false);
      // Reset tilts gently so incoming card settles squarely
      targetTiltX = 0;
      targetTiltY = 0;
      curTiltX *= 0.2;
      curTiltY *= 0.2;

      const nextItem = slides[activeIndex];
      applySlideContent(nextItem);

      slideEl.classList.remove("is-exiting-left", "is-exiting-right");
      slideEl.classList.add(dir > 0 ? "is-entering-right" : "is-entering-left");
      void slideEl.offsetWidth;

      requestAnimationFrame(() => {
        slideEl.classList.remove("is-entering-right", "is-entering-left");
      });

      showFloatingTitle(nextItem.title || "");

      window.setTimeout(() => {
        isTransitioning = false;
      }, 280);
    }, 240);
  }

  function stepPhysics(dt) {
    elapsed += dt;

    // Gentle idle floating sine-bob & ±1.5 deg micro-sway
    const idleBobY = Math.sin(elapsed * 1.15) * 6.0;
    const idleTiltX = Math.sin(elapsed * 0.85) * 1.45;
    const idleTiltY = Math.cos(elapsed * 0.68) * 1.45;

    let goalX = idleTiltX;
    let goalY = idleTiltY;

    if (drag.active) {
      goalX = targetTiltX;
      goalY = targetTiltY;
    } else {
      if (gyro.enabled && gyro.calibrated) {
        goalX += gyro.tiltX;
        goalY += gyro.tiltY;
      }
      if (hoverActive) {
        goalX += hoverTiltX;
        goalY += hoverTiltY;
      }
    }

    // Spring-damper inertia (The Last of Us collectible weighty tilt feel)
    const stiffness = drag.active ? 190 : 118;
    const damping = drag.active ? 19 : 14.5;
    const ax = stiffness * (goalX - curTiltX) - damping * velTiltX;
    const ay = stiffness * (goalY - curTiltY) - damping * velTiltY;

    velTiltX += ax * dt;
    velTiltY += ay * dt;
    curTiltX = clamp(curTiltX + velTiltX * dt, -30, 30);
    curTiltY = clamp(curTiltY + velTiltY * dt, -30, 30);

    grabScale += (targetScale - grabScale) * Math.min(1, dt * 12);

    if (floatEl) {
      floatEl.style.transform = `translate3d(0, ${idleBobY.toFixed(2)}px, 0) rotateX(${curTiltX.toFixed(
        2
      )}deg) rotateY(${curTiltY.toFixed(2)}deg) scale(${grabScale.toFixed(4)})`;
    }

    // Dynamic glossy specular sheen glides diagonally across photo as card tilts
    if (sheenEl) {
      const normY = clamp(curTiltY / MAX_TILT, -1, 1);
      const normX = clamp(curTiltX / MAX_TILT, -1, 1);
      const tiltMag = Math.hypot(normX, normY);
      const angle = 126 + normY * 28 - normX * 18;
      const shiftPct = 50 + normY * 34 - normX * 26;
      const sheenAlpha = clamp(0.16 + tiltMag * 0.30, 0.14, 0.48);

      sheenEl.style.background = `linear-gradient(${angle.toFixed(
        1
      )}deg, rgba(255,255,255,0) ${(shiftPct - 28).toFixed(1)}%, rgba(255,253,247,${(
        sheenAlpha * 0.45
      ).toFixed(3)}) ${(shiftPct - 7).toFixed(1)}%, rgba(255,255,255,${sheenAlpha.toFixed(
        3
      )}) ${shiftPct.toFixed(1)}%, rgba(255,253,247,${(sheenAlpha * 0.35).toFixed(3)}) ${(
        shiftPct + 8
      ).toFixed(1)}%, rgba(255,255,255,0) ${(shiftPct + 29).toFixed(1)}%)`;
    }

    // Soft ambient floor shadow tracks height & angle
    if (shadowEl) {
      const shX = -curTiltY * 1.15;
      const shScaleX = 1 - Math.abs(curTiltY) * 0.005 - idleBobY * 0.004;
      const shAlpha = clamp(0.66 - idleBobY * 0.012, 0.45, 0.80);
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

  // Pointer & touch drag tilt handlers
  function onPointerDown(e) {
    if (e.target.closest?.("button, a, .bottom-dock")) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;

    drag.active = true;
    drag.pointerId = e.pointerId;
    drag.startX = e.clientX;
    drag.startY = e.clientY;
    drag.lastX = e.clientX;
    drag.lastY = e.clientY;
    drag.anchorTiltX = curTiltX;
    drag.anchorTiltY = curTiltY;
    drag.totalTravel = 0;
    drag.startTime = performance.now();
    targetScale = 1.028;

    try {
      stageEl.setPointerCapture?.(e.pointerId);
    } catch {
      // Ignore synthetic CDP pointer captures
    }
  }

  function onPointerMove(e) {
    if (drag.active && e.pointerId === drag.pointerId) {
      const dx = e.clientX - drag.startX;
      const dy = e.clientY - drag.startY;
      drag.totalTravel += Math.hypot(e.clientX - drag.lastX, e.clientY - drag.lastY);
      drag.lastX = e.clientX;
      drag.lastY = e.clientY;

      const sensitivity = window.innerWidth < 640 ? 0.16 : 0.125;
      targetTiltY = clamp(drag.anchorTiltY + dx * sensitivity, -MAX_TILT, MAX_TILT);
      targetTiltX = clamp(drag.anchorTiltX - dy * sensitivity, -MAX_TILT, MAX_TILT);
      return;
    }

    // Subtle idle cursor parallax tilt when hovering desktop canvas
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
    const elapsedMs = performance.now() - drag.startTime;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;

    drag.active = false;
    drag.pointerId = null;
    targetTiltX = 0;
    targetTiltY = 0;
    targetScale = 1.0;

    // Fast horizontal flick switches next/prev card cleanly
    if (
      slides.length > 1 &&
      elapsedMs < 320 &&
      Math.abs(dx) > 72 &&
      Math.abs(dx) > Math.abs(dy) * 2.1
    ) {
      stepSlide(dx < 0 ? 1 : -1);
      return;
    }

    // Double-tap / double-click on the card flips it 180 deg
    if (drag.totalTravel < 12 && e.target.closest?.(".polaroid-flipper")) {
      const now = performance.now();
      if (now - drag.lastTapAt < 340) {
        drag.lastTapAt = 0;
        toggleFlip();
      } else {
        drag.lastTapAt = now;
      }
    }
  }

  function onPointerLeave() {
    hoverActive = false;
    hoverTiltX = 0;
    hoverTiltY = 0;
    if (drag.active) {
      drag.active = false;
      targetTiltX = 0;
      targetTiltY = 0;
      targetScale = 1.0;
    }
  }

  // Mobile gyroscope handler
  function onDeviceOrientation(e) {
    if (!gyro.enabled) return;
    if (typeof e.beta !== "number" || typeof e.gamma !== "number") return;

    if (!gyro.calibrated) {
      gyro.baseBeta = e.beta;
      gyro.baseGamma = e.gamma;
      gyro.calibrated = true;
    }

    let dBeta = e.beta - gyro.baseBeta;
    let dGamma = e.gamma - gyro.baseGamma;
    // Wrap gamma smoothly across +/-90 boundary
    if (dGamma > 90) dGamma -= 180;
    if (dGamma < -90) dGamma += 180;

    gyro.tiltY = clamp(dGamma * 0.45, -18, 18);
    gyro.tiltX = clamp(-dBeta * 0.40, -18, 18);
  }

  async function enableGyro() {
    if (!gyro.supported) return false;
    if (gyro.needsPermission) {
      try {
        const res = await DeviceOrientationEvent.requestPermission();
        if (res !== "granted") {
          gyro.enabled = false;
          options.onGyroChange?.(gyro.enabled);
          return false;
        }
      } catch {
        gyro.enabled = false;
        options.onGyroChange?.(gyro.enabled);
        return false;
      }
    }
    gyro.enabled = true;
    gyro.calibrated = false;
    window.addEventListener("deviceorientation", onDeviceOrientation, true);
    options.onGyroChange?.(true);
    return true;
  }

  function disableGyro() {
    gyro.enabled = false;
    gyro.calibrated = false;
    gyro.tiltX = 0;
    gyro.tiltY = 0;
    window.removeEventListener("deviceorientation", onDeviceOrientation, true);
    options.onGyroChange?.(false);
  }

  function toggleGyro() {
    if (gyro.enabled) {
      disableGyro();
      return Promise.resolve(false);
    }
    return enableGyro();
  }

  stageEl.addEventListener("pointerdown", onPointerDown);
  window.addEventListener("pointermove", onPointerMove, { passive: true });
  window.addEventListener("pointerup", onPointerUp);
  window.addEventListener("pointercancel", onPointerUp);
  stageEl.addEventListener("pointerleave", onPointerLeave);

  // Auto-enable gyroscope cleanly on non-iOS browsers that don't gate permission
  if (gyro.supported && !gyro.needsPermission) {
    enableGyro();
  }

  async function start() {
    slides = await resolvePolaroidsList(POLAROIDS_DATA);
    if (!slides.length) {
      slides = [{ ...POLAROIDS_DATA[0], resolvedSrc: POLAROIDS_DATA[0].src }];
    }
    activeIndex = 0;
    setFlipped(false);
    applyCardLooks();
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
    stageEl.removeEventListener("pointerdown", onPointerDown);
    window.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("pointerup", onPointerUp);
    window.removeEventListener("pointercancel", onPointerUp);
    stageEl.removeEventListener("pointerleave", onPointerLeave);
    disableGyro();
  }

  return {
    start,
    destroy,
    toggleFlip,
    setFlipped,
    setColorMode,
    toggleVintage,
    next: () => stepSlide(1),
    prev: () => stepSlide(-1),
    enableGyro,
    toggleGyro,
    setSyntheticTilt: (tx, ty) => {
      hoverActive = true;
      hoverTiltX = clamp(tx, -MAX_TILT, MAX_TILT);
      hoverTiltY = clamp(ty, -MAX_TILT, MAX_TILT);
      targetTiltX = hoverTiltX;
      targetTiltY = hoverTiltY;
    },
    getState: () => ({
      activeIndex,
      activeId: slides[activeIndex]?.id || null,
      slideCount: slides.length,
      resolvedSrcs: slides.map((s) => s.resolvedSrc),
      isFlipped,
      colorMode,
      isVintage,
      curTiltX: +curTiltX.toFixed(2),
      curTiltY: +curTiltY.toFixed(2),
      gyroSupported: gyro.supported,
      gyroEnabled: gyro.enabled,
      avgCpuMs: +avgCpuMs.toFixed(2),
      titleText: titleEl?.textContent || "",
      titleClasses: titleEl ? [...titleEl.classList] : [],
    }),
  };
}
