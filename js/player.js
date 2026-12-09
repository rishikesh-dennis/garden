// Corner mini playlist + 14-bar live ASCII audio visualizer

// --- Configurable local playlist pointing to assets/music/ ---
const PLAYLIST = [
  {
    title: "winter garden",
    artist: "music box",
    src: "assets/music/track-01.mp3",
    tempoMs: 520,
    chords: [
      [349.23, 440.0, 523.25, 659.25], // Fmaj7
      [261.63, 392.0, 493.88, 587.33], // Cmaj9
      [293.66, 440.0, 523.25, 659.25], // Dm9
      [233.08, 349.23, 440.0, 587.33], // Bbmaj7
    ],
  },
  {
    title: "snowlight waltz",
    artist: "music box",
    src: "assets/music/track-02.mp3",
    tempoMs: 460,
    chords: [
      [293.66, 440.0, 554.37, 659.25], // Dmaj9
      [246.94, 369.99, 440.0, 587.33], // Bm7
      [196.0, 392.0, 493.88, 659.25],  // Gmaj13
      [220.0, 329.63, 440.0, 554.37],  // A6
    ],
  },
  {
    title: "midnight lilies",
    artist: "music box",
    src: "assets/music/track-03.mp3",
    tempoMs: 560,
    chords: [
      [220.0, 329.63, 493.88, 659.25], // Am9
      [174.61, 349.23, 440.0, 523.25], // Fmaj7
      [261.63, 392.0, 493.88, 659.25], // Cmaj7
      [164.81, 329.63, 493.88, 587.33], // Em7
    ],
  },
];

const EQ_BAR_COUNT = 14;
const EQ_CHARS = ["_", ".", "-", "=", "*", "#"];
// Musical frequency bin mapping for fftSize = 256 (128 bins)
const EQ_BIN_MAP = [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 18, 22, 27, 33];

