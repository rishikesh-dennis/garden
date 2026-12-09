import {
  createFlora,
  FLOWER_MODES,
  CARNATION_VARIANTS,
  isCarnationMode,
  ROSE_VARIANTS,
  isRoseMode,
} from "./flora.js";

// Add another exact flower mode and its clue here to hide more passkeys.
const FLOWER_PASSKEY_SECRETS = {
  carnations: {
    passkey: "us4ever",
    message: "a pink petal settles with a whisper",
  },
};
const DISCOVERED_PASSKEYS_STORAGE = "garden_discovered_passkeys";

const canvas = document.getElementById("garden-canvas");
const ctx = canvas ? canvas.getContext("2d") : null;
const dockEl = document.getElementById("switcher-dock") || document.querySelector(".switcher-dock");
const switcherEl = document.getElementById("flower-switcher");
const subtitleEl = document.getElementById("flower-subtitle");
const colorDockEl = document.getElementById("color-switcher-dock");
const colorSwitcherEl = document.getElementById("carnation-color-switcher");
const clueSlip = document.getElementById("flower-passkey-slip");
const clueMessage = clueSlip?.querySelector(".flower-passkey-message");

const state = {
  width: document.documentElement.clientWidth || window.innerWidth,
  height: document.documentElement.clientHeight || window.innerHeight,
  dpr: 1,
  time: 0,
  paused: false,
};

const interaction = {
  pointerX: state.width * 0.5,
  pointerY: state.height * 0.5,
  pointerActive: false,
  isTouch: false,
  ptrVx: 0,
  ptrVy: 0,
  pointerSpeed: 0,
  ripples: [],
  isOrbitDragging: false,
  orbitDragYaw: 0,
  orbitDragPitch: 0,
  orbitWheelYaw: 0,
  orbitWheelPitch: 0,
  orbitResetRequested: false,
  orbitYaw: 0,
  orbitPitch: 0,
  orbitYawVel: 0,
  orbitPitchVel: 0,
};

const flora = createFlora(state.width, state.height);

let shakeCharge = 0;
let clueSparks = [];
const dismissedClues = new Set();
const discoveredPasskeys = new Set();
try {
  const stored = JSON.parse(localStorage.getItem(DISCOVERED_PASSKEYS_STORAGE));
  if (Array.isArray(stored)) stored.forEach(key => discoveredPasskeys.add(key));
} catch {
  // The clue remains usable when local storage is unavailable.
}

function showFlowerClue(secret, falling = false) {
  if (!clueSlip || !clueMessage || dismissedClues.has(secret.passkey)) return;
  const key = document.createElement("strong");
  key.textContent = `passkey: ${secret.passkey}`;
  clueMessage.replaceChildren(`✿ ${secret.message} — `, key);
  clueSlip.dataset.passkey = secret.passkey;
  clueSlip.classList.toggle("is-falling", falling);
  clueSlip.hidden = false;
}

clueSlip?.querySelector("button")?.addEventListener("click", () => {
  dismissedClues.add(clueSlip.dataset.passkey);
  clueSlip.hidden = true;
});

function resetFlowerClue() {
  shakeCharge = 0;
  clueSparks = [];
  if (clueSlip) {
    clueSlip.classList.remove("is-falling");
    clueSlip.hidden = true;
  }
}

