// Living ASCII Portrait Engine — Portrait-to-ASCII sampler, sky suppression,
// cascading rain materialization, ambient micro-shimmer, and cursor/touch spring physics.

import { discoverFolderPhotos, loadImageElement } from "./photo-discovery.js";

export const PORTRAIT_OVERRIDES = {
  1: {
    id: "us-1",
    key: "us4ever",
    aliases: ["us"],
    title: "memory 01",
    caption: "you & me",
    contrast: 1.14,
    brightness: 1.02,
    gamma: 0.93,
    sharpness: 0.92,
    skySuppression: 0.78,
    focalX: 0.52,
    focalY: 0.44,
  },
  2: {
    id: "us-2",
    key: "us4ever",
    title: "memory 02",
    caption: "you & me",
    contrast: 1.14,
    brightness: 1.02,
    gamma: 0.94,
    sharpness: 0.90,
    skySuppression: 0.45,
    focalX: 0.50,
    focalY: 0.45,
  },
};

export const PORTRAITS_DATA = [
  {
    ...PORTRAIT_OVERRIDES[1],
    src: "assets/ascii/1.jpg",
    fallbackSrcs: ["assets/ascii/1.jpeg", "assets/ascii/1.jpg.jpeg", "assets/ascii/1.png", "assets/ascii/1.webp"],
  },
  {
    ...PORTRAIT_OVERRIDES[2],
    src: "assets/ascii/2.jpg",
    fallbackSrcs: ["assets/ascii/2.jpeg", "assets/ascii/2.jpg.jpeg", "assets/ascii/2.png", "assets/ascii/2.webp"],
    optional: true,
  },
];

// 18-step visual ink weight ramp
const ASCII_RAMP = " .',:-~=+*x%#&$@WM";
const RAMP_LEN = ASCII_RAMP.length;
const RAIN_GLYPHS = ".:-=+*#%@WM/|\\";

const BAYER_4X4 = [
  -0.46875, 0.03125, -0.34375, 0.15625,
   0.28125, -0.21875, 0.40625, -0.09375,
  -0.28125, 0.21875, -0.40625, 0.09375,
   0.46875, -0.03125, 0.34375, -0.15625,
];

// Color palette tiers quantized once into the offscreen glyph atlas:
// 0..13  : deep charcoal (#242429) -> silver (#a1a1aa -> #d4d4d8) -> luminous white (#ffffff)
// 14..19 : warm rose-ivory rain-head glow
const PALETTE_HEX = [
  "#27272c",
  "#383840",
  "#4a4a54",
  "#5a5a65",
  "#6e6e7a",
  "#848490",
  "#9a9aa6",
  "#afafb9",
  "#c4c4cd",
  "#d6d6de",
  "#e6e5ea",
  "#f2f0f4",
  "#f9f7fa",
  "#ffffff",
  "#9d2b4e",
  "#db4b77",
  "#fb7185",
  "#fda4af",
  "#ffe4e6",
  "#fff7f8",
];

const NUM_TONES = 14;
const SHEEN_STEPS = 10;
const SHEEN_START = PALETTE_HEX.length;
const SHEEN_SIGMA = 58;
const MIN_SHEEN_LUMINANCE = 0.14;
const SETTLE_SECONDS = 0.4;
const SPRING_RATE = 16; // Critical damping for a spring with stiffness 16².
const MAX_DISPLACEMENT = 4.15;
const MONO_FONT =
  '"JetBrains Mono", "Fira Code", "Cascadia Code", "SF Mono", Menlo, Consolas, monospace';

const ATLAS_POOL = new Set();
for (let i = 0; i < ASCII_RAMP.length; i++) ATLAS_POOL.add(ASCII_RAMP[i]);
for (let i = 0; i < RAIN_GLYPHS.length; i++) ATLAS_POOL.add(RAIN_GLYPHS[i]);
const ATLAS_CHARS = Array.from(ATLAS_POOL);
const CHAR_TO_ATLAS = new Map();
ATLAS_CHARS.forEach((ch, idx) => CHAR_TO_ATLAS.set(ch, idx));

const RAMP_TO_ATLAS = new Uint8Array(RAMP_LEN);
for (let i = 0; i < RAMP_LEN; i++) {
  RAMP_TO_ATLAS[i] = CHAR_TO_ATLAS.get(ASCII_RAMP[i]) || 0;
}
const RAIN_ATLAS = new Uint8Array(RAIN_GLYPHS.length);
for (let i = 0; i < RAIN_GLYPHS.length; i++) {
  RAIN_ATLAS[i] = CHAR_TO_ATLAS.get(RAIN_GLYPHS[i]) || 0;
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0 || 1), 0, 1);
  return t * t * (3 - 2 * t);
}

// Extra atlas rows tint the same ink at fractional strength without a second draw.
function buildSheenPalette() {
  const palette = [...PALETTE_HEX];
  const rose = [254, 205, 211];
  const champagne = [255, 241, 242];
  for (let tone = 0; tone < NUM_TONES; tone++) {
    const hex = Number.parseInt(PALETTE_HEX[tone].slice(1), 16);
    const silver = [hex >> 16, (hex >> 8) & 255, hex & 255];
    const brightness = tone / (NUM_TONES - 1);
    const low = brightness < 0.68 ? rose : champagne;
    const high = brightness < 0.68 ? champagne : [255, 255, 255];
    const blend = brightness < 0.68 ? brightness / 0.68 : (brightness - 0.68) / 0.32;
    for (let step = 1; step <= SHEEN_STEPS; step++) {
      const opacity = 0.42 * step / SHEEN_STEPS;
      const rgb = silver.map((channel, i) => {
        const tint = low[i] + (high[i] - low[i]) * blend;
        return Math.round(channel + (tint - channel) * opacity);
      });
      palette.push(`rgb(${rgb.join(",")})`);
    }
  }
  return palette;
}

const GLYPH_PALETTE = buildSheenPalette();

function hash2D(x, y) {
  let n = Math.imul(x + 17, 374761393) + Math.imul(y + 31, 668265263);
  n = (n ^ (n >> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >> 16)) >>> 0) / 4294967295;
}

