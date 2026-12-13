(function () {
  "use strict";

  const STORAGE_KEY = "garden_sound_enabled";
  const STYLE_ID = "garden-sound-styles";
  const TOGGLE_ID = "garden-sound-toggle";

  // Slow nocturnal Fmaj7 -> Em7 -> Dm7 -> Cmaj7 progression (Hz)
  const CHORDS = [
    // Fmaj7
    [174.61, 261.63, 329.63, 440.0, 523.25, 659.25, 880.0, 523.25],
    // Em7
    [164.81, 246.94, 293.66, 392.0, 493.88, 587.33, 783.99, 493.88],
    // Dm7
    [146.83, 220.0, 261.63, 349.23, 440.0, 523.25, 698.46, 440.0],
    // Cmaj7
    [130.81, 196.0, 246.94, 329.63, 392.0, 493.88, 659.25, 392.0],
  ];

  const STEP_SEC = 0.56;
  const LOOKAHEAD_MS = 180;
  const SCHEDULE_AHEAD_SEC = 0.45;
  const MASTER_ACTIVE_GAIN = 0.58;

  const AudioCtx = window.AudioContext || window.webkitAudioContext || null;

  function readPref() {
    try {
      return window.localStorage.getItem(STORAGE_KEY) === "true";
    } catch {
      return false;
    }
  }

  function writePref(value) {
    try {
      window.localStorage.setItem(STORAGE_KEY, value ? "true" : "false");
    } catch {
      // Storage may be blocked in strict privacy contexts.
    }
  }

  let enabled = readPref();
  let ctx = null;
  let masterGain = null;
  let warmFilter = null;
  let dryBus = null;
  let wetSend = null;
  let schedulerTimer = 0;
  let nextStepTime = 0;
  let chordIdx = 0;
  let stepIdx = 0;
  let toggleBtn = null;
  let notesScheduled = 0;
  let chimesPlayed = 0;
  let resumeHookAttached = false;

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = `
      .garden-sound-toggle {
        position: fixed;
        z-index: 35;
        top: max(18px, env(safe-area-inset-top));
        right: max(18px, env(safe-area-inset-right));
        display: inline-grid;
        place-items: center;
        min-height: 40px;
        padding: 0 13px;
        border: 1px solid rgba(255, 194, 209, 0.25);
        border-radius: 999px;
        background: rgba(5, 5, 7, 0.72);
        backdrop-filter: blur(10px);
        -webkit-backdrop-filter: blur(10px);
        color: #71717a;
        font-family: "JetBrains Mono", "Fira Code", "Cascadia Code", "SF Mono", Menlo, Consolas, monospace;
        font-size: 11.5px;
        font-weight: 600;
        line-height: 1.2;
        letter-spacing: 0.02em;
        white-space: nowrap;
        cursor: pointer;
        touch-action: manipulation;
        user-select: none;
        -webkit-user-select: none;
        box-shadow: 0 6px 20px rgba(0, 0, 0, 0.48);
        transition: color 0.22s ease, border-color 0.22s ease, box-shadow 0.22s ease, transform 0.14s ease;
      }
      .garden-sound-toggle:is(:hover, :focus-visible) {
        border-color: rgba(255, 194, 209, 0.56);
        outline: none;
      }
      .garden-sound-toggle:not(.is-on):is(:hover, :focus-visible) {
        color: #a1a1aa;
      }
      .garden-sound-toggle:active {
        transform: scale(0.97);
      }
      .garden-sound-toggle.is-on {
        color: #fda4af;
        border-color: rgba(253, 164, 175, 0.48);
        animation: garden-sound-pulse 3.2s ease-in-out infinite;
      }
      @keyframes garden-sound-pulse {
        0%, 100% {
          box-shadow: 0 6px 20px rgba(0, 0, 0, 0.48), 0 0 10px rgba(253, 164, 175, 0.14);
        }
        50% {
          box-shadow: 0 6px 22px rgba(0, 0, 0, 0.52), 0 0 18px rgba(253, 164, 175, 0.30);
        }
      }
      @media (prefers-reduced-motion: reduce) {
        .garden-sound-toggle.is-on {
          animation: none;
        }
      }
    `;
    const target = document.head || document.documentElement;
    target.insertBefore(style, target.firstChild);
  }

  function updateButtonUI() {
    if (!toggleBtn) return;
    toggleBtn.classList.toggle("is-on", enabled);
    toggleBtn.setAttribute("aria-pressed", enabled ? "true" : "false");
    toggleBtn.textContent = enabled ? "[ ♪ sound: on ]" : "[ ♪ sound: off ]";
  }

  function ensureAudioGraph() {
    if (!AudioCtx) return false;
    if (ctx) return true;
    try {
      ctx = new AudioCtx();

      masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(enabled ? MASTER_ACTIVE_GAIN : 0.0001, ctx.currentTime);

      warmFilter = ctx.createBiquadFilter();
      warmFilter.type = "lowpass";
      warmFilter.frequency.setValueAtTime(2800, ctx.currentTime);
      warmFilter.Q.setValueAtTime(0.65, ctx.currentTime);

      dryBus = ctx.createGain();
      dryBus.gain.setValueAtTime(1.0, ctx.currentTime);

      // Soft stereo feedback echo (music-box room air)
      wetSend = ctx.createGain();
      wetSend.gain.setValueAtTime(0.28, ctx.currentTime);

      const delayL = ctx.createDelay(1.2);
      const delayR = ctx.createDelay(1.2);
      delayL.delayTime.setValueAtTime(0.39, ctx.currentTime);
      delayR.delayTime.setValueAtTime(0.56, ctx.currentTime);

      const fbLR = ctx.createGain();
      const fbRL = ctx.createGain();
      fbLR.gain.setValueAtTime(0.26, ctx.currentTime);
      fbRL.gain.setValueAtTime(0.24, ctx.currentTime);

      const wetFilter = ctx.createBiquadFilter();
      wetFilter.type = "lowpass";
      wetFilter.frequency.setValueAtTime(1650, ctx.currentTime);

      const wetOut = ctx.createGain();
      wetOut.gain.setValueAtTime(0.42, ctx.currentTime);

      wetSend.connect(wetFilter);
      wetFilter.connect(delayL);
      delayL.connect(fbLR);
      fbLR.connect(delayR);
      delayR.connect(fbRL);
      fbRL.connect(delayL);

      if (typeof ctx.createStereoPanner === "function") {
        const panL = ctx.createStereoPanner();
        const panR = ctx.createStereoPanner();
        panL.pan.setValueAtTime(-0.42, ctx.currentTime);
        panR.pan.setValueAtTime(0.42, ctx.currentTime);
        delayL.connect(panL);
        delayR.connect(panR);
        panL.connect(wetOut);
        panR.connect(wetOut);
      } else {
        delayL.connect(wetOut);
        delayR.connect(wetOut);
      }

      dryBus.connect(warmFilter);
      wetOut.connect(warmFilter);
      warmFilter.connect(masterGain);
      masterGain.connect(ctx.destination);
      return true;
    } catch {
      ctx = null;
      return false;
    }
  }

  function scheduleTone(freq, time, opts = {}) {
    if (!ctx || !dryBus || !wetSend) return;
    const {
      gain = 0.04,
      attack = 0.018,
      decay = 1.9,
      pan = 0,
      overtoneGain = 0.26,
      overtoneRatio = 2,
      cutoff = 2400,
      wet = true,
      oscType = "sine",
    } = opts;

    try {
      const start = Math.max(time, ctx.currentTime + 0.004);
      const end = start + attack + decay + 0.06;

      const osc = ctx.createOscillator();
      osc.type = oscType;
      osc.frequency.setValueAtTime(freq, start);

      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(cutoff, start);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, start);
      env.gain.linearRampToValueAtTime(gain, start + attack);
      env.gain.exponentialRampToValueAtTime(0.0001, end);

      osc.connect(filter);
      filter.connect(env);

      let outNode = env;
      if (typeof ctx.createStereoPanner === "function" && pan !== 0) {
        const p = ctx.createStereoPanner();
        p.pan.setValueAtTime(Math.max(-0.85, Math.min(0.85, pan)), start);
        env.connect(p);
        outNode = p;
      }

      outNode.connect(dryBus);
      if (wet) outNode.connect(wetSend);

      osc.start(start);
      osc.stop(end + 0.02);

      // Soft music-box / celesta harmonic shimmer
      if (overtoneGain > 0 && freq * overtoneRatio < 5200) {
        const hiOsc = ctx.createOscillator();
        const hiEnv = ctx.createGain();
        const hiEnd = start + Math.max(0.28, decay * 0.45);
        hiOsc.type = "sine";
        hiOsc.frequency.setValueAtTime(freq * overtoneRatio, start);
        hiEnv.gain.setValueAtTime(0.0001, start);
        hiEnv.gain.linearRampToValueAtTime(gain * overtoneGain, start + Math.min(0.01, attack));
        hiEnv.gain.exponentialRampToValueAtTime(0.0001, hiEnd);
        hiOsc.connect(hiEnv);
        hiEnv.connect(outNode === env ? dryBus : outNode);
        hiOsc.start(start);
        hiOsc.stop(hiEnd + 0.02);
      }

      notesScheduled++;
    } catch {
      // Ignore individual scheduling errors on suspended/closed contexts.
    }
  }

  function scheduleArpeggioStep(stepTime) {
    const chord = CHORDS[chordIdx];
    const freq = chord[stepIdx];
    const isBass = stepIdx === 0;
    const isTop = stepIdx >= 4;
    const pan = ((stepIdx % 4) - 1.5) * 0.16;

    if (isBass) {
      // Felt-piano root anchor
      scheduleTone(freq, stepTime, {
        gain: 0.052,
        attack: 0.042,
        decay: 2.8,
        pan: -0.08,
        oscType: "triangle",
        cutoff: 720,
        overtoneGain: 0.18,
        overtoneRatio: 2,
      });
    } else {
      // Delicate celesta / music-box note
      scheduleTone(freq, stepTime, {
        gain: isTop ? 0.036 : 0.045,
        attack: isTop ? 0.008 : 0.016,
        decay: isTop ? 1.75 : 2.1,
        pan,
        cutoff: isTop ? 3400 : 2100,
        overtoneGain: isTop ? 0.34 : 0.22,
        overtoneRatio: 2,
      });
    }

    // Occasional soft high-octave celesta sparkle on upper beats
    if (stepIdx === 2 || stepIdx === 5) {
      scheduleTone(freq * 2, stepTime + 0.025, {
        gain: 0.021,
        attack: 0.006,
        decay: 1.35,
        pan: -pan * 1.15,
        cutoff: 4200,
        overtoneGain: 0.16,
        overtoneRatio: 2,
      });
    }

    stepIdx++;
    if (stepIdx >= chord.length) {
      stepIdx = 0;
      chordIdx = (chordIdx + 1) % CHORDS.length;
    }
  }

  function schedulerTick() {
    if (!enabled || !ctx || ctx.state !== "running") return;
    if (nextStepTime < ctx.currentTime + 0.02) {
      nextStepTime = ctx.currentTime + 0.04;
    }
    while (nextStepTime < ctx.currentTime + SCHEDULE_AHEAD_SEC) {
      scheduleArpeggioStep(nextStepTime);
      // Slight gentle rubato variation
      const swing = stepIdx % 2 === 1 ? 0.014 : -0.014;
      nextStepTime += STEP_SEC + swing;
    }
  }

  function startScheduler() {
    if (!ctx) return;
    if (nextStepTime < ctx.currentTime + 0.02) {
      nextStepTime = ctx.currentTime + 0.05;
    }
    schedulerTick();
    if (!schedulerTimer) {
      schedulerTimer = window.setInterval(schedulerTick, LOOKAHEAD_MS);
    }
  }

  function stopScheduler() {
    if (schedulerTimer) {
      window.clearInterval(schedulerTimer);
      schedulerTimer = 0;
    }
  }

  function fadeMaster(active) {
    if (!ctx || !masterGain) return;
    const now = ctx.currentTime;
    try {
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.setValueAtTime(Math.max(0.0001, masterGain.gain.value), now);
      masterGain.gain.linearRampToValueAtTime(active ? MASTER_ACTIVE_GAIN : 0.0001, now + (active ? 0.35 : 0.25));
    } catch {
      // Ignore gain scheduling errors.
    }
  }

  function activateAudio() {
    if (!enabled) return Promise.resolve(false);
    if (!ensureAudioGraph() || !ctx) return Promise.resolve(false);
    fadeMaster(true);
    if (ctx.state === "running") {
      startScheduler();
      return Promise.resolve(true);
    }
    return ctx
      .resume()
      .then(() => {
        if (enabled && ctx && ctx.state === "running") {
          fadeMaster(true);
          startScheduler();
          return true;
        }
        return false;
      })
      .catch(() => false);
  }

  function attachGestureResume() {
    if (resumeHookAttached) return;
    resumeHookAttached = true;
    const onGesture = (event) => {
      if (!enabled) return;
      if (event.target?.closest?.(`#${TOGGLE_ID}`)) return;
      activateAudio();
    };
    window.addEventListener("pointerdown", onGesture, { capture: true, passive: true });
    window.addEventListener("touchstart", onGesture, { capture: true, passive: true });
    window.addEventListener("keydown", onGesture, { capture: true, passive: true });
  }

  function setEnabled(next) {
    enabled = Boolean(next);
    writePref(enabled);
    updateButtonUI();
    if (enabled) {
      return activateAudio();
    }
    stopScheduler();
    fadeMaster(false);
    if (ctx && ctx.state === "running") {
      window.setTimeout(() => {
        if (!enabled && ctx && ctx.state === "running") {
          ctx.suspend().catch(() => {});
        }
      }, 280);
    }
    return Promise.resolve(false);
  }

  function toggle() {
    return setEnabled(!enabled);
  }

  function playChimeNotes(notes) {
    if (!enabled) return;
    if (!ensureAudioGraph() || !ctx) return;
    const trigger = () => {
      if (!enabled || !ctx || ctx.state !== "running") return;
      const base = ctx.currentTime + 0.015;
      for (const n of notes) {
        scheduleTone(n.freq, base + (n.offset || 0), {
          gain: Math.min(0.08, n.gain ?? 0.055),
          attack: 0.007,
          decay: n.decay ?? 1.45,
          pan: n.pan ?? 0,
          cutoff: 3800,
          overtoneGain: 0.3,
          overtoneRatio: 2,
          wet: true,
        });
      }
      chimesPlayed++;
    };
    if (ctx.state === "running") {
      trigger();
    } else {
      ctx.resume().then(trigger).catch(() => {});
    }
  }

  function playUnlockChime() {
    // Soft rising Fmaj7 crystalline triad
    playChimeNotes([
      { freq: 698.46, offset: 0.0, gain: 0.052, decay: 1.35, pan: -0.18 },
      { freq: 880.0, offset: 0.085, gain: 0.056, decay: 1.5, pan: 0.0 },
      { freq: 1046.5, offset: 0.17, gain: 0.062, decay: 1.8, pan: 0.18 },
      { freq: 1318.51, offset: 0.26, gain: 0.048, decay: 2.0, pan: 0.06 },
    ]);
  }

  function playClueDropChime() {
    // Delicate shimmering petal triad
    playChimeNotes([
      { freq: 783.99, offset: 0.0, gain: 0.048, decay: 1.4, pan: -0.14 },
      { freq: 987.77, offset: 0.09, gain: 0.052, decay: 1.55, pan: 0.14 },
      { freq: 1318.51, offset: 0.19, gain: 0.055, decay: 1.85, pan: 0.0 },
    ]);
  }

  function playFlipChime() {
    // Single soft Polaroid paper-flip bell note
    playChimeNotes([
      { freq: 1046.5, offset: 0.0, gain: 0.046, decay: 1.25, pan: 0.08 },
    ]);
  }

  function playUnwrapChime() {
    // Single warm sparkling bell note on ribbon untie
    playChimeNotes([
      { freq: 1174.66, offset: 0.0, gain: 0.054, decay: 1.45, pan: -0.06 },
    ]);
  }

  function mountToggle() {
    injectStyles();
    if (!document.body) return;
    if (document.getElementById(TOGGLE_ID)) {
      toggleBtn = document.getElementById(TOGGLE_ID);
      updateButtonUI();
      return;
    }

    toggleBtn = document.createElement("button");
    toggleBtn.type = "button";
    toggleBtn.id = TOGGLE_ID;
    toggleBtn.className = "garden-sound-toggle";
    toggleBtn.setAttribute("aria-label", "Toggle ambient music-box sound");

    const stopCanvasLeak = (e) => {
      e.stopPropagation();
    };
    for (const ev of ["pointerdown", "pointermove", "touchstart", "wheel"]) {
      toggleBtn.addEventListener(ev, stopCanvasLeak, { passive: true });
    }
    toggleBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleBtn.blur();
      toggle();
    });

    document.body.appendChild(toggleBtn);
    updateButtonUI();

    if (enabled) {
      activateAudio();
    }
  }

  window.GardenSound = {
    isEnabled: () => enabled,
    isPlaying: () => Boolean(enabled && ctx && ctx.state === "running"),
    setEnabled,
    toggle,
    playUnlockChime,
    playClueDropChime,
    playFlipChime,
    playUnwrapChime,
    getState: () => ({
      enabled,
      audioState: ctx ? ctx.state : "uninitialized",
      notesScheduled,
      chimesPlayed,
    }),
  };

  attachGestureResume();

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountToggle, { once: true });
  } else {
    mountToggle();
  }

  window.addEventListener("pagehide", () => {
    stopScheduler();
    if (ctx && ctx.state === "running") {
      fadeMaster(false);
    }
  });

  window.addEventListener("pageshow", (event) => {
    enabled = readPref();
    updateButtonUI();
    if (event.persisted && enabled) {
      activateAudio();
    }
  });
})();