function chargeFlowerClue(x, y, vx, vy, dt) {
  const secret = FLOWER_PASSKEY_SECRETS[flora.getMode()];
  if (!secret || pendingModeId || state.paused || interaction.isOrbitDragging ||
      discoveredPasskeys.has(secret.passkey) || Math.hypot(vx, vy) < 55) return;

  const blooms = flora.getBloomAnchors().filter(bloom => bloom.kind !== "bud");
  if (!blooms.length) return;
  let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
  for (const { screenX, screenY, scale } of blooms) {
    const reach = Math.max(42, scale * 1.55);
    left = Math.min(left, screenX - reach);
    right = Math.max(right, screenX + reach);
    top = Math.min(top, screenY - reach);
    bottom = Math.max(bottom, screenY + reach);
  }
  if (x < left || x > right || y < top || y > bottom) return;

  shakeCharge = Math.min(1, shakeCharge + Math.min(dt, 0.075) / 3.45);
  if (shakeCharge < 1) return;

  discoveredPasskeys.add(secret.passkey);
  try {
    localStorage.setItem(DISCOVERED_PASSKEYS_STORAGE, JSON.stringify([...discoveredPasskeys]));
  } catch {
    // Access to the open page is enough to read the clue.
  }
  showFlowerClue(secret, true);
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  clueSparks = Array.from({ length: 42 }, (_, i) => {
    const bloom = blooms[i % blooms.length];
    const angle = Math.random() * Math.PI * 2;
    const speed = 30 + Math.random() * 105;
    return {
      x: bloom.screenX, y: bloom.screenY, age: 0, life: .65 + Math.random() * .6,
      vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 45,
      color: i % 3 ? "#fef08a" : "#fda4af", glyph: "✧·+*"[i % 4],
    };
  });
}

function paintClueSparks(dt) {
  if (!clueSparks.length) return;
  ctx.save();
  ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
  ctx.globalCompositeOperation = "screen";
  ctx.font = "bold 13px Consolas, monospace";
  for (const spark of clueSparks) {
    spark.age += dt;
    if (spark.age >= spark.life) continue;
    ctx.globalAlpha = .85 * (1 - spark.age / spark.life);
    ctx.fillStyle = spark.color;
    ctx.fillText(spark.glyph, spark.x + spark.vx * spark.age,
      spark.y + spark.vy * spark.age + 45 * spark.age ** 2);
  }
  ctx.restore();
  clueSparks = clueSparks.filter(spark => spark.age < spark.life);
}

function resizeCanvas() {
  if (!canvas || !ctx) {
    return;
  }

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const width = document.documentElement.clientWidth || window.innerWidth;
  const height = document.documentElement.clientHeight || window.innerHeight;

  state.width = width;
  state.height = height;
  state.dpr = dpr;

  canvas.width = Math.floor(width * dpr);
  canvas.height = Math.floor(height * dpr);

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  flora.resize(width, height);
}

function getCanvasCoords(clientX, clientY) {
  if (!canvas) {
    return { x: clientX, y: clientY };
  }
  const rect = canvas.getBoundingClientRect();
  return {
    x: clientX - rect.left,
    y: clientY - rect.top,
  };
}

let lastPointerSampleAt = 0;

function updatePointer(clientX, clientY, isTouchInput = false) {
  const pos = getCanvasCoords(clientX, clientY);
  const now = performance.now();
  const dt = (now - lastPointerSampleAt) / 1000;

  if (interaction.pointerActive && lastPointerSampleAt > 0 && dt <= 0.002) {
    // Same-tick pointermove + touchmove duplicate: preserve calculated velocity
    interaction.pointerX = pos.x;
    interaction.pointerY = pos.y;
    interaction.isTouch = interaction.isTouch || isTouchInput;
    return;
  }

  if (interaction.pointerActive && lastPointerSampleAt > 0 && dt > 0.002 && dt < 0.25) {
    const instVx = (pos.x - interaction.pointerX) / dt;
    const instVy = (pos.y - interaction.pointerY) / dt;
    // Smooth instantaneous pointer velocity for fluid hand-brushing drag & parting
    interaction.ptrVx = interaction.ptrVx * 0.45 + instVx * 0.55;
    interaction.ptrVy = interaction.ptrVy * 0.45 + instVy * 0.55;
    interaction.pointerSpeed = Math.hypot(interaction.ptrVx, interaction.ptrVy);
    chargeFlowerClue(pos.x, pos.y, instVx, instVy, dt);
  } else {
    interaction.ptrVx = 0;
    interaction.ptrVy = 0;
    interaction.pointerSpeed = 0;
  }

  lastPointerSampleAt = now;
  interaction.pointerX = pos.x;
  interaction.pointerY = pos.y;
  interaction.isTouch = isTouchInput;
  interaction.pointerActive = true;
}

function emitWindRipple(x, y) {
  if (interaction.ripples.length > 8) {
    interaction.ripples.shift();
  }
  interaction.ripples.push({
    x,
    y,
    age: 0,
    maxAge: 1.2,
  });
}