/** Draw a graceful synthetic couple silhouette + starlight fallback if photo asset is missing. */
function buildProceduralFallbackCanvas(w = 640, h = 480) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#101016";
  ctx.fillRect(0, 0, w, h);

  const glow = ctx.createRadialGradient(w * 0.5, h * 0.44, w * 0.04, w * 0.5, h * 0.44, w * 0.46);
  glow.addColorStop(0, "rgba(210, 200, 215, 0.36)");
  glow.addColorStop(1, "rgba(10, 10, 14, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  const paintPerson = (cx, cy, r, shW, glasses) => {
    const faceG = ctx.createRadialGradient(cx - r * 0.15, cy - r * 0.18, r * 0.12, cx, cy, r);
    faceG.addColorStop(0, "#ededf2");
    faceG.addColorStop(0.65, "#9c9aa4");
    faceG.addColorStop(1, "#36353e");
    ctx.fillStyle = faceG;
    ctx.beginPath();
    ctx.ellipse(cx, cy, r * 0.78, r, 0, 0, Math.PI * 2);
    ctx.fill();

    // Soft shoulder drape
    ctx.fillStyle = "#52515c";
    ctx.beginPath();
    ctx.ellipse(cx, cy + r * 1.95, shW, r * 1.15, 0, Math.PI, Math.PI * 2);
    ctx.fill();

    // Eyes / glasses cues
    ctx.fillStyle = "#1e1d24";
    ctx.beginPath();
    ctx.arc(cx - r * 0.28, cy - r * 0.1, r * 0.09, 0, Math.PI * 2);
    ctx.arc(cx + r * 0.28, cy - r * 0.1, r * 0.09, 0, Math.PI * 2);
    ctx.fill();

    if (glasses) {
      ctx.strokeStyle = "#e4e4e7";
      ctx.lineWidth = Math.max(2, r * 0.05);
      ctx.beginPath();
      ctx.arc(cx - r * 0.30, cy - r * 0.09, r * 0.26, 0, Math.PI * 2);
      ctx.arc(cx + r * 0.30, cy - r * 0.09, r * 0.26, 0, Math.PI * 2);
      ctx.stroke();
    }
  };

  paintPerson(w * 0.36, h * 0.42, h * 0.20, w * 0.22, false);
  paintPerson(w * 0.65, h * 0.40, h * 0.21, w * 0.24, true);
  return c;
}

