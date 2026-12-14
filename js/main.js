import {
  createFlora,
  FLOWER_MODES,
  LILY_VARIANTS,
  isLilyMode,
  CARNATION_VARIANTS,
  isCarnationMode,
  ROSE_VARIANTS,
  isRoseMode,
  isBouquetMode,
  BOUQUET_CATALOG,
  BOUQUET_PRESETS,
  BABYS_BREATH_STYLES,
  WRAP_STYLES,
} from "./flora.js";

// Add a clue under its exact variant ID, then add the matching destination to
// PASSKEYS_DATA in home-heart.js. Other colors never inherit a species' clue.
const FLOWER_PASSKEY_SECRETS = {
  carnations: {
    passkey: "us4ever",
    message: "a pink petal settles with a whisper",
  },
  "carnations-white": {
    passkey: "myuniverse",
    message: "a white petal drifts down with a secret",
  },
  "roses-red": {
    passkey: "always",
    message: "a crimson petal drifts down with a secret",
  },
  lilies: {
    passkey: "stargazer",
    message: "starlight pollen spells a hidden word",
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
const bouquetDockEl = document.getElementById("bouquet-dock");
const bouquetSwitcherEl = document.getElementById("bouquet-preset-switcher");
const builderDrawerEl = document.getElementById("bouquet-builder-drawer");
const clueOverlay = document.getElementById("flower-clue-overlay");
const clueSlip = document.getElementById("flower-passkey-slip");
const clueMessage = clueSlip.querySelector(".flower-passkey-message");
const copyButton = clueSlip.querySelector(".flower-passkey-copy");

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

const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const sparkColors = ["#fef08a", "#fda4af", "#fff5f8"];
let shakeCharge = 0;
let stroke = null;
let copyTimer = 0;

function resetFlowerClue() {
  shakeCharge = 0;
  stroke = null;
  clearTimeout(copyTimer);
  for (const animation of clueOverlay.getAnimations({ subtree: true })) animation.cancel();
  clueOverlay.replaceChildren();
  clueSlip.hidden = true;
  copyButton.textContent = "[ copy ]";
}

function rememberDiscovery(passkey) {
  try {
    const stored = JSON.parse(localStorage.getItem(DISCOVERED_PASSKEYS_STORAGE));
    const keys = new Set(Array.isArray(stored) ? stored : []);
    keys.add(passkey);
    localStorage.setItem(DISCOVERED_PASSKEYS_STORAGE, JSON.stringify([...keys]));
  } catch {
    // Storage can be disabled while the flower and its clue are still usable.
  }
}

async function copyPasskey() {
  const key = clueMessage.querySelector("span");
  if (!key || clueSlip.hidden) return;
  let copied = false;
  try {
    await navigator.clipboard.writeText(key.textContent);
    copied = true;
  } catch {
    // Select only the word so manual copying also works if both clipboard APIs are blocked.
    if (!key.isConnected || clueSlip.hidden) return;
    const selection = window.getSelection();
    selection.selectAllChildren(key);
    try {
      copied = document.execCommand("copy");
    } catch {
      copied = false;
    }
    if (copied) selection.removeAllRanges();
  }
  if (!key.isConnected || clueSlip.hidden) return;
  clearTimeout(copyTimer);
  copyButton.textContent = copied ? "[ copied ✓ ]" : "[ selected ]";
  copyTimer = window.setTimeout(() => { copyButton.textContent = "[ copy ]"; }, 1600);
}

copyButton.addEventListener("click", copyPasskey);
clueSlip.querySelector(".flower-passkey-dismiss").addEventListener("click", resetFlowerClue);

function bloomOrigin(x, y) {
  let distance = Infinity;
  let nearest = null;
  for (const bloom of flora.getBloomAnchors()) {
    if (bloom.kind === "bud") continue;
    const d = Math.hypot(bloom.screenX - x, bloom.screenY - y);
    if (d < distance) {
      distance = d;
      nearest = bloom;
    }
  }
  // A quick shake can start while the stems are still growing.
  return nearest ? { x: nearest.screenX, y: nearest.screenY } : { x, y };
}

function emitClueSparks(origin, count, burst = false) {
  if (reducedMotion.matches) return;
  for (let i = 0; i < count; i++) {
    const spark = document.createElement("span");
    const angle = Math.random() * Math.PI * 2;
    const spread = burst ? 40 + Math.random() * 75 : 12 + Math.random() * 36;
    const dx = Math.cos(angle) * spread;
    const dy = burst ? Math.sin(angle) * spread - 24 : 10 + Math.random() * 18;
    spark.className = "flower-clue-spark";
    spark.textContent = "*·+✿"[i % 4];
    spark.style.color = sparkColors[i % sparkColors.length];
    spark.style.left = `${origin.x + (burst ? 0 : dx)}px`;
    spark.style.top = `${origin.y}px`;
    clueOverlay.append(spark);
    const drift = spark.animate([
      { opacity: 0, transform: "translate(-50%, -50%) scale(.45)" },
      { opacity: 1, transform: `translate(${dx * .45}px, ${dy * .6}px)`, offset: .24 },
      { opacity: 0, transform: `translate(${dx}px, ${dy + 108}px) scale(.65)` },
    ], { duration: 740 + Math.random() * 510, easing: "ease-out" });
    drift.onfinish = () => spark.remove();
  }
}

function unfoldClue(secret) {
  const label = document.createElement("strong");
  const word = document.createElement("span");
  word.textContent = secret.passkey;
  label.append("passkey: ", word);
  clueMessage.replaceChildren(`✿ ${secret.message} — `, label);
  clueSlip.dataset.passkey = secret.passkey;
  clueSlip.hidden = false;
}

function dropFlowerClue(secret, origin) {
  rememberDiscovery(secret.passkey);
  if (window.GardenSound?.playPetalFlutter) {
    window.GardenSound.playPetalFlutter();
  } else {
    window.GardenSound?.playClueDropChime?.();
  }
  if (reducedMotion.matches) {
    unfoldClue(secret);
    return;
  }
  emitClueSparks(origin, 28, true);
  const petal = document.createElement("span");
  petal.className = "flower-clue-petal";
  petal.textContent = "✿";
  clueOverlay.append(petal);

  // The resting position shares the slip's safe-area inset. Taper the sway to zero at both ends.
  const dock = petal.getBoundingClientRect();
  const startX = origin.x - (dock.left + dock.width / 2);
  const startY = origin.y - (dock.top + dock.height / 2);
  const duration = 1.9;
  const path = Array.from({ length: 61 }, (_, i) => {
    const p = i / 60;
    const t = p * duration;
    const remaining = 1 - p * p * (3 - 2 * p);
    const flutter = Math.sin(Math.PI * p);
    const amplitude = Math.min(76, state.width * .14) * flutter;
    const sway = Math.sin(t * 3.4) * amplitude;
    const angle = Math.cos(t * 3.4) * 42 * flutter;
    return { transform: `translate(${startX * remaining + sway}px, ${startY * remaining}px) rotate(${angle}deg)` };
  });
  const fall = petal.animate(path, { duration: duration * 1000, fill: "both" });
  fall.onfinish = () => {
    if (!petal.isConnected) return;
    petal.remove();
    unfoldClue(secret);
  };
}

function chargeFlowerClue(x, y, now) {
  const secret = FLOWER_PASSKEY_SECRETS[flora.getMode()];
  if (!secret || pendingModeId || state.paused || interaction.isOrbitDragging || shakeCharge === 1) return;
  if (x < state.width * .225 || x > state.width * .775 || y < state.height * .2 || y > state.height * .72) return;

  // Measure from the last horizontal extreme. A circle also reverses at each side.
  if (!stroke || now - stroke.time > 260) {
    stroke = { x, time: now, direction: 0 };
    return;
  }
  const dx = x - stroke.x;
  const direction = Math.sign(dx);
  if (direction && direction === stroke.direction) {
    stroke.x = x;
    stroke.time = now;
    return;
  }
  const travel = Math.abs(dx);
  if (travel < Math.min(22, Math.max(12, state.width * .03))) return;
  const speed = travel / Math.max(1, now - stroke.time);
  const reversing = direction === -stroke.direction && speed >= .11;
  stroke = { x, time: now, direction: speed >= .11 ? direction : 0 };
  if (!reversing) return;

  const before = shakeCharge;
  shakeCharge = Math.min(1, shakeCharge + Math.min(.12, .085 + speed * .03));
  const origin = bloomOrigin(x, y);
  if (shakeCharge === 1) dropFlowerClue(secret, origin);
  else if (before < .85 && shakeCharge >= .85) emitClueSparks(origin, 12);
  else if (before < .55 && shakeCharge >= .55) emitClueSparks(origin, 8);
  else if (before < .25 && shakeCharge >= .25) emitClueSparks(origin, 4);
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

function triggerPetalBrushAudio(x, y, prevX, prevY, moveDist, instSpeed, isTouchInput) {
  const gs = window.GardenSound;
  if (!gs || typeof gs.playPetalBrush !== "function") return;
  if (typeof gs.isEnabled === "function" && !gs.isEnabled()) return;
  if (pendingModeId || state.paused || interaction.isOrbitDragging) return;

  const speed = Math.max(interaction.pointerSpeed, instSpeed * 0.9);
  if (moveDist < 1.2 || speed <= 35) return;

  const hitRadius = isTouchInput ? 21 : 17;
  const hit = interaction.sampleFloraHit
    ? interaction.sampleFloraHit(x, y, prevX, prevY, hitRadius)
    : null;
  if (!hit || !hit.hit) return;

  const speedNorm = Math.max(0, Math.min(1, (speed - 35) / 1100));
  const intensity = Math.max(0.15, Math.min(1.0, 0.15 + Math.pow(speedNorm, 0.75) * 0.85));

  const activeMode = flora.getMode ? flora.getMode() : "lilies";
  let density;
  if (isBouquetMode(activeMode)) {
    const countFactor = Math.max(0.25, Math.min(1.0, (hit.anchorCount || 34) / 36));
    const baseDensity = 0.52 + (0.95 - 0.52) * countFactor;
    const bbBoost = hit.floretHits > 0 ? 0.05 : 0;
    density = Math.max(0.35, Math.min(1.0, baseDensity * (0.90 + hit.localCoverage * 0.14) + bbBoost));
  } else {
    const countFactor = Math.max(0, Math.min(1.0, (hit.anchorCount || 6) / 14));
    const soloBase = 0.39 + (0.52 - 0.39) * countFactor;
    density = Math.max(0.35, Math.min(0.60, soloBase * (0.88 + hit.localCoverage * 0.18)));
  }

  const pan = Math.max(-0.55, Math.min(0.55, (x / Math.max(state.width, 1) - 0.5) * 0.9));
  gs.playPetalBrush({
    intensity,
    density,
    pan,
    foliageRatio: hit.foliageRatio,
  });
}

function updatePointer(clientX, clientY, isTouchInput = false, allowBrushAudio = true) {
  const pos = getCanvasCoords(clientX, clientY);
  const now = performance.now();
  const dt = (now - lastPointerSampleAt) / 1000;
  const prevX = interaction.pointerX;
  const prevY = interaction.pointerY;

  if (interaction.pointerActive && lastPointerSampleAt > 0 && dt <= 0.002) {
    // Same-tick pointermove + touchmove duplicate: preserve calculated velocity
    interaction.pointerX = pos.x;
    interaction.pointerY = pos.y;
    interaction.isTouch = interaction.isTouch || isTouchInput;
    return;
  }

  if (interaction.pointerActive && lastPointerSampleAt > 0 && dt > 0.002 && dt < 0.25) {
    const dx = pos.x - prevX;
    const dy = pos.y - prevY;
    const moveDist = Math.hypot(dx, dy);
    const instVx = dx / dt;
    const instVy = dy / dt;
    const instSpeed = Math.hypot(instVx, instVy);
    // Smooth instantaneous pointer velocity for fluid hand-brushing drag & parting
    interaction.ptrVx = interaction.ptrVx * 0.45 + instVx * 0.55;
    interaction.ptrVy = interaction.ptrVy * 0.45 + instVy * 0.55;
    interaction.pointerSpeed = Math.hypot(interaction.ptrVx, interaction.ptrVy);
    chargeFlowerClue(pos.x, pos.y, now);
    if (allowBrushAudio) {
      triggerPetalBrushAudio(pos.x, pos.y, prevX, prevY, moveDist, instSpeed, isTouchInput);
    }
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
  stroke = null;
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

const UI_TARGET_SELECTOR =
  "a, button, .switcher-dock, .color-switcher-dock, .bouquet-dock, .florist-drawer, .flower-passkey-slip, .garden-sound-toggle, .heart-return";

function isUiTarget(target) {
  return target !== canvas && !!target?.closest?.(UI_TARGET_SELECTOR);
}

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
      updatePointer(event.clientX, event.clientY, true, !isUiTarget(event.target));
      return;
    }

    if (event.shiftKey || event.altKey || (event.buttons & 2)) {
      return;
    }
    updatePointer(event.clientX, event.clientY, false, !isUiTarget(event.target));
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
        if (!isUiTarget(event.target)) {
          window.GardenSound?.unlockFromGesture?.();
        }
        const touch = event.touches[0];
        clearBrushPointer();
        updatePointer(touch.clientX, touch.clientY, true, false);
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
        const allowBrushAudio = !isUiTarget(event.target);
        if (twoFingerResumeLock) {
          const moveDist = Math.hypot(
            touch.clientX - twoFingerResumeAnchorX,
            touch.clientY - twoFingerResumeAnchorY
          );
          if (moveDist > 14) {
            twoFingerResumeLock = false;
            clearBrushPointer();
            updatePointer(touch.clientX, touch.clientY, true, allowBrushAudio);
          }
          return;
        }
        if (!isTwoFingerTouchOrbit) {
          updatePointer(touch.clientX, touch.clientY, true, allowBrushAudio);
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
      window.GardenSound?.unlockFromGesture?.();
      clearBrushPointer();
      const pos = getCanvasCoords(event.clientX, event.clientY);
      updatePointer(event.clientX, event.clientY, true, false);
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
      window.GardenSound?.unlockFromGesture?.();
      updatePointer(event.clientX, event.clientY, false, false);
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

    if (event.code === "Escape" && builderDrawerOpen) {
      closeBuilderDrawer();
    } else if (event.code === "KeyR" && !event.metaKey && !event.ctrlKey) {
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
const lilyColorButtons = [];
const carnationColorButtons = [];
const roseColorButtons = [];
const bouquetPresetButtons = [];
let bouquetBuilderBtn = null;
let builderDrawerOpen = false;
let builderSummaryEl = null;
const builderRowEls = new Map();
const builderCountEls = new Map();
const builderBabysBtns = new Map();
const builderWrapBtns = new Map();
let lastLilyVariant = LILY_VARIANTS[0].id;
let lastCarnationVariant = CARNATION_VARIANTS[0].id;
let lastRoseVariant = ROSE_VARIANTS[0].id;
let subtitleTimer = 0;
let subtitleFadeTimer = 0;
let switchTimer = 0;
let pendingModeId = null;

function setBuilderDrawerOpen(open) {
  const activeMode = pendingModeId || (flora.getMode ? flora.getMode() : null);
  const nextOpen = !!open && isBouquetMode(activeMode);
  builderDrawerOpen = nextOpen;
  if (builderDrawerEl) {
    builderDrawerEl.classList.toggle("is-open", nextOpen);
    builderDrawerEl.hidden = !nextOpen;
    builderDrawerEl.setAttribute("aria-hidden", nextOpen ? "false" : "true");
    builderDrawerEl.style.display = nextOpen ? "flex" : "none";
    builderDrawerEl.style.visibility = nextOpen ? "visible" : "hidden";
    builderDrawerEl.style.pointerEvents = nextOpen ? "auto" : "none";
  }
  if (bouquetBuilderBtn) {
    bouquetBuilderBtn.classList.toggle("is-open", nextOpen);
    bouquetBuilderBtn.setAttribute("aria-expanded", nextOpen ? "true" : "false");
    bouquetBuilderBtn.textContent = nextOpen ? "[ ✿ build yours ▴ ]" : "[ ✿ build yours ▾ ]";
  }
}

function closeBuilderDrawer() {
  if (builderDrawerOpen) {
    setBuilderDrawerOpen(false);
  }
}

function syncBouquetUI({ updateSub = true } = {}) {
  const bCtrl = flora.getBouquetController ? flora.getBouquetController() : null;
  if (!bCtrl || !bCtrl.getBouquetState) return;
  const bState = bCtrl.getBouquetState();

  for (let i = 0; i < bouquetPresetButtons.length; i++) {
    const btn = bouquetPresetButtons[i];
    const isActive = btn.dataset.preset === bState.activePresetId;
    btn.classList.toggle("is-active", isActive);
    btn.setAttribute("aria-pressed", isActive ? "true" : "false");
  }
  if (bouquetBuilderBtn) {
    const isCustom = bState.activePresetId === "custom";
    bouquetBuilderBtn.classList.toggle("is-active", isCustom);
    bouquetBuilderBtn.setAttribute("aria-pressed", isCustom ? "true" : "false");
  }

  const weights = bState.customRecipe.weights || {};
  let totalW = 0;
  for (const item of BOUQUET_CATALOG) {
    const w = Number(weights[item.id]) || 0;
    totalW += w;
    const row = builderRowEls.get(item.id);
    const cnt = builderCountEls.get(item.id);
    if (row) row.classList.toggle("is-active", w > 0);
    if (cnt) cnt.textContent = String(w);
  }
  for (const [id, btn] of builderBabysBtns.entries()) {
    const active = bState.customRecipe.babysBreath === id;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-pressed", active ? "true" : "false");
  }
  for (const [id, btn] of builderWrapBtns.entries()) {
    const active = bState.customRecipe.wrap === id;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-pressed", active ? "true" : "false");
  }
  if (builderSummaryEl) {
    builderSummaryEl.textContent =
      totalW > 0
        ? `${bState.activeBloomCount} blooms · auto-balanced`
        : "0 flowers selected — pick any bloom";
  }
  if (updateSub && isBouquetMode(flora.getMode())) {
    showSubtitle(bState.subtitle || "", 0);
  }
}

function selectBouquetPreset(presetId) {
  const bCtrl = flora.getBouquetController ? flora.getBouquetController() : null;
  if (!bCtrl) return;
  closeBuilderDrawer();
  const prevId = bCtrl.getBouquetState().activePresetId;
  bCtrl.applyPreset(presetId);
  syncBouquetUI({ updateSub: true });
  if (prevId !== presetId && canvas && frozenTime === null) {
    canvas.classList.add("is-switching");
    window.setTimeout(() => {
      canvas.classList.remove("is-switching");
    }, 125);
  }
}

function findModeSpec(modeId) {
  return (
    LILY_VARIANTS.find((v) => v.id === modeId) ||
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
  const inLilies = isLilyMode(activeId);
  const inCarnations = isCarnationMode(activeId);
  const inRoses = isRoseMode(activeId);
  const inBouquet = isBouquetMode(activeId);
  const showColorBar = inLilies || inCarnations || inRoses;

  if (!inBouquet) {
    closeBuilderDrawer();
  }

  if (inLilies) {
    lastLilyVariant = activeId;
  } else if (inCarnations) {
    lastCarnationVariant = activeId;
  } else if (inRoses) {
    lastRoseVariant = activeId;
  }
  const topActiveId = inLilies ? "lilies" : inCarnations ? "carnations" : inRoses ? "roses" : activeId;

  for (let i = 0; i < switcherButtons.length; i++) {
    const btn = switcherButtons[i];
    const isActive = btn.dataset.mode === topActiveId;
    btn.classList.toggle("is-active", isActive);
    btn.setAttribute("aria-pressed", isActive ? "true" : "false");
  }

  for (let i = 0; i < lilyColorButtons.length; i++) {
    const btn = lilyColorButtons[i];
    btn.hidden = !inLilies;
    const isActive = inLilies && btn.dataset.mode === activeId;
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
      inLilies ? "Lily color selector" : inRoses ? "Rose color selector" : "Carnation color selector"
    );
  }

  if (colorDockEl) {
    colorDockEl.hidden = !showColorBar;
    colorDockEl.classList.toggle("is-visible", showColorBar);
    colorDockEl.setAttribute("aria-hidden", showColorBar ? "false" : "true");
    colorDockEl.style.display = showColorBar ? "flex" : "none";
    colorDockEl.style.visibility = showColorBar ? "visible" : "hidden";
    colorDockEl.style.pointerEvents = showColorBar ? "auto" : "none";
  }

  if (bouquetDockEl) {
    bouquetDockEl.hidden = !inBouquet;
    bouquetDockEl.classList.toggle("is-visible", inBouquet);
    bouquetDockEl.setAttribute("aria-hidden", inBouquet ? "false" : "true");
    bouquetDockEl.style.display = inBouquet ? "block" : "none";
    bouquetDockEl.style.visibility = inBouquet ? "visible" : "hidden";
    bouquetDockEl.style.pointerEvents = inBouquet ? "auto" : "none";
  }
  if (!inBouquet) {
    setBuilderDrawerOpen(false);
  }
  if (inBouquet) {
    syncBouquetUI({ updateSub: false });
  }

  const dynMeta = flora.getActiveMetadata && flora.getMode && flora.getMode() === activeId ? flora.getActiveMetadata() : null;
  const activeSpec = dynMeta || findModeSpec(activeId);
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
}

function selectSpecies(modeId) {
  const current = pendingModeId || (flora.getMode ? flora.getMode() : null);
  if (modeId === "lilies") {
    selectFlowerMode(isLilyMode(current) ? current : lastLilyVariant);
    return;
  }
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
    const UI_TARGET_SELECTOR =
  "a, button, .switcher-dock, .color-switcher-dock, .bouquet-dock, .florist-drawer, .flower-passkey-slip, .garden-sound-toggle, .heart-return";

function isUiTarget(target) {
  return target !== canvas && !!target?.closest?.(UI_TARGET_SELECTOR);
}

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
  const guardEls = [dockEl, switcherEl, colorDockEl, colorSwitcherEl, bouquetDockEl, bouquetSwitcherEl, builderDrawerEl, clueSlip].filter(Boolean);
  for (let g = 0; g < guardEls.length; g++) {
    for (let i = 0; i < stopEvents.length; i++) {
      guardEls[g].addEventListener(stopEvents[i], stopLeak);
    }
  }

  function wirePillButton(btn, onSelect) {
    let tapStart = null;
    btn.addEventListener("pointerdown", (event) => {
      event.stopPropagation();
      clearBrushPointer();
    });
    btn.addEventListener("touchstart", (event) => {
      event.stopPropagation();
      clearBrushPointer();
      tapStart = shakeCharge > 0 && event.touches.length === 1 ? event.touches[0] : null;
    });
    // Immediately after a shake, a browser can suppress the tap's compatibility click.
    // Commit a short tap through the same handler once, leaving drags and multitouch alone.
    btn.addEventListener("touchend", (event) => {
      const start = tapStart;
      tapStart = null;
      if (!start || !event.cancelable || event.touches.length) return;
      const end = event.changedTouches[0];
      if (start.identifier !== end.identifier || Math.hypot(end.clientX - start.clientX, end.clientY - start.clientY) > 10) return;
      event.preventDefault();
      btn.click();
    }, { passive: false });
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
    addVariantButtons(LILY_VARIANTS, lilyColorButtons);
    addVariantButtons(CARNATION_VARIANTS, carnationColorButtons);
    addVariantButtons(ROSE_VARIANTS, roseColorButtons);
  }

  if (bouquetSwitcherEl) {
    for (let i = 0; i < BOUQUET_PRESETS.length; i++) {
      const preset = BOUQUET_PRESETS[i];
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "flower-tab flower-tab--bouquet";
      btn.dataset.preset = preset.id;
      btn.dataset.accent = preset.id === "velvet-blush" ? "velvet" : preset.id === "sunlit-gold" ? "gold" : "twilight";
      btn.textContent = preset.buttonLabel;
      btn.setAttribute("aria-pressed", "false");
      wirePillButton(btn, () => selectBouquetPreset(preset.id));
      bouquetSwitcherEl.appendChild(btn);
      bouquetPresetButtons.push(btn);
    }

    bouquetBuilderBtn = document.createElement("button");
    bouquetBuilderBtn.type = "button";
    bouquetBuilderBtn.className = "flower-tab flower-tab--bouquet";
    bouquetBuilderBtn.dataset.preset = "custom";
    bouquetBuilderBtn.dataset.accent = "builder";
    bouquetBuilderBtn.textContent = "[ ✿ build yours ▾ ]";
    bouquetBuilderBtn.setAttribute("aria-pressed", "false");
    bouquetBuilderBtn.setAttribute("aria-expanded", "false");
    wirePillButton(bouquetBuilderBtn, () => {
      const currentMode = pendingModeId || (flora.getMode ? flora.getMode() : null);
      if (!isBouquetMode(currentMode)) {
        setBuilderDrawerOpen(false);
        return;
      }
      const nextOpen = !builderDrawerOpen;
      if (nextOpen) {
        const bCtrl = flora.getBouquetController ? flora.getBouquetController() : null;
        if (bCtrl && bCtrl.enterCustomMode) bCtrl.enterCustomMode();
        syncBouquetUI({ updateSub: true });
      }
      setBuilderDrawerOpen(nextOpen);
    });
    bouquetSwitcherEl.appendChild(bouquetBuilderBtn);
  }

  if (builderDrawerEl) {
    const head = document.createElement("div");
    head.className = "florist-head";
    const titleWrap = document.createElement("div");
    titleWrap.className = "florist-title-wrap";
    const titleEl = document.createElement("span");
    titleEl.className = "florist-title";
    titleEl.textContent = "✿ build your bouquet";
    builderSummaryEl = document.createElement("span");
    builderSummaryEl.className = "florist-meta";
    builderSummaryEl.textContent = "36 blooms · auto-balanced";
    titleWrap.appendChild(titleEl);
    titleWrap.appendChild(builderSummaryEl);

    const actions = document.createElement("div");
    actions.className = "florist-actions";
    const makeActionBtn = (label, extraClass, onClick) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = extraClass ? `florist-mini-btn ${extraClass}` : "florist-mini-btn";
      b.textContent = label;
      wirePillButton(b, onClick);
      return b;
    };
    actions.appendChild(makeActionBtn("clear all", "", () => {
      const bCtrl = flora.getBouquetController();
      bCtrl.clearCustom();
      syncBouquetUI({ updateSub: true });
    }));
    actions.appendChild(makeActionBtn("surprise mix", "", () => {
      const bCtrl = flora.getBouquetController();
      bCtrl.surpriseCustom();
      syncBouquetUI({ updateSub: true });
    }));
    actions.appendChild(makeActionBtn("done", "florist-mini-btn--done", () => closeBuilderDrawer()));
    head.appendChild(titleWrap);
    head.appendChild(actions);
    builderDrawerEl.appendChild(head);

    const body = document.createElement("div");
    body.className = "florist-body";

    const flowersSec = document.createElement("div");
    const flowersSecLbl = document.createElement("div");
    flowersSecLbl.className = "florist-sec-label";
    flowersSecLbl.textContent = "flowers & proportions";
    flowersSec.appendChild(flowersSecLbl);

    const groups = [
      { key: "lily", label: "lilies" },
      { key: "carnation", label: "carnations" },
      { key: "rose", label: "roses" },
    ];
    for (const grp of groups) {
      const gLbl = document.createElement("div");
      gLbl.className = "florist-group-label";
      gLbl.textContent = grp.label;
      flowersSec.appendChild(gLbl);

      const grid = document.createElement("div");
      grid.className = "florist-grid";
      const items = BOUQUET_CATALOG.filter((it) => it.species === grp.key);
      for (const item of items) {
        const row = document.createElement("div");
        row.className = "florist-row";
        row.dataset.item = item.id;

        const toggleBtn = document.createElement("button");
        toggleBtn.type = "button";
        toggleBtn.className = "florist-toggle";
        const swatch = document.createElement("span");
        swatch.className = "florist-swatch";
        swatch.style.color = item.swatch;
        swatch.style.textShadow = `0 0 8px ${item.accent}`;
        swatch.textContent = item.glyph;
        const lbl = document.createElement("span");
        lbl.textContent = item.label;
        toggleBtn.appendChild(swatch);
        toggleBtn.appendChild(lbl);
        wirePillButton(toggleBtn, () => {
          const bCtrl = flora.getBouquetController();
          const curW = Number(bCtrl.getBouquetState().customRecipe.weights[item.id]) || 0;
          bCtrl.setCustomWeight(item.id, curW > 0 ? 0 : 2);
          syncBouquetUI({ updateSub: true });
        });

        const stepper = document.createElement("div");
        stepper.className = "florist-stepper";
        const minusBtn = document.createElement("button");
        minusBtn.type = "button";
        minusBtn.className = "florist-step-btn";
        minusBtn.textContent = "-";
        minusBtn.setAttribute("aria-label", `Decrease ${item.label}`);
        wirePillButton(minusBtn, () => {
          const bCtrl = flora.getBouquetController();
          const curW = Number(bCtrl.getBouquetState().customRecipe.weights[item.id]) || 0;
          bCtrl.setCustomWeight(item.id, Math.max(0, curW - 1));
          syncBouquetUI({ updateSub: true });
        });
        const countEl = document.createElement("span");
        countEl.className = "florist-count";
        countEl.textContent = "0";
        const plusBtn = document.createElement("button");
        plusBtn.type = "button";
        plusBtn.className = "florist-step-btn";
        plusBtn.textContent = "+";
        plusBtn.setAttribute("aria-label", `Increase ${item.label}`);
        wirePillButton(plusBtn, () => {
          const bCtrl = flora.getBouquetController();
          const curW = Number(bCtrl.getBouquetState().customRecipe.weights[item.id]) || 0;
          bCtrl.setCustomWeight(item.id, Math.min(8, curW + 1));
          syncBouquetUI({ updateSub: true });
        });
        stepper.appendChild(minusBtn);
        stepper.appendChild(countEl);
        stepper.appendChild(plusBtn);

        row.appendChild(toggleBtn);
        row.appendChild(stepper);
        grid.appendChild(row);
        builderRowEls.set(item.id, row);
        builderCountEls.set(item.id, countEl);
      }
      flowersSec.appendChild(grid);
    }
    body.appendChild(flowersSec);

    const bbSec = document.createElement("div");
    const bbLbl = document.createElement("div");
    bbLbl.className = "florist-sec-label";
    bbLbl.textContent = "baby's breath (gypsophila)";
    const bbRow = document.createElement("div");
    bbRow.className = "florist-pill-row";
    for (const bb of BABYS_BREATH_STYLES) {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "florist-chip";
      if (bb.colors.length > 0) {
        const dot = document.createElement("span");
        dot.className = "florist-chip-dot";
        dot.style.background = bb.colors[1] || bb.colors[0];
        chip.appendChild(dot);
      }
      const txt = document.createElement("span");
      txt.textContent = bb.label;
      chip.appendChild(txt);
      wirePillButton(chip, () => {
        const bCtrl = flora.getBouquetController();
        bCtrl.setCustomBabysBreath(bb.id);
        syncBouquetUI({ updateSub: true });
      });
      bbRow.appendChild(chip);
      builderBabysBtns.set(bb.id, chip);
    }
    bbSec.appendChild(bbLbl);
    bbSec.appendChild(bbRow);
    body.appendChild(bbSec);

    const wrapSec = document.createElement("div");
    const wrapLbl = document.createElement("div");
    wrapLbl.className = "florist-sec-label";
    wrapLbl.textContent = "wrap paper & ribbon";
    const wrapRow = document.createElement("div");
    wrapRow.className = "florist-pill-row";
    for (const w of WRAP_STYLES) {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "florist-chip";
      const dot = document.createElement("span");
      dot.className = "florist-chip-dot";
      dot.style.background = `rgb(${w.ribbonMid[0]}, ${w.ribbonMid[1]}, ${w.ribbonMid[2]})`;
      chip.appendChild(dot);
      const txt = document.createElement("span");
      txt.textContent = w.label;
      chip.appendChild(txt);
      wirePillButton(chip, () => {
        const bCtrl = flora.getBouquetController();
        bCtrl.setCustomWrap(w.id);
        syncBouquetUI({ updateSub: true });
      });
      wrapRow.appendChild(chip);
      builderWrapBtns.set(w.id, chip);
    }
    wrapSec.appendChild(wrapLbl);
    wrapSec.appendChild(wrapRow);
    body.appendChild(wrapSec);

    builderDrawerEl.appendChild(body);
  }

  document.addEventListener("pointerdown", (event) => {
    if (!builderDrawerOpen) return;
    const t = event.target;
    if (builderDrawerEl && builderDrawerEl.contains(t)) return;
    if (bouquetDockEl && bouquetDockEl.contains(t)) return;
    closeBuilderDrawer();
  });

  const allValidModes = [...FLOWER_MODES, ...LILY_VARIANTS, ...CARNATION_VARIANTS, ...ROSE_VARIANTS];
  const initialMode =
    modeParam && allValidModes.some((m) => m.id === modeParam)
      ? modeParam
      : FLOWER_MODES[0].id;
  if (flora.setMode) {
    flora.setMode(initialMode);
  }
  setBuilderDrawerOpen(false);
  syncSwitcherUI(flora.getMode ? flora.getMode() : initialMode, { immediate: true });
}

let lastTimestamp = 0;

function animate(timestamp) {
  if (!ctx) {
    return;
  }

  if (lastTimestamp === 0) {
    lastTimestamp = timestamp;
  }

  const elapsedSeconds = Math.max((timestamp - lastTimestamp) / 1000, 0);
  const dt = Math.min(elapsedSeconds, 0.033);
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
  if (shakeCharge > 0 && shakeCharge < 1 && (!stroke || timestamp - stroke.time > 160)) {
    shakeCharge = Math.max(0, shakeCharge - .18 * elapsedSeconds);
  }

  requestAnimationFrame(animate);
}

resizeCanvas();
requestAnimationFrame(animate);