export function initPlayer() {
  const pill = document.getElementById("music-player");
  const btnPrev = document.getElementById("btn-prev-track");
  const btnPlay = document.getElementById("btn-play-pause");
  const btnNext = document.getElementById("btn-next-track");
  const titleEl = document.getElementById("player-title");
  const eqContainer = document.getElementById("player-eq");

  if (!pill || !btnPlay || !titleEl || !eqContainer) {
    return { update() {} };
  }

  // Build 14 monospace equalizer bar spans
  const barEls = [];
  const barLevels = new Float32Array(EQ_BAR_COUNT);
  const prevRenderedLevel = new Int8Array(EQ_BAR_COUNT).fill(-1);

  eqContainer.replaceChildren();
  for (let i = 0; i < EQ_BAR_COUNT; i++) {
    const span = document.createElement("span");
    span.className = "eq-bar";
    span.dataset.level = "0";
    span.textContent = EQ_CHARS[0];
    eqContainer.append(span);
    barEls.push(span);
  }

  const audio = new Audio();
  audio.preload = "none";

  let currentIndex = 0;
  let isPlaying = false;
  let useSynthFallback = false;

  // Web Audio graph
  let audioCtx = null;
  let analyser = null;
  let mediaSourceNode = null;
  let synthBus = null;
  let frequencyData = null;

  // Music-box chord loop state
  let synthTimerId = null;
  let synthStep = 0;

  function ensureAudioGraph() {
    if (audioCtx) {
      return;
    }
    const AudioContextClass =
      window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) {
      return;
    }

    audioCtx = new AudioContextClass();
    analyser = audioCtx.createAnalyser();
    analyser.fftSize = 256; // 128 frequency bins for smooth 14-bar response
    analyser.smoothingTimeConstant = 0.78;
    analyser.connect(audioCtx.destination);

    mediaSourceNode = audioCtx.createMediaElementSource(audio);
    mediaSourceNode.connect(analyser);

    // Gentle filtered echo bus for built-in music-box chord loop
    synthBus = audioCtx.createGain();
    synthBus.gain.value = 0.34;

    const filter = audioCtx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 3400;

    const delay = audioCtx.createDelay(1.0);
    delay.delayTime.value = 0.34;

    const feedback = audioCtx.createGain();
    feedback.gain.value = 0.28;

    synthBus.connect(filter);
    filter.connect(analyser);
    filter.connect(delay);
    delay.connect(feedback);
    feedback.connect(delay);
    delay.connect(analyser);

    frequencyData = new Uint8Array(analyser.frequencyBinCount);
  }

  async function unlockAudioContext() {
    try {
      ensureAudioGraph();
      if (audioCtx && audioCtx.state === "suspended") {
        await audioCtx.resume();
      }
    } catch {
      // Ignored until direct user gesture
    }
  }

  function handleFirstGesture() {
    unlockAudioContext();
  }
  window.addEventListener("pointerdown", handleFirstGesture, {
    once: true,
    passive: true,
  });
  window.addEventListener("touchstart", handleFirstGesture, {
    once: true,
    passive: true,
  });

  function triggerMusicBoxNote(freq, durationSec, volume = 0.22) {
    if (!audioCtx || !synthBus || audioCtx.state !== "running") {
      return;
    }

    const now = audioCtx.currentTime;

    // Warm bell fundamental
    const osc1 = audioCtx.createOscillator();
    osc1.type = "sine";
    osc1.frequency.setValueAtTime(freq, now);

    // Delicate octave shimmer for upper frequency visualizer bars
    const osc2 = audioCtx.createOscillator();
    osc2.type = "triangle";
    osc2.frequency.setValueAtTime(freq * 2, now);

    const osc3 = audioCtx.createOscillator();
    osc3.type = "sine";
    osc3.frequency.setValueAtTime(freq * 3, now);

    const noteGain = audioCtx.createGain();
    noteGain.gain.setValueAtTime(0.0001, now);
    noteGain.gain.linearRampToValueAtTime(volume, now + 0.015);
    noteGain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    const harmonicGain2 = audioCtx.createGain();
    harmonicGain2.gain.value = 0.22;

    const harmonicGain3 = audioCtx.createGain();
    harmonicGain3.gain.value = 0.08;

    osc1.connect(noteGain);
    osc2.connect(harmonicGain2);
    osc3.connect(harmonicGain3);
    harmonicGain2.connect(noteGain);
    harmonicGain3.connect(noteGain);

    noteGain.connect(synthBus);

    osc1.start(now);
    osc2.start(now);
    osc3.start(now);
    osc1.stop(now + durationSec + 0.05);
    osc2.stop(now + durationSec + 0.05);
    osc3.stop(now + durationSec + 0.05);
  }

  function stopSynthLoop() {
    if (synthTimerId !== null) {
      window.clearInterval(synthTimerId);
      synthTimerId = null;
    }
  }

  function startSynthLoop() {
    stopSynthLoop();
    const track = PLAYLIST[currentIndex];
    if (!track || !track.chords || track.chords.length === 0) {
      return;
    }

    synthStep = 0;

    const tick = () => {
      if (!isPlaying || !useSynthFallback) {
        return;
      }
      const chordIdx = Math.floor(synthStep / 4) % track.chords.length;
      const chord = track.chords[chordIdx];
      const noteIdx = synthStep % chord.length;

      // Play root pad softly on downbeat of each chord
      if (noteIdx === 0) {
        triggerMusicBoxNote(chord[0] * 0.5, 2.2, 0.16);
      }
      // Arpeggiate upper chime note
      triggerMusicBoxNote(chord[noteIdx], 1.5, 0.22);
      synthStep += 1;
    };

    tick();
    synthTimerId = window.setInterval(tick, track.tempoMs || 500);
  }

  function syncPlayButtonUI() {
    pill.classList.toggle("is-playing", isPlaying);
    btnPlay.textContent = isPlaying ? "pause" : "play";
    btnPlay.setAttribute("aria-label", isPlaying ? "Pause" : "Play");
    btnPlay.setAttribute("aria-pressed", String(isPlaying));
  }

  function loadTrack(index) {
    if (PLAYLIST.length === 0) {
      titleEl.textContent = "no tracks";
      return;
    }

    currentIndex = ((index % PLAYLIST.length) + PLAYLIST.length) % PLAYLIST.length;
    const track = PLAYLIST[currentIndex];

    useSynthFallback = false;
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
    titleEl.textContent = track.title;
  }

  async function tryAudioFileOrFallback(track) {
    if (!track.src) {
      return false;
    }
    try {
      audio.src = track.src;
      await audio.play();
      return true;
    } catch {
      return false;
    }
  }

  async function playCurrent() {
    if (PLAYLIST.length === 0) {
      return;
    }

    await unlockAudioContext();
    const track = PLAYLIST[currentIndex];

    isPlaying = true;
    syncPlayButtonUI();

    const playedFile = await tryAudioFileOrFallback(track);
    if (!isPlaying) {
      // Paused while async play() was settling
      audio.pause();
      stopSynthLoop();
      return;
    }

    if (playedFile) {
      useSynthFallback = false;
      stopSynthLoop();
    } else {
      // Seamless Web Audio music-box chord loop fallback
      audio.pause();
      useSynthFallback = true;
      startSynthLoop();
    }
  }

  function pauseCurrent() {
    isPlaying = false;
    audio.pause();
    stopSynthLoop();
    syncPlayButtonUI();
  }

  function togglePlay() {
    if (isPlaying) {
      pauseCurrent();
    } else {
      playCurrent();
    }
  }

  function stepTrack(delta) {
    const wasPlaying = isPlaying;
    stopSynthLoop();
    loadTrack(currentIndex + delta);
    if (wasPlaying) {
      playCurrent();
    } else {
      syncPlayButtonUI();
    }
  }

  audio.addEventListener("ended", () => {
    loadTrack(currentIndex + 1);
    playCurrent();
  });

  btnPlay.addEventListener("click", togglePlay);
  btnPrev?.addEventListener("click", () => stepTrack(-1));
  btnNext?.addEventListener("click", () => stepTrack(1));

  function update(dt) {
    const hasAnalyser =
      isPlaying && analyser && frequencyData && audioCtx?.state === "running";

    if (hasAnalyser) {
      analyser.getByteFrequencyData(frequencyData);
    }

    for (let i = 0; i < EQ_BAR_COUNT; i++) {
      let target = 0;

      if (hasAnalyser) {
        const bin = EQ_BIN_MAP[i];
        const raw =
          ((frequencyData[bin] || 0) * 0.7 +
            (frequencyData[bin + 1] || 0) * 0.3) /
          255;
        // Slight boost on upper harmonics so all 14 bars stay expressive
        const boost = 1 + (i / EQ_BAR_COUNT) * 0.55;
        target = Math.min(1, Math.pow(raw * boost, 0.8));
      }

      if (hasAnalyser) {
        barLevels[i] = barLevels[i] * 0.4 + target * 0.6;
      } else {
        barLevels[i] = Math.max(0, barLevels[i] - dt * 2.8);
      }

      const level = Math.min(
        EQ_CHARS.length - 1,
        Math.max(0, Math.round(barLevels[i] * (EQ_CHARS.length - 1)))
      );

      if (level !== prevRenderedLevel[i]) {
        prevRenderedLevel[i] = level;
        barEls[i].dataset.level = String(level);
        barEls[i].textContent = EQ_CHARS[level];
      }
    }
  }

  loadTrack(0);
  syncPlayButtonUI();

  return { update };
}