export function createAsciiPortrait(canvas, options = {}) {
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) return null;

  let catalog = Array.isArray(options.portraits) && options.portraits.length
    ? options.portraits.map((p) => ({ ...p }))
    : PORTRAITS_DATA.map((p) => ({ ...p }));
  const usesAutoDiscovery = !(Array.isArray(options.portraits) && options.portraits.length);
  let discoveredPromise = null;
  let portraits = [];
  let currentIndex = 0;
  let requestedIndex = 0;
  let albumRequest = 0;
  let portraitRequest = 0;

  // Offscreen sampling canvas + atlas canvas
  const sampleCanvas = document.createElement("canvas");
  const sampleCtx = sampleCanvas.getContext("2d", { willReadFrequently: true });
  const atlasCanvas = document.createElement("canvas");
  const atlasCtx = atlasCanvas.getContext("2d");

  // Active loaded image or procedural canvas
  let sourceMedia = null;
  let sourceWidth = 0;
  let sourceHeight = 0;
  let rawLuminance = null; // Float32Array (cols * rows) raw perceptual 0..255
  let rawColor = null;     // Uint8ClampedArray? Unused right now, keep minimal
  let blurredLum = null;   // Float32Array temp buffer for unsharp mask
  let adjLum = null;       // Float32Array post-sky/unsharp normalized luminance

  // Per-cell grid buffers (zero GC)
  let cols = 0;
  let rows = 0;
  let cellCount = 0;
  let gridLeft = 0;
  let gridTop = 0;
  let cellW = 7;
  let cellH = 10;
  let fontSize = 12;
  let dpr = 1;
  let viewW = 0;
  let viewH = 0;

  // Supersampled atlas pitch in canvas backing pixels
  let tileW = 14;
  let tileH = 20;

  let targetIdx = new Uint8Array(0);    // 0..17 ramp char index
  let targetTone = new Uint8Array(0);   // 0..13 silver-ivory color tier
  let portraitLuminance = new Float32Array(0);
  let shimmerMask = new Uint8Array(0);  // 0 = static, 1 = ambient shimmer active
  let shimmerPhase = new Float32Array(0);
  let shimmerSpeed = new Float32Array(0);
  let colDelay = new Float32Array(0);
  let colTrailLen = new Float32Array(0);
  let colDropSpeed = new Float32Array(0);

  let dxArr = new Float32Array(0);
  let dyArr = new Float32Array(0);
  let vxArr = new Float32Array(0);
  let vyArr = new Float32Array(0);
  let sheenX = new Float32Array(0);
  let sheenY = new Float32Array(0);
  let sheenStrength = 0;
  let displacementFade = 0;
  let hasDisplacement = false;

  // Ambient falling edge sparks below rain front during Stage 1
  const MAX_SPARKS = 72;
  const sparkX = new Float32Array(MAX_SPARKS);
  const sparkY = new Float32Array(MAX_SPARKS);
  const sparkVy = new Float32Array(MAX_SPARKS);
  const sparkLife = new Float32Array(MAX_SPARKS);
  const sparkMaxLife = new Float32Array(MAX_SPARKS);
  const sparkGlyph = new Uint8Array(MAX_SPARKS);
  let sparkCursor = 0;

  // Active tuning state (mutable per slider interaction)
  const activeTuning = {
    contrast: 1.24,
    brightness: 1.04,
    gamma: 0.94,
    sharpness: 0.85,
    skySuppression: 0.76,
    focalX: 0.51,
    focalY: 0.44,
  };

  // Animation & playback state
  let rafId = 0;
  let running = false;
  let paused = false;
  let lastTimestamp = 0;
  let stageTime = options.fixedTime !== undefined ? Number(options.fixedTime) : 0;
  const fixedTime = options.fixedTime !== undefined ? Number(options.fixedTime) : null;
  const rainDuration = 2.45;
  let ambientTime = stageTime;

  // Performance metrics tracking
  let avgFrameMs = 0;

  // Pointer/touch state
  const pointer = {
    id: null,
    x: 0,
    y: 0,
    speed: 0,
    sampledAt: 0,
    movedAt: -Infinity,
  };

  function allocateGridArrays(nCols, nRows) {
    cols = nCols;
    rows = nRows;
    cellCount = cols * rows;

    rawLuminance = new Float32Array(cellCount);
    blurredLum = new Float32Array(cellCount);
    adjLum = new Float32Array(cellCount);
    targetIdx = new Uint8Array(cellCount);
    targetTone = new Uint8Array(cellCount);
    portraitLuminance = new Float32Array(cellCount);
    shimmerMask = new Uint8Array(cellCount);
    shimmerPhase = new Float32Array(cellCount);
    shimmerSpeed = new Float32Array(cellCount);

    colDelay = new Float32Array(cols);
    colTrailLen = new Float32Array(cols);
    colDropSpeed = new Float32Array(cols);

    dxArr = new Float32Array(cellCount);
    dyArr = new Float32Array(cellCount);
    vxArr = new Float32Array(cellCount);
    vyArr = new Float32Array(cellCount);
    sheenX = new Float32Array(cols);
    sheenY = new Float32Array(rows);
    hasDisplacement = false;

    for (let c = 0; c < cols; c++) {
      const h1 = hash2D(c, 19);
      const h2 = hash2D(c, 83);
      const h3 = hash2D(c, 149);
      const wave = 0.08 * Math.sin(c * 0.11) + 0.05 * Math.cos(c * 0.23);
      colDelay[c] = clamp(0.10 + h1 * 0.34 + wave, 0.0, 0.54);
      colTrailLen[c] = 6.5 + h2 * 7.5; // 6..14 rows of cascading trail
      colDropSpeed[c] = 1.0 + h3 * 0.45;
    }

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const idx = r * cols + c;
        const h = hash2D(c * 3 + 7, r * 5 + 11);
        shimmerMask[idx] = h > 0.885 ? 1 : 0; // ~11.5% ambient shimmer cells
        shimmerPhase[idx] = hash2D(c + 41, r + 97) * Math.PI * 2;
        shimmerSpeed[idx] = 1.3 + hash2D(c + 101, r + 29) * 1.9;
      }
    }
  }

  function buildGlyphAtlas() {
    tileW = Math.max(8, Math.ceil(cellW * dpr));
    tileH = Math.max(10, Math.ceil(cellH * dpr));
    const numCols = ATLAS_CHARS.length;
    const numRows = GLYPH_PALETTE.length;

    atlasCanvas.width = numCols * tileW;
    atlasCanvas.height = numRows * tileH;
    atlasCtx.clearRect(0, 0, atlasCanvas.width, atlasCanvas.height);

    const fPx = fontSize * dpr;
    atlasCtx.font = `500 ${fPx.toFixed(2)}px ${MONO_FONT}`;
    atlasCtx.textAlign = "center";
    atlasCtx.textBaseline = "middle";

    for (let p = 0; p < numRows; p++) {
      atlasCtx.fillStyle = GLYPH_PALETTE[p];
      const cy = p * tileH + tileH * 0.52;
      for (let g = 0; g < numCols; g++) {
        const ch = ATLAS_CHARS[g];
        if (ch === " ") continue;
        const cx = g * tileW + tileW * 0.5;
        atlasCtx.fillText(ch, cx, cy);
      }
    }
  }

  function computeLayout() {
    dpr = clamp(window.devicePixelRatio || 1, 1, 2);
    viewW = window.innerWidth || 1280;
    viewH = window.innerHeight || 720;

    canvas.width = Math.round(viewW * dpr);
    canvas.height = Math.round(viewH * dpr);
    canvas.style.width = `${viewW}px`;
    canvas.style.height = `${viewH}px`;

    const isPortraitViewport = viewH > viewW * 1.05;
    const imgW = sourceWidth || 1600;
    const imgH = sourceHeight || 1200;
    const imgAspect = imgW / imgH;

    // Determine target grid columns & centered framing
    let targetCols;
    let drawW;
    let drawH;

    if (isPortraitViewport) {
      // Mobile portrait (e.g. 390x844): ~106 columns (95..115 range), wide smart portrait cover
      targetCols = clamp(Math.round(viewW / 3.68), 95, 115);
      drawW = viewW;
      // Keep aspect lush (~0.82) centered on both faces (x ~0.21..0.88) without shrinking into a strip
      const minCropRatio = Math.max(0.82, imgAspect * 0.64);
      const idealH = drawW / minCropRatio;
      const availH = Math.max(360, viewH - 150);
      drawH = Math.min(availH, Math.max(410, idealH));
    } else {
      // Desktop (e.g. 1440x900): ~156-168 columns (150..175 range), lush generous framing
      targetCols = clamp(Math.round(viewW * 0.112), 150, 175);
      const maxBoxW = Math.min(viewW * 0.92, 1340);
      const maxBoxH = Math.min(viewH * 0.90, 820);
      // Allow subtle upper/lower crop to favor central portrait while keeping balanced proportions
      drawH = maxBoxH;
      drawW = Math.min(maxBoxW, drawH * Math.max(imgAspect, 1.48));
      if (drawW / drawH > 1.64) {
        drawH = drawW / 1.56;
      }
    }

    cellW = drawW / targetCols;
    // Correct aspect using measured character box factor (~0.60 width/em) * tight 0.88 line height
    fontSize = cellW / 0.60;
    cellH = fontSize * 0.88;
    const targetRows = Math.max(24, Math.round(drawH / cellH));

    const actualW = targetCols * cellW;
    const actualH = targetRows * cellH;
    gridLeft = (viewW - actualW) * 0.5;
    gridTop = isPortraitViewport
      ? Math.max(54, (viewH - actualH) * 0.45)
      : (viewH - actualH) * 0.5;

    allocateGridArrays(targetCols, targetRows);
    buildGlyphAtlas();
    sampleSourceImage();
    computeTonalGrid();
  }

  function sampleSourceImage() {
    if (!sourceMedia || !cols || !rows) return;
    sampleCanvas.width = cols;
    sampleCanvas.height = rows;
    sampleCtx.imageSmoothingEnabled = true;
    sampleCtx.imageSmoothingQuality = "high";

    const destW = cols * cellW;
    const destH = rows * cellH;
    const destAspect = destW / destH;
    const imgW = sourceWidth;
    const imgH = sourceHeight;
    const imgAspect = imgW / imgH;

    // Cover-crop around configurable focal point so faces never distort or stretch
    let sx = 0;
    let sy = 0;
    let sw = imgW;
    let sh = imgH;

    if (imgAspect > destAspect) {
      sw = imgH * destAspect;
      const maxShift = imgW - sw;
      sx = clamp(activeTuning.focalX * imgW - sw * 0.5, 0, maxShift);
    } else {
      sh = imgW / destAspect;
      const maxShift = imgH - sh;
      sy = clamp(activeTuning.focalY * imgH - sh * 0.5, 0, maxShift);
    }

    sampleCtx.clearRect(0, 0, cols, rows);
    sampleCtx.drawImage(sourceMedia, sx, sy, sw, sh, 0, 0, cols, rows);
    const data = sampleCtx.getImageData(0, 0, cols, rows).data;

    for (let i = 0; i < cellCount; i++) {
      const p = i * 4;
      rawLuminance[i] = 0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2];
    }
  }

  function computeTonalGrid() {
    if (!rawLuminance || !cellCount) return;

    const skySup = clamp(activeTuning.skySuppression, 0, 1);
    const sharpness = clamp(activeTuning.sharpness, 0, 2);
    const contrast = clamp(activeTuning.contrast, 0.5, 2.5);
    const gamma = clamp(activeTuning.gamma, 0.5, 1.8);
    const brightness = clamp(activeTuning.brightness ?? 1.0, 0.5, 1.8);

    // Pass 1: 3x3 Gaussian blur for local unsharp-mask detail enhancement
    for (let r = 0; r < rows; r++) {
      const r0 = r > 0 ? r - 1 : 0;
      const r2 = r < rows - 1 ? r + 1 : rows - 1;
      for (let c = 0; c < cols; c++) {
        const c0 = c > 0 ? c - 1 : 0;
        const c2 = c < cols - 1 ? c + 1 : cols - 1;
        const center = rawLuminance[r * cols + c];
        const sum =
          rawLuminance[r0 * cols + c0] +
          rawLuminance[r0 * cols + c] * 2 +
          rawLuminance[r0 * cols + c2] +
          rawLuminance[r * cols + c0] * 2 +
          center * 4 +
          rawLuminance[r * cols + c2] * 2 +
          rawLuminance[r2 * cols + c0] +
          rawLuminance[r2 * cols + c] * 2 +
          rawLuminance[r2 * cols + c2];
        blurredLum[r * cols + c] = sum * 0.0625;
      }
    }

    // Pass 2: Apply local unsharp boost + selective sky / border vignette suppression
    const histogram = new Uint32Array(256);
    let subjectSamples = 0;

    for (let r = 0; r < rows; r++) {
      const v = (r + 0.5) / rows;
      // Upper sky mask fades softly around forehead/hairline height
    const skyHeightMask = 1.0 - smoothstep(0.14, 0.48, v);
      const topFeather = smoothstep(0.0, 0.14, v);
      const botFeather = 1.0 - smoothstep(0.84, 1.0, v);

      for (let c = 0; c < cols; c++) {
        const u = (c + 0.5) / cols;
        const idx = r * cols + c;
        const raw = rawLuminance[idx];
        const sharpVal = raw + sharpness * (raw - blurredLum[idx]);

        // Smooth elliptical border roll-off centered slightly upper-center for faces & shoulders
        const edx = (u - 0.50) / 0.52;
        const edy = (v - 0.52) / 0.54;
        const ellipseR = Math.hypot(edx, edy);
        const edgeVignette = 1.0 - skySup * 0.85 * smoothstep(0.68, 1.12, ellipseR);

        // Soft upper sky suppression spans the full top band (including V-gap between heads) without crushing darker curls
        const centerDistX = Math.abs(u - 0.50);
        const skyZone = skyHeightMask * (0.86 + 0.14 * smoothstep(0.06, 0.42, centerDistX));
        const brightSkyMask = smoothstep(142, 222, raw);
        const skyRoll = 1.0 - skySup * 0.88 * skyZone * brightSkyMask;

        // Top & bottom atmospheric edge melt
        const verticalFade = topFeather * 0.45 + 0.55;
        const lowerFade = 0.25 + 0.75 * botFeather;
        const leftRightFade = smoothstep(0.0, 0.10, u) * smoothstep(1.0, 0.90, u);
        const sideEnvelope = 0.22 + 0.78 * leftRightFade;

        const suppressed =
          clamp(sharpVal, 0, 255) *
          edgeVignette *
          skyRoll *
          (1.0 - skySup * 0.45 * (1.0 - verticalFade)) *
          (1.0 - skySup * 0.45 * (1.0 - lowerFade)) *
          (1.0 - skySup * 0.65 * (1.0 - sideEnvelope));

        adjLum[idx] = suppressed;

        // Histogram across main portrait core so washed sky never distorts facial dynamic range
        if (ellipseR < 0.78 && (v > 0.22 || raw < 190)) {
          const bin = clamp(Math.round(suppressed), 0, 255);
          histogram[bin]++;
          subjectSamples++;
        }
      }
    }

    // Fallback histogram if portrait crop was empty
    if (subjectSamples < 32) {
      histogram.fill(0);
      subjectSamples = cellCount;
      for (let i = 0; i < cellCount; i++) {
        histogram[clamp(Math.round(adjLum[i]), 0, 255)]++;
      }
    }

    // 2%..99.4% subject percentile stretch keeps bright cheeks & highlights textured instead of clipping solid white
    const loTarget = Math.max(1, Math.floor(subjectSamples * 0.02));
    const hiTarget = Math.min(subjectSamples - 1, Math.ceil(subjectSamples * 0.994));
    let pLo = 0;
    let pHi = 255;
    let accum = 0;
    let foundLo = false;
    for (let b = 0; b < 256; b++) {
      accum += histogram[b];
      if (!foundLo && accum >= loTarget) {
        pLo = b;
        foundLo = true;
      }
      if (accum >= hiTarget) {
        pHi = b;
        break;
      }
    }
    const span = Math.max(24, pHi - pLo);

    // Pass 3: Normalize, apply gamma/contrast + 4x4 ordered dithering -> 18-step ramp + tone tier
    for (let r = 0; r < rows; r++) {
      const bayerRow = (r & 3) * 4;
      for (let c = 0; c < cols; c++) {
        const idx = r * cols + c;
        let norm = clamp((adjLum[idx] - pLo) / span, 0, 1);

        // Apply gentle contrast curve around midtone + gamma + overall brightness
        norm = Math.pow(norm, gamma);
        norm = clamp((norm - 0.46) * contrast + 0.46 * brightness + (brightness - 1) * 0.12, 0, 1);

        // Lift deep hair/shirt micro-structure softly above background floor without brightening dead borders
        if (norm > 0.015 && adjLum[idx] > 8) {
          norm = clamp(norm + 0.035 * (1 - norm), 0, 1);
        }

        // Subtle Bayer 4x4 dithering prevents banding across skin gradients
        const dither = BAYER_4X4[bayerRow + (c & 3)] / RAMP_LEN;
        const dithered = clamp(norm + dither * 0.85, 0, 1);

        const rIdx = Math.round(dithered * (RAMP_LEN - 1));
        targetIdx[idx] = rIdx;
        targetTone[idx] = clamp(Math.floor(norm * (NUM_TONES - 0.001)), 0, NUM_TONES - 1);
        portraitLuminance[idx] = norm;
      }
    }
  }

  function candidateSources(spec) {
    return [spec.src, ...(spec.fallbackSrcs ?? []), spec.fallbackSrc].filter(Boolean);
  }

  async function ensureCatalogDiscovered() {
    if (!usesAutoDiscovery) return catalog;
    if (discoveredPromise) return discoveredPromise;
    discoveredPromise = (async () => {
      const found = await discoverFolderPhotos("assets/ascii/", { overrides: PORTRAIT_OVERRIDES });
      if (!found.length) return catalog;
      catalog = found.map(({ numIndex, src, img, override, manifestMeta }) => ({
        id: override?.id || manifestMeta?.id || `us-${numIndex}`,
        key: override?.key || manifestMeta?.key || "us4ever",
        aliases: override?.aliases || manifestMeta?.aliases,
        src,
        _imageElement: img,
        title: manifestMeta?.title ?? override?.title ?? `memory ${String(numIndex).padStart(2, "0")}`,
        caption: manifestMeta?.caption ?? override?.caption ?? "you & me",
        contrast: manifestMeta?.contrast ?? override?.contrast ?? 1.16,
        brightness: manifestMeta?.brightness ?? override?.brightness ?? 1.02,
        gamma: manifestMeta?.gamma ?? override?.gamma ?? 0.94,
        sharpness: manifestMeta?.sharpness ?? override?.sharpness ?? 0.88,
        skySuppression: manifestMeta?.skySuppression ?? override?.skySuppression ?? 0.55,
        focalX: manifestMeta?.focalX ?? override?.focalX ?? 0.50,
        focalY: manifestMeta?.focalY ?? override?.focalY ?? 0.44,
      }));
      return catalog;
    })();
    return discoveredPromise;
  }

  async function loadFirstImage(sources) {
    for (const src of sources) {
      const image = await loadImageElement(src);
      if (image) return image;
    }
    return null;
  }

  async function openAlbum(list, { startIndex = 0, replayIntro = true } = {}) {
    const request = ++albumRequest;
    ++portraitRequest;
    const selected = list[((startIndex % list.length) + list.length) % list.length];
    const available = await Promise.all(list.map(async spec => {
      if (spec._imageElement) return spec;
      const sources = candidateSources(spec);
      const image = await loadFirstImage(sources);
      if (!image) return null;
      spec._imageElement = image;
      return spec;
    }));
    if (request !== albumRequest) return;
    portraits = available.filter(Boolean);
    if (!portraits.length) portraits = [{ ...selected, _imageUnavailable: true }];
    activatePortrait(Math.max(0, portraits.indexOf(selected)), { replayIntro });
  }

  async function activatePortrait(index, { replayIntro = true } = {}) {
    if (!portraits.length) return;
    requestedIndex = ((index % portraits.length) + portraits.length) % portraits.length;
    const nextIndex = requestedIndex;
    const request = ++portraitRequest;
    const spec = portraits[nextIndex];
    const image = spec._imageUnavailable ? null : spec._imageElement || await loadFirstImage(candidateSources(spec));
    if (request !== portraitRequest) return;
    currentIndex = nextIndex;

    activeTuning.contrast = spec.contrast ?? 1.24;
    activeTuning.brightness = spec.brightness ?? 1.04;
    activeTuning.gamma = spec.gamma ?? 0.94;
    activeTuning.sharpness = spec.sharpness ?? 0.85;
    activeTuning.skySuppression = spec.skySuppression ?? 0.76;
    activeTuning.focalX = spec.focalX ?? 0.51;
    activeTuning.focalY = spec.focalY ?? 0.44;

    if (image) {
      sourceMedia = spec._imageElement = image;
      sourceWidth = image.naturalWidth;
      sourceHeight = image.naturalHeight;
    } else {
      const fb = buildProceduralFallbackCanvas(720, 540);
      sourceMedia = fb;
      sourceWidth = fb.width;
      sourceHeight = fb.height;
    }

    computeLayout();
    if (replayIntro) {
      paused = false;
      replay();
    }
    options.onPortraitChange?.(spec, currentIndex, portraits.length, { ...activeTuning });
  }

  function spawnTrailSpark(x, y) {
    const i = sparkCursor;
    sparkCursor = (sparkCursor + 1) % MAX_SPARKS;
    sparkX[i] = x + (Math.random() - 0.5) * cellW * 1.4;
    sparkY[i] = y;
    sparkVy[i] = 38 + Math.random() * 68;
    sparkMaxLife[i] = 0.42 + Math.random() * 0.55;
    sparkLife[i] = sparkMaxLife[i];
    sparkGlyph[i] = Math.floor(Math.random() * 5);
  }

  function clearRipple() {
    dxArr.fill(0);
    dyArr.fill(0);
    vxArr.fill(0);
    vyArr.fill(0);
    hasDisplacement = false;
    displacementFade = 0;
    sheenStrength = 0;
  }

  function stepRipple(dt, now) {
    const timeSincePointerMove = Math.max(0, (now - pointer.movedAt) / 1000);
    if (timeSincePointerMove >= SETTLE_SECONDS) {
      if (hasDisplacement || sheenStrength) clearRipple();
      return;
    }

    const pointerSpeed = pointer.speed;
    const moving = !paused && stageTime >= rainDuration ? smoothstep(10, 440, pointerSpeed) : 0;
    sheenStrength = moving * (1 - smoothstep(0.02, SETTLE_SECONDS, timeSincePointerMove));
    displacementFade = 1 - smoothstep(0.28, SETTLE_SECONDS, timeSincePointerMove);
    const forceFade = 1 - smoothstep(0.02, 0.14, timeSincePointerMove);
    const speedGain = 0.84 + 0.76 * smoothstep(95, 700, pointerSpeed);
    const pushImpulse = 1190 * moving * speedGain * forceFade;
    const pushDistance = pushImpulse / (SPRING_RATE * SPRING_RATE);

    if (sheenStrength > 0) {
      const falloff = 2 * SHEEN_SIGMA * SHEEN_SIGMA;
      for (let c = 0; c < cols; c++) {
        const x = gridLeft + (c + 0.5) * cellW - pointer.x;
        sheenX[c] = Math.exp(-x * x / falloff);
      }
      for (let r = 0; r < rows; r++) {
        const y = gridTop + (r + 0.5) * cellH - pointer.y;
        sheenY[r] = Math.exp(-y * y / falloff);
      }
    }
    if (!pushDistance && !hasDisplacement) return;

    const decay = Math.exp(-SPRING_RATE * dt);
    const maxDispSq = MAX_DISPLACEMENT * MAX_DISPLACEMENT;
    hasDisplacement = false;
    for (let r = 0; r < rows; r++) {
      const offsetY = gridTop + (r + 0.5) * cellH - pointer.y;
      const rowPush = pushDistance * Math.sqrt(sheenY[r]);
      for (let c = 0; c < cols; c++) {
        const idx = r * cols + c;
        let targetX = 0, targetY = 0;
        const force = rowPush > 0.015 ? rowPush * Math.sqrt(sheenX[c]) : 0;
        if (targetIdx[idx] && force > 0.015) {
          const offsetX = gridLeft + (c + 0.5) * cellW - pointer.x;
          // Round off the center of the radial field so neighboring details move together.
          const push = force / Math.sqrt(offsetX * offsetX + offsetY * offsetY + 20 * 20);
          targetX = offsetX * push;
          targetY = offsetY * push;
        }

        const dx = dxArr[idx], dy = dyArr[idx], vx = vxArr[idx], vy = vyArr[idx];
        if (!(targetX || targetY || dx || dy || vx || vy)) continue;
        // Exact critically damped return, including when a frame runs long.
        const ex = dx - targetX, ey = dy - targetY;
        const rateX = vx + SPRING_RATE * ex, rateY = vy + SPRING_RATE * ey;
        let x = targetX + (ex + rateX * dt) * decay;
        let y = targetY + (ey + rateY * dt) * decay;
        let speedX = (vx - SPRING_RATE * rateX * dt) * decay;
        let speedY = (vy - SPRING_RATE * rateY * dt) * decay;
        const distanceSq = x * x + y * y;
        if (distanceSq > maxDispSq) {
          const scale = MAX_DISPLACEMENT / Math.sqrt(distanceSq);
          x *= scale;
          y *= scale;
          speedX *= scale;
          speedY *= scale;
        }
        if (!targetX && !targetY && Math.abs(x) + Math.abs(y) < 0.03 &&
            Math.abs(speedX) + Math.abs(speedY) < 0.5) {
          x = y = speedX = speedY = 0;
        }
        dxArr[idx] = x;
        dyArr[idx] = y;
        vxArr[idx] = speedX;
        vyArr[idx] = speedY;
        hasDisplacement ||= Boolean(x || y || speedX || speedY);
      }
    }
  }

  function stepRainSparks(dt) {
    // Update trailing rain sparks
    for (let i = 0; i < MAX_SPARKS; i++) {
      if (sparkLife[i] <= 0) continue;
      sparkLife[i] -= dt;
      sparkY[i] += sparkVy[i] * dt;
      sparkX[i] += Math.sin(ambientTime * 4 + i) * 8 * dt;
    }
  }

  function render() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = "#050507";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (!cols || !rows) return;

    const t = stageTime;
    const isIntro = t < rainDuration + 0.55;
    const sTime = ambientTime;
    const drawPxW = tileW;
    const drawPxH = tileH;
    const rippleScale = displacementFade * dpr;

    // Emit occasional spark below the cascading wave front during Stage 1
    if (isIntro && !paused && fixedTime === null) {
      for (let k = 0; k < 2; k++) {
        const sc = (Math.random() * cols) | 0;
        const cProg = clamp((t - colDelay[sc]) / (1.85 / colDropSpeed[sc]), 0, 1.32);
        if (cProg > 0.08 && cProg < 1.24) {
          spawnTrailSpark(gridLeft + (sc + 0.5) * cellW, gridTop + cProg * rows * cellH);
        }
      }
    }

    const totalCols = cols;
    const totalRows = rows;

    for (let c = 0; c < totalCols; c++) {
      const colLeft = gridLeft + c * cellW;
      const cDelay = colDelay[c];
      const cSpeed = colDropSpeed[c];
      const trail = colTrailLen[c];
      const columnSheen = sheenStrength * sheenX[c];
      const headRowFloat =
        t >= rainDuration + 0.55
          ? totalRows + trail + 12
          : clamp((t - cDelay) / (1.72 / cSpeed), 0, 1.45) * totalRows;

      // Skip column completely if cascade hasn't started here
      if (headRowFloat <= -0.5) continue;

      const rainCutoffRow = Math.min(totalRows - 1, Math.floor(headRowFloat));

      for (let r = 0; r <= rainCutoffRow; r++) {
        const idx = r * totalCols + c;
        let glyphAtlasIdx = RAMP_TO_ATLAS[targetIdx[idx]];
        let toneIdx = targetTone[idx];
        let offsetX = 0, offsetY = 0;
        const distFromHead = headRowFloat - r;

        // Stage 1: Descending vertical rain trail & lock-in shimmer
        if (distFromHead < trail) {
          const trailFrac = 1 - distFromHead / trail;
          const stepTick = Math.floor(sTime * 22 + c * 3 + r);
          const inHead = distFromHead < 1.85;
          if (inHead || targetIdx[idx] === 0) {
            // Luminous descending rain drop above the dark gaps too
            glyphAtlasIdx = RAIN_ATLAS[(stepTick + c + r * 2) % RAIN_ATLAS.length];
            toneIdx = inHead ? 19 : trailFrac > 0.65 ? 18 : trailFrac > 0.35 ? 17 : 8;
          } else {
            // Scramble settling into real facial glyphs
            if (trailFrac > 0.45) {
              glyphAtlasIdx = RAIN_ATLAS[(stepTick + c * 5 + r) % RAIN_ATLAS.length];
              toneIdx = clamp(toneIdx + 4, 7, 13);
            } else {
              toneIdx = clamp(Math.round(toneIdx + trailFrac * 3), 0, 13);
            }
            if (trailFrac > 0.72) {
              toneIdx = 17;
            }
          }
        } else {
          // Empty background cells stay dark once wave passes
          if (targetIdx[idx] === 0) {
            continue;
          }

          // Stage 2: Continuous subtle living micro-shimmer on ~11.5% of highlight/midtone cells
          if (shimmerMask[idx] && targetIdx[idx] >= 3) {
            const wave = Math.sin(sTime * shimmerSpeed[idx] + shimmerPhase[idx]);
            if (wave > 0.58) {
              const boosted = clamp(targetIdx[idx] + 1, 0, RAMP_LEN - 1);
              glyphAtlasIdx = RAMP_TO_ATLAS[boosted];
              toneIdx = clamp(toneIdx + 1, 0, NUM_TONES - 1);
            } else if (wave < -0.68) {
              const dimmed = clamp(targetIdx[idx] - 1, 1, RAMP_LEN - 1);
              glyphAtlasIdx = RAMP_TO_ATLAS[dimmed];
            }
          }

          // Keep the selected portrait glyph and its subpixel alignment.
          offsetX = Math.round(dxArr[idx] * rippleScale);
          offsetY = Math.round(dyArr[idx] * rippleScale);
          const luminance = portraitLuminance[idx];
          if (columnSheen > 0 && luminance >= MIN_SHEEN_LUMINANCE) {
            const step = Math.round(SHEEN_STEPS * luminance * columnSheen * sheenY[r]);
            if (step > 0) {
              toneIdx = SHEEN_START + toneIdx * SHEEN_STEPS + step - 1;
            }
          }
        }

        const dstX = colLeft * dpr + offsetX;
        const dstY = (gridTop + r * cellH) * dpr + offsetY;
        ctx.drawImage(
          atlasCanvas,
          glyphAtlasIdx * tileW,
          toneIdx * tileH,
          tileW,
          tileH,
          dstX,
          dstY,
          drawPxW,
          drawPxH
        );
      }

      // Draw sparse below-grid overflow sparks while descending off the portrait bottom
      if (headRowFloat > totalRows && headRowFloat < totalRows + trail * 0.75) {
        const tailMax = Math.min(totalRows + 8, Math.floor(headRowFloat));
        for (let r = totalRows; r <= tailMax; r++) {
          const distFromHead = headRowFloat - r;
          if (distFromHead < 0 || distFromHead > trail * 0.7) continue;
          const fadeTone = distFromHead < 1.6 ? 18 : 16;
          const gIdx = RAIN_ATLAS[(Math.floor(sTime * 20) + c + r) % RAIN_ATLAS.length];
          ctx.drawImage(
            atlasCanvas,
            gIdx * tileW,
            fadeTone * tileH,
            tileW,
            tileH,
            colLeft * dpr,
            (gridTop + r * cellH) * dpr,
            drawPxW,
            drawPxH
          );
        }
      }
    }

    // Subtle free-falling leading sparks below the active front
    for (let i = 0; i < MAX_SPARKS; i++) {
      const life = sparkLife[i];
      if (life <= 0) continue;
      const frac = clamp(life / sparkMaxLife[i], 0, 1);
      const toneIdx = frac > 0.65 ? 18 : frac > 0.32 ? 17 : 3;
      const gIdx = RAIN_ATLAS[sparkGlyph[i]];
      ctx.drawImage(
        atlasCanvas,
        gIdx * tileW,
        toneIdx * tileH,
        tileW,
        tileH,
        sparkX[i] * dpr,
        sparkY[i] * dpr,
        drawPxW,
        drawPxH
      );
    }
  }

  function frame(timestamp) {
    if (!running) return;
    if (!lastTimestamp) lastTimestamp = timestamp;
    const rawDt = (timestamp - lastTimestamp) / 1000;
    lastTimestamp = timestamp;
    const dt = clamp(rawDt, 0.001, 0.033);

    const t0 = performance.now();
    if (!paused) {
      if (fixedTime === null) {
        stageTime += dt;
      }
      ambientTime += dt;
      stepRainSparks(dt);
    }
    stepRipple(clamp(rawDt, 0.001, 0.1), performance.now());
    render();
    const cpuMs = performance.now() - t0;
    avgFrameMs = avgFrameMs ? avgFrameMs * 0.92 + cpuMs * 0.08 : cpuMs;

    rafId = requestAnimationFrame(frame);
  }

  function trackPointer(event) {
    if (event.isPrimary === false) return;
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) * viewW / Math.max(1, rect.width);
    const y = (event.clientY - rect.top) * viewH / Math.max(1, rect.height);
    const now = performance.now();
    if (pointer.id !== event.pointerId) {
      pointer.id = event.pointerId;
      pointer.x = x;
      pointer.y = y;
      pointer.sampledAt = now;
      pointer.speed = 0;
      return;
    }
    const distance = Math.hypot(x - pointer.x, y - pointer.y);
    if (distance < 0.08) return;
    const sampleDt = clamp((now - pointer.sampledAt) / 1000, 0.006, 0.065);
    if (now - pointer.movedAt >= SETTLE_SECONDS * 1000) pointer.speed = 0;
    const speed = Math.min(1800, distance / sampleDt);
    pointer.speed += (speed - pointer.speed) * (1 - Math.exp(-36 * sampleDt));
    pointer.x = x;
    pointer.y = y;
    pointer.sampledAt = now;
    pointer.movedAt = now;
  }

  function onPointerLeave(event) {
    if (event.pointerId === pointer.id) pointer.id = null;
  }

  function onPointerUp(event) {
    if (event.pointerType !== "mouse") onPointerLeave(event);
  }
  const onResize = () => computeLayout();

  canvas.addEventListener("pointermove", trackPointer);
  canvas.addEventListener("pointerdown", trackPointer);
  canvas.addEventListener("pointerup", onPointerUp);
  canvas.addEventListener("pointerleave", onPointerLeave);
  canvas.addEventListener("pointercancel", onPointerLeave);
  window.addEventListener("resize", onResize);

  function replay() {
    stageTime = fixedTime !== null ? fixedTime : 0;
    sparkLife.fill(0);
    clearRipple();
    pointer.id = null;
    pointer.speed = 0;
    pointer.movedAt = -Infinity;
  }

  async function start() {
    if (running) return;
    running = true;
    lastTimestamp = 0;
    rafId = requestAnimationFrame(frame);
    if (portraits.length) {
      activatePortrait(currentIndex, { replayIntro: fixedTime === null });
      return;
    }
    await ensureCatalogDiscovered();
    if (!running) return;
    if (!loadByKey(options.initialKey, { replayIntro: fixedTime === null })) {
      openAlbum(catalog, { replayIntro: fixedTime === null });
    }
  }

  function stop() {
    running = false;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  function destroy() {
    stop();
    ++albumRequest;
    ++portraitRequest;
    canvas.removeEventListener("pointermove", trackPointer);
    canvas.removeEventListener("pointerdown", trackPointer);
    canvas.removeEventListener("pointerup", onPointerUp);
    canvas.removeEventListener("pointerleave", onPointerLeave);
    canvas.removeEventListener("pointercancel", onPointerLeave);
    window.removeEventListener("resize", onResize);
  }

  function updateTuning(patch = {}) {
    if (typeof patch.contrast === "number") activeTuning.contrast = patch.contrast;
    if (typeof patch.brightness === "number") activeTuning.brightness = patch.brightness;
    if (typeof patch.gamma === "number") activeTuning.gamma = patch.gamma;
    if (typeof patch.sharpness === "number") activeTuning.sharpness = patch.sharpness;
    if (typeof patch.skySuppression === "number") activeTuning.skySuppression = patch.skySuppression;
    computeTonalGrid();
  }

  function loadFile(file) {
    if (!file || !file.type.startsWith("image/")) return;
    const url = URL.createObjectURL(file);
    const cleanName = file.name.replace(/\.[^.]+$/, "").slice(0, 36) || "Uploaded Memory";
    const entry = {
      id: `local-${Date.now()}`,
      key: cleanName.toLowerCase(),
      src: url,
      title: cleanName,
      date: "local preview",
      caption: "drag & drop preview",
      contrast: activeTuning.contrast,
      brightness: activeTuning.brightness,
      gamma: activeTuning.gamma,
      sharpness: activeTuning.sharpness,
      skySuppression: activeTuning.skySuppression,
      focalX: 0.50,
      focalY: 0.44,
    };
    ++albumRequest;
    catalog.push(entry);
    portraits.push(entry);
    activatePortrait(portraits.length - 1, { replayIntro: true });
  }

  function loadByKey(key, opts = {}) {
    if (!key) return false;
    const replayIntro = opts.replayIntro !== false;
    const needle = String(key).trim().toLowerCase();
    const match = catalog.find(p => p.key?.toLowerCase() === needle || p.aliases?.includes(needle));
    if (match) {
      const albumKey = match.key?.toLowerCase();
      openAlbum(albumKey ? catalog.filter(p => p.key?.toLowerCase() === albumKey) : [match], { replayIntro });
      return true;
    }
    const index = catalog.findIndex(p => p.id?.toLowerCase() === needle);
    if (index < 0) return false;
    openAlbum(catalog, { startIndex: index, replayIntro });
    return true;
  }

  function setPortraits(list, opts = {}) {
    if (!Array.isArray(list) || !list.length) return;
    catalog = list.map((p) => ({ ...p }));
    openAlbum(catalog, { startIndex: opts.startIndex || 0, replayIntro: opts.replay !== false });
  }

  function next() {
    if (portraits.length <= 1) return;
    window.GardenSound?.playPortraitTick?.();
    activatePortrait(requestedIndex + 1, { replayIntro: true });
  }

  function prev() {
    if (portraits.length <= 1) return;
    window.GardenSound?.playPortraitTick?.();
    activatePortrait(requestedIndex - 1, { replayIntro: true });
  }

  function togglePause() {
    paused = !paused;
    return paused;
  }

  function getStats() {
    let maxDisp = 0;
    let activeCells = 0;
    for (let i = 0; i < cellCount; i++) {
      const m = Math.hypot(dxArr[i], dyArr[i]) * displacementFade;
      if (m > 0.25) activeCells++;
      if (m > maxDisp) maxDisp = m;
    }
    return {
      cols,
      rows,
      stageTime: +stageTime.toFixed(2),
      avgFrameMs: +avgFrameMs.toFixed(2),
      maxDisp: +maxDisp.toFixed(2),
      activeDisplacedCells: activeCells,
      sheenStrength: +sheenStrength.toFixed(3),
      portraitCount: portraits.length,
      currentIndex,
    };
  }

  return {
    start,
    stop,
    destroy,
    replay,
    next,
    prev,
    loadByKey,
    setPortraits,
    loadFile,
    updateTuning,
    togglePause,
    getTuning: () => ({ ...activeTuning }),
    getStats,
  };
}