function clearBrushPointer() {
  interaction.pointerActive = false;
  interaction.isTouch = false;
  interaction.ptrVx = 0;
  interaction.ptrVy = 0;
  interaction.pointerSpeed = 0;
  lastPointerSampleAt = 0;
}

function replayGrowth() {
  state.time = 0;
  state.paused = false;
  interaction.ripples.length = 0;
  interaction.orbitResetRequested = true;
  if (flora.resetPhysics) {
    flora.resetPhysics();
  }
}

function togglePause() {
  state.paused = !state.paused;
}

let mouseOrbitDragging = false;
let orbitDragPointerId = null;
let orbitDragLastX = 0;
let orbitDragLastY = 0;

const activeTouchPointers = new Set();
let isTwoFingerTouchOrbit = false;
let twoFingerResumeLock = false;
let twoFingerResumeAnchorX = 0;
let twoFingerResumeAnchorY = 0;
let twoFingerMidX = 0;
let twoFingerMidY = 0;

if (canvas) {
  window.addEventListener("resize", resizeCanvas);

  canvas.addEventListener("contextmenu", (event) => {
    event.preventDefault();
  });

  window.addEventListener("pointermove", (event) => {
    if (mouseOrbitDragging && (orbitDragPointerId === null || event.pointerId === orbitDragPointerId)) {
      if (event.buttons === 0) {
        mouseOrbitDragging = false;
        orbitDragPointerId = null;
        interaction.isOrbitDragging = isTwoFingerTouchOrbit;
        return;
      }
      const pos = getCanvasCoords(event.clientX, event.clientY);
      const dx = pos.x - orbitDragLastX;
      const dy = pos.y - orbitDragLastY;
      orbitDragLastX = pos.x;
      orbitDragLastY = pos.y;
      interaction.orbitDragYaw += dx * 0.0044;
      interaction.orbitDragPitch += dy * 0.0036;
      interaction.isOrbitDragging = true;
      clearBrushPointer();
      return;
    }

    if (event.pointerType === "touch") {
      if (isTwoFingerTouchOrbit || twoFingerResumeLock || activeTouchPointers.size >= 2) {
        return;
      }
      updatePointer(event.clientX, event.clientY, true);
      return;
    }

    if (event.shiftKey || event.altKey || (event.buttons & 2)) {
      return;
    }
    updatePointer(event.clientX, event.clientY, false);
  });

  window.addEventListener("pointerup", (event) => {
    if (event.pointerType === "touch") {
      activeTouchPointers.delete(event.pointerId);
    }
    if (mouseOrbitDragging && (orbitDragPointerId === null || event.pointerId === orbitDragPointerId)) {
      mouseOrbitDragging = false;
      orbitDragPointerId = null;
      interaction.isOrbitDragging = isTwoFingerTouchOrbit;
    }
  });

  window.addEventListener("pointercancel", (event) => {
    if (event.pointerType === "touch") {
      activeTouchPointers.delete(event.pointerId);
    }
    if (mouseOrbitDragging && (orbitDragPointerId === null || event.pointerId === orbitDragPointerId)) {
      mouseOrbitDragging = false;
      orbitDragPointerId = null;
      interaction.isOrbitDragging = isTwoFingerTouchOrbit;
    }
  });

  window.addEventListener("blur", () => {
    mouseOrbitDragging = false;
    orbitDragPointerId = null;
    isTwoFingerTouchOrbit = false;
    twoFingerResumeLock = false;
    activeTouchPointers.clear();
    interaction.isOrbitDragging = false;
    clearBrushPointer();
  });

  canvas.addEventListener(
    "wheel",
    (event) => {
      event.preventDefault();
      const scale = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 320 : 1;
      const dx = event.deltaX * scale;
      const dy = event.deltaY * scale;
      interaction.orbitWheelYaw += dx * 0.0026;
      interaction.orbitWheelPitch += dy * 0.0022;
    },
    { passive: false }
  );

  window.addEventListener(
    "touchstart",
    (event) => {
      if (event.touches.length >= 2) {
        if (event.cancelable) {
          event.preventDefault();
        }
        isTwoFingerTouchOrbit = true;
        twoFingerResumeLock = true;
        const t0 = event.touches[0];
        const t1 = event.touches[1];
        twoFingerMidX = (t0.clientX + t1.clientX) * 0.5;
        twoFingerMidY = (t0.clientY + t1.clientY) * 0.5;
        interaction.isOrbitDragging = true;
        clearBrushPointer();
        for (let i = interaction.ripples.length - 1; i >= 0; i--) {
          if (interaction.ripples[i].age < 0.14) {
            interaction.ripples.splice(i, 1);
          }
        }
      } else if (event.touches.length === 1) {
        isTwoFingerTouchOrbit = false;
        twoFingerResumeLock = false;
        const touch = event.touches[0];
        clearBrushPointer();
        updatePointer(touch.clientX, touch.clientY, true);
      }
    },
    { passive: false }
  );

  window.addEventListener(
    "touchmove",
    (event) => {
      if (event.touches.length >= 2) {
        if (event.cancelable) {
          event.preventDefault();
        }
        const t0 = event.touches[0];
        const t1 = event.touches[1];
        const midX = (t0.clientX + t1.clientX) * 0.5;
        const midY = (t0.clientY + t1.clientY) * 0.5;
        if (!isTwoFingerTouchOrbit) {
          isTwoFingerTouchOrbit = true;
          twoFingerResumeLock = true;
          twoFingerMidX = midX;
          twoFingerMidY = midY;
        } else {
          const dx = midX - twoFingerMidX;
          const dy = midY - twoFingerMidY;
          twoFingerMidX = midX;
          twoFingerMidY = midY;
          interaction.orbitDragYaw += dx * 0.0066;
          interaction.orbitDragPitch += dy * 0.0054;
        }
        interaction.isOrbitDragging = true;
        clearBrushPointer();
        return;
      }

      if (event.touches.length === 1) {
        const touch = event.touches[0];
        if (twoFingerResumeLock) {
          const moveDist = Math.hypot(
            touch.clientX - twoFingerResumeAnchorX,
            touch.clientY - twoFingerResumeAnchorY
          );
          if (moveDist > 14) {
            twoFingerResumeLock = false;
            clearBrushPointer();
            updatePointer(touch.clientX, touch.clientY, true);
          }
          return;
        }
        if (!isTwoFingerTouchOrbit) {
          updatePointer(touch.clientX, touch.clientY, true);
        }
      }
    },
    { passive: false }
  );

  canvas.addEventListener("mouseleave", () => {
    clearBrushPointer();
  });

  const handleTouchRelease = (event) => {
    if (event.touches.length < 2 && isTwoFingerTouchOrbit) {
      isTwoFingerTouchOrbit = false;
      interaction.isOrbitDragging = mouseOrbitDragging;
      clearBrushPointer();
      if (event.touches.length === 1) {
        twoFingerResumeLock = true;
        twoFingerResumeAnchorX = event.touches[0].clientX;
        twoFingerResumeAnchorY = event.touches[0].clientY;
      } else {
        twoFingerResumeLock = false;
      }
    }
    if (event.touches.length === 0) {
      isTwoFingerTouchOrbit = false;
      twoFingerResumeLock = false;
      activeTouchPointers.clear();
      interaction.isOrbitDragging = mouseOrbitDragging;
      clearBrushPointer();
    }
  };

  window.addEventListener("touchend", handleTouchRelease);
  window.addEventListener("touchcancel", handleTouchRelease);

  canvas.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "touch") {
      activeTouchPointers.add(event.pointerId);
      if (activeTouchPointers.size >= 2 || isTwoFingerTouchOrbit || twoFingerResumeLock) {
        clearBrushPointer();
        return;
      }
      clearBrushPointer();
      const pos = getCanvasCoords(event.clientX, event.clientY);
      updatePointer(event.clientX, event.clientY, true);
      emitWindRipple(pos.x, pos.y);
      return;
    }

    const isOrbitGesture =
      event.button === 2 ||
      (event.button === 0 && event.shiftKey) ||
      event.altKey;

    const pos = getCanvasCoords(event.clientX, event.clientY);
    if (isOrbitGesture) {
      event.preventDefault();
      mouseOrbitDragging = true;
      orbitDragPointerId = event.pointerId;
      orbitDragLastX = pos.x;
      orbitDragLastY = pos.y;
      interaction.isOrbitDragging = true;
      clearBrushPointer();
      return;
    }

    if (event.button === 0) {
      updatePointer(event.clientX, event.clientY, false);
      emitWindRipple(pos.x, pos.y);
    }
  });

  canvas.addEventListener("dblclick", (event) => {
    if (event.button !== 0 || event.shiftKey || event.altKey) {
      return;
    }
    const pos = getCanvasCoords(event.clientX, event.clientY);
    const anchors = flora.getBloomAnchors ? flora.getBloomAnchors() : [];
    for (let i = 0; i < anchors.length; i++) {
      const a = anchors[i];
      const hitR = a.kind === "bud" ? a.scale * 0.72 : a.scale * 0.65;
      if (Math.hypot(pos.x - a.screenX, pos.y - a.screenY) < hitR) {
        return;
      }
    }
    replayGrowth();
  });

  window.addEventListener("keydown", (event) => {
    if (event.target && (event.target.tagName === "INPUT" || event.target.tagName === "TEXTAREA")) {
      return;
    }
    const noMod = !event.metaKey && !event.ctrlKey && !event.altKey;
    const keyDigit = /^[1-9]$/.test(event.key)
      ? Number(event.key)
      : /^(Digit|Numpad)[1-9]$/.test(event.code)
      ? Number(event.code.slice(-1))
      : 0;

    if (event.code === "KeyR" && !event.metaKey && !event.ctrlKey) {
      replayGrowth();
    } else if ((event.key === "0" || event.code === "Digit0" || event.code === "Numpad0") && noMod) {
      interaction.orbitResetRequested = true;
    } else if (noMod && keyDigit >= 1 && keyDigit <= FLOWER_MODES.length) {
      event.preventDefault();
      selectSpecies(FLOWER_MODES[keyDigit - 1].id);
    } else if (event.code === "Space") {
      event.preventDefault();
      togglePause();
    }
  });
}

