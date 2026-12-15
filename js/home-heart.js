// Standalone Generative ASCII Homepage Heart Module
// Modular API: createHomeHeart(canvas, options) -> { start, stop, replay, resize, destroy, togglePause, setPaused, getState }

// Edit these collections to personalize the two readers. An empty string adds a blank line.
export const LETTERS_DATA = [
  {
    title: "For you",
    tag: "The first note",
    bodyLines: [
      "I wanted to give you something you could open on any kind of day.",
      "",
      "So I made you a little garden that’s always in bloom.",
    ],
  },
  {
    title: "Take your time",
    tag: "A note for later",
    bodyLines: [
      "Stay a while if you like.",
      "Pick a flower and watch it grow.",
      "",
      "There’s no hurry here.",
    ],
  },
  {
    title: "One more thing",
    tag: "Just because",
    bodyLines: [
      "There is always one more thing I want to tell you.",
      "",
      "I’m glad it’s you.",
    ],
  },
];

export const KEEPSAKES_DATA = [
  {
    asciiIcon: ["   .-=-.   ", "  ( (@) )  ", "   '-=-'   ", "     | /)  ", "   (\\|/    "],
    title: "The first bloom",
    tag: "The garden",
    bodyLines: ["I saved the first flower for you.", "", "Come back and see it whenever you like."],
  },
  {
    asciiIcon: ["     *     ", "   .-''.   ", "  (     )  ", "   '-.-'   ", "     ·     "],
    title: "A little light",
    tag: "Under the stars",
    bodyLines: ["A little light from a day worth keeping."],
  },
  {
    asciiIcon: ["   .-. .-.   ", "  (   '   )  ", "   \\     /   ", "    '. .'    ", "      '      "],
    title: "Room for more",
    tag: "Inside the locket",
    bodyLines: ["A place for the little moments we’ll want to come back to."],
  },
];

// Use a lowercase key. A "route" opens a URL, a "secret" opens a note here in the locket.
export const PASSKEYS_DATA = {
  us4ever: {
    type: "route",
    url: "memories.html?key=us4ever",
    label: "our memories",
  },
  always: {
    type: "secret",
    title: "secret letter · always",
    date: "tucked inside the crimson rose",
    body: "you found the second chamber.\n\n(replace this placeholder with your real secret letter in js/home-heart.js anytime.)",
  },
  stargazer: {
    type: "secret",
    title: "secret promise · stargazer",
    date: "hidden beneath the lilies",
    body: "no matter the distance between vellore and mangalore, every bloom leads back to you.\n\n(customize this note in js/home-heart.js anytime.)",
  },
  "xmasr&n": {
    type: "route",
    url: "christmas.html",
    label: "christmas",
  },
  ouruniverse: {
    type: "route",
    url: "polaroids.html",
    label: "my universe",
  },
};

const INNER_CHAMBER = {
  id: "inner-chamber",
  label: "[ · · · ]",
  title: "inner chamber",
  subtitle: "whisper a passkey...",
  accentColor: "#fda4af",
};
const INNER_REVEAL = .42;
const INNER_LABEL_Y = .826;

const COMPARTMENT_CARDS = new Map([
  ["letters", LETTERS_DATA],
  ["keepsakes", KEEPSAKES_DATA],
]);

export const HEART_CONFIG = {
  mainGreeting: "I love you",
  phrases: [
    "T'estimo",
    "Ti amo",
    "Ami tomake bhalobashi",
    "Wo ai ni",
    "S'agapo",
    "Te amo",
    "Seni seviyorum",
    "Ek is lief vir jou",
    "Eg elska thig",
    "Mahal kita",
    "Te dua",
    "Je t'aime",
    "Ich liebe dich",
    "Saranghae",
    "Aishiteru",
  ],
  compartments: [
    {
      id: "garden", label: "[ 01 · garden ]", title: "Garden",
      subtitle: "A note among the flowers", accentColor: "#fda4af",
      asciiEmblem: ["   .-=-.   ", "  ( (@) )  ", "   '-=-'   ", "     | /)  ", "   (\\|/    "],
      bodyLines: ["I saved the first bloom for you."],
    },
    {
      id: "letters", label: "[ 02 · letters ]", title: "Letters",
      subtitle: "Inside the envelope", accentColor: "#e9d5ff",
      asciiEmblem: [" .--------. ", " |\\      /| ", " | \\    / | ", " |  '--'  | ", " '--------' "],
      bodyLines: ["There is always one more thing I want to tell you."],
    },
    {
      id: "keepsakes", label: "[ 03 · keepsakes ]", title: "Keepsakes",
      subtitle: "A small collection of stars", accentColor: "#a7f3d0",
      asciiEmblem: ["     /\\     ", "  .-'  '-.  ", "  '-.  .-'  ", "     \\/     "],
      bodyLines: ["A little light from a day worth keeping."],
    },
  ],
  onOpenCompartment: null,
  colors: {
    bg: "#050507",
    rainDeep: [42, 8, 21],      // #2a0815
    rainBright: [89, 18, 43],   // #59122b
    specIvory: [255, 240, 245], // #fff0f5
    specBlush: [254, 205, 211], // #fecdd3
    specRose: [253, 164, 175],  // #fda4af
    midBright: [244, 63, 94],   // #f43f5e
    midCore: [225, 29, 72],     // #e11d48
    midDeep: [190, 24, 93],     // #be185d
    rimDark: [136, 19, 55],     // #881337
    rimDeep: [76, 5, 25],       // #4c0519
    wordText: "#fff7fa",
    wordTint: "#ffe4e6",
  },
  timings: {
    phase1End: 2.2,  // Center greeting scramble decode
    phase2End: 4.8,  // Particle swirl into sculpted 3D heart
    phase3End: 8.0,  // Words flood the heart
    holdEnd: 18.0,   // 10-second full hold (8.0s -> 18.0s)
    fadeEnd: 20.5,   // Smooth text shimmer fade-out (18.0s -> 20.5s)
  },
  onTextFadeComplete: null,
};

const FONT_FAMILY =
  '"JetBrains Mono", "Fira Code", "Cascadia Code", "SF Mono", Menlo, Consolas, monospace';

const ASCII_CHARS = [".", ",", ":", "-", "=", "+", "*", "#", "%", "@", ";", "~", "·"];
const DENSITY_RAMP = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]; // . , : - = + * # % @
const SCRAMBLE_POOL = ".,:-=+*#%@;~!?/\\|[]{}<>";
const BLOCK_GLYPH_CHARS = [7, 8, 9, 6, 5]; // # % @ * +

const GAMMA_LUT = new Uint8Array(256);
for (let i = 0; i < 256; i++) {
  GAMMA_LUT[i] = Math.min(255, Math.round(Math.pow(i / 255, 0.88) * 255));
}

