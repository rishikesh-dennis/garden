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
  const MAX_BRUSH_VOICES = 4;
  const MIN_BRUSH_INTERVAL_MS = 48;
  const BRUSH_MASTER_LPF_HZ = 6200;
  const MAX_FOLEY_VOICES = 6;
  const FOLEY_MASTER_LPF_HZ = 8400;
  const STARDUST_SPARKLE_FREQS = [2637.02, 3135.96, 3520.0];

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
  let brushBus = null;
  let brushMasterFilter = null;
  let foleyBus = null;
  let foleyMasterFilter = null;
  let pinkNoiseBuffer = null;
  const activeBrushEnds = [];
  const activeFoleyEnds = [];
  const foleyCooldowns = Object.create(null);
  const foleyCounts = {
    locketTick: 0,
    chamberUnlock: 0,
    cardSlide: 0,
    cardFlip: 0,
    waxUnseal: 0,
    paperFold: 0,
    silverClink: 0,
    crystalShimmer: 0,
    giftUnwrap: 0,
    stardustSparkle: 0,
    portraitTick: 0,
  };
  let foleySoundsPlayed = 0;
  let lastBrushTriggerMs = -1e9;
  let brushGrainsPlayed = 0;
  let schedulerTimer = 0;
  let nextStepTime = 0;
  let chordIdx = 0;
  let stepIdx = 0;
  let toggleBtn = null;
  let notesScheduled = 0;
  let chimesPlayed = 0;
  let resumeHookAttached = false;

  function buildPinkNoiseBuffer(audioCtx) {
    // 1.5s Paul Kellet refined pink-noise buffer generated once per AudioContext
    const length = Math.max(1, Math.round(audioCtx.sampleRate * 1.5));
    const buffer = audioCtx.createBuffer(1, length, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;
    let maxAbs = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      const pink = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
      b6 = white * 0.115926;
      data[i] = pink;
      const absSample = pink < 0 ? -pink : pink;
      if (absSample > maxAbs) maxAbs = absSample;
    }
    const normScale = maxAbs > 0 ? 0.88 / maxAbs : 0.25;
    for (let i = 0; i < length; i++) {
      data[i] *= normScale;
    }
    return buffer;
  }

  function pruneActiveVoices(endsList, now) {
    for (let i = endsList.length - 1; i >= 0; i--) {
      if (endsList[i] <= now) {
        endsList.splice(i, 1);
      }
    }
    return endsList.length;
  }

  function pruneActiveBrushVoices(now) {
    return pruneActiveVoices(activeBrushEnds, now);
  }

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

      brushBus = ctx.createGain();
      brushBus.gain.setValueAtTime(1.0, ctx.currentTime);
      brushMasterFilter = ctx.createBiquadFilter();
      brushMasterFilter.type = "lowpass";
      brushMasterFilter.frequency.setValueAtTime(BRUSH_MASTER_LPF_HZ, ctx.currentTime);
      brushMasterFilter.Q.setValueAtTime(0.65, ctx.currentTime);
      brushBus.connect(brushMasterFilter);
      brushMasterFilter.connect(masterGain);

      foleyBus = ctx.createGain();
      foleyBus.gain.setValueAtTime(1.0, ctx.currentTime);
      foleyMasterFilter = ctx.createBiquadFilter();
      foleyMasterFilter.type = "lowpass";
      foleyMasterFilter.frequency.setValueAtTime(FOLEY_MASTER_LPF_HZ, ctx.currentTime);
      foleyMasterFilter.Q.setValueAtTime(0.65, ctx.currentTime);
      foleyBus.connect(foleyMasterFilter);
      foleyMasterFilter.connect(masterGain);

      pinkNoiseBuffer = buildPinkNoiseBuffer(ctx);

      masterGain.connect(ctx.destination);
      return true;
    } catch {
      ctx = null;
      pinkNoiseBuffer = null;
      brushBus = null;
      brushMasterFilter = null;
      foleyBus = null;
      foleyMasterFilter = null;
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

  function unlockFromGesture() {
    if (!enabled) return Promise.resolve(false);
    if (!ensureAudioGraph() || !ctx) return Promise.resolve(false);
    // Silent 1-sample unlock prime for iOS Safari / WebKit when resuming on first brush touch
    if (ctx.state !== "running") {
      try {
        const silentBuf = ctx.createBuffer(1, 1, ctx.sampleRate);
        const silentSrc = ctx.createBufferSource();
        const silentGain = ctx.createGain();
        silentGain.gain.setValueAtTime(0.0001, ctx.currentTime);
        silentSrc.buffer = silentBuf;
        silentSrc.connect(silentGain);
        silentGain.connect(ctx.destination);
        silentSrc.start(ctx.currentTime);
        silentSrc.stop(ctx.currentTime + 0.002);
      } catch {
        // Ignore if context forbids source creation prior to resume.
      }
    }
    return activateAudio();
  }

  function attachGestureResume() {
    if (resumeHookAttached) return;
    resumeHookAttached = true;
    const onGesture = (event) => {
      if (!enabled) return;
      if (event.target?.closest?.(`#${TOGGLE_ID}`)) return;
      unlockFromGesture();
    };
    window.addEventListener("pointerdown", onGesture, { capture: true, passive: true });
    window.addEventListener("touchstart", onGesture, { capture: true, passive: true });
    window.addEventListener("touchend", onGesture, { capture: true, passive: true });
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

  function scheduleBrushGrain(opts = {}) {
    if (!enabled || !ctx || ctx.state !== "running" || !brushBus) return false;
    if (!pinkNoiseBuffer) {
      pinkNoiseBuffer = buildPinkNoiseBuffer(ctx);
    }
    const {
      intensity = 0.5,
      density = 0.5,
      foliageRatio = 0.35,
      pan = 0,
      offsetSec = 0,
      releaseScale = 1.0,
    } = opts;

    const start = ctx.currentTime + 0.004 + Math.max(0, offsetSec);
    pruneActiveBrushVoices(ctx.currentTime);
    let overlappingAtStart = 0;
    for (let i = 0; i < activeBrushEnds.length; i++) {
      if (activeBrushEnds[i] > start) overlappingAtStart++;
    }
    if (overlappingAtStart >= MAX_BRUSH_VOICES) return false;

    const safeI = Math.max(0, Math.min(1, Number(intensity) || 0));
    const safeD = Math.max(0, Math.min(1, Number(density) || 0));
    const safeFoliage = Math.max(0, Math.min(1, Number.isFinite(foliageRatio) ? foliageRatio : 0.35));

    const blend = Math.max(0, Math.min(1, safeI * 0.65 + safeD * 0.35));
    const peakGain = 0.035 + blend * (0.095 - 0.035);
    const attackSec = 0.016;
    const releaseBase = 0.065 + 0.070 * Math.max(0, Math.min(1, safeD * 0.45 + safeI * 0.25 + Math.random() * 0.30));
    const releaseSec = Math.max(0.065, Math.min(0.135, releaseBase * releaseScale));
    const totalDur = attackSec + releaseSec;
    const end = start + totalDur;

    try {
      const src = ctx.createBufferSource();
      src.buffer = pinkNoiseBuffer;
      src.playbackRate.setValueAtTime(0.94 + Math.random() * 0.14, start);

      // Warm foliage / stem layer (~1,150 Hz ±18%, Q 1.6)
      const foliageBP = ctx.createBiquadFilter();
      foliageBP.type = "bandpass";
      foliageBP.frequency.setValueAtTime(1150 * (0.82 + Math.random() * 0.36), start);
      foliageBP.Q.setValueAtTime(1.6, start);
      const foliageGain = ctx.createGain();
      foliageGain.gain.setValueAtTime(0.68 + safeFoliage * 0.34 + safeD * 0.12, start);

      // Delicate silk petal whisper layer (~3,600 Hz ±20%, Q 2.1)
      const petalBP = ctx.createBiquadFilter();
      petalBP.type = "bandpass";
      petalBP.frequency.setValueAtTime(3600 * (0.80 + Math.random() * 0.40), start);
      petalBP.Q.setValueAtTime(2.1, start);
      const petalGain = ctx.createGain();
      petalGain.gain.setValueAtTime(0.88 - safeFoliage * 0.22 + safeI * 0.18, start);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, start);
      env.gain.linearRampToValueAtTime(peakGain, start + attackSec);
      env.gain.exponentialRampToValueAtTime(0.0001, end);

      src.connect(foliageBP);
      foliageBP.connect(foliageGain);
      foliageGain.connect(env);

      src.connect(petalBP);
      petalBP.connect(petalGain);
      petalGain.connect(env);

      let panNode = null;
      if (typeof ctx.createStereoPanner === "function" && pan !== 0) {
        panNode = ctx.createStereoPanner();
        panNode.pan.setValueAtTime(Math.max(-0.75, Math.min(0.75, pan)), start);
        env.connect(panNode);
        panNode.connect(brushBus);
      } else {
        env.connect(brushBus);
      }

      const maxOffset = Math.max(0.01, pinkNoiseBuffer.duration - totalDur - 0.05);
      const offset = Math.random() * maxOffset;
      src.start(start, offset, totalDur + 0.04);
      src.stop(end + 0.025);

      activeBrushEnds.push(end + 0.02);
      brushGrainsPlayed++;

      src.onended = () => {
        try {
          src.disconnect();
          foliageBP.disconnect();
          foliageGain.disconnect();
          petalBP.disconnect();
          petalGain.disconnect();
          env.disconnect();
          if (panNode) panNode.disconnect();
        } catch {
          // Ignore teardown errors if context closed.
        }
      };
      return true;
    } catch {
      return false;
    }
  }

  function playPetalBrush(options = {}) {
    if (!enabled) return false;
    if (!ensureAudioGraph() || !ctx || ctx.state !== "running") return false;
    const nowMs = performance.now();
    if (nowMs - lastBrushTriggerMs < MIN_BRUSH_INTERVAL_MS) return false;
    const played = scheduleBrushGrain(options);
    if (played) {
      lastBrushTriggerMs = nowMs;
    }
    return played;
  }

  function playPetalFlutter() {
    if (!enabled) return;
    if (!ensureAudioGraph() || !ctx) return;
    const trigger = () => {
      if (!enabled || !ctx || ctx.state !== "running") return;
      scheduleBrushGrain({
        intensity: 0.78,
        density: 0.86,
        foliageRatio: 0.62,
        pan: -0.14,
        offsetSec: 0,
        releaseScale: 1.08,
      });
      scheduleBrushGrain({
        intensity: 0.62,
        density: 0.78,
        foliageRatio: 0.42,
        pan: 0.16,
        offsetSec: 0.068,
        releaseScale: 1.04,
      });
      const base = ctx.currentTime + 0.018;
      const notes = [
        { freq: 783.99, offset: 0.015, gain: 0.036, decay: 1.45, pan: -0.14 },
        { freq: 987.77, offset: 0.105, gain: 0.040, decay: 1.60, pan: 0.14 },
        { freq: 1318.51, offset: 0.205, gain: 0.042, decay: 1.90, pan: 0.0 },
      ];
      for (const n of notes) {
        scheduleTone(n.freq, base + (n.offset || 0), {
          gain: Math.min(0.08, n.gain ?? 0.042),
          attack: 0.008,
          decay: n.decay ?? 1.5,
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

  function playUnwrapChime() {
    // Single warm sparkling bell note on ribbon untie
    playChimeNotes([
      { freq: 1174.66, offset: 0.0, gain: 0.054, decay: 1.45, pan: -0.06 },
    ]);
  }

  function scheduleFoleyNoise(start, opts) {
    if (!ctx || !foleyBus) return;
    if (!pinkNoiseBuffer) pinkNoiseBuffer = buildPinkNoiseBuffer(ctx);
    const {
      filterType = "bandpass",
      freqStart = 1200,
      freqEnd = 0,
      q = 1.6,
      attack = 0.006,
      duration = 0.05,
      gain = 0.04,
      pan = 0,
      playbackRate = 1.0,
    } = opts;
    const end = start + Math.max(0.014, duration);
    const safePeak = Math.min(0.075, Math.max(0.002, gain));
    const src = ctx.createBufferSource();
    src.buffer = pinkNoiseBuffer;
    src.playbackRate.setValueAtTime(playbackRate, start);

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(freqStart, start);
    if (freqEnd > 0 && freqEnd !== freqStart) {
      filter.frequency.exponentialRampToValueAtTime(freqEnd, end);
    }
    filter.Q.setValueAtTime(q, start);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, start);
    env.gain.linearRampToValueAtTime(safePeak, start + Math.min(attack, duration * 0.4));
    env.gain.exponentialRampToValueAtTime(0.0001, end);

    src.connect(filter);
    filter.connect(env);
    let panNode = null;
    if (typeof ctx.createStereoPanner === "function" && pan !== 0) {
      panNode = ctx.createStereoPanner();
      panNode.pan.setValueAtTime(Math.max(-0.75, Math.min(0.75, pan)), start);
      env.connect(panNode);
      panNode.connect(foleyBus);
    } else {
      env.connect(foleyBus);
    }

    const maxOffset = Math.max(0.01, pinkNoiseBuffer.duration - duration - 0.04);
    const offset = Math.random() * maxOffset;
    src.start(start, offset, duration + 0.03);
    src.stop(end + 0.02);
    activeFoleyEnds.push(end + 0.015);
    src.onended = () => {
      try {
        src.disconnect();
        filter.disconnect();
        env.disconnect();
        if (panNode) panNode.disconnect();
      } catch {
        // Ignore teardown errors if context closed.
      }
    };
  }

  function scheduleFoleyTone(start, opts) {
    if (!ctx || !foleyBus) return;
    const {
      oscType = "sine",
      freqStart = 1200,
      freqEnd = 0,
      attack = 0.002,
      duration = 0.05,
      gain = 0.035,
      pan = 0,
      wetMix = 0,
    } = opts;
    const end = start + Math.max(0.012, duration);
    const safePeak = Math.min(0.075, Math.max(0.001, gain));
    const osc = ctx.createOscillator();
    osc.type = oscType;
    osc.frequency.setValueAtTime(freqStart, start);
    if (freqEnd > 0 && freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(freqEnd, end);
    }

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, start);
    env.gain.linearRampToValueAtTime(safePeak, start + Math.min(attack, duration * 0.35));
    env.gain.exponentialRampToValueAtTime(0.0001, end);

    osc.connect(env);
    let panNode = null;
    let outNode = env;
    if (typeof ctx.createStereoPanner === "function" && pan !== 0) {
      panNode = ctx.createStereoPanner();
      panNode.pan.setValueAtTime(Math.max(-0.75, Math.min(0.75, pan)), start);
      env.connect(panNode);
      outNode = panNode;
    }
    outNode.connect(foleyBus);
    let wetTap = null;
    if (wetMix > 0 && wetSend) {
      wetTap = ctx.createGain();
      wetTap.gain.setValueAtTime(wetMix, start);
      outNode.connect(wetTap);
      wetTap.connect(wetSend);
    }

    osc.start(start);
    osc.stop(end + 0.015);
    activeFoleyEnds.push(end + 0.01);
    osc.onended = () => {
      try {
        osc.disconnect();
        env.disconnect();
        if (panNode) panNode.disconnect();
        if (wetTap) wetTap.disconnect();
      } catch {
        // Ignore teardown errors if context closed.
      }
    };
  }

  function runFoley(name, cooldownMs, builder, { allowResume = true } = {}) {
    if (!enabled) return false;
    const nowMs = performance.now();
    if (nowMs - (foleyCooldowns[name] ?? -1e9) < cooldownMs) return false;
    if (!ensureAudioGraph() || !ctx || !foleyBus) return false;
    foleyCooldowns[name] = nowMs;

    const trigger = () => {
      if (!enabled || !ctx || ctx.state !== "running" || !foleyBus) return false;
      if (pruneActiveVoices(activeFoleyEnds, ctx.currentTime) >= MAX_FOLEY_VOICES) return false;
      try {
        builder(ctx.currentTime + 0.004);
        if (Object.hasOwn(foleyCounts, name)) foleyCounts[name]++;
        foleySoundsPlayed++;
        return true;
      } catch {
        return false;
      }
    };

    if (ctx.state === "running") {
      return trigger();
    }
    if (allowResume) {
      ctx.resume().then(trigger).catch(() => {});
    }
    return false;
  }

  function playLocketTick() {
    return runFoley("locketTick", 75, (start) => {
      // 22ms muted metallic watch/locket click (1,800 Hz + 3,400 Hz, peak 0.035)
      scheduleFoleyTone(start, { freqStart: 1800, attack: 0.002, duration: 0.022, gain: 0.025 });
      scheduleFoleyTone(start, { freqStart: 3400, attack: 0.0015, duration: 0.019, gain: 0.010 });
    });
  }

  function playChamberUnlock() {
    return runFoley("chamberUnlock", 220, (start) => {
      // Soft E5 -> B5 music-box fifth, 180ms gentle bell decay, peak 0.055
      scheduleFoleyTone(start, { freqStart: 659.25, attack: 0.007, duration: 0.180, gain: 0.048, pan: -0.12, wetMix: 0.18 });
      scheduleFoleyTone(start + 0.075, { freqStart: 987.77, attack: 0.007, duration: 0.180, gain: 0.055, pan: 0.12, wetMix: 0.20 });
      chimesPlayed++;
    });
  }

  function playCardSlide() {
    return runFoley("cardSlide", 90, (start) => {
      // 48ms filtered cardstock swipe (1,400 Hz bandpass pink noise, peak 0.04)
      scheduleFoleyNoise(start, {
        filterType: "bandpass",
        freqStart: 1400 * (0.94 + Math.random() * 0.12),
        q: 1.8,
        attack: 0.007,
        duration: 0.048,
        gain: 0.040,
      });
    });
  }

  function playCardFlip() {
    return runFoley("cardFlip", 110, (start) => {
      // 65ms downward-to-upward matte-paper turn (950 Hz -> 1,650 Hz sweep, peak 0.045)
      scheduleFoleyNoise(start, {
        filterType: "bandpass",
        freqStart: 950,
        freqEnd: 1650,
        q: 1.85,
        attack: 0.009,
        duration: 0.065,
        gain: 0.045,
      });
    });
  }

  function playWaxUnseal() {
    return runFoley("waxUnseal", 180, (start) => {
      // 28ms soft 240 Hz wax thump followed by 95ms 1,100 Hz parchment unfold (peak 0.055)
      scheduleFoleyTone(start, { freqStart: 240, freqEnd: 155, attack: 0.003, duration: 0.028, gain: 0.046 });
      scheduleFoleyNoise(start + 0.022, {
        filterType: "bandpass",
        freqStart: 1100 * (0.95 + Math.random() * 0.10),
        q: 1.45,
        attack: 0.012,
        duration: 0.095,
        gain: 0.055,
      });
    });
  }

  function playPaperFold() {
    return runFoley("paperFold", 140, (start) => {
      // Gentle 55ms paper tuck (850 Hz low-passed rustle, peak 0.035)
      scheduleFoleyNoise(start, {
        filterType: "lowpass",
        freqStart: 850,
        q: 0.75,
        attack: 0.008,
        duration: 0.055,
        gain: 0.035,
      });
    });
  }

  function playSilverClink(intensity = 0.5) {
    const safeI = Math.max(0, Math.min(1, Number(intensity) || 0));
    return runFoley("silverClink", 180, (start) => {
      // Sterling-silver jump-ring clink (4,180 Hz & 6,340 Hz, 70ms decay, peak 0.025–0.05)
      const totalPeak = 0.025 + safeI * 0.025;
      const jitter = 0.985 + Math.random() * 0.03;
      scheduleFoleyTone(start, { freqStart: 4180 * jitter, attack: 0.002, duration: 0.070, gain: totalPeak * 0.62, pan: -0.06, wetMix: 0.08 });
      scheduleFoleyTone(start, { freqStart: 6340 * jitter, attack: 0.002, duration: 0.062, gain: totalPeak * 0.38, pan: 0.08, wetMix: 0.06 });
    });
  }

  function playCrystalShimmer(intensity = 0.5) {
    const safeI = Math.max(0, Math.min(1, Number(intensity) || 0));
    return runFoley("crystalShimmer", 180, (start) => {
      // Gemstone bell partials (5,200 Hz + 7,100 Hz) + 35ms fine-chain whisper (peak 0.02–0.045)
      const totalPeak = 0.020 + safeI * 0.025;
      const jitter = 0.99 + Math.random() * 0.02;
      scheduleFoleyTone(start, { freqStart: 5200 * jitter, attack: 0.0025, duration: 0.095, gain: totalPeak * 0.54, pan: -0.08, wetMix: 0.12 });
      scheduleFoleyTone(start + 0.006, { freqStart: 7100 * jitter, attack: 0.0025, duration: 0.085, gain: totalPeak * 0.32, pan: 0.10, wetMix: 0.10 });
      scheduleFoleyNoise(start, { filterType: "bandpass", freqStart: 5400, q: 2.0, attack: 0.004, duration: 0.035, gain: totalPeak * 0.42 });
    });
  }

  function playGiftUnwrap() {
    return runFoley("giftUnwrap", 180, (start) => {
      // Soft 105ms ribbon-slide + delicate tissue-paper crinkle (2,400 Hz & 4,200 Hz, peak 0.055)
      scheduleFoleyNoise(start, {
        filterType: "bandpass",
        freqStart: 2400 * (0.95 + Math.random() * 0.10),
        q: 1.7,
        attack: 0.010,
        duration: 0.095,
        gain: 0.038,
        pan: -0.08,
      });
      scheduleFoleyNoise(start + 0.020, {
        filterType: "bandpass",
        freqStart: 4200 * (0.94 + Math.random() * 0.12),
        q: 2.1,
        attack: 0.008,
        duration: 0.085,
        gain: 0.034,
        pan: 0.08,
      });
    });
  }

  function playStardustSparkle() {
    return runFoley("stardustSparkle", 95, (start) => {
      // Ultra-faint 90ms crystalline bell partial (2,637 / 3,136 / 3,520 Hz, peak 0.018)
      const freq = STARDUST_SPARKLE_FREQS[Math.floor(Math.random() * STARDUST_SPARKLE_FREQS.length)];
      const pan = (Math.random() - 0.5) * 0.70;
      scheduleFoleyTone(start, {
        freqStart: freq * (0.996 + Math.random() * 0.008),
        attack: 0.004,
        duration: 0.090,
        gain: 0.018,
        pan,
        wetMix: 0.16,
      });
    }, { allowResume: false });
  }

  function playPortraitTick() {
    return runFoley("portraitTick", 80, (start) => {
      // Quiet 20ms vintage mechanical switch/typewriter tick (1,350 Hz damped impulse, peak 0.035)
      scheduleFoleyTone(start, {
        oscType: "triangle",
        freqStart: 1350,
        freqEnd: 620,
        attack: 0.0015,
        duration: 0.020,
        gain: 0.035,
      });
    });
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
    for (const ev of ["pointerdown", "pointermove", "touchstart", "touchmove", "wheel"]) {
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
    unlockFromGesture,
    playUnlockChime,
    playClueDropChime,
    playPetalBrush,
    playPetalFlutter,
    playFlipChime,
    playUnwrapChime,
    playLocketTick,
    playChamberUnlock,
    playCardSlide,
    playCardFlip,
    playWaxUnseal,
    playPaperFold,
    playSilverClink,
    playCrystalShimmer,
    playGiftUnwrap,
    playStardustSparkle,
    playPortraitTick,
    getState: () => ({
      enabled,
      audioState: ctx ? ctx.state : "uninitialized",
      notesScheduled,
      chimesPlayed,
      brushGrainsPlayed,
      activeBrushVoices: ctx ? pruneActiveBrushVoices(ctx.currentTime) : 0,
      foleySoundsPlayed,
      activeFoleyVoices: ctx ? pruneActiveVoices(activeFoleyEnds, ctx.currentTime) : 0,
      foleyCounts: { ...foleyCounts },
      pinkNoiseReady: Boolean(pinkNoiseBuffer),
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