const params = new URLSearchParams(window.location.search);
const modeParam = params.get("mode");
const fixedTimeParam = params.get("t");
const frozenTime =
  fixedTimeParam !== null && !Number.isNaN(Number(fixedTimeParam))
    ? Number(fixedTimeParam)
    : null;

const switcherButtons = [];
const carnationColorButtons = [];
const roseColorButtons = [];
let lastCarnationVariant = CARNATION_VARIANTS[0].id;
let lastRoseVariant = ROSE_VARIANTS[0].id;
let subtitleTimer = 0;
let subtitleFadeTimer = 0;
let switchTimer = 0;
let pendingModeId = null;

function findModeSpec(modeId) {
  return (
    CARNATION_VARIANTS.find((v) => v.id === modeId) ||
    ROSE_VARIANTS.find((v) => v.id === modeId) ||
    FLOWER_MODES.find((m) => m.id === modeId) ||
    FLOWER_MODES[0]
  );
}

function showSubtitle(text, fadeDelayMs = 0) {
  if (!subtitleEl) {
    return;
  }
  if (subtitleTimer) {
    clearTimeout(subtitleTimer);
    subtitleTimer = 0;
  }
  if (subtitleFadeTimer) {
    clearTimeout(subtitleFadeTimer);
    subtitleFadeTimer = 0;
  }
  if (!text) {
    subtitleEl.textContent = "";
    subtitleEl.classList.remove("is-visible");
    return;
  }

  const reveal = () => {
    subtitleEl.textContent = text;
    // Force style flush when revealing after fade-out
    void subtitleEl.offsetWidth;
    subtitleEl.classList.add("is-visible");
    subtitleTimer = window.setTimeout(() => {
      subtitleEl.classList.remove("is-visible");
      subtitleTimer = 0;
    }, 3000);
  };

  if (fadeDelayMs > 0) {
    subtitleEl.classList.remove("is-visible");
    subtitleFadeTimer = window.setTimeout(() => {
      subtitleFadeTimer = 0;
      reveal();
    }, fadeDelayMs);
  } else {
    reveal();
  }
}