// Clean geometric 5x7 block glyph bitmaps for bold centered ASCII typography
const BLOCK_FONT = {
  I: ["11111", "00100", "00100", "00100", "00100", "00100", "11111"],
  l: ["01100", "00100", "00100", "00100", "00100", "00100", "01110"],
  o: ["00000", "00000", "01110", "10001", "10001", "10001", "01110"],
  v: ["00000", "00000", "10001", "10001", "10001", "01010", "00100"],
  e: ["00000", "00000", "01110", "10001", "11111", "10000", "01110"],
  y: ["00000", "00000", "10001", "10001", "01111", "00001", "01110"],
  u: ["00000", "00000", "10001", "10001", "10001", "10001", "01111"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "01010", "01010", "00100"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  " ": ["000", "000", "000", "000", "000", "000", "000"],
};

// Balanced layout slots inside the 3D heart silhouette in normalized heart coords (hx in [-1,1], hz bottom->top [-1..+1.15])
// Upper lobes, left/right flanks beside center greeting, and lower tapered triangle
const PHRASE_SLOTS = [
  { hx: -0.44, hz: 0.72, align: "center", rowBand: "lobeL" },
  { hx: 0.44, hz: 0.72, align: "center", rowBand: "lobeR" },
  { hx: -0.52, hz: 0.50, align: "center", rowBand: "lobeL" },
  { hx: 0.52, hz: 0.50, align: "center", rowBand: "lobeR" },
  { hx: -0.68, hz: 0.25, align: "center", rowBand: "wingL" },
  { hx: 0.68, hz: 0.25, align: "center", rowBand: "wingR" },
  { hx: -0.66, hz: 0.04, align: "center", rowBand: "wingL" },
  { hx: 0.66, hz: 0.04, align: "center", rowBand: "wingR" },
  { hx: -0.58, hz: -0.17, align: "center", rowBand: "wingL" },
  { hx: 0.58, hz: -0.17, align: "center", rowBand: "wingR" },
  { hx: 0.0, hz: -0.42, align: "center", rowBand: "taper" },
  { hx: -0.34, hz: -0.37, align: "center", rowBand: "taper" },
  { hx: 0.34, hz: -0.37, align: "center", rowBand: "taper" },
  { hx: 0.0, hz: -0.60, align: "center", rowBand: "tip" },
  { hx: 0.0, hz: -0.77, align: "center", rowBand: "tip" },
];

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function easeOutCubic(t) {
  const x = clamp(t, 0, 1);
  return 1 - Math.pow(1 - x, 3);
}

function hash2D(ix, iy, seed) {
  let n = (ix * 374761393 + iy * 668265263 + seed * 1442695041) | 0;
  n = (n ^ (n >>> 13)) * 1274126177;
  n = n ^ (n >>> 16);
  return (n >>> 0) / 4294967296;
}

function colorRamp(stops) {
  const ramp = new Uint8Array(256 * 3);
  let segment = 0;
  for (let i = 0; i < 256; i++) {
    const position = i / 255;
    if (position > stops[segment + 1][0]) segment++;
    const [from, low] = stops[segment];
    const [to, high] = stops[segment + 1];
    const blend = (position - from) / (to - from);
    for (let channel = 0; channel < 3; channel++) {
      ramp[i * 3 + channel] = Math.round(lerp(low[channel], high[channel], blend));
    }
  }
  return ramp;
}

const AURA_REACH = 1.2;
const AURA_FALLOFF = 2 * 0.46 * 0.46;
const AURA_TRACK_RATE = -60 * Math.log(1 - 0.075);
const AURA_UP_SECONDS = 0.35;
const AURA_DOWN_SECONDS = 0.8;
const AURA_IDLE_SECONDS = 3.0;
const MAX_AURA_GAIN = 0.45;

// The backup's fixed upper-lobe key and view halfway vector.
const KEY_LENGTH = Math.hypot(.52, .64, .56);
const KEY_X = -.52 / KEY_LENGTH, KEY_Y = .64 / KEY_LENGTH, KEY_Z = .56 / KEY_LENGTH;
const HALF_LENGTH = Math.hypot(KEY_X, KEY_Y, KEY_Z + 1);
const HALF_X = KEY_X / HALF_LENGTH, HALF_Y = KEY_Y / HALF_LENGTH, HALF_Z = (KEY_Z + 1) / HALF_LENGTH;

function liftRose(base, rose, blush, shimmer, gain) {
  if (gain <= 0) return base;
  const target = Math.max(base, lerp(rose, blush, shimmer));
  return Math.min(255, Math.max(base * (1 + gain), lerp(base, target, clamp(gain * 1.45, 0, 0.82))));
}

// Implicit 3D heart function: (x^2 + (9/4)y^2 + z^2 - 1)^3 - x^2*z^3 - (9/80)y^2*z^3
// Note: x = width [-1.25..1.25], y = front-back thickness depth, z = vertical [-1.05..1.25]
function evalHeartImplicit(x, y, z) {
  const x2 = x * x;
  const y2 = y * y;
  const z2 = z * z;
  const z3 = z2 * z;
  const base = x2 + 2.25 * y2 + z2 - 1.0;
  return base * base * base - x2 * z3 - 0.1125 * y2 * z3;
}

export function createHomeHeart(canvas, userOptions = {}) {
  if (!canvas) {
    throw new Error("createHomeHeart requires a valid HTMLCanvasElement");
  }
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("2D context unavailable");
  }

  const config = {
    ...HEART_CONFIG,
    ...userOptions,
    colors: { ...HEART_CONFIG.colors, ...(userOptions.colors || {}) },
    timings: { ...HEART_CONFIG.timings, ...(userOptions.timings || {}) },
  };
  if (typeof userOptions.onTextFadeComplete === "function") {
    config.onTextFadeComplete = userOptions.onTextFadeComplete;
  }
  const waveRamp = colorRamp([
    [0, config.colors.rimDeep], [.16, config.colors.rimDark], [.32, config.colors.midDeep],
    [.44, config.colors.midCore], [.58, config.colors.midBright], [.80, config.colors.specRose], [1, [255, 228, 230]],
  ]);

  let fixedTimeOpt =
    typeof userOptions.fixedTime === "number" && Number.isFinite(userOptions.fixedTime)
      ? userOptions.fixedTime
      : null;

  // Viewport & ASCII grid sizing
  let viewW = 0;
  let viewH = 0;
  let dpr = 1;
  let cellW = 4.5;
  let cellH = 5.8;
  let cols = 0;
  let rows = 0;
  let centerX = 0;
  let centerY = 0;
  let heartRadiusPx = 280;

  // Pre-baked implicit heart geometry buffers per grid cell
  let insideMask = new Uint8Array(0);
  let heartDepth = new Float32Array(0);
  let distC = new Float32Array(0);
  let coordHx = new Float32Array(0);
  let coordHz = new Float32Array(0);
  let edgeDist = new Float32Array(0);
  let vignetteMask = new Float32Array(0);
  let phraseMask = new Float32Array(0);
  let heartDither = new Float32Array(0);
  let lobeLighting = new Float32Array(0);
  let normX = new Float32Array(0);
  let normY = new Float32Array(0);
  let normZ = new Float32Array(0);
  let shellProjection = null;
  let shellX = new Float32Array(0);
  let shellZoom = new Float32Array(0);
  let shellBounds = null;

  // Per-frame cell accumulators (zero-GC)
  let cellR = new Uint8Array(0);
  let cellG = new Uint8Array(0);
  let cellB = new Uint8Array(0);
  let cellGlyph = new Uint8Array(0);
  let cellAlpha = new Uint8Array(0);
  let cellGloss = new Float32Array(0);
  let rasterOffsets = new Int32Array(0);
  let bloomOffsets = new Uint32Array(0);

  // Keep glyphs supersampled on desktop and match the backing DPR on mobile.
  let rasterScale = 2;
  const spriteCanvas = document.createElement("canvas");
  const spriteCtx = spriteCanvas.getContext("2d", { willReadFrequently: true });
  const glyphOffsets = new Array(ASCII_CHARS.length);
  const glyphAlphas = new Array(ASCII_CHARS.length);
  let glyphPadX = 4;
  let glyphPadY = 5;

  const frameCanvas = document.createElement("canvas");
  const frameCtx = frameCanvas.getContext("2d");
  let frameImageData = null;
  let frameData = new Uint8Array(0);
  let frameU32 = new Uint32Array(0);
  let frameW = 0;
  let frameH = 0;

  const brightCanvas = document.createElement("canvas");
  const brightCtx = brightCanvas.getContext("2d");
  let brightImageData = null;
  let brightU32 = new Uint32Array(0);

  // Greeting block cells & swirl particle pool
  let blockCells = []; // { col, row, uFrac, vFrac, rand, delay }
  let blockBounds = { minCol: 0, maxCol: 0, minRow: 0, maxRow: 0 };
  let heartCellsList = []; // flat cell indices inside heart for particle targeting
  let particles = []; // { sCol, sRow, tCol, tRow, delay, spin, arcSide, r0, g0, b0, rand }

  // Ambient code rain columns + rising ember sparks
  let drawRain = null;
  let heartContour = [];
  let closedSilhouette = null;
  const MAX_SPARKS = 64;
  const sparkActive = new Uint8Array(MAX_SPARKS);
  const sparkX = new Float32Array(MAX_SPARKS);
  const sparkY = new Float32Array(MAX_SPARKS);
  const sparkVx = new Float32Array(MAX_SPARKS);
  const sparkVy = new Float32Array(MAX_SPARKS);
  const sparkAge = new Float32Array(MAX_SPARKS);
  const sparkLife = new Float32Array(MAX_SPARKS);
  const sparkKind = new Uint8Array(MAX_SPARKS);
  const sparkPhase = new Float32Array(MAX_SPARKS);
  let sparkSpawnAccum = 0;
  let sparkRng = 1;

  // Baked multilingual phrase anchors strictly verified inside heart silhouette
  let activePhrases = []; // { text, x, y, delay, align, fontPx, seed }
  let phraseFontCss = "";

  // Animation & interaction state
  let rafId = 0;
  let running = false;
  let paused = false;
  let destroyed = false;
  let elapsed = fixedTimeOpt !== null ? fixedTimeOpt : 0;
  // The atmosphere runs off a shared clock even when ?t= pins the choreography.
  let elapsedTime = Math.max(0, elapsed);
  let lastTs = 0;
  let fadeCallbackFired = false;
  let locket = null;
  const locketNotes = new Map();

  // Keep the broad aura anchored to the most recent mouse or touch movement.
  const ptr = {
    x: 0,
    y: 0,
  };
  let timeSinceLastPointer = AURA_IDLE_SECONDS;
  let idleFadeElapsed = AURA_DOWN_SECONDS;
  let idleStartWeight = 0;
  let pointerRamp = 0;
  let pointerInfluence = 0;
  let anchorX = 0;
  let anchorY = 0;
  const pointerAura = { x: 0, y: 0, influence: 0 };

  function trackPointerAura(frameDelta, pose) {
    const dt = Math.min(frameDelta, 0.1);
    timeSinceLastPointer = Math.min(999, timeSinceLastPointer + dt);
    const active = timeSinceLastPointer < AURA_IDLE_SECONDS;
    const scale = pose?.scale ?? 1;
    const reachX = Math.max(1, (pose?.extentX ?? 0) / (heartRadiusPx * AURA_REACH));
    const reachY = Math.max(1, (pose?.extentY ?? 0) / (heartRadiusPx * AURA_REACH));
    if (active) {
      const x = clamp((ptr.x - centerX) / (heartRadiusPx * scale * reachX), -AURA_REACH, AURA_REACH);
      const y = clamp((centerY - ptr.y) / (heartRadiusPx * scale * reachY), -AURA_REACH, AURA_REACH);
      const follow = 1 - Math.exp(-AURA_TRACK_RATE * dt);
      anchorX = lerp(anchorX, x, follow);
      anchorY = lerp(anchorY, y, follow);
      pointerRamp = clamp(pointerRamp + dt / AURA_UP_SECONDS, 0, 1);
      pointerInfluence = easeOutCubic(pointerRamp);
      idleFadeElapsed = 0;
      idleStartWeight = pointerInfluence;
    } else if (pointerInfluence > 0) {
      idleFadeElapsed = Math.min(AURA_DOWN_SECONDS, idleFadeElapsed + dt);
      pointerInfluence = idleStartWeight * (1 - easeOutCubic(idleFadeElapsed / AURA_DOWN_SECONDS));
      pointerRamp = pointerInfluence;
      if (pointerInfluence < 0.001) pointerInfluence = 0;
    }
    pointerAura.x = anchorX * reachX;
    pointerAura.y = anchorY * reachY;
    pointerAura.influence = pointerInfluence;
    return pointerAura;
  }

  function buildGlyphAtlas() {
    const scW = cellW * rasterScale;
    const scH = cellH * rasterScale;
    const gW = Math.max(10, Math.ceil(scW * 1.45) | 1);
    const gH = Math.max(12, Math.ceil(scH * 1.55) | 1);
    glyphPadX = (gW - 1) >> 1;
    glyphPadY = (gH - 1) >> 1;

    spriteCanvas.width = gW;
    spriteCanvas.height = gH;
    spriteCtx.font = `600 ${(scH * 1.08).toFixed(2)}px ${FONT_FAMILY}`;
    spriteCtx.textAlign = "center";
    spriteCtx.textBaseline = "middle";

    const cx0 = gW >> 1;
    const cy0 = gH >> 1;

    for (let gi = 0; gi < ASCII_CHARS.length; gi++) {
      spriteCtx.clearRect(0, 0, gW, gH);
      spriteCtx.fillStyle = "#ffffff";
      spriteCtx.fillText(ASCII_CHARS[gi], gW * 0.5, gH * 0.52);

      const data = spriteCtx.getImageData(0, 0, gW, gH).data;
      let count = 0;
      for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] > 8) count++;
      }

      const offsets = new Int32Array(count);
      const als = new Uint8Array(count);
      const boost = gi <= 2 ? 1.45 : 1.18;
      let k = 0;
      for (let y = 0; y < gH; y++) {
        for (let x = 0; x < gW; x++) {
          const a = data[(y * gW + x) * 4 + 3];
          if (a > 8) {
            offsets[k] = ((y - cy0) * frameW + x - cx0) * 4;
            als[k] = Math.min(255, Math.round(a * boost));
            k++;
          }
        }
      }
      glyphOffsets[gi] = offsets;
      glyphAlphas[gi] = als;
    }
  }

  function buildGreetingGeometry() {
    blockCells = [];
    const text = (config.mainGreeting || "I love you").trim();
    const words = text.split(/\s+/);
    let line1 = text;
    let line2 = "";
    if (words.length >= 2) {
      // Match stacked "I love" / "you" composition cleanly
      line2 = words[words.length - 1];
      line1 = words.slice(0, -1).join(" ");
    }

    function measureLineCols(str) {
      let w = 0;
      for (let i = 0; i < str.length; i++) {
        const bm = BLOCK_FONT[str[i]] || BLOCK_FONT[str[i].toUpperCase()] || BLOCK_FONT[" "];
        w += bm[0].length + (i < str.length - 1 ? 1 : 0);
      }
      return w;
    }

    const w1Cols = measureLineCols(line1);
    const w2Cols = line2 ? measureLineCols(line2) : 0;
    const maxGlyphCols = Math.max(w1Cols, w2Cols, 10);

    // Fit stacked block greeting nicely inside heart waist (roughly +/- 52% of heart half-width)
    const targetSpanCols = Math.max(28, Math.min(cols * 0.56, (heartRadiusPx * 1.12) / cellW));
    const scaleX = Math.max(1, Math.floor(targetSpanCols / maxGlyphCols));
    const scaleY = Math.max(1, Math.round(scaleX * (cellW / cellH) * 1.18));

    const totalH = line2 ? (7 * 2 + 2) * scaleY : 7 * scaleY;
    const centerRow = Math.round(centerY / cellH);
    const topRow = centerRow - Math.round(totalH * 0.5);

    const rawPts = [];
    function rasterLine(str, lCols, startRow) {
      const totalLineCellW = lCols * scaleX;
      let cursorCol = Math.round(centerX / cellW - totalLineCellW * 0.5);
      for (let ci = 0; ci < str.length; ci++) {
        const ch = str[ci];
        const bm = BLOCK_FONT[ch] || BLOCK_FONT[ch.toUpperCase()] || BLOCK_FONT[" "];
        const gw = bm[0].length;
        for (let r = 0; r < bm.length; r++) {
          const rowStr = bm[r];
          for (let c = 0; c < gw; c++) {
            if (rowStr[c] !== "1") continue;
            for (let dy = 0; dy < scaleY; dy++) {
              for (let dx = 0; dx < scaleX; dx++) {
                const gc = cursorCol + c * scaleX + dx;
                const gr = startRow + r * scaleY + dy;
                if (gc >= 1 && gc < cols - 1 && gr >= 1 && gr < rows - 1) {
                  rawPts.push({ col: gc, row: gr });
                }
              }
            }
          }
        }
        cursorCol += (gw + 1) * scaleX;
      }
    }

    rasterLine(line1, w1Cols, topRow);
    if (line2) {
      rasterLine(line2, w2Cols, topRow + 9 * scaleY);
    }

    let minC = cols, maxC = 0, minR = rows, maxR = 0;
    for (let i = 0; i < rawPts.length; i++) {
      const p = rawPts[i];
      if (p.col < minC) minC = p.col;
      if (p.col > maxC) maxC = p.col;
      if (p.row < minR) minR = p.row;
      if (p.row > maxR) maxR = p.row;
    }
    blockBounds = { minCol: minC, maxCol: maxC, minRow: minR, maxRow: maxR };
    const spanC = Math.max(1, maxC - minC);
    const spanR = Math.max(1, maxR - minR);

    for (let i = 0; i < rawPts.length; i++) {
      const p = rawPts[i];
      const uFrac = (p.col - minC) / spanC;
      const vFrac = (p.row - minR) / spanR;
      const rand = hash2D(p.col, p.row, 313);
      blockCells.push({
        col: p.col,
        row: p.row,
        uFrac,
        vFrac,
        rand,
        delay: uFrac * 0.52 + rand * 0.28,
      });
    }
  }

  function buildHeartField() {
    const total = cols * rows;
    insideMask = new Uint8Array(total);
    heartDepth = new Float32Array(total);
    distC = new Float32Array(total);
    coordHx = new Float32Array(total);
    coordHz = new Float32Array(total);
    edgeDist = new Float32Array(total);
    vignetteMask = new Float32Array(total);
    heartDither = new Float32Array(total);
    lobeLighting = new Float32Array(total);
    normX = new Float32Array(total);
    normY = new Float32Array(total);
    normZ = new Float32Array(total);
    heartCellsList = [];

    const invScale = 1 / Math.max(heartRadiusPx, 1);

    for (let row = 0; row < rows; row++) {
      const sy = (row + 0.5) * cellH;
      // Vertical heart axis: +z up (top cleft & lobes), -z down (pointed tip)
      // Shift center slightly upward (~0.08) so bottom tip sits with balanced breathing room
      const hz = (centerY - sy) * invScale + 0.08;
      const rowOff = row * cols;

      for (let col = 0; col < cols; col++) {
        const sx = (col + 0.5) * cellW;
        const hx = (sx - centerX) * invScale;
        const idx = rowOff + col;
        coordHx[idx] = hx;
        coordHz[idx] = hz;
        distC[idx] = Math.hypot(hx * 0.88, (hz - 0.14) * 1.02);

        if (hx < -1.25 || hx > 1.25 || hz < -1.12 || hz > 1.32) {
          continue;
        }

        // Front slice at y = 0: negative value means inside the closed 3D implicit heart
        const f0 = evalHeartImplicit(hx, 0.0, hz);
        if (f0 < 0.0) {
          insideMask[idx] = 1;
          heartCellsList.push(idx);

          // Bisect front cushion depth y in [0, 0.72] where F(hx, y, hz) = 0
          let lo = 0.0;
          let hi = 0.72;
          for (let it = 0; it < 12; it++) {
            const mid = 0.5 * (lo + hi);
            if (evalHeartImplicit(hx, mid, hz) < 0.0) {
              lo = mid;
            } else {
              hi = mid;
            }
          }
          const yFront = 0.5 * (lo + hi);
          heartDepth[idx] = yFront;
          edgeDist[idx] = clamp(yFront / 0.64, 0, 1);
        }
      }
    }

    // Smooth 3D spherical cushion normals computed directly from height field gradients
    // (eliminates any algebraic zero-gradient crease seam on the chest lobes)
    const dxWorld = (2 * cellW) / Math.max(heartRadiusPx, 1);
    const dyWorld = (2 * cellH) / Math.max(heartRadiusPx, 1);
    for (let hi = 0; hi < heartCellsList.length; hi++) {
      const idx = heartCellsList[hi];
      const row = (idx / cols) | 0;
      const col = idx - row * cols;
      heartDither[idx] = (hash2D(col, row, 991) - .5) * .16;

      const dL = col > 0 ? heartDepth[idx - 1] : 0;
      const dR = col < cols - 1 ? heartDepth[idx + 1] : 0;
      const dU = row > 0 ? heartDepth[idx - cols] : 0;
      const dD = row < rows - 1 ? heartDepth[idx + cols] : 0;

      // Also blend a 2-cell wider stencil when inside interior to smooth grid quantization
      const dL2 = col > 1 ? heartDepth[idx - 2] : dL;
      const dR2 = col < cols - 2 ? heartDepth[idx + 2] : dR;
      const dU2 = row > 1 ? heartDepth[idx - cols * 2] : dU;
      const dD2 = row < rows - 2 ? heartDepth[idx + cols * 2] : dD;

      const slopeXRaw = (dR - dL) / dxWorld * 0.55 + ((dR2 - dL2) / (dxWorld * 2)) * 0.45;
      const cleftDamp = coordHz[idx] > 0.36 ? smoothstep(0.0, 0.08, Math.abs(coordHx[idx])) : 1.0;
      const slopeX = slopeXRaw * cleftDamp;
      const slopeY = (dU - dD) / dyWorld * 0.55 + ((dU2 - dD2) / (dyWorld * 2)) * 0.45;

      // Blend slope normals with an analytical spherical cushion normal so lighting glides
      // smoothly across the z=0 implicit seam and x=0 cleft with zero sharp steps
      const gnx = -slopeX * 0.58 + coordHx[idx] * 0.48;
      const gny = -slopeY * 0.58 + (coordHz[idx] - 0.24) * 0.48;
      const gnz = 1.24;
      const len = Math.hypot(gnx, gny, gnz) || 1.0;
      const nx = gnx / len, ny = gny / len, nz = gnz / len;
      normX[idx] = nx;
      normY[idx] = ny;
      normZ[idx] = nz;
      const key = Math.max(0, nx * KEY_X + ny * KEY_Y + nz * KEY_Z);
      const bounce = Math.max(0, nx * .45 + ny * .42 + nz * .48) * .36;
      const halfway = Math.max(0, nx * HALF_X + ny * HALF_Y + nz * HALF_Z);
      const depth = edgeDist[idx];
      const satin = halfway ** 11 * (.36 + .64 * depth);
      const rim = smoothstep(0, .52, depth);
      lobeLighting[idx] = (.62 * key + .44 * bounce + .46 * satin) * (.40 + .60 * rim);
    }

    // Soft feathered elliptical contrast cradle behind center block typography
    const midVC = (blockBounds.minCol + blockBounds.maxCol) * 0.5;
    const midVR = (blockBounds.minRow + blockBounds.maxRow) * 0.5;
    const rxCradle = Math.max(10, (blockBounds.maxCol - blockBounds.minCol) * 0.54 + 4.5);
    const ryCradle = Math.max(7, (blockBounds.maxRow - blockBounds.minRow) * 0.56 + 3.5);
    for (let row = 0; row < rows; row++) {
      const rowOff = row * cols;
      const ey = (row - midVR) / ryCradle;
      for (let col = 0; col < cols; col++) {
        const idx = rowOff + col;
        if (!insideMask[idx]) continue;
        const ex = (col - midVC) / rxCradle;
        const rad = Math.hypot(ex, ey);
        vignetteMask[idx] = 1 - smoothstep(0.45, 1.38, rad);
      }
    }
  }

  function buildParticles() {
    particles = [];
    if (blockCells.length === 0 || heartCellsList.length === 0) return;

    const { specIvory, specRose, midBright } = config.colors;
    const targetPoolLen = heartCellsList.length;
    const maxCount = Math.min(720, Math.max(blockCells.length, 460));
    const step = Math.max(1, blockCells.length / maxCount);

    for (let i = 0; i < blockCells.length; i += step) {
      const bc = blockCells[Math.floor(i)];
      const rPick = hash2D(bc.col, bc.row, 577);
      const tIdx = heartCellsList[Math.floor(rPick * targetPoolLen) % targetPoolLen];
      const tRow = (tIdx / cols) | 0;
      const tCol = tIdx - tRow * cols;

      const t = bc.vFrac;
      const r0 = t < 0.5 ? lerp(specIvory[0], specRose[0], t * 2) : lerp(specRose[0], midBright[0], (t - 0.5) * 2);
      const g0 = t < 0.5 ? lerp(specIvory[1], specRose[1], t * 2) : lerp(specRose[1], midBright[1], (t - 0.5) * 2);
      const b0 = t < 0.5 ? lerp(specIvory[2], specRose[2], t * 2) : lerp(specRose[2], midBright[2], (t - 0.5) * 2);

      particles.push({
        sCol: bc.col,
        sRow: bc.row,
        tCol,
        tRow,
        delay: hash2D(bc.col, bc.row, 907) * 0.55,
        spin: (hash2D(bc.col, bc.row, 431) > 0.5 ? 1 : -1) * (1.1 + hash2D(bc.col, bc.row, 619) * 1.4),
        arcSide: (hash2D(bc.col, bc.row, 701) - 0.5) * 2.0,
        r0,
        g0,
        b0,
        rand: hash2D(bc.col, bc.row, 811),
      });
    }
  }

  function buildPhrasesLayout() {
    activePhrases = [];
    const phrases = Array.isArray(config.phrases) ? config.phrases : HEART_CONFIG.phrases;
    const isPortrait = viewH > viewW * 1.15;
    const fontPx = clamp(heartRadiusPx * (isPortrait ? 0.044 : 0.048), 7.2, 13.5);
    phraseFontCss = `600 ${fontPx.toFixed(1)}px ${FONT_FAMILY}`;
    ctx.font = phraseFontCss;

    const charAdvance = fontPx * 0.60;
    const centerBlockTopY = blockBounds.minRow * cellH - fontPx * 0.65;
    const centerBlockBotY = blockBounds.maxRow * cellH + fontPx * 0.75;
    const centerBlockLeftX = blockBounds.minCol * cellW - fontPx * 0.4;
    const centerBlockRightX = blockBounds.maxCol * cellW + fontPx * 0.4;

    for (let i = 0; i < phrases.length && i < PHRASE_SLOTS.length; i++) {
      const slot = PHRASE_SLOTS[i];
      const text = phrases[i];
      if (!text) continue;

      let px = centerX + slot.hx * heartRadiusPx;
      let py = centerY - (slot.hz - 0.08) * heartRadiusPx;

      // Clamp half-width inside safe heart contour margins so no phrase leaks outside edge
      const textW = text.length * charAdvance;
      const halfW = textW * 0.5;
      const hz = slot.hz;

      // Find horizontal safe bounds at this heart altitude hz (margin inward by ~0.12)
      let safeMaxAbsHx = 0.0;
      for (let probe = 0.96; probe >= 0.05; probe -= 0.03) {
        if (evalHeartImplicit(probe, 0.18, hz) < -0.02) {
          safeMaxAbsHx = probe;
          break;
        }
      }
      const maxXFromHeart = centerX + safeMaxAbsHx * heartRadiusPx - 6;
      const minXFromHeart = centerX - safeMaxAbsHx * heartRadiusPx + 6;

      if (slot.rowBand === "wingL" || slot.rowBand === "wingR") {
        // Nudge wings cleanly between center greeting box and outer heart flank
        if (slot.hx < 0) {
          const bandRight = centerBlockLeftX - 6;
          const bandLeft = minXFromHeart;
          if (bandRight - bandLeft >= textW * 0.85) {
            px = clamp(px, bandLeft + halfW, bandRight - halfW);
          } else {
            // Pull slightly outward within lobe or shift smoothly
            px = Math.max(bandLeft + halfW, centerBlockLeftX - halfW - 4);
          }
        } else {
          const bandLeft = centerBlockRightX + 6;
          const bandRight = maxXFromHeart;
          if (bandRight - bandLeft >= textW * 0.85) {
            px = clamp(px, bandLeft + halfW, bandRight - halfW);
          } else {
            px = Math.min(bandRight - halfW, centerBlockRightX + halfW + 4);
          }
        }
      } else {
        // Upper lobes / lower taper: ensure phrase spans comfortably inside heart left/right margins
        if (slot.rowBand === "lobeL") {
          px = clamp(px, minXFromHeart + halfW, centerX - 10 - halfW * 0.35);
          if (py > centerBlockTopY && px + halfW > centerBlockLeftX) {
            py = centerBlockTopY - fontPx * 0.6;
          }
        } else if (slot.rowBand === "lobeR") {
          px = clamp(px, centerX + 10 + halfW * 0.35, maxXFromHeart - halfW);
          if (py > centerBlockTopY && px - halfW < centerBlockRightX) {
            py = centerBlockTopY - fontPx * 0.6;
          }
        } else {
          // Taper / tip: keep below greeting block & clamped inside narrow lower contour
          if (py < centerBlockBotY) py = centerBlockBotY + 4;
          const room = Math.max(0, (maxXFromHeart - minXFromHeart) * 0.5);
          if (halfW > room && slot.hx !== 0) {
            px = centerX + Math.sign(slot.hx) * Math.max(0, room - halfW);
          }
          px = clamp(px, minXFromHeart + halfW, maxXFromHeart - halfW);
        }
      }

      // Final verification clamp inside safe left/right heart bounds at actual py
      const actHz = (centerY - py) / Math.max(heartRadiusPx, 1) + 0.08;
      let maxProbe = 0.0;
      for (let pr = 0.98; pr >= 0.04; pr -= 0.03) {
        if (evalHeartImplicit(pr, 0.14, actHz) < 0.0) {
          maxProbe = pr;
          break;
        }
      }
      const safeR = centerX + maxProbe * heartRadiusPx - 5;
      const safeL = centerX - maxProbe * heartRadiusPx + 5;
      if (textW <= safeR - safeL) {
        px = clamp(px, safeL + halfW, safeR - halfW);
      } else {
        px = centerX;
      }

      activePhrases.push({
        text,
        x: px,
        y: py,
        fontPx,
        delay: (i / Math.max(phrases.length - 1, 1)) * 1.45 + hash2D(i, 19, 97) * 0.35,
        seed: 71 + i * 31,
      });
    }
  }

  function buildRainColumns() {
    const rainCols = [];
    const strideCols = Math.max(2, Math.round(9 / cellW));
    for (let c = 0; c < cols; c += strideCols) {
      const uX = Math.abs(((c + 0.5) / Math.max(1, cols)) * 2 - 1);
      const edgeFade = 1 - smoothstep(0.76, 0.99, uX);
      if (edgeFade <= 0.05 || hash2D(c, 5, 401) < 0.22) continue;
      rainCols.push({
        col: c,
        speed: 5.5 + hash2D(c, 11, 401) * 6.0, // 5.5 to 11.5 rows/sec
        startRow: hash2D(c, 17, 401) * (rows + 20),
        len: 7 + ((hash2D(c, 23, 401) * 10) | 0), // 7 to 16 cells
        bright: hash2D(c, 29, 401),
        phase: c * 0.35 + hash2D(c, 37, 401) * 0.9,
        edgeFade,
      });
    }
    drawRain = makeRainLayer({ rainCols, cellW, cellH, dpr, rows });
  }

  function buildPhraseMask() {
    phraseMask = new Float32Array(cols * rows);
    for (const phrase of activePhrases) {
      const halfW = (phrase.text.length * phrase.fontPx * .38 + 15) / cellW;
      const halfH = phrase.fontPx * 1.24 / cellH;
      const x = phrase.x / cellW, y = phrase.y / cellH;
      const left = Math.max(0, Math.floor(x - halfW));
      const top = Math.max(0, Math.floor(y - halfH));
      const right = Math.min(cols, Math.ceil(x + halfW));
      const bottom = Math.min(rows, Math.ceil(y + halfH));
      for (let row = top; row < bottom; row++) {
        const dy = (row + .5 - y) / halfH;
        for (let col = left; col < right; col++) {
          const dx = (col + .5 - x) / halfW;
          const idx = row * cols + col;
          const weight = 1 - smoothstep(.08, 1, dx * dx + dy * dy);
          phraseMask[idx] = Math.max(phraseMask[idx], weight);
        }
      }
    }
  }

  function buildRasterOffsets() {
    const bw = brightCanvas.width, bh = brightCanvas.height;
    rasterOffsets = new Int32Array(cols * rows).fill(-1);
    bloomOffsets = new Uint32Array(cols * rows);
    for (let row = 0; row < rows; row++) {
      const y = Math.round((row + .5) * cellH * rasterScale);
      if (y < glyphPadY || y >= frameH - glyphPadY) continue;
      const glowY = clamp(Math.floor(row * bh / rows), 1, bh - 2);
      for (let col = 0; col < cols; col++) {
        const x = Math.round((col + .5) * cellW * rasterScale);
        if (x < glyphPadX || x >= frameW - glyphPadX) continue;
        const idx = row * cols + col;
        rasterOffsets[idx] = (y * frameW + x) * 4;
        const glowX = clamp(Math.floor(col * bw / cols), 1, bw - 2);
        bloomOffsets[idx] = (glowY * bw + glowX) * 4;
      }
    }
  }

  function resize() {
    const parent = canvas.parentElement;
    const width = (parent && parent.clientWidth) || document.documentElement.clientWidth || window.innerWidth || 1440;
    const height = (parent && parent.clientHeight) || document.documentElement.clientHeight || window.innerHeight || 900;

    viewW = Math.max(200, width);
    viewH = Math.max(200, height);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    rasterScale = Math.max(1.5, dpr);

    canvas.width = Math.floor(viewW * dpr);
    canvas.height = Math.floor(viewH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const isPortrait = viewH > viewW * 1.15;
    // Target ~4.5px x 5.8px cell pitch on 1440x900 desktop; clean compact scaling on 390x844 mobile
    cellW = clamp(viewW / (isPortrait ? 102 : 316), 3.6, 5.2);
    cellH = cellW * (5.8 / 4.5);

    cols = Math.max(40, Math.floor(viewW / cellW));
    rows = Math.max(40, Math.floor(viewH / cellH));

    centerX = viewW * 0.5;
    centerY = viewH * (isPortrait ? 0.52 : 0.51);
    const maxWHeart = viewW * (isPortrait ? 0.38 : 0.255);
    const maxHHeart = viewH * (isPortrait ? 0.28 : 0.34);
    heartRadiusPx = clamp(Math.min(maxWHeart, maxHHeart), 95, 310);

    const total = cols * rows;
    cellR = new Uint8Array(total);
    cellG = new Uint8Array(total);
    cellB = new Uint8Array(total);
    cellGlyph = new Uint8Array(total);
    cellAlpha = new Uint8Array(total);
    cellGloss = new Float32Array(total);
    shellProjection = null;
    shellX = new Float32Array(cols);
    shellZoom = new Float32Array(cols);

    frameW = Math.ceil(cols * cellW * rasterScale) + 2;
    frameH = Math.ceil(rows * cellH * rasterScale) + 2;
    frameCanvas.width = frameW;
    frameCanvas.height = frameH;
    frameImageData = frameCtx.createImageData(frameW, frameH);
    frameData = new Uint8Array(frameImageData.data.buffer);
    frameU32 = new Uint32Array(frameData.buffer);

    const bw = Math.max(48, Math.floor(cols / 3));
    const bh = Math.max(48, Math.floor(rows / 3));
    brightCanvas.width = bw;
    brightCanvas.height = bh;
    brightImageData = brightCtx.createImageData(bw, bh);
    brightU32 = new Uint32Array(brightImageData.data.buffer);

    const shellHalf = Math.ceil(1.28 * heartRadiusPx * dpr) / dpr;
    const shellLeft = Math.max(0, Math.floor((centerX - shellHalf) * rasterScale));
    const shellTop = Math.max(0, Math.floor((centerY - shellHalf) * rasterScale));
    const shellRight = Math.min(frameW, Math.ceil((centerX + shellHalf) * rasterScale));
    const shellBottom = Math.min(frameH, Math.ceil((centerY + shellHalf) * rasterScale));
    shellBounds = [shellLeft, shellTop, shellRight - shellLeft, shellBottom - shellTop];
    buildGlyphAtlas();
    buildRasterOffsets();
    buildGreetingGeometry();
    buildHeartField();
    heartContour = locketContour(heartRadiusPx);
    closedSilhouette = heartSilhouette(heartContour);
    buildParticles();
    buildPhrasesLayout();
    buildPhraseMask();
    buildRainColumns();
  }

  function spawnSpark(nowT) {
    for (let i = 0; i < MAX_SPARKS; i++) {
      if (sparkActive[i]) continue;
      if (heartCellsList.length === 0) return;

      sparkRng = (sparkRng + 1) & 4095;
      const r1 = hash2D(sparkRng, i, 613);
      const r2 = hash2D(sparkRng, i, 719);
      const r3 = hash2D(sparkRng, i, 823);

      // Spawn along outer and lower contour of heart; above center spreads gently across flanks
      const ang = (r1 - 0.5) * Math.PI * 1.98;
      const hx = Math.sin(ang) * lerp(0.84, 1.14, r2);
      const hz = Math.cos(ang) * lerp(0.58, 1.02, r3) + 0.04;
      sparkActive[i] = 1;
      sparkX[i] = centerX + hx * heartRadiusPx;
      sparkY[i] = centerY - (hz - 0.08) * heartRadiusPx;
      sparkVx[i] = (r2 - 0.5) * 18.0;
      sparkVy[i] = -(24.0 + r3 * 34.0); // drift lazily upward
      sparkAge[i] = 0;
      sparkLife[i] = 1.6 + r1 * 2.0;
      sparkKind[i] = i % 3;
      sparkPhase[i] = r2 * Math.PI * 2 + nowT;
      return;
    }
  }

  function updateSparks(dt, nowT, activeStrength) {
    if (activeStrength > 0.1) {
      sparkSpawnAccum += dt * 16.0 * activeStrength;
      while (sparkSpawnAccum >= 1.0) {
        sparkSpawnAccum -= 1.0;
        spawnSpark(nowT);
      }
    }

    for (let i = 0; i < MAX_SPARKS; i++) {
      if (!sparkActive[i]) continue;
      sparkAge[i] += dt;
      if (sparkAge[i] >= sparkLife[i]) {
        sparkActive[i] = 0;
        continue;
      }
      const sway = Math.sin(nowT * 2.6 + sparkPhase[i]) * 14.0;
      sparkX[i] += (sparkVx[i] + sway) * dt;
      sparkY[i] += sparkVy[i] * dt;
      sparkVx[i] *= Math.exp(-1.2 * dt);
    }
  }

  function shadeWaveSurface(aura, { fade = 1, blockShade = 0, phraseShade = 0, pose } = {}) {
    if (pose && shellProjection !== pose) {
      for (let col = 0; col < cols; col++) {
        const x = (col + .5) * cellW - centerX;
        const point = pose.project(x < 0 ? -1 : 1, x, 0);
        shellX[col] = point.x / heartRadiusPx;
        shellZoom[col] = point.zoom;
      }
      shellProjection = pose;
    }

    const radialTime = elapsedTime * 2.8;
    const cycle = (elapsedTime * 1.20) % 1;
    const lub = (cycle - .14) / .065, dub = (cycle - .31) / .085;
    const beat = Math.exp(-lub * lub) + .65 * Math.exp(-dub * dub);
    const beatAmount = pose ? .42 : 1;
    const cosT = pose ? pose.cosine : 1;
    const sinT = pose ? pose.sine : 0;
    const tiltShade = pose ? .87 + .13 * Math.abs(cosT) : 1;
    const { specRose } = config.colors;
    const blushPeak = [255, 228, 230]; // #ffe4e6

    for (let i = 0; i < heartCellsList.length; i++) {
      const idx = heartCellsList[i];
      const x = coordHx[idx], y = coordHz[idx] - .08, depth = edgeDist[idx];
      const distance = distC[idx];
      const crest = .5 + .5 * Math.sin(distance * 7.8 - radialTime);
      const radial = crest * crest * crest;

      const nx0 = normX[idx], ny0 = normY[idx], nz0 = normZ[idx];
      const side = x < 0 ? -1 : 1;
      const nx = pose ? nx0 * cosT + side * nz0 * sinT : nx0;
      const ny = ny0;
      const nz = pose ? -side * nx0 * sinT + nz0 * cosT : nz0;

      const blockCradle = blockShade * vignetteMask[idx];
      const phraseCradle = phraseShade * phraseMask[idx];
      const cradle = Math.max(blockCradle, phraseCradle);

      let gaussian = 0;
      let ptrPhase = 0;
      if (aura.influence > 0) {
        const col = pose ? idx % cols : 0;
        const dx = aura.x - (pose ? shellX[col] : x);
        const dy = aura.y - (pose ? y * shellZoom[col] : y);
        gaussian = Math.exp(-(dx * dx + dy * dy) / AURA_FALLOFF);
        ptrPhase = gaussian * aura.influence * 1.15;
      }

      const waveRaw =
        Math.sin(nx * 3.4 + elapsedTime * 1.45 + ptrPhase) *
        Math.cos(ny * 3.1 - elapsedTime * 1.15 - ptrPhase * 0.6) +
        0.5 * Math.sin((nx + ny) * 4.2 - elapsedTime * 1.9 + ptrPhase * 0.45);
      const shimmer = clamp(0.5 + waveRaw * 0.34, 0, 1);

      let baseLobe = lobeLighting[idx];
      if (pose) {
        const keyR = Math.max(0, nx * KEY_X + ny * KEY_Y + nz * KEY_Z);
        const bounceR = Math.max(0, nx * .45 + ny * .42 + nz * .48) * .36;
        const wrapR = Math.max(0, 0.30 + 0.55 * (nx * KEY_X + ny * KEY_Y + Math.abs(nz) * KEY_Z));
        const rimR = smoothstep(0, .52, depth);
        const rotLight = (.62 * keyR + .44 * bounceR + .32 * wrapR) * (.42 + .58 * rimR);
        baseLobe = lerp(baseLobe, rotLight, 0.58);
      }

      const crown = smoothstep(.08, .77, y);
      const cushion = smoothstep(0, .52, depth);
      const wave = .10 * radial + .27 * shimmer * (.56 + .44 * crown) + .04 * crown * cushion;
      const pulse = beat * beatAmount * (.10 + .08 * (1 - distance));
      const light = baseLobe * 0.72 * tiltShade + wave + pulse;
      const tone = (smoothstep(.04, 1.08, light) * 255 | 0) * 3;

      let gain = 0;
      let tierBoost = 0;
      if (gaussian > 0.002) {
        const modulation = .45 + .55 * (.70 * shimmer + .30 * radial);
        gain = MAX_AURA_GAIN * gaussian * aura.influence * modulation * (1 - .68 * cradle);
        tierBoost = gaussian * aura.influence * 1.85 * (1 - .75 * cradle);
      }
      // Amplifies +45% toward soft rose-pink -> blush-ivory inside feathered Gaussian envelope
      const exposure = Math.min(1 - .82 * blockCradle, 1 - .70 * phraseCradle) * Math.max(.52, fade);
      cellR[idx] = liftRose(waveRamp[tone], specRose[0], blushPeak[0], shimmer, gain) * exposure;
      cellG[idx] = liftRose(waveRamp[tone + 1], specRose[1], blushPeak[1], shimmer, gain) * exposure;
      cellB[idx] = liftRose(waveRamp[tone + 2], specRose[2], blushPeak[2], shimmer, gain) * exposure;

      const density = (light + heartDither[idx]) * 8.4 + tierBoost - blockCradle * 3.1 - phraseCradle * 1.4;
      cellGlyph[idx] = DENSITY_RAMP[clamp(density | 0, 0, 9)];
      // A faint upper-lobe glow precedes the solid heart on the original reveal schedule.
      const prelude = .32 * (1 - fade) * crown * cushion * (.42 + .58 * radial) * (.56 + .44 * shimmer);
      cellAlpha[idx] = 255 * (fade + prelude) * smoothstep(.02, .24, depth + .12);
      cellGloss[idx] = (.16 * radial + .24 * shimmer + .14 * gaussian * aura.influence) * (1 - cradle) * fade;
    }
  }

  function rasterizeAscii(shellOnly = false) {
    frameU32.fill(0);
    brightU32.fill(0);
    const brightData = brightImageData.data;
    const count = shellOnly ? heartCellsList.length : cellAlpha.length;
    for (let i = 0; i < count; i++) {
      const idx = shellOnly ? heartCellsList[i] : i;
      const alpha = cellAlpha[idx];
      const offset = rasterOffsets[idx];
      if (alpha < 12 || offset < 0) continue;

      const r = GAMMA_LUT[cellR[idx]];
      const g = GAMMA_LUT[cellG[idx]];
      const b = GAMMA_LUT[cellB[idx]];
      const glyph = cellGlyph[idx];
      const pixels = glyphOffsets[glyph];
      const coverage = glyphAlphas[glyph];
      const opacity = alpha / 255;
      for (let k = 0; k < pixels.length; k++) {
        const a = (coverage[k] * opacity) | 0;
        if (a < 6) continue;
        const pixel = offset + pixels[k];
        // Most pixels belong to one glyph. Compose overlaps in straight alpha.
        const rear = frameData[pixel + 3] * (1 - a / 255);
        const combined = a + rear;
        if (rear > 0) {
          frameData[pixel] = (r * a + frameData[pixel] * rear) / combined;
          frameData[pixel + 1] = (g * a + frameData[pixel + 1] * rear) / combined;
          frameData[pixel + 2] = (b * a + frameData[pixel + 2] * rear) / combined;
        } else {
          frameData[pixel] = r;
          frameData[pixel + 1] = g;
          frameData[pixel + 2] = b;
        }
        frameData[pixel + 3] = Math.round(combined);
      }

      const lum = ((r * 77 + g * 150 + b * 29) >> 8) / 255;
      const gloss = cellGloss[idx];
      if ((lum > .38 || gloss > .20) && alpha > 90) {
        const pixel = bloomOffsets[idx];
        const gain = clamp(((lum - .30) * 1.05 + gloss * .43) * opacity, 0, 1);
        brightData[pixel] = Math.max(brightData[pixel], (r * gain) | 0);
        brightData[pixel + 1] = Math.max(brightData[pixel + 1], (g * gain) | 0);
        brightData[pixel + 2] = Math.max(brightData[pixel + 2], (b * gain) | 0);
        brightData[pixel + 3] = Math.max(brightData[pixel + 3], (165 * gain) | 0);
      }
    }
    if (shellOnly) frameCtx.putImageData(frameImageData, 0, 0, ...shellBounds);
    else frameCtx.putImageData(frameImageData, 0, 0);
    brightCtx.putImageData(brightImageData, 0, 0);
  }

  function drawAscii(target, x, y) {
    const width = frameW / rasterScale, height = frameH / rasterScale;
    target.globalCompositeOperation = "source-over";
    target.globalAlpha = 1;
    target.imageSmoothingEnabled = true;
    target.drawImage(frameCanvas, x, y, width, height);
    target.globalCompositeOperation = "screen";
    target.globalAlpha = .44;
    target.drawImage(brightCanvas, x, y, width, height);
  }

  function renderFrame(aura) {
    if (!frameImageData || !brightImageData || cols === 0 || rows === 0) return;

    const T = config.timings;
    cellAlpha.fill(0);
    cellGloss.fill(0);

    const heartFade = smoothstep(T.phase1End + 0.55, T.phase2End - 0.25, elapsed);
    const { specIvory } = config.colors;

    // Text readability hold window (Phase 3 -> Phase 4 -> Phase 5)
    let blockAlpha = 0;
    let phraseGlobalFade = 0;
    let vignetteFactor = 0;

    if (elapsed < T.phase1End) {
      blockAlpha = 1.0;
    } else if (elapsed < T.phase2End) {
      blockAlpha = 1.0 - smoothstep(T.phase1End, T.phase1End + 0.35, elapsed);
    } else if (elapsed < T.holdEnd) {
      // Phase 3 re-reveal (t=4.8 -> 6.4) and 10-second hold (8.0 -> 18.0)
      blockAlpha = smoothstep(T.phase2End + 0.1, T.phase2End + 1.5, elapsed);
      phraseGlobalFade = 1.0;
      vignetteFactor = blockAlpha * 0.88;
    } else if (elapsed < T.fadeEnd) {
      // Phase 5 smooth shimmer fade-out of all text over 2.5s (18.0 -> 20.5)
      const fadeOutT = smoothstep(T.holdEnd, T.fadeEnd, elapsed);
      blockAlpha = 1.0 - fadeOutT;
      phraseGlobalFade = 1.0 - fadeOutT;
      vignetteFactor = blockAlpha * 0.88;
    }

    shadeWaveSurface(aura, {
      fade: heartFade,
      blockShade: vignetteFactor,
      phraseShade: .85 * phraseGlobalFade * smoothstep(T.phase2End, T.phase2End + 1.2, elapsed),
    });

    // 3. Phase 2: Swirling ASCII Particles with curved comet tails (2.2s -> 4.8s)
    if (elapsed >= T.phase1End - 0.1 && elapsed <= T.phase2End + 0.15) {
      const swirlSpan = Math.max(0.5, T.phase2End - T.phase1End);
      const uSwirl = clamp((elapsed - T.phase1End) / swirlSpan, 0, 1);
      const tailLags = [0.11, 0.06, 0.0]; // 3-step glowing comet trail

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const pDur = 0.62;
        const pProgress = (uSwirl - p.delay * 0.72) / pDur;
        if (pProgress < 0 || pProgress > 1.15) continue;

        for (let tl = 0; tl < tailLags.length; tl++) {
          const lag = tailLags[tl];
          const tEff = clamp(pProgress - lag, 0, 1);
          const e = tEff * tEff * (3 - 2 * tEff);
          const fadeTail = (tl === 2 ? 1.0 : tl === 1 ? 0.56 : 0.28) * (1 - smoothstep(0.84, 1.0, pProgress));
          if (fadeTail <= 0.04) continue;

          // Curved spiral vector swirl relative to heart center
          const cx0 = p.sCol * cellW - centerX;
          const cy0 = p.sRow * cellH - centerY;
          const cx1 = p.tCol * cellW - centerX;
          const cy1 = p.tRow * cellH - centerY;

          const baseX = lerp(cx0, cx1, e);
          const baseY = lerp(cy0, cy1, e);
          const arch = Math.sin(e * Math.PI);
          const ang = arch * p.spin * 1.45;
          const ca = Math.cos(ang), sa = Math.sin(ang);
          const rx = baseX * ca - baseY * sa;
          const ry = baseX * sa + baseY * ca + p.arcSide * arch * heartRadiusPx * 0.14;

          const col = Math.round((centerX + rx) / cellW);
          const row = Math.round((centerY + ry) / cellH);
          if (col < 0 || col >= cols || row < 0 || row >= rows) continue;

          const idx = row * cols + col;
          const r = lerp(p.r0, specIvory[0], arch * 0.4) * fadeTail;
          const g = lerp(p.g0, specIvory[1], arch * 0.4) * fadeTail;
          const b = lerp(p.b0, specIvory[2], arch * 0.4) * fadeTail;

          cellR[idx] = Math.max(cellR[idx], clamp(r, 0, 255) | 0);
          cellG[idx] = Math.max(cellG[idx], clamp(g, 0, 255) | 0);
          cellB[idx] = Math.max(cellB[idx], clamp(b, 0, 255) | 0);
          cellGlyph[idx] = tl === 2 ? (p.rand > 0.5 ? 6 : 7) : tl === 1 ? 4 : 2;
          cellAlpha[idx] = Math.max(cellAlpha[idx], Math.min(255, (fadeTail * 255) | 0));
        }
      }
    }

    // 4. Block Typography "I love you" (Phase 1 decode -> Phase 3/4 re-reveal -> Phase 5 shimmer fade)
    if (blockAlpha > 0.01) {
      const isPhase1 = elapsed < T.phase1End + 0.1;
      const isPhase5 = elapsed >= T.holdEnd;
      const isOnHeart = elapsed >= T.phase2End;
      const scrambleTick = Math.floor(elapsed * 24);
      const decodeDur = Math.max(0.8, T.phase1End - 0.55);
      const fadeProgress = isPhase5 ? clamp((elapsed - T.holdEnd) / Math.max(0.5, T.fadeEnd - T.holdEnd), 0, 1) : 0;

      for (let i = 0; i < blockCells.length; i++) {
        const bc = blockCells[i];
        let localVis = blockAlpha;
        let locked = true;

        if (isPhase1) {
          const tCell = clamp((elapsed - bc.delay * 1.15) / (decodeDur * 0.68), 0, 1);
          if (tCell <= 0.02) continue;
          locked = tCell >= 0.86;
          localVis *= smoothstep(0.0, 0.35, tCell);
        } else if (isPhase5) {
          // Delicate ASCII shimmer-dissolve mirroring Phase 1 scramble!
          const dissPoint = (1 - bc.uFrac) * 0.42 + bc.rand * 0.38;
          const pCell = clamp((fadeProgress - dissPoint) / 0.34, 0, 1);
          if (pCell >= 1.0) continue;
          locked = pCell <= 0.08;
          localVis = 1 - pCell;
        }

        const idx = bc.row * cols + bc.col;
        const t = bc.vFrac;
        let r, g, b;
        if (isOnHeart) {
          r = lerp(255, 251, t * 0.72);
          g = lerp(246, 214, t * 0.72);
          b = lerp(249, 234, t * 0.72);
        } else if (t < 0.48) {
          const f = t / 0.48;
          r = lerp(255, 249, f);
          g = lerp(245, 168, f);
          b = lerp(248, 212, f);
        } else {
          const f = (t - 0.48) / 0.52;
          r = lerp(249, 244, f);
          g = lerp(168, 63, f);
          b = lerp(212, 94, f);
        }

        // Brief bright specular flash while unlocking or dissolving
        if (!locked) {
          const flash = 0.25 + 0.75 * hash2D(i, scrambleTick, 193);
          r = lerp(r, 255, flash * 0.55);
          g = lerp(g, 245, flash * 0.55);
          b = lerp(b, 250, flash * 0.55);
          cellGlyph[idx] = Math.floor(hash2D(bc.col, bc.row + scrambleTick, 337) * ASCII_CHARS.length) % ASCII_CHARS.length;
        } else {
          // Uniform dense solid characters (# on tight 1-cell mobile grid, #/@ on desktop)
          const singleStroke = blockBounds.maxCol - blockBounds.minCol < 48;
          cellGlyph[idx] = isOnHeart
            ? (singleStroke ? 7 : ((bc.col + bc.row) & 1 ? 7 : 9))
            : BLOCK_GLYPH_CHARS[(bc.col + bc.row) % BLOCK_GLYPH_CHARS.length];
        }

        cellR[idx] = clamp(isOnHeart && localVis > 0.96 ? r : lerp(cellR[idx], r, localVis), 0, 255) | 0;
        cellG[idx] = clamp(isOnHeart && localVis > 0.96 ? g : lerp(cellG[idx], g, localVis), 0, 255) | 0;
        cellB[idx] = clamp(isOnHeart && localVis > 0.96 ? b : lerp(cellB[idx], b, localVis), 0, 255) | 0;
        cellAlpha[idx] = Math.max(cellAlpha[idx], Math.min(255, (localVis * 255) | 0));
        cellGloss[idx] *= 1 - localVis;
      }
    }

    // 5. Blit the glyphs and the low-resolution screen bloom before adding text.
    rasterizeAscii();
    if (heartFade > 0) {
      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.fillStyle = config.colors.bg;
      ctx.globalAlpha = .98 * heartFade;
      ctx.fill(closedSilhouette);
      ctx.restore();
    }
    drawAscii(ctx, 0, 0);

    // 6. Phase 3 -> 5: Crisp Decoded Multilingual Love Phrases Inside Heart Silhouette
    if (phraseGlobalFade > 0.01 && elapsed >= T.phase2End) {
      const typeTime = elapsed - T.phase2End;
      const isPhase5 = elapsed >= T.holdEnd;
      const fadeT = isPhase5 ? clamp((elapsed - T.holdEnd) / Math.max(0.5, T.fadeEnd - T.holdEnd), 0, 1) : 0;
      const scramTick = Math.floor(elapsed * 20);

      ctx.save();
      ctx.globalCompositeOperation = "source-over";
      ctx.font = phraseFontCss;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      for (let i = 0; i < activePhrases.length; i++) {
        const ph = activePhrases[i];
        const wordElapsed = typeTime - ph.delay;
        if (wordElapsed <= 0) continue;

        const charsPerSec = 18.0;
        const revealed = Math.min(ph.text.length, Math.floor(wordElapsed * charsPerSec) + 1);
        const rawStr = ph.text.slice(0, revealed);
        if (!rawStr) continue;

        let displayStr = rawStr;
        let alpha = 1.0;

        if (isPhase5) {
          const wDiss = (i / Math.max(activePhrases.length - 1, 1)) * 0.35;
          const pFade = clamp((fadeT - wDiss) / 0.65, 0, 1);
          if (pFade >= 0.99) continue;
          alpha = 1 - pFade;
          if (pFade > 0.12) {
            // Scramble characters progressively as the phrase dissolves smoothly
            let out = "";
            for (let c = 0; c < rawStr.length; c++) {
              const ch = rawStr[c];
              if (ch === " ") {
                out += " ";
                continue;
              }
              const rC = hash2D(c, ph.seed + scramTick, 509);
              if (rC < pFade * 0.95) {
                out += rC < pFade * 0.45 ? " " : SCRAMBLE_POOL[((rC * 97) | 0) % SCRAMBLE_POOL.length];
              } else {
                out += ch;
              }
            }
            displayStr = out;
          }
        } else if (revealed < ph.text.length) {
          // Active typewriter scramble on trailing character while decoding
          const scIdx = (scramTick + i * 7) % SCRAMBLE_POOL.length;
          displayStr = rawStr.slice(0, -1) + SCRAMBLE_POOL[scIdx];
        }

        // Soft radial dark backdrop halo behind each phrase + crisp white/blush text
        const haloRx = Math.max(18, displayStr.length * ph.fontPx * 0.36 + 10);
        const haloRy = ph.fontPx * 0.92;
        ctx.save();
        ctx.translate(ph.x, ph.y);
        ctx.scale(1, haloRy / haloRx);
        const haloGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, haloRx);
        haloGrad.addColorStop(0, "rgba(5, 5, 7, 0.78)");
        haloGrad.addColorStop(0.55, "rgba(5, 5, 7, 0.42)");
        haloGrad.addColorStop(1, "rgba(5, 5, 7, 0)");
        ctx.globalAlpha = alpha * 0.95;
        ctx.fillStyle = haloGrad;
        ctx.beginPath();
        ctx.arc(0, 0, haloRx, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.globalAlpha = alpha;
        ctx.shadowColor = "rgba(5, 5, 7, 0.98)";
        ctx.shadowBlur = 7;
        ctx.fillStyle = i % 2 === 0 ? "#ffffff" : "#fff5f8";
        ctx.fillText(displayStr, ph.x, ph.y);
        ctx.shadowBlur = 0;
        ctx.globalAlpha = alpha * 0.85;
        ctx.fillText(displayStr, ph.x, ph.y);
      }
      ctx.restore();
    }

    // 7. Floating Rising Rose-Pink & Ivory Ember Sparks Around Heart Perimeter
    if (elapsed >= T.phase2End - 0.5) {
      ctx.save();
      ctx.globalCompositeOperation = "source-over";
      ctx.font = `600 11px ${FONT_FAMILY}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const sparkGlyphs = elapsed >= T.fadeEnd ? ["*", "·", "+"] : ["*", "·", "+", "."];
      const sparkColors = elapsed >= T.fadeEnd ? ["#fda4af", "#fecdd3", "#fff5f8"] : ["#fff0f5", "#fda4af", "#f43f5e"];

      for (let i = 0; i < MAX_SPARKS; i++) {
        if (!sparkActive[i]) continue;
        const ageNorm = sparkAge[i] / sparkLife[i];
        const fade = smoothstep(0.0, 0.18, ageNorm) * (1 - smoothstep(0.55, 1.0, ageNorm));
        if (fade <= 0.02) continue;
        const twinkle = 0.65 + 0.35 * Math.sin(elapsedTime * 5.0 + sparkPhase[i]);
        ctx.globalAlpha = fade * twinkle * 0.9;
        ctx.fillStyle = sparkColors[sparkKind[i] % sparkColors.length];
        ctx.fillText(sparkGlyphs[(i + ((elapsedTime * 2) | 0)) % sparkGlyphs.length], sparkX[i], sparkY[i]);
      }
      ctx.restore();
    }
  }

  function paintWaveShell(art, pose, dt) {
    const aura = trackPointerAura(dt, pose);
    shadeWaveSurface(aura, { pose });
    rasterizeAscii(true);
    const { ctx: shell } = art.shell;
    const { half } = art;
    shell.clearRect(-half, -half, 2 * half, 2 * half);
    shell.globalCompositeOperation = "source-over";
    shell.globalAlpha = 1;
    shell.fillStyle = config.colors.bg;
    shell.fillRect(-half, -half, 2 * half, 2 * half);
    drawAscii(shell, -art.cx, -art.cy);
    shell.globalCompositeOperation = "source-over";
    shell.globalAlpha = 1;
    shell.drawImage(art.clasp, -half, -half, 2 * half, 2 * half);
    return aura;
  }

  function renderScene(frameDelta) {
    const age = elapsed - config.timings.fadeEnd;
    if (age >= 0 && !fadeCallbackFired) {
      fadeCallbackFired = true;
      if (typeof config.onTextFadeComplete === "function") config.onTextFadeComplete();
      if (destroyed || elapsed < config.timings.fadeEnd) return;
    }

    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
    ctx.fillStyle = config.colors.bg;
    ctx.fillRect(0, 0, viewW, viewH);
    drawRain(ctx, elapsedTime);

    if (age < 0) return renderFrame(trackPointerAura(frameDelta));
    if (age < CLASP_SECONDS) {
      renderFrame(trackPointerAura(frameDelta));
      drawLocketClasp(ctx, centerX, centerY, heartRadiusPx, age);
      return;
    }
    if (!locket) locket = createLocket(canvas, config, locketNotes, paintWaveShell);
    if (!locket.ready()) {
      locket.layout({
        w: viewW, h: viewH, cx: centerX, cy: centerY, r: heartRadiusPx, dpr,
        contour: heartContour, silhouette: closedSilhouette,
      });
    }
    locket.draw(age, frameDelta, elapsedTime);
  }

  function stepFrame(ts) {
    if (destroyed || !running) return;

    if (lastTs === 0) lastTs = ts;
    const frameDelta = Math.max(0, (ts - lastTs) / 1000);
    const dt = Math.min(frameDelta, 0.033);
    lastTs = ts;
    if (!paused) elapsedTime += Math.min(frameDelta, 0.1);

    if (fixedTimeOpt !== null) {
      elapsed = fixedTimeOpt;
    } else if (!paused) {
      elapsed += dt;
    }

    const sparkActiveStrength = smoothstep(config.timings.phase2End - 0.4, config.timings.phase3End, elapsed);
    const emberBoost = elapsed >= config.timings.fadeEnd ? 1.07 : 1;
    updateSparks(paused ? 0 : dt, elapsedTime, sparkActiveStrength * emberBoost);
    renderScene(frameDelta);

    rafId = window.requestAnimationFrame(stepFrame);
  }

  function trackPointer(e) {
    const src = e.touches ? e.touches[0] || e.changedTouches?.[0] : e;
    if (!src) return;
    const rect = canvas.getBoundingClientRect();
    ptr.x = (src.clientX - rect.left) * viewW / Math.max(1, rect.width);
    ptr.y = (src.clientY - rect.top) * viewH / Math.max(1, rect.height);
    timeSinceLastPointer = 0;
  }

  function onResize() {
    locket?.invalidate();
    resize();
    if (paused || fixedTimeOpt !== null) {
      renderScene(0);
    }
  }

  canvas.addEventListener("pointermove", trackPointer);
  canvas.addEventListener("pointerdown", trackPointer);
  canvas.addEventListener("touchstart", trackPointer, { passive: true });
  canvas.addEventListener("touchmove", trackPointer, { passive: true });
  window.addEventListener("resize", onResize);

  // Initial setup + deterministic warm sparks if created with fixedTime
  resize();
  if (fixedTimeOpt !== null && fixedTimeOpt >= config.timings.phase2End) {
    for (let s = 0; s < 28; s++) {
      spawnSpark(fixedTimeOpt);
      updateSparks(0.08, fixedTimeOpt, 1.0);
    }
  }

  function start() {
    if (destroyed || running) return;
    running = true;
    lastTs = 0;
    rafId = window.requestAnimationFrame(stepFrame);
  }

  function stop() {
    running = false;
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  function replay() {
    if (elapsed >= config.timings.fadeEnd) fixedTimeOpt = null;
    locket?.destroy();
    locket = null;
    elapsed = 0;
    paused = false;
    fadeCallbackFired = false;
    sparkActive.fill(0);
    sparkSpawnAccum = 0;
    lastTs = 0;
    if (!running) start();
  }

  function setPaused(nextPaused) {
    paused = !!nextPaused;
  }

  function togglePause() {
    paused = !paused;
    return paused;
  }

  function destroy() {
    stop();
    locket?.destroy();
    locket = null;
    destroyed = true;
    canvas.removeEventListener("pointermove", trackPointer);
    canvas.removeEventListener("pointerdown", trackPointer);
    canvas.removeEventListener("touchstart", trackPointer);
    canvas.removeEventListener("touchmove", trackPointer);
    window.removeEventListener("resize", onResize);
  }

  function getState() {
    return {
      elapsed,
      elapsedTime,
      paused,
      running,
      fadeCallbackFired,
      lightX: anchorX,
      lightY: anchorY,
      pointerInfluence,
      timeSinceLastPointerMove: timeSinceLastPointer,
      hingeProgress: locket?.progress() ?? 0,
      chamberOpeningAngle: locket?.chamberAngle() ?? 0,
      openCompartment: locket?.openId() ?? null,
      viewW,
      viewH,
      cols,
      rows,
      phraseCount: activePhrases.length,
      blockCellsCount: blockCells.length,
      heartCellsCount: heartCellsList.length,
    };
  }

  return {
    start,
    stop,
    replay,
    resize: onResize,
    destroy,
    setPaused,
    togglePause,
    getState,
    config,
  };
}

const CLASP_SECONDS = 0.8;
const SWING_SECONDS = 1.5;

function drawLocketClasp(ctx, x, y, r, age) {
  const reveal = smoothstep(0, CLASP_SECONDS, age);
  if (!reveal) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.globalCompositeOperation = "source-over";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const pitch = clamp(r * .036, 6, 11);
  const rows = Math.floor(2 * r / pitch);
  ctx.font = `bold ${pitch}px ${FONT_FAMILY}`;
  ctx.shadowColor = "#ed94b4";
  ctx.shadowBlur = 4;
  for (let i = 1; i < rows; i++) {
    const t = i / rows;
    if (t > reveal + .035) break;
    const gleam = .5 + .5 * Math.sin(11 * t - 6 * age);
    ctx.fillStyle = gleam > .65 ? "#fff5f8" : "#fbcfe8";
    ctx.globalAlpha = (.52 + .42 * gleam) * smoothstep(-.035, .035, reveal - t);
    ctx.fillText("|:|~|*"[i % 6], 0, (-.92 + 2 * t) * r);
  }
  ctx.globalAlpha = smoothstep(.16, .64, age);
  ctx.font = `bold ${pitch * 1.35}px ${FONT_FAMILY}`;
  ctx.fillStyle = "#fff5f8";
  ctx.fillText(".-._   _.-.", 0, -.125 * r - pitch);
  ctx.fillText("<___{*}___>", 0, -.125 * r);
  ctx.fillStyle = "#fbcfe8";
  ctx.fillText("/   \\", 0, -.125 * r + pitch);
  ctx.restore();
}

// Sample one half of the same front slice used by buildHeartField. Both leaf
// projections, the cavity clip and all pointer hits share this contour.
function locketContour(r) {
  const points = [];
  for (let i = 0; i <= 160; i++) {
    const a = (i / 160 - .5) * Math.PI;
    const dx = Math.cos(a), dy = Math.sin(a);
    let lo = 0, hi = 1.8;
    for (let j = 0; j < 17; j++) {
      const m = (lo + hi) / 2;
      if (evalHeartImplicit(dx * m, 0, .08 - dy * m) < 0) lo = m;
      else hi = m;
    }
    points.push({ x: i === 0 || i === 160 ? 0 : dx * lo * r, y: dy * lo * r });
  }
  return points;
}

function polygon(points) {
  const path = new Path2D();
  path.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i++) path.lineTo(points[i].x, points[i].y);
  path.closePath();
  return path;
}

function heartSilhouette(contour) {
  const mirror = contour.slice(1, -1).reverse().map(p => ({ x: -p.x, y: p.y }));
  return polygon(contour.concat(mirror));
}

function scalePath(path, x, y = x) {
  const scaled = new Path2D();
  scaled.addPath(path, new DOMMatrix([x, 0, 0, y, 0, 0]));
  return scaled;
}

function locketChambers(r, compartments) {
  const lobe = new Path2D();
  lobe.moveTo(.16, .035);
  lobe.quadraticCurveTo(.045, .035, .045, -.105);
  lobe.lineTo(.045, -.68);
  lobe.bezierCurveTo(.045, -.91, .275, -1.078, .527, -1.078);
  lobe.bezierCurveTo(.856, -1.078, 1.052, -.824, 1.052, -.526);
  lobe.bezierCurveTo(1.052, -.323, 1.027, -.171, .939, -.024);
  lobe.quadraticCurveTo(.902, .035, .807, .035);
  lobe.closePath();
  const taper = new Path2D();
  taper.moveTo(-.805, .135);
  taper.quadraticCurveTo(0, .111, .805, .135);
  taper.quadraticCurveTo(.89, .136, .844, .219);
  taper.bezierCurveTo(.664, .515, .355, .78, .069, .92);
  taper.quadraticCurveTo(0, .956, -.069, .92);
  taper.bezierCurveTo(-.355, .78, -.664, .515, -.844, .219);
  taper.quadraticCurveTo(-.89, .136, -.805, .135);
  taper.closePath();

  const materials = [
    { path: scalePath(lobe, -r, r), x: -.53, emblemY: -.60, labelY: -.235,
      velvet: "#381721", pearl: "#fff5f8", glint: "#fecdd3", glyphs: "·.*+~" },
    { path: scalePath(lobe, r), x: .53, emblemY: -.60, labelY: -.235,
      velvet: "#302035", pearl: "#fbcfe8", glint: "#f5d0fe", glyphs: "~,:sf/." },
    { path: scalePath(taper, r), x: 0, emblemY: .336, labelY: .573,
      velvet: "#152e2c", pearl: "#f0fdf4", glint: "#bae6fd", glyphs: "·.*+~" },
  ];
  return compartments.slice(0, materials.length).map((item, i) => ({ item, ...materials[i] }));
}

function locketSurface(half, dpr) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = Math.round(2 * half * dpr);
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, half * dpr, half * dpr);
  return { canvas, ctx };
}

function engraveChambers(art, config) {
  const { r, half, dpr, silhouette, contour, chambers } = art;
  const base = locketSurface(half, dpr);
  const detail = locketSurface(half, dpr);
  const { ctx } = base;
  ctx.clip(silhouette);
  detail.ctx.clip(silhouette);
  const gold = ctx.createLinearGradient(-r, -r, r, r);
  for (const [at, color] of [[0, "#ffcec3"], [.22, "#d4909c"], [.42, "#6f334a"],
    [.58, "#dfa0a7"], [.76, "#623143"], [1, "#f6b9be"]]) gold.addColorStop(at, color);
  ctx.fillStyle = "#241018";
  ctx.fill(silhouette);
  ctx.strokeStyle = gold;
  ctx.lineWidth = r * .045;
  ctx.stroke(silhouette);
  ctx.strokeStyle = "#511f35";
  ctx.lineWidth = Math.max(1, r * .008);
  ctx.stroke(art.rim);
  ctx.strokeStyle = gold;
  ctx.lineWidth = Math.max(.8, r * .005);
  ctx.stroke(scalePath(silhouette, .951));
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#fbc8ca";
  ctx.font = `${Math.max(5, r * .028)}px ${FONT_FAMILY}`;
  for (let i = 2; i < contour.length - 1; i += 4) {
    const p = contour[i];
    for (const side of [-1, 1]) ctx.fillText("·", side * p.x * .968, p.y * .968);
  }

  const ink = detail.ctx;
  const pitch = clamp(r / 33, 4.2, 8.8);
  for (const [index, ch] of chambers.entries()) {
    const { item, path } = ch;
    const x = ch.x * r, y = ch.emblemY * r;
    const shade = ctx.createRadialGradient(x - .16 * r, y - .15 * r, .02 * r, x, y, .94 * r);
    shade.addColorStop(0, ch.velvet);
    shade.addColorStop(.78, "#130e16");
    shade.addColorStop(1, config.colors.bg);
    ctx.fillStyle = shade;
    ctx.fill(path);
    ctx.strokeStyle = "#070609";
    ctx.lineWidth = r * .033;
    ctx.stroke(path);
    ctx.strokeStyle = item.accentColor;
    ctx.globalAlpha = .54;
    ctx.lineWidth = Math.max(.9, r * .005);
    ctx.stroke(path);
    ctx.globalAlpha = 1;

    ink.save();
    ink.clip(path);
    ink.textAlign = "center";
    ink.textBaseline = "middle";
    ink.font = `500 ${pitch * 1.14}px ${FONT_FAMILY}`;
    const fromX = index === 1 ? 0 : -1.09 * r;
    const toX = index === 0 ? 0 : 1.09 * r;
    const fromY = (index === 2 ? .11 : -1.1) * r;
    const toY = (index === 2 ? .96 : .05) * r;
    for (let row = 0, py = fromY; py < toY; row++, py += pitch) {
      for (let col = 0, px = fromX; px < toX; col++, px += pitch * .84) {
        const grain = hash2D(col, row, 172 + index);
        const band = .5 + .5 * Math.cos(px / r * 7 + py / r * 17 + index);
        const center = Math.hypot((px - x) / (.48 * r), (py - y) / (.40 * r));
        ink.globalAlpha = (.12 + .58 * grain * band) * (.17 + .83 * smoothstep(.42, 1.2, center));
        ink.fillStyle = grain > .88 ? ch.glint : item.accentColor;
        ink.fillText(ch.glyphs[Math.min(ch.glyphs.length - 1, Math.floor(grain * ch.glyphs.length))], px, py);
      }
    }
    ink.restore();

    ctx.save();
    ctx.clip(path);
    ctx.fillStyle = ch.glint;
    const emblemSize = clamp(r * (index === 2 ? .061 : .071), 8, 22);
    ctx.font = `600 ${emblemSize}px ${FONT_FAMILY}`;
    const lines = item.asciiEmblem;
    const spacing = emblemSize * .91;
    lines.forEach((line, i) => ctx.fillText(line, x, y + (i - (lines.length - 1) / 2) * spacing, .78 * r));
    const labelPx = clamp(r * .08, 12.3, 18);
    ctx.font = `bold ${labelPx}px ${FONT_FAMILY}`;
    ctx.fillStyle = ch.pearl;
    ctx.shadowColor = "#080609";
    ctx.shadowBlur = 2.5;
    ctx.fillText(item.label, x, ch.labelY * r, (index === 2 ? 1.12 : .895) * r);
    ctx.restore();
  }
  // Small inlaid studs at the junction of the three chambers and at the point.
  ctx.fillStyle = "#efc4c2";
  ctx.font = `${clamp(r * .049, 7, 14)}px ${FONT_FAMILY}`;
  ctx.fillText("✧", 0, .082 * r);
  ctx.fillText("·", 0, .991 * r);
  return { base: base.canvas, detail: detail.canvas };
}

function makeRainLayer(scene) {
  const { rainCols, cellW, cellH, dpr, rows } = scene;
  const LEVELS = 10;
  const RAIN_GLYPHS = ["#", "*", "+", ":", "-", "=", ",", ".", "%"];
  const sprW = Math.ceil((cellW + 2) * dpr);
  const sprH = Math.ceil((cellH + 2) * dpr);
  const sprCssW = sprW / dpr;
  const sprCssH = sprH / dpr;
  const ramp = colorRamp([
    [0.0, [76, 5, 25]],    // #4c0519 deep crimson tail
    [0.52, [159, 18, 57]], // #9f1239 rose-crimson body
    [1.0, [225, 29, 72]],  // #e11d48 luminous ripple / stream head
  ]);
  const atlas = document.createElement("canvas");
  atlas.width = RAIN_GLYPHS.length * sprW;
  atlas.height = LEVELS * sprH;
  const actx = atlas.getContext("2d");
  actx.scale(dpr, dpr);
  actx.font = `600 ${(cellH * 1.12).toFixed(2)}px ${FONT_FAMILY}`;
  actx.textAlign = "center";
  actx.textBaseline = "middle";
  for (let lv = 0; lv < LEVELS; lv++) {
    const ti = Math.round((lv / (LEVELS - 1)) * 255) * 3;
    actx.fillStyle = `rgb(${GAMMA_LUT[ramp[ti]]},${GAMMA_LUT[ramp[ti + 1]]},${GAMMA_LUT[ramp[ti + 2]]})`;
    for (let gi = 0; gi < RAIN_GLYPHS.length; gi++) {
      actx.fillText(RAIN_GLYPHS[gi], (gi + 0.5) * sprCssW, (lv + 0.5) * sprCssH);
    }
  }
  const colsMeta = rainCols.map((c) => ({
    ...c,
    totalRows: rows + c.len + 2,
    x: c.col * cellW + (cellW - sprCssW) * 0.5,
  }));
  return (g, elapsedTime) => {
    const waveTime = elapsedTime * 3.6;
    for (let s = 0; s < colsMeta.length; s++) {
      const strip = colsMeta[s];
      const headRow = (strip.startRow + elapsedTime * strip.speed) % strip.totalRows;
      const colWave = strip.phase - waveTime;
      for (let k = 0; k < strip.len; k++) {
        const row = headRow - k;
        if (row < -1 || row >= rows + 0.5) continue;
        const streakPos = 1 - k / strip.len;
        const ripple = 0.5 + 0.5 * Math.sin(row * 0.24 + colWave);
        const lum = k === 0
          ? 0.58 + 0.42 * ripple
          : clamp(
              lerp(0.12, 0.54, streakPos * streakPos) * (0.45 + 0.55 * strip.bright) +
                ripple * ripple * (0.36 + 0.34 * streakPos),
              0,
              0.98
            );
        const lv = clamp((lum * (LEVELS - 0.01)) | 0, 0, LEVELS - 1);
        const gi = k === 0 ? 0 : 1 + ((k * 3 + strip.col) % (RAIN_GLYPHS.length - 1));
        g.globalAlpha = strip.edgeFade * lerp(0.50, 0.98, lum);
        g.drawImage(
          atlas,
          gi * sprW,
          lv * sprH,
          sprW,
          sprH,
          strip.x,
          (row + 0.5) * cellH - sprCssH * 0.5,
          sprCssW,
          sprCssH
        );
      }
    }
    g.globalAlpha = 1;
  };
}

function buildLocketArt(scene, config) {
  const { r, dpr, contour, silhouette } = scene;
  const half = Math.ceil(1.28 * r * dpr) / dpr;
  const shell = locketSurface(half, dpr);
  shell.ctx.clip(silhouette);
  const clasp = locketSurface(half, dpr);
  clasp.ctx.clip(silhouette);
  drawLocketClasp(clasp.ctx, 0, 0, r, CLASP_SECONDS);
  const chambers = locketChambers(r, config.compartments);
  const innerZone = new Path2D();
  innerZone.rect(-.31 * r, .69 * r, .62 * r, .37 * r);
  const art = {
    ...scene, half, contour, silhouette, rim: scalePath(silhouette, .988), shell, clasp: clasp.canvas, chambers, innerZone,
    hinge: Math.max(...contour.map(p => p.x)),
    // This identity-transform context uses local CSS pixels for every hit test.
    hit: document.createElement("canvas").getContext("2d"),
  };
  return Object.assign(art, engraveChambers(art, config));
}

function poseLocket(art, progress, chamberAngle) {
  const { w, h, cx, cy, r, hinge, contour } = art;
  const wide = smoothstep(480, 980, w);
  const radians = Math.PI / 180;
  const clearanceAngle = lerp(109, 117, wide) * radians;
  // Reserve the same cavity width, with about 7% less lateral travel at full swing.
  const theta = progress * (lerp(104.1, 111.15, wide) + chamberAngle) * radians;
  const lens = 5.2 * hinge;
  const cosine = Math.cos(theta), sine = Math.sin(theta);
  // Rotate about each fixed outer pin. The free edge comes towards the viewer.
  function project(side, x, y) {
    const distance = hinge - side * x;
    const zoom = lens / (lens - distance * sine);
    return { x: side * (hinge - distance * cosine * zoom), y: y * zoom, zoom };
  }
  const openWidth = hinge * (1 - Math.cos(clearanceAngle) / (1 - Math.sin(clearanceAngle) / 5.2));
  const fitOpen = Math.min(1, (Math.min(cx, w - cx) - 12) / (openWidth + 2));
  let scale = lerp(1, fitOpen, smoothstep(0, 1, progress));
  let extentX = 0, extentY = 0;
  const wings = [-1, 1].map(side => {
    const outline = contour.map(p => project(side, side * p.x, p.y));
    for (const p of outline) {
      extentX = Math.max(extentX, Math.abs(p.x));
      extentY = Math.max(extentY, Math.abs(p.y));
      if (p.y < 0) scale = Math.min(scale, (cy - 12) / -p.y);
      if (p.y > 0) scale = Math.min(scale, (h - cy - 12) / p.y);
      scale = Math.min(scale, (Math.min(cx, w - cx) - 10) / (Math.abs(p.x) + 1));
    }
    const inset = contour.map(p => project(side, side * (.92 * p.x + .033 * r), p.y * .92));
    const strips = [];
    const count = progress === 0 ? 1 : 30;
    const width = hinge / count;
    for (let i = 0; i < count; i++) {
      const src = (side < 0 ? -hinge : 0) + i * width;
      const a = project(side, src, 0), b = project(side, src + width, 0);
      strips.push({ src, width, x: a.x, zoomX: (b.x - a.x) / width, zoomY: (a.zoom + b.zoom) / 2 });
    }
    return { side, path: polygon(outline), engraving: polygon(inset), strips };
  });
  return { scale, wings, cosine, sine, project, extentX, extentY };
}

function locketLight(ctx, x, y, radius, tint) {
  const light = ctx.createRadialGradient(x, y, 0, x, y, radius);
  light.addColorStop(0, tint);
  light.addColorStop(.46, tint + "b0");
  light.addColorStop(.76, tint + "40");
  light.addColorStop(1, tint + "00");
  return light;
}

function glowLocketEdge(ctx, path, color, r, strength) {
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  ctx.strokeStyle = color;
  ctx.lineJoin = "round";
  for (const [width, opacity] of [[.058, .07], [.033, .14], [.015, .23], [.005, .72]]) {
    ctx.globalAlpha = opacity * strength;
    ctx.lineWidth = Math.max(.85, width * r);
    ctx.stroke(path);
  }
  ctx.restore();
}

function paintLocketEmbers(ctx, r, t, progress = 1, poseScale = 1) {
  if (progress <= 0.2) return;
  const openVis = smoothstep(0.2, 0.42, progress);
  const baseCount = 26;
  const emberGlyphs = ["*", "+", "·"];
  const emberColors = ["#fda4af", "#fecdd3", "#fff5f8"];
  const invScale = 1 / Math.max(poseScale, 0.4);
  ctx.save();
  ctx.font = `700 ${clamp(r * 0.052, 10, 15)}px ${FONT_FAMILY}`;
  ctx.shadowBlur = 5;
  for (let i = 0; i < baseCount; i++) {
    const u = hash2D(i, 3, 413);
    const v = hash2D(i, 7, 413);
    const w = hash2D(i, 11, 413);
    const lifeSec = 3.2 + hash2D(i, 13, 911) * 1.8;
    const cycle = hash2D(i, 1, 911) + t / lifeSec;
    const age = cycle % 1;
    const vyLocal = lerp(18, 34, w) * invScale;
    const swayAmp = lerp(6, 11, hash2D(i, 19, 413)) * invScale;
    const side = i % 2 === 0 ? -1 : 1;
    const band = i % 3;
    let xStart, yStart;
    if (band === 0) {
      const tLower = lerp(0.14, 0.94, u);
      xStart = side * tLower * 1.02 * r;
      yStart = lerp(0.98, 0.24, tLower) * r;
    } else if (band === 1) {
      xStart = side * lerp(1.06, 1.62, v) * lerp(0.75, 1.0, progress) * r;
      yStart = lerp(0.72, 0.04, u) * r;
    } else {
      xStart = side * lerp(1.20, 1.68, v) * lerp(0.75, 1.0, progress) * r;
      yStart = lerp(0.04, -0.82, u) * r;
    }
    const x = xStart + Math.sin(t * 2.1 + age * 4.5 + i * 1.4) * swayAmp;
    const y = yStart - vyLocal * lifeSec * age;
    const fade = smoothstep(0.0, 0.16, age) * (1 - smoothstep(0.62, 1.0, age));
    if (fade <= 0.02) continue;
    const twinkle = 0.74 + 0.26 * Math.sin(t * 4.2 + i * 1.7);
    const color = emberColors[i % emberColors.length];
    ctx.globalAlpha = openVis * fade * twinkle * 0.95;
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.fillText(emberGlyphs[i % emberGlyphs.length], x, y);
  }
  ctx.restore();
}

function paintLocket(art, pose, progress, hover, t, aura, g) {
  const { cx, cy, r, dpr, half, hinge } = art;
  g.save();
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.globalCompositeOperation = "source-over";
  g.globalAlpha = 1;
  g.translate(cx, cy);
  g.scale(pose.scale, pose.scale);
  g.textAlign = "center";
  g.textBaseline = "middle";

  const waveX = r * .79 * Math.sin(t * .47);
  const waveY = -r * (.58 + .15 * Math.sin(t * .86));
  const rimLight = locketLight(g, waveX, waveY, 1.64 * r, "#fda4af");
  const auraLight = aura.influence > 0
    ? locketLight(g, aura.x * r, -aura.y * r, 1.48 * r, "#fecdd3")
    : null;
  // Always paint interior chambers before the outer doors, fading smoothly out below 0.42
  if (progress > .16) {
    const cavityAlpha = smoothstep(.16, .42, progress);
    g.save();
    g.clip(art.silhouette);
    g.globalAlpha = cavityAlpha;
    g.drawImage(art.base, -half, -half, 2 * half, 2 * half);
    g.drawImage(art.detail, -half, -half, 2 * half, 2 * half);
    for (const [i, ch] of art.chambers.entries()) {
      const selected = hover === ch.item.id;
      g.save();
      g.clip(ch.path);
      if (selected) {
        g.globalCompositeOperation = "screen";
        g.drawImage(art.detail, -half, -half, 2 * half, 2 * half);
        g.globalCompositeOperation = "source-over";
      }
      const glyphSize = clamp(r * .047, 7, 15);
      g.font = `600 ${glyphSize}px ${FONT_FAMILY}`;
      // A few moving glyphs travel through the much denser engraved field.
      for (let j = 0; j < 18; j++) {
        const phase = (hash2D(j, i, 321) + t * (.031 + .004 * (j % 5))) % 1;
        let x = ch.x + (hash2D(j, i, 739) - .5) * (i === 2 ? 1.67 : .99);
        let y = i === 2 ? .93 - .83 * phase : .04 - 1.14 * phase;
        if (i === 1) x += .095 * Math.sin(phase * 5 + j);
        if (i === 2) y += .05 * Math.sin(6 * x + t * .38);
        if (Math.abs(x - ch.x) < .39 && (Math.abs(y - ch.emblemY) < .20 || Math.abs(y - ch.labelY) < .082)) continue;
        g.globalAlpha = cavityAlpha * Math.sin(Math.PI * phase) * (selected ? .92 : .59);
        g.fillStyle = j % 3 ? ch.glint : ch.pearl;
        g.fillText(ch.glyphs[j % ch.glyphs.length], x * r, y * r);
      }
      g.restore();
      const sheen = locketLight(g, waveX, waveY, 1.65 * r, ch.glint);
      glowLocketEdge(g, ch.path, sheen, r, .67 * cavityAlpha);
      if (selected) glowLocketEdge(g, ch.path, ch.item.accentColor, r, .86 * cavityAlpha);
    }
    if (progress > INNER_REVEAL) {
      const selected = hover === INNER_CHAMBER.id;
      const beat = (.5 + .5 * Math.sin(t * Math.PI * 1.9)) ** 4;
      const size = clamp(r * .047, 10.6, 14);
      g.globalAlpha = (selected ? 1 : .72 + .24 * beat) * smoothstep(INNER_REVEAL, .65, progress);
      g.font = `600 ${size}px ${FONT_FAMILY}`;
      g.fillStyle = selected ? INNER_CHAMBER.accentColor : "#71717a";
      g.fillText(INNER_CHAMBER.label, 0, INNER_LABEL_Y * r);
    }
    g.restore();
    glowLocketEdge(g, art.rim, rimLight, r, .66 * cavityAlpha);
    if (auraLight) glowLocketEdge(g, art.rim, auraLight, r, .20 * aura.influence * cavityAlpha);
  }

  const edge = smoothstep(.02, .60, progress);
  g.globalCompositeOperation = "source-over";
  g.globalAlpha = 1;
  for (const wing of pose.wings) {
    for (const s of wing.strips) {
      if (Math.abs(s.zoomX) < .001) continue;
      g.save();
      g.translate(s.x, 0);
      g.scale(s.zoomX, s.zoomY);
      // A subpixel overlap prevents hairlines between perspective strips.
      const width = s.width + (progress > 0 ? .35 / dpr : 0);
      g.drawImage(art.shell.canvas, (s.src + half) * dpr, 0, width * dpr, art.shell.canvas.height,
        0, -half, width, 2 * half);
      g.restore();
    }
    if (edge) {
      g.save();
      g.globalAlpha = edge * (hover === "wing" ? .88 : .59);
      g.strokeStyle = "#fbb9c5";
      g.lineWidth = Math.max(.9, .006 * r);
      g.stroke(wing.path);
      g.globalAlpha *= smoothstep(.72, .96, progress) * .8;
      g.strokeStyle = "#e39da6";
      g.setLineDash([.013 * r, .013 * r]);
      g.stroke(wing.engraving);
      g.restore();

      glowLocketEdge(g, wing.path, rimLight, r, .68 * edge);
      glowLocketEdge(g, wing.engraving, rimLight, r, .49 * edge);
      if (auraLight) glowLocketEdge(g, wing.path, auraLight, r, .20 * aura.influence * edge);
    }
  }
  // Three small knuckles keep the lateral hinges visible even when the leaves are edge-on.
  if (edge) {
    g.globalAlpha = edge;
    for (const side of [-1, 1]) {
      const x = side * hinge, width = Math.max(2.5, r * .028);
      for (let j = 0; j < 3; j++) {
        const y = r * (-.54 + j * .071);
        g.fillStyle = "#713a4c";
        g.fillRect(x - width / 2, y, width, r * .061);
        g.fillStyle = "#f4c2c2";
        g.fillRect(x - width * .23, y, width * .27, r * .058);
      }
    }
    g.globalAlpha = 1;
  }

  paintLocketEmbers(g, r, t, progress, pose.scale);
  g.restore();
}

function makeLocketPortal(canvas, notes, onOutside) {
  const dialog = document.createElement("dialog");
  dialog.className = "heart-locket-portal";
  // Keep the default portal usable by any page that imports createHomeHeart.
  dialog.innerHTML = `
    <style>
      .heart-locket-portal {
        --accent: #fda4af;
        position: fixed; inset: 0; margin: auto; box-sizing: border-box;
        width: min(440px, calc(100% - 32px)); max-height: calc(100dvh - 32px);
        padding: 0; border: 0; overflow: auto;
        background: #050507; background-color: #050507; isolation: isolate;
        color: #fff5f8; font: 14px/1.55 Consolas, Menlo, monospace;
        text-align: center;
        box-shadow: 0 0 0 2px #050507, 0 0 38px 14px rgba(5, 5, 7, 0.94), 0 18px 64px rgba(0, 0, 0, 0.96), 0 0 20px color-mix(in srgb, var(--accent) 18%, transparent);
      }
      .heart-locket-portal[open] .locket-paper { animation: heart-portal-in 170ms ease-out both; }
      .heart-locket-portal[open][data-closing] .locket-paper { animation: heart-portal-out 150ms ease-in both; }
      .heart-locket-portal::backdrop { background: rgb(5 5 7 / 72%); animation: heart-backdrop-in 170ms ease-out; }
      .heart-locket-portal[data-closing]::backdrop { animation: heart-backdrop-in 150ms ease-in reverse both; }
      .heart-locket-portal .locket-paper { position: relative; background: #050507; padding: 34px clamp(20px, 6vw, 42px) 26px; }
      .heart-locket-portal .locket-frame {
        position: absolute; inset: 3px; display: grid; grid-template-columns: 1ch 1fr 1ch;
        grid-template-rows: 1em 1fr 1em; color: var(--accent); font: 16px/1 Consolas, Menlo, monospace;
        text-shadow: 0 0 6px var(--accent); pointer-events: none; user-select: none;
      }
      .heart-locket-portal .locket-frame span { min-width: 0; min-height: 0; overflow: hidden; white-space: pre; }
      .heart-locket-portal pre { margin: 0 0 16px; color: var(--accent); font: bold 17px/1.06 Consolas, Menlo, monospace; }
      .heart-locket-portal h2 { margin: 0; color: #fff5f8; font: 700 clamp(21px, 5vw, 27px)/1.2 Consolas, Menlo, monospace; }
      .heart-locket-portal p { margin: 6px 0 18px; color: var(--accent); font-size: 12px; }
      .heart-locket-portal .locket-note {
        display: grid; align-content: center; min-height: 87px; margin-bottom: 14px; padding: 10px 8px;
        background: #100d12; border-block: 1px dotted #63505b;
      }
      .heart-locket-portal .locket-copy {
        min-width: 0; max-height: min(42dvh, 260px); overflow: auto; scrollbar-gutter: stable both-edges;
        padding: 2px; color: #f6e5ec; white-space: pre-wrap; overflow-wrap: anywhere; user-select: text;
      }
      .heart-locket-portal textarea {
        display: block; box-sizing: border-box; width: 100%; margin: 0; padding: 0 2px;
        field-sizing: content; min-height: 1lh; max-height: min(7.75em, 26dvh); overflow: auto;
        scrollbar-gutter: stable both-edges; background: transparent; color: #f6e5ec; border: 0;
        border-radius: 0; font: 14px/1.55 Consolas, Menlo, monospace; text-align: center;
        resize: none; user-select: text; -webkit-user-select: text;
      }
      .heart-locket-portal button { min-height: 44px; padding: 4px 12px; border: 0;
        background: transparent; color: var(--accent); font: bold 13px Consolas, Menlo, monospace; cursor: pointer; }
      .heart-locket-portal button:not(:disabled):hover { background: color-mix(in srgb, var(--accent) 10%, transparent); }
      .heart-locket-portal button:disabled { opacity: .46; cursor: default; }
      .heart-locket-portal .locket-pages {
        display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 8px;
        margin: -4px 0 5px; border-bottom: 1px solid #342731;
      }
      .heart-locket-portal .locket-pages button { padding-inline: 4px; white-space: nowrap; }
      .heart-locket-portal .locket-pages button:first-child { justify-self: start; }
      .heart-locket-portal .locket-pages button:last-child { justify-self: end; }
      .heart-locket-portal .locket-pages output { color: #e7cdda; font-size: 12px; font-variant-numeric: tabular-nums; }
      .heart-locket-portal [hidden] { display: none; }
      .heart-locket-portal :is(button, textarea):focus-visible { outline: 1px dashed var(--accent); outline-offset: 2px; }
      .heart-locket-portal.is-inner-chamber { width: min(376px, calc(100% - 36px)); }
      .heart-locket-portal.is-secret-card h2 { font-size: clamp(18px, 4.5vw, 21px); text-wrap: balance; }
      .heart-locket-portal .locket-secret-actions:not([hidden]) {
        display: flex; justify-content: space-between; flex-wrap: wrap; gap: 4px;
        border-top: 1px solid #342731; padding-top: 5px;
      }
      .heart-locket-portal .locket-secret-actions button { padding-inline: 5px; }
      .heart-locket-portal .locket-passkey input {
        display: block; box-sizing: border-box; width: 100%; min-height: 43px; margin: 0 auto 6px; padding: 6px 12px;
        background: #100d12; border: 1px solid #63404f; border-radius: 6px;
        color: #fff5f8; font: 16px/1.35 Consolas, Menlo, monospace; text-align: center;
        user-select: text; -webkit-user-select: text;
      }
      .heart-locket-portal .locket-passkey input:focus { outline: 1px solid var(--accent); outline-offset: 2px; }
      .heart-locket-portal .locket-passkey input::placeholder { color: #896875; }
      .heart-locket-portal .locket-constellation {
        display: flex; flex-wrap: wrap; justify-content: center; align-items: center;
        gap: 6px 8px; min-height: 28px; margin: 2px 0 4px;
      }
      .heart-locket-portal .locket-constellation-dot {
        color: #63404f; font-size: 11px; line-height: 1.2; padding: 2px 4px; opacity: 0.72;
        user-select: none; -webkit-user-select: none;
      }
      .heart-locket-portal .locket-constellation-pill {
        min-height: 26px; padding: 2px 8px; border-radius: 999px;
        border: 1px solid rgba(253, 164, 175, 0.36); background: rgba(253, 164, 175, 0.08);
        color: #fecdd3; font: 500 11px/1.25 Consolas, Menlo, monospace; white-space: nowrap;
        transition: border-color 0.16s ease, background-color 0.16s ease, color 0.16s ease;
      }
      .heart-locket-portal .locket-constellation-pill:not(:disabled):is(:hover, :focus-visible) {
        color: #fff5f8; border-color: rgba(253, 164, 175, 0.78); background: rgba(253, 164, 175, 0.18);
      }
      .heart-locket-portal .locket-passkey .locket-feedback { min-height: 1.55em; margin: 3px 0 5px; color: #c5899f; }
      .heart-locket-portal .locket-passkey .locket-feedback.is-opening { color: #fecdd3; }
      .heart-locket-portal .locket-passkey-actions { display: flex; justify-content: center; gap: 8px; }
      .heart-locket-portal .locket-passkey-actions button { min-height: 39px; border-radius: 999px; border: 1px solid #533542; }
      @keyframes heart-portal-in { from { opacity: 0; } to { opacity: 1; } }
      @keyframes heart-portal-out { from { opacity: 1; } to { opacity: 0; } }
      @keyframes heart-backdrop-in { from { opacity: 0; } to { opacity: 1; } }
      @media (prefers-reduced-motion: reduce) {
        .heart-locket-portal[open] .locket-paper, .heart-locket-portal[open]::backdrop { animation-duration: 1ms; }
      }
    </style>
    <div class="locket-paper">
      <div class="locket-frame" aria-hidden="true"></div>
      <pre aria-hidden="true"></pre>
      <h2 aria-live="polite"></h2><p></p>
      <div class="locket-note">
        <div class="locket-copy" tabindex="0" aria-label="Card text" hidden></div>
        <textarea aria-label="Compartment note" rows="3" spellcheck="true"></textarea>
      </div>
      <nav class="locket-pages" aria-label="Card navigation" hidden>
        <button type="button" data-turn="prev">[ ← prev ]</button>
        <output aria-label="Card position"></output>
        <button type="button" data-turn="next">[ next → ]</button>
      </nav>
      <button type="button" class="locket-back" autofocus>[ ← back to heart ]</button>
      <div class="locket-secret-actions" hidden>
        <button type="button" class="locket-secret-back">[ ← inner chamber ]</button>
        <button type="button" class="locket-secret-close">[ close ]</button>
      </div>
      <form class="locket-passkey" hidden>
        <input type="text" aria-label="Passkey" aria-describedby="locket-passkey-feedback" placeholder="••••••••"
          autocomplete="off" autocapitalize="none" spellcheck="false" />
        <div class="locket-constellation" aria-label="Secret passkeys progress"></div>
        <p id="locket-passkey-feedback" class="locket-feedback" role="status"></p>
        <div class="locket-passkey-actions">
          <button type="button" class="locket-passkey-back">[ ← back ]</button>
          <button type="submit">[ unlock ]</button>
        </div>
      </form>
    </div>`;
  const border = dialog.querySelector(".locket-frame");
  const rule = "═".repeat(90), side = "║\n".repeat(65);
  for (const text of ["╔", rule, "╗", side, "", side, "╚", rule, "╝"]) {
    const part = document.createElement("span");
    part.textContent = text;
    border.append(part);
  }
  const emblem = dialog.querySelector("pre");
  const heading = dialog.querySelector("h2");
  const tag = dialog.querySelector("p");
  const note = dialog.querySelector("textarea");
  const copy = dialog.querySelector(".locket-copy");
  const pages = dialog.querySelector(".locket-pages");
  const counter = pages.querySelector("output");
  const prev = pages.querySelector('[data-turn="prev"]');
  const next = pages.querySelector('[data-turn="next"]');
  const back = dialog.querySelector(".locket-back");
  const secretActions = dialog.querySelector(".locket-secret-actions");
  const secretBack = secretActions.querySelector(".locket-secret-back");
  const form = dialog.querySelector(".locket-passkey");
  const passkeyInput = form.querySelector("input");
  const constellationEl = form.querySelector(".locket-constellation");
  const feedback = form.querySelector(".locket-feedback");
  const unlock = form.querySelector('[type="submit"]');
  const UNLOCKED_PASSKEYS_KEY = "garden_unlocked_passkeys";
  const LEGACY_UNIVERSE_KEY = "my" + "universe";
  const CONSTELLATION_KEYS = ["us4ever", "always", "stargazer", "xmasr&n", "ouruniverse"];
  let item = null, closeTimer = 0;
  let cards = [], cardIndex = 0;
  let shake = null, unlockTimer = 0, routeFade = null, canvasFade = null;

  function readUnlockedPasskeys() {
    try {
      const stored = JSON.parse(localStorage.getItem(UNLOCKED_PASSKEYS_KEY));
      if (!Array.isArray(stored)) return new Set();
      let migrated = false;
      const keys = new Set();
      for (const raw of stored) {
        let key = String(raw).trim().toLowerCase();
        if (!key) continue;
        if (key === LEGACY_UNIVERSE_KEY) {
          key = "ouruniverse";
          migrated = true;
        }
        keys.add(key);
      }
      if (migrated) {
        localStorage.setItem(UNLOCKED_PASSKEYS_KEY, JSON.stringify([...keys]));
      }
      return keys;
    } catch {
      return new Set();
    }
  }

  function renderConstellation() {
    const unlocked = readUnlockedPasskeys();
    const nodes = [];
    for (const key of CONSTELLATION_KEYS) {
      const entry = Object.hasOwn(PASSKEYS_DATA, key) ? PASSKEYS_DATA[key] : null;
      if (unlocked.has(key) && entry) {
        const pill = document.createElement("button");
        pill.type = "button";
        pill.className = "locket-constellation-pill";
        pill.dataset.passkey = key;
        pill.textContent = `✦ ${key}`;
        pill.title = entry.label ? `open ${entry.label}` : entry.title;
        pill.setAttribute("aria-label", `Open unlocked secret ${key}`);
        pill.addEventListener("click", () => {
          if (item?.id !== INNER_CHAMBER.id || closeTimer || unlockTimer) return;
          activatePasskeyEntry(key, entry);
        });
        nodes.push(pill);
      } else {
        const dot = document.createElement("span");
        dot.className = "locket-constellation-dot";
        dot.textContent = "○";
        dot.setAttribute("aria-label", "Locked secret");
        nodes.push(dot);
      }
    }
    constellationEl.replaceChildren(...nodes);
  }

  function showChamber(entry = null) {
    const reading = entry !== null;
    dialog.classList.toggle("is-inner-chamber", !reading);
    dialog.classList.toggle("is-secret-card", reading);
    heading.textContent = reading ? entry.title : item.title;
    dialog.setAttribute("aria-label", heading.textContent);
    tag.textContent = reading ? entry.date : item.subtitle;
    tag.hidden = false;
    form.hidden = reading;
    secretActions.hidden = note.parentElement.hidden = !reading;
    if (reading) {
      note.hidden = true;
      copy.hidden = false;
      copy.textContent = entry.body;
      copy.scrollTop = 0;
    } else {
      form.reset();
      passkeyInput.readOnly = unlock.disabled = false;
      passkeyInput.removeAttribute("aria-invalid");
      feedback.classList.remove("is-opening");
      feedback.textContent = "";
      feedback.removeAttribute("aria-label");
      renderConstellation();
    }
    if (!dialog.open) {
      dialog.showModal();
    } else if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      // Keep the plate opaque as the contents change from keyhole to letter and back.
      dialog.querySelector(".locket-paper").animate([
        { opacity: 0, transform: "translateY(5px)" },
        { opacity: 1, transform: "translateY(0)" },
      ], { duration: 210, easing: "ease-out" });
    }
    (reading ? secretBack : passkeyInput).focus({ preventScroll: true });
  }

  function cancelUnlock() {
    clearTimeout(unlockTimer);
    unlockTimer = 0;
    shake?.cancel();
    if (routeFade) routeFade.onfinish = null;
    routeFade?.cancel();
    canvasFade?.cancel();
    routeFade = canvasFade = null;
  }

  function activatePasskeyEntry(key, entry) {
    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
    try {
      const keys = readUnlockedPasskeys();
      keys.add(key);
      localStorage.setItem(UNLOCKED_PASSKEYS_KEY, JSON.stringify([...keys]));
    } catch {
      // A browser that blocks local storage can still open the destination.
    }
    window.GardenSound?.playChamberUnlock?.();
    shake?.cancel();
    passkeyInput.removeAttribute("aria-invalid");
    if (entry.type === "secret") {
      renderConstellation();
      showChamber(entry);
      return;
    }
    passkeyInput.readOnly = true;
    unlock.disabled = true;
    for (const pill of constellationEl.querySelectorAll("button")) {
      pill.disabled = true;
    }
    feedback.classList.add("is-opening");
    feedback.textContent = "opening...";
    feedback.setAttribute("aria-label", `opening ${entry.label}`);
    unlockTimer = window.setTimeout(() => {
      if (typeof window.navigateWithFade === "function") {
        window.navigateWithFade(entry.url);
        return;
      }
      const fade = [{ opacity: 1 }, { opacity: 0 }];
      const timing = { duration: reducedMotion ? 1 : 250, easing: "ease-in-out", fill: "forwards" };
      canvasFade = canvas.animate(fade, timing);
      routeFade = dialog.animate(fade, timing);
      routeFade.onfinish = () => window.location.assign(entry.url);
    }, 120);
  }

  function submitPasskey(event) {
    event.preventDefault();
    if (item?.id !== INNER_CHAMBER.id || closeTimer || passkeyInput.readOnly) return;
    const key = passkeyInput.value.trim().toLowerCase();
    const entry = Object.hasOwn(PASSKEYS_DATA, key) ? PASSKEYS_DATA[key] : null;
    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (entry?.type !== "route" && entry?.type !== "secret") {
      feedback.textContent = "nothing stirs for that word...";
      passkeyInput.setAttribute("aria-invalid", "true");
      passkeyInput.focus();
      if (!reducedMotion) {
        shake?.cancel();
        shake = dialog.animate([0, -5, 4, -3, 2, 0].map(x => ({ transform: `translateX(${x}px)` })),
          { duration: 300, easing: "ease-out" });
      }
      return;
    }
    activatePasskeyEntry(key, entry);
  }

  function renderCard() {
    const card = cards[cardIndex];
    emblem.textContent = (card?.asciiIcon ?? item.asciiEmblem).join("\n");
    heading.textContent = card?.title ?? item.title;
    tag.textContent = card?.tag ?? item.subtitle;
    tag.hidden = !tag.textContent;
    if (card) {
      copy.textContent = card.bodyLines.join("\n");
      copy.scrollTop = 0;
      counter.textContent = `${cardIndex + 1} / ${cards.length}`;
    } else {
      note.value = notes.get(item.id) ?? item.bodyLines.join("\n");
    }
  }
  function turnCard(direction) {
    if (cards.length < 2 || closeTimer) return;
    cardIndex = (cardIndex + direction + cards.length) % cards.length;
    renderCard();
  }
  function finishClose() {
    clearTimeout(closeTimer);
    closeTimer = 0;
    cancelUnlock();
    if (dialog.open) dialog.close();
    delete dialog.dataset.closing;
    item = null;
  }
  function close() {
    if (!dialog.open || closeTimer) return;
    cancelUnlock();
    dialog.dataset.closing = "";
    closeTimer = window.setTimeout(finishClose, matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : 150);
  }
  back.addEventListener("click", close);
  secretBack.addEventListener("click", () => {
    if (!closeTimer) showChamber();
  });
  secretActions.querySelector(".locket-secret-close").addEventListener("click", close);
  form.addEventListener("submit", submitPasskey);
  form.querySelector(".locket-passkey-back").addEventListener("click", close);
  passkeyInput.addEventListener("keydown", e => {
    if (e.key !== "Enter" || e.isComposing) return;
    e.preventDefault();
    form.requestSubmit();
  });
  passkeyInput.addEventListener("input", () => {
    passkeyInput.removeAttribute("aria-invalid");
    feedback.textContent = "";
  });
  prev.addEventListener("click", () => turnCard(-1));
  next.addEventListener("click", () => turnCard(1));
  note.addEventListener("input", () => { if (item) notes.set(item.id, note.value); });
  dialog.addEventListener("cancel", e => { e.preventDefault(); close(); });
  dialog.addEventListener("click", e => {
    if (e.target !== dialog) return;
    const b = dialog.getBoundingClientRect();
    if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) {
      if (item?.id === INNER_CHAMBER.id && onOutside(e)) return;
      close();
    }
  });
  canvas.parentElement.append(dialog);
  return {
    id: () => item?.id ?? null,
    closing: () => closeTimer !== 0,
    open(compartment) {
      if (dialog.open) return;
      item = compartment;
      const inner = item.id === INNER_CHAMBER.id;
      emblem.hidden = back.hidden = inner;
      dialog.style.setProperty("--accent", item.accentColor);
      if (inner) {
        pages.hidden = true;
        showChamber();
        return;
      }
      dialog.classList.remove("is-inner-chamber", "is-secret-card");
      dialog.setAttribute("aria-label", item.title);
      form.hidden = secretActions.hidden = true;
      note.parentElement.hidden = false;
      cards = COMPARTMENT_CARDS.get(item.id) ?? [];
      cardIndex = 0;
      const hasCards = cards.length > 0;
      copy.hidden = pages.hidden = !hasCards;
      note.hidden = hasCards;
      prev.disabled = next.disabled = cards.length < 2;
      renderCard();
      dialog.showModal();
    },
    close,
    reset: finishClose,
    destroy() { finishClose(); dialog.remove(); },
  };
}

function createLocket(canvas, config, notes, paintShell) {
  const ctx = canvas.getContext("2d");
  const listeners = new AbortController();
  const options = { signal: listeners.signal };
  const cursor = canvas.style.cursor;
  let art = null, pose = null, portal = null, swing = null;
  let gardenFade = null;
  let progress = 0, hover = null, focus = null, pointer = null;
  let chamberAngle = 0;
  const buttonMap = new Map();

  // Native fallback descendants make the painted regions reachable by keyboard.
  const controls = document.createElement("span");
  function button(id, label, action) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = label;
    b.addEventListener("click", e => { e.stopPropagation(); action(); }, options);
    b.addEventListener("focus", () => { focus = id; }, options);
    b.addEventListener("blur", () => { focus = null; }, options);
    controls.append(b);
    buttonMap.set(id, b);
  }
  button("wing", "Toggle locket doors (L)", toggle);
  for (const item of config.compartments.slice(0, 3)) button(item.id, item.label, () => open(item));
  button(INNER_CHAMBER.id, INNER_CHAMBER.label, openInner);
  const innerButton = buttonMap.get(INNER_CHAMBER.id);
  innerButton.setAttribute("aria-label", INNER_CHAMBER.title);
  innerButton.disabled = true;
  canvas.append(controls);

  function hit(x, y) {
    if (!pose || !art) return null;
    const localX = (x - art.cx) / pose.scale, localY = (y - art.cy) / pose.scale;
    for (const wing of pose.wings) {
      if (art.hit.isPointInPath(wing.path, localX, localY)) return "wing";
    }
    // The pin remains an easy touch target as the leaf passes through 90 degrees.
    if (Math.abs(Math.abs(localX) - art.hinge) < 12 / pose.scale &&
        Math.abs(localY + .44 * art.r) < Math.max(16 / pose.scale, .13 * art.r)) return "wing";
    if (progress <= .16 || !art.hit.isPointInPath(art.silhouette, localX, localY)) return null;
    if (art.hit.isPointInPath(art.innerZone, localX, localY)) return progress > INNER_REVEAL ? INNER_CHAMBER.id : null;
    return art.chambers.find(ch => art.hit.isPointInPath(ch.path, localX, localY))?.item.id ?? null;
  }
  function updateHover() {
    hover = pointer && hit(pointer.x, pointer.y);
    canvas.style.cursor = hover ? "pointer" : cursor;
  }
  function point(e) {
    const rect = canvas.getBoundingClientRect();
    return { x: (e.clientX - rect.left) * art.w / rect.width, y: (e.clientY - rect.top) * art.h / rect.height };
  }
  function move(e) {
    if (!art) return;
    pointer = point(e);
    updateHover();
  }
  function leave() { pointer = null; updateHover(); }
  function toggle() {
    if (!pose || gardenFade || gardenEntering) return;
    portal?.close();
    const to = (swing?.to ?? 1) === 1 ? 0 : 1;
    swing = { from: progress, to, age: 0, duration: Math.max(.18, SWING_SECONDS * Math.abs(to - progress)) };
  }
  let gardenEntering = false;
  function cancelGardenFade() {
    gardenEntering = false;
    if (!gardenFade) return;
    gardenFade.onfinish = null;
    gardenFade.cancel();
    gardenFade = null;
  }
  function enterGarden() {
    if (gardenEntering) return;
    gardenEntering = true;
    if (typeof window.navigateWithFade === "function") {
      window.navigateWithFade("garden.html");
      return;
    }
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      window.location.assign("garden.html");
      return;
    }
    gardenFade = canvas.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: 300, easing: "ease-in-out", fill: "forwards",
    });
    gardenFade.onfinish = () => window.location.assign("garden.html");
  }
  function showPortal(item) {
    portal ??= makeLocketPortal(canvas, notes, e => {
      if (!art) return false;
      const p = point(e);
      if (hit(p.x, p.y) !== "wing") return false;
      toggle();
      return true;
    });
    portal.open(item);
  }
  function openInner() {
    if (progress <= INNER_REVEAL || portal?.id() || gardenFade || gardenEntering || swing?.to === 0) return;
    window.GardenSound?.playLocketTick?.();
    showPortal(INNER_CHAMBER);
  }
  function open(item) {
    if (progress <= .16 || portal?.id() || gardenFade || gardenEntering) return;
    window.GardenSound?.playLocketTick?.();
    if (typeof config.onOpenCompartment === "function") {
      config.onOpenCompartment(item);
      return;
    }
    if (item.id === "garden") {
      enterGarden();
      return;
    }
    if (item.id === "letters") {
      gardenEntering = true;
      if (window.navigateWithFade) window.navigateWithFade("letters.html");
      else window.location.href = "letters.html";
      return;
    }
    if (item.id === "keepsakes") {
      gardenEntering = true;
      if (window.navigateWithFade) window.navigateWithFade("keepsakes.html");
      else window.location.href = "keepsakes.html";
      return;
    }
    showPortal(item);
  }
  canvas.addEventListener("pointermove", move, options);
  canvas.addEventListener("pointerdown", move, options);
  canvas.addEventListener("pointerleave", leave, options);
  canvas.addEventListener("pointercancel", leave, options);
  window.addEventListener("pageshow", e => {
    if (!e.persisted) return;
    cancelGardenFade();
    portal?.reset();
  }, options);
  canvas.addEventListener("click", e => {
    if (!art || e.button !== 0 || e.target !== canvas) return;
    const p = point(e);
    const id = hit(p.x, p.y);
    if (id === "wing") toggle();
    else if (id === INNER_CHAMBER.id) openInner();
    else if (id) open(art.chambers.find(ch => ch.item.id === id).item);
  }, options);
  canvas.addEventListener("dblclick", e => {
    if (!art) return;
    const p = point(e);
    if (hit(p.x, p.y)) e.stopImmediatePropagation();
  }, { ...options, capture: true });
  window.addEventListener("keydown", e => {
    if (e.code !== "KeyL" || e.repeat || e.altKey || e.ctrlKey || e.metaKey) return;
    const editing = e.target.closest?.("textarea, input, [contenteditable=true]");
    // Let the L in ALWAYS reach the passkey input, including with Caps Lock on.
    if (editing && !(portal?.id() === INNER_CHAMBER.id && !editing.value && e.key === "L")) return;
    e.preventDefault();
    toggle();
  }, options);

  return {
    ready: () => !!art,
    progress: () => progress,
    chamberAngle: () => chamberAngle,
    openId: () => portal?.id() ?? null,
    invalidate() { art = pose = null; },
    layout(scene) { art = buildLocketArt(scene, config); },
    draw(age, frameDelta, elapsedTime) {
      const previous = progress;
      const previousAngle = chamberAngle;
      if (swing) {
        swing.age = Math.min(swing.age + Math.min(frameDelta, .033), swing.duration);
        progress = lerp(swing.from, swing.to, easeOutCubic(swing.age / swing.duration));
      } else {
        progress = easeOutCubic((age - CLASP_SECONDS) / SWING_SECONDS);
      }
      const targetAngle = portal?.id() === INNER_CHAMBER.id && !portal.closing() && swing?.to !== 0 ? 7 : 0;
      chamberAngle = lerp(chamberAngle, targetAngle, 1 - Math.exp(-12 * Math.min(frameDelta, .08)));
      if (Math.abs(chamberAngle - targetAngle) < .03) chamberAngle = targetAngle;
      if (!pose || progress !== previous || chamberAngle !== previousAngle) {
        pose = poseLocket(art, progress, chamberAngle);
        updateHover();
        for (const ch of art.chambers) {
          const x = art.cx + ch.x * art.r * pose.scale, y = art.cy + ch.labelY * art.r * pose.scale;
          buttonMap.get(ch.item.id).disabled = hit(x, y) !== ch.item.id;
        }
        innerButton.disabled = hit(art.cx, art.cy + INNER_LABEL_Y * art.r * pose.scale) !== INNER_CHAMBER.id;
        buttonMap.get("wing").setAttribute("aria-expanded", String(progress > .12));
      }
      const aura = paintShell(art, pose, frameDelta);
      paintLocket(art, pose, progress, focus === INNER_CHAMBER.id ? focus : hover || focus, elapsedTime, aura, ctx);
    },
    destroy() {
      cancelGardenFade();
      listeners.abort();
      controls.remove();
      portal?.destroy();
      canvas.style.cursor = cursor;
    },
  };
}
