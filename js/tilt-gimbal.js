// Shared Low-Pass Filtered Gyroscope Tracker & 3D Spring-Damper Gimbal Physics
// The heart asks once per tab. Each room calibrates its own sensor readings.

const TILT_GRANTED_KEY = "garden_tilt_granted";
let homeTracker;

function hasTiltGrant() {
  try {
    return window.sessionStorage.getItem(TILT_GRANTED_KEY) === "true";
  } catch {
    return false;
  }
}

export function initGlobalTiltPrompt() {
  if (typeof window.DeviceOrientationEvent?.requestPermission !== "function") return;
  homeTracker ??= createGyroTracker();
  homeTracker.start();
}

if (typeof window !== "undefined") window.initGlobalTiltPrompt = initGlobalTiltPrompt;

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

/** Use the first reliable reading as the resting pose, in either room. */
export function createGyroTracker(options = {}) {
  const {
    maxTiltX = 20,
    maxTiltY = 22,
    gainX = 0.8,
    gainY = 0.9,
    smoothingHz = 10.5, // ~0.16 per frame at 60 Hz
    onStateChange = null,
  } = options;

  const browser = typeof window !== "undefined";
  const orientation = browser && window.DeviceOrientationEvent;
  const motion = browser && window.DeviceMotionEvent;
  const supported = browser && Boolean(orientation || motion || "ondeviceorientation" in window || "ondevicemotion" in window);
  const needsPermission = typeof orientation?.requestPermission === "function";
  const state = {
    supported,
    needsPermission,
    enabled: false,
    calibrated: false,
    baseBeta: 0,
    baseGamma: 0,
    rawTiltX: 0,
    rawTiltY: 0,
    tiltX: 0,
    tiltY: 0,
  };

  let source = null;
  let screenAngle = 0;
  let enableButton = null;
  let pendingPermission = null;
  let destroyed = false;

  function sample(beta, gamma, sensor) {
    const rawAngle = window.screen?.orientation?.angle ?? window.orientation ?? 0;
    const angle = ((Number(rawAngle) % 360) + 360) % 360;
    // A new sensor or a quarter-turn changes the axes of the neutral pose.
    if (!state.calibrated || source !== sensor || screenAngle !== angle) {
      source = sensor;
      screenAngle = angle;
      state.baseBeta = beta;
      state.baseGamma = gamma;
      state.calibrated = true;
    }

    const pitch = (beta - state.baseBeta + 540) % 360 - 180;
    let roll = gamma - state.baseGamma;
    if (roll > 90) roll -= 180;
    if (roll < -90) roll += 180;

    // Project device Euler deltas onto screen coordinates across portrait (0/180) and landscape (90/270).
    // Positive screenPitch = top lifted toward viewer (dip top down gives negative screenPitch -> +rawTiltX).
    // Positive screenRoll = right edge dipped down toward ground -> +rawTiltY (dips right edge -Z / swings downhill right).
    const radians = (angle * Math.PI) / 180;
    const cos = Math.cos(radians);
    const sin = Math.sin(radians);
    const screenPitch = pitch * cos - roll * sin;
    const screenRoll = roll * cos + pitch * sin;
    state.rawTiltX = clamp(-screenPitch * gainX, -maxTiltX, maxTiltX);
    state.rawTiltY = clamp(screenRoll * gainY, -maxTiltY, maxTiltY);
  }

  function onDeviceOrientation({ beta, gamma }) {
    if (!state.enabled || !Number.isFinite(beta) || !Number.isFinite(gamma)) return;
    // Gravity is only a standby source. Never mix its baseline with Euler angles.
    if (source !== "orientation") window.removeEventListener("devicemotion", onDeviceMotion, true);
    sample(beta, gamma, "orientation");
  }

  function onDeviceMotion({ accelerationIncludingGravity: gravity }) {
    if (!state.enabled || source === "orientation" ||
        !Number.isFinite(gravity?.x) || !Number.isFinite(gravity?.y)) return;
    const pitch = Math.asin(clamp(gravity.y / 9.81, -1, 1)) * 180 / Math.PI;
    const roll = Math.asin(clamp(-gravity.x / 9.81, -1, 1)) * 180 / Math.PI;
    sample(pitch, roll, "gravity");
  }

  function placeButton() {
    if (!enableButton) return;
    const heart = document.querySelector(".heart-return")?.getBoundingClientRect();
    const sound = document.querySelector(".garden-sound-toggle")?.getBoundingClientRect();
    const center = window.innerWidth / 2;
    const half = enableButton.offsetWidth / 2;
    const left = (heart?.right ?? 0) + half + 5;
    const right = (sound?.left ?? window.innerWidth) - half - 5;
    // The longer sound label can crowd the center on small phones.
    const fits = left <= right;
    const x = fits ? clamp(center, left, right) : (heart?.left ?? 10) + half;
    enableButton.style.marginLeft = `${x - center}px`;
    enableButton.style.top = fits
      ? "max(18px, env(safe-area-inset-top))"
      : "calc(max(18px, env(safe-area-inset-top)) + 48px)";
  }

  function removePermissionUI() {
    if (!enableButton) return;
    enableButton.removeEventListener("click", onGesture);
    window.removeEventListener("pageshow", start);
    window.removeEventListener("resize", placeButton);
    document.removeEventListener("DOMContentLoaded", placeButton);
    enableButton.remove();
    enableButton = null;
  }

  function attachSensors() {
    if (destroyed || state.enabled) return;
    removePermissionUI();
    state.enabled = true;
    window.addEventListener("deviceorientation", onDeviceOrientation, true);
    window.addEventListener("devicemotion", onDeviceMotion, true);
    onStateChange?.(true);
  }

  async function askPermission() {
    try {
      const result = await orientation.requestPermission();
      if (result === "granted") {
        try {
          window.sessionStorage.setItem(TILT_GRANTED_KEY, "true");
        } catch {
          // Storage can be blocked. The current page can still use its grant.
        }
        attachSensors();
        return state.enabled;
      }
    } catch {
      // A rejected gesture can be retried on the next tap.
    }
    if (!destroyed) onStateChange?.(false);
    return false;
  }

  function onGesture() {
    // Call the native API synchronously in the gesture, before any await.
    if (pendingPermission || destroyed || state.enabled) return;
    pendingPermission = askPermission().finally(() => { pendingPermission = null; });
  }

  function start() {
    if (!supported || destroyed || state.enabled) return;
    if (!needsPermission || hasTiltGrant()) {
      attachSensors();
      return;
    }
    if (enableButton) return;

    enableButton = document.createElement("button");
    enableButton.type = "button";
    enableButton.id = "enable-tilt";
    enableButton.textContent = "[ enable tilt ]";
    enableButton.style.cssText = `
      position: fixed; z-index: 60; top: 18px; left: 50%; transform: translateX(-50%);
      min-height: 34px; padding: 0 6px; border: 1px solid rgba(255,194,209,.25);
      border-radius: 999px; background: rgba(5,5,7,.78); color: #ffe3ec;
      backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px);
      font: 600 11px/1.2 Consolas, Menlo, monospace; white-space: nowrap;
      box-shadow: 0 6px 20px rgba(0,0,0,.48); cursor: pointer; touch-action: manipulation;
    `;
    document.body.appendChild(enableButton);
    placeButton();
    // The sound control mounts at DOMContentLoaded, after the room's module runs.
    document.addEventListener("DOMContentLoaded", placeButton, { once: true });
    window.addEventListener("resize", placeButton);
    // A restored page may have been cached before another room got permission.
    window.addEventListener("pageshow", start);
    enableButton.addEventListener("click", onGesture);
  }

  async function requestEnable() {
    start();
    return pendingPermission ?? state.enabled;
  }

  function step(dt) {
    if (!state.enabled || !state.calibrated) return;
    const alpha = 1 - Math.exp(-smoothingHz * dt);
    state.tiltX += (state.rawTiltX - state.tiltX) * alpha;
    state.tiltY += (state.rawTiltY - state.tiltY) * alpha;
  }

  function resetCalibration() {
    state.calibrated = false;
    state.rawTiltX = state.tiltX = 0;
    state.rawTiltY = state.tiltY = 0;
  }

  function destroy() {
    destroyed = true;
    removePermissionUI();
    if (!state.enabled) return;
    window.removeEventListener("deviceorientation", onDeviceOrientation, true);
    window.removeEventListener("devicemotion", onDeviceMotion, true);
    state.enabled = false;
    resetCalibration();
  }

  return {
    start,
    requestEnable,
    step,
    resetCalibration,
    destroy,
    getState: () => state,
  };
}