function syncSwitcherUI(activeId, { immediate = false } = {}) {
  const inCarnations = isCarnationMode(activeId);
  const inRoses = isRoseMode(activeId);
  const showColorBar = inCarnations || inRoses;

  if (inCarnations) {
    lastCarnationVariant = activeId;
  } else if (inRoses) {
    lastRoseVariant = activeId;
  }
  const topActiveId = inCarnations ? "carnations" : inRoses ? "roses" : activeId;

  for (let i = 0; i < switcherButtons.length; i++) {
    const btn = switcherButtons[i];
    const isActive = btn.dataset.mode === topActiveId;
    btn.classList.toggle("is-active", isActive);
    btn.setAttribute("aria-pressed", isActive ? "true" : "false");
  }

  for (let i = 0; i < carnationColorButtons.length; i++) {
    const btn = carnationColorButtons[i];
    btn.hidden = !inCarnations;
    const isActive = inCarnations && btn.dataset.mode === activeId;
    btn.classList.toggle("is-active", isActive);
    btn.setAttribute("aria-pressed", isActive ? "true" : "false");
  }

  for (let i = 0; i < roseColorButtons.length; i++) {
    const btn = roseColorButtons[i];
    btn.hidden = !inRoses;
    const isActive = inRoses && btn.dataset.mode === activeId;
    btn.classList.toggle("is-active", isActive);
    btn.setAttribute("aria-pressed", isActive ? "true" : "false");
  }

  if (colorSwitcherEl) {
    colorSwitcherEl.setAttribute(
      "aria-label",
      inRoses ? "Rose color selector" : "Carnation color selector"
    );
  }

  if (colorDockEl) {
    colorDockEl.classList.toggle("is-visible", showColorBar);
    colorDockEl.setAttribute("aria-hidden", showColorBar ? "false" : "true");
  }

  const activeSpec = findModeSpec(activeId);
  if (activeSpec) {
    if (activeSpec.title) {
      document.title = activeSpec.title;
    }
    showSubtitle(activeSpec.subtitle || "", immediate ? 0 : 125);
  }
}

