// Shared Low-Pass Filtered Gyroscope Tracker & 3D Spring-Damper Gimbal Physics
// Used cleanly by Polaroid collectibles (polaroids.html) and Vintage Envelopes (letters.html).

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

/**
 * Starts DeviceOrientationEvent listening immediately on browsers without permission gates,
 * and silently requests permission on the first user gesture on iOS Safari.
 */
export function createGyroTracker(options = {}) {
  const {
    maxTiltX = 18,
    maxTiltY = 18,
    gainX = 0.4,
    gainY = 0.45,
    smoothingHz = 9.0,
    onStateChange = null,
  } = options;

  const supported = typeof window !== "undefined" && "DeviceOrientationEvent" in window;
  const needsPermission =
    typeof DeviceOrientationEvent !== "undefined" &&
    typeof DeviceOrientationEvent.requestPermission === "function";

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

  let orientationAttached = false;
  let gestureListenersAttached = false;
  let destroyed = false;

  function onDeviceOrientation(e) {
    if (!state.enabled || destroyed) return;
    if (typeof e.beta !== "number" || typeof e.gamma !== "number") return;

    if (!state.calibrated) {
      state.baseBeta = e.beta;
      state.baseGamma = e.gamma;
      state.calibrated = true;
    }

    const dBeta = e.beta - state.baseBeta;
    let dGamma = e.gamma - state.baseGamma;
    if (dGamma > 90) dGamma -= 180;
    if (dGamma < -90) dGamma += 180;

    state.rawTiltY = clamp(dGamma * gainY, -maxTiltY, maxTiltY);
    state.rawTiltX = clamp(-dBeta * gainX, -maxTiltX, maxTiltX);
  }

  function attachOrientation() {
    if (orientationAttached || destroyed) return;
    orientationAttached = true;
    state.enabled = true;
    state.calibrated = false;
    window.addEventListener("deviceorientation", onDeviceOrientation, true);
    onStateChange?.(true);
  }

  function detachGestureListeners() {
    if (!gestureListenersAttached) return;
    gestureListenersAttached = false;
    window.removeEventListener("pointerdown", onFirstGesture, true);
    window.removeEventListener("touchstart", onFirstGesture, true);
  }

  async function requestEnable() {
    if (!supported || destroyed) return false;
    if (needsPermission) {
      try {
        const res = await DeviceOrientationEvent.requestPermission();
        if (res !== "granted") {
          state.enabled = false;
          onStateChange?.(false);
          return false;
        }
      } catch {
        state.enabled = false;
        onStateChange?.(false);
        return false;
      }
    }
    attachOrientation();
    return true;
  }

  function onFirstGesture() {
    detachGestureListeners();
    requestEnable();
  }

  function start() {
    if (!supported || destroyed) return;
    if (!needsPermission) {
      attachOrientation();
    } else if (!gestureListenersAttached && !state.enabled) {
      gestureListenersAttached = true;
      window.addEventListener("pointerdown", onFirstGesture, { capture: true, passive: true });
      window.addEventListener("touchstart", onFirstGesture, { capture: true, passive: true });
    }
  }

  function step(dt) {
    if (!state.enabled || !state.calibrated) return;
    const alpha = 1 - Math.exp(-smoothingHz * dt);
    state.tiltX += (state.rawTiltX - state.tiltX) * alpha;
    state.tiltY += (state.rawTiltY - state.tiltY) * alpha;
  }

  function resetCalibration() {
    state.calibrated = false;
    state.rawTiltX = 0;
    state.rawTiltY = 0;
  }

  function destroy() {
    destroyed = true;
    state.enabled = false;
    detachGestureListeners();
    if (orientationAttached) {
      window.removeEventListener("deviceorientation", onDeviceOrientation, true);
      orientationAttached = false;
    }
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