/**
 * Decoupled rAF Spring-Damper 3D Gimbal Controller with pointer release inertia.
 */
export function createSpringGimbal(options = {}) {
  const {
    maxTiltX = 24,
    maxTiltY = 24,
    dragStiffness = 195,
    dragDamping = 19,
    restStiffness = 120,
    restDamping = 14.5,
  } = options;

  return {
    curX: 0,
    curY: 0,
    velX: 0,
    velY: 0,
    targetX: 0,
    targetY: 0,
    scale: 1,
    targetScale: 1,

    injectVelocity(vx, vy) {
      this.velX = clamp(this.velX + vx, -140, 140);
      this.velY = clamp(this.velY + vy, -140, 140);
    },

    reset(dampingFactor = 0.2) {
      this.targetX = 0;
      this.targetY = 0;
      this.curX *= dampingFactor;
      this.curY *= dampingFactor;
      this.velX *= dampingFactor;
      this.velY *= dampingFactor;
      this.targetScale = 1;
    },

    step(dt, goalX, goalY, isDragging = false) {
      const k = isDragging ? dragStiffness : restStiffness;
      const d = isDragging ? dragDamping : restDamping;
      const ax = k * (goalX - this.curX) - d * this.velX;
      const ay = k * (goalY - this.curY) - d * this.velY;

      this.velX += ax * dt;
      this.velY += ay * dt;
      this.curX = clamp(this.curX + this.velX * dt, -(maxTiltX + 6), maxTiltX + 6);
      this.curY = clamp(this.curY + this.velY * dt, -(maxTiltY + 6), maxTiltY + 6);
      this.scale += (this.targetScale - this.scale) * Math.min(1, dt * 12);
    },
  };
}