function applyModeAndReplay(modeId) {
  if (flora.setMode) {
    flora.setMode(modeId);
  }
  replayGrowth();
  const secret = FLOWER_PASSKEY_SECRETS[modeId];
  if (secret && discoveredPasskeys.has(secret.passkey) && clueSlip?.hidden) showFlowerClue(secret);
}

function selectSpecies(modeId) {
  const current = pendingModeId || (flora.getMode ? flora.getMode() : null);
  if (modeId === "carnations") {
    selectFlowerMode(isCarnationMode(current) ? current : lastCarnationVariant);
    return;
  }
  if (modeId === "roses") {
    selectFlowerMode(isRoseMode(current) ? current : lastRoseVariant);
    return;
  }

  selectFlowerMode(modeId);
}

function selectFlowerMode(modeId) {
  const current = pendingModeId || (flora.getMode ? flora.getMode() : null);
  const sameMode = current === modeId;
  if (!sameMode) resetFlowerClue();
  syncSwitcherUI(modeId, { immediate: frozenTime !== null || sameMode });

  if (switchTimer) {
    clearTimeout(switchTimer);
    switchTimer = 0;
  }

  if (frozenTime !== null || !canvas || sameMode) {
    pendingModeId = null;
    if (canvas) {
      canvas.classList.remove("is-switching");
    }
    applyModeAndReplay(modeId);
    return;
  }

  pendingModeId = modeId;
  canvas.classList.add("is-switching");
  switchTimer = window.setTimeout(() => {
    switchTimer = 0;
    pendingModeId = null;
    applyModeAndReplay(modeId);
    canvas.classList.remove("is-switching");
  }, 125);
}

if (switcherEl) {
  const stopLeak = (event) => {
    event.stopPropagation();
  };
  const stopEvents = [
    "pointerdown",
    "pointermove",
    "pointerup",
    "touchstart",
    "touchmove",
    "touchend",
    "click",
    "dblclick",
    "wheel",
  ];
  const guardEls = [dockEl, switcherEl, colorDockEl, colorSwitcherEl].filter(Boolean);
  for (let g = 0; g < guardEls.length; g++) {
    for (let i = 0; i < stopEvents.length; i++) {
      guardEls[g].addEventListener(stopEvents[i], stopLeak);
    }
  }

  function wirePillButton(btn, onSelect) {
    btn.addEventListener("pointerdown", (event) => {
      event.stopPropagation();
      clearBrushPointer();
    });
    btn.addEventListener("touchstart", (event) => {
      event.stopPropagation();
      clearBrushPointer();
    });
    btn.addEventListener("click", (event) => {
      event.stopPropagation();
      clearBrushPointer();
      if (event.detail > 0) {
        btn.blur();
      }
      onSelect();
    });
  }

  for (let i = 0; i < FLOWER_MODES.length; i++) {
    const modeSpec = FLOWER_MODES[i];
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "flower-tab";
    btn.dataset.mode = modeSpec.id;
    btn.textContent = modeSpec.label;
    btn.setAttribute("aria-pressed", "false");
    wirePillButton(btn, () => selectSpecies(modeSpec.id));
    switcherEl.appendChild(btn);
    switcherButtons.push(btn);
  }

  if (colorSwitcherEl) {
    const addVariantButtons = (variants, targetList) => {
      for (let i = 0; i < variants.length; i++) {
        const variant = variants[i];
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "flower-tab flower-tab--color";
        btn.dataset.mode = variant.id;
        btn.dataset.accent = variant.accent;
        btn.textContent = variant.buttonLabel;
        btn.hidden = true;
        btn.setAttribute("aria-pressed", "false");
        wirePillButton(btn, () => selectFlowerMode(variant.id));
        colorSwitcherEl.appendChild(btn);
        targetList.push(btn);
      }
    };
    addVariantButtons(CARNATION_VARIANTS, carnationColorButtons);
    addVariantButtons(ROSE_VARIANTS, roseColorButtons);
  }

  const allValidModes = [...FLOWER_MODES, ...CARNATION_VARIANTS, ...ROSE_VARIANTS];
  const initialMode =
    modeParam && allValidModes.some((m) => m.id === modeParam)
      ? modeParam
      : FLOWER_MODES[0].id;
  if (flora.setMode) {
    flora.setMode(initialMode);
  }
  syncSwitcherUI(flora.getMode ? flora.getMode() : initialMode, { immediate: true });
  const initialSecret = FLOWER_PASSKEY_SECRETS[initialMode];
  if (initialSecret && discoveredPasskeys.has(initialSecret.passkey)) showFlowerClue(initialSecret);
}

let lastTimestamp = 0;

function animate(timestamp) {
  if (!ctx) {
    return;
  }

  if (lastTimestamp === 0) {
    lastTimestamp = timestamp;
  }

  const dt = Math.min(Math.max((timestamp - lastTimestamp) / 1000, 0), 0.033);
  lastTimestamp = timestamp;

  if (frozenTime !== null) {
    state.time = frozenTime;
  } else if (!state.paused) {
    state.time += dt;
  }

  // Exponential velocity decay when pointer stops moving
  const velDecay = Math.exp(-10 * dt);
  interaction.ptrVx *= velDecay;
  interaction.ptrVy *= velDecay;
  interaction.pointerSpeed = Math.hypot(interaction.ptrVx, interaction.ptrVy);

  for (let i = interaction.ripples.length - 1; i >= 0; i--) {
    interaction.ripples[i].age += dt;
    if (interaction.ripples[i].age >= interaction.ripples[i].maxAge) {
      interaction.ripples.splice(i, 1);
    }
  }

  ctx.fillStyle = "#050507";
  ctx.fillRect(0, 0, state.width, state.height);

  flora.update(dt, state.time, state.width, state.height, interaction);
  flora.render(ctx, state.time);
  paintClueSparks(dt);

  requestAnimationFrame(animate);
}

resizeCanvas();
requestAnimationFrame(animate);
