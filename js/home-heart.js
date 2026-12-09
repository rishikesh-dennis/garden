// Standalone Generative ASCII Homepage Heart Module
// Modular API: createHomeHeart(canvas, options) -> { start, stop, replay, resize, destroy, togglePause, setPaused, getState }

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

// Packed #050507 endian-safe background pixel
const BG_U32 = (() => {
  const b = new ArrayBuffer(4);
  new Uint8Array(b).set([5, 5, 7, 255]);
  return new Uint32Array(b)[0];
})();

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

  const fixedTimeOpt =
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
  let normX = new Float32Array(0);
  let normY = new Float32Array(0);
  let normZ = new Float32Array(0);
  let distC = new Float32Array(0);
  let coordHx = new Float32Array(0);
  let coordHz = new Float32Array(0);
  let edgeDist = new Float32Array(0);
  let vignetteMask = new Float32Array(0);

  // Per-frame cell accumulators (zero-GC)
  let cellR = new Uint8Array(0);
  let cellG = new Uint8Array(0);
  let cellB = new Uint8Array(0);
  let cellGlyph = new Uint8Array(0);
  let cellAlpha = new Uint8Array(0);

  // Supersampled 2x glyph atlas blitter & bright-pass 'screen' bloom
  const GLYPH_SCALE = 2;
  const spriteCanvas = document.createElement("canvas");
  const spriteCtx = spriteCanvas.getContext("2d", { willReadFrequently: true });
  const glyphDX = new Array(ASCII_CHARS.length);
  const glyphDY = new Array(ASCII_CHARS.length);
  const glyphAlphas = new Array(ASCII_CHARS.length);
  let glyphPadX = 4;
  let glyphPadY = 5;

  const frameCanvas = document.createElement("canvas");
  const frameCtx = frameCanvas.getContext("2d");
  let frameImageData = null;
  let frameData = new Uint8ClampedArray(0);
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
  let rainCols = [];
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
  let lastTs = 0;
  let fadeCallbackFired = false;

  // Interactive cursor parallax & proximity ripple
  const ptr = {
    x: 0,
    y: 0,
    active: false,
    normX: 0,
    normY: 0,
    smoothX: 0,
    smoothY: 0,
    rippleX: 0,
    rippleY: 0,
    rippleAge: 99,
  };

  function buildGlyphAtlas() {
    const scW = cellW * GLYPH_SCALE;
    const scH = cellH * GLYPH_SCALE;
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

      const dxs = new Int16Array(count);
      const dys = new Int16Array(count);
      const als = new Uint8Array(count);
      const boost = gi <= 2 ? 1.45 : 1.18;
      let k = 0;
      for (let y = 0; y < gH; y++) {
        for (let x = 0; x < gW; x++) {
          const a = data[(y * gW + x) * 4 + 3];
          if (a > 8) {
            dxs[k] = x - cx0;
            dys[k] = y - cy0;
            als[k] = Math.min(255, Math.round(a * boost));
            k++;
          }
        }
      }
      glyphDX[gi] = dxs;
      glyphDY[gi] = dys;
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
    normX = new Float32Array(total);
    normY = new Float32Array(total);
    normZ = new Float32Array(total);
    distC = new Float32Array(total);
    coordHx = new Float32Array(total);
    coordHz = new Float32Array(total);
    edgeDist = new Float32Array(total);
    vignetteMask = new Float32Array(total);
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

      const dL = col > 0 ? heartDepth[idx - 1] : 0;
      const dR = col < cols - 1 ? heartDepth[idx + 1] : 0;
      const dU = row > 0 ? heartDepth[idx - cols] : 0;
      const dD = row < rows - 1 ? heartDepth[idx + cols] : 0;

      // Also blend a 2-cell wider stencil when inside interior to smooth grid quantization
      const dL2 = col > 1 ? heartDepth[idx - 2] : dL;
      const dR2 = col < cols - 2 ? heartDepth[idx + 2] : dR;
      const dU2 = row > 1 ? heartDepth[idx - cols * 2] : dU;
      const dD2 = row < rows - 2 ? heartDepth[idx + cols * 2] : dD;

      const slopeX = (dR - dL) / dxWorld * 0.55 + ((dR2 - dL2) / (dxWorld * 2)) * 0.45;
      const slopeY = (dU - dD) / dyWorld * 0.55 + ((dU2 - dD2) / (dyWorld * 2)) * 0.45;

      // Blend slope normals with an analytical spherical cushion normal so lighting glides
      // smoothly across the z=0 implicit seam with zero sharp topographic steps
      const gnx = -slopeX * 0.58 + coordHx[idx] * 0.48;
      const gny = -slopeY * 0.58 + (coordHz[idx] - 0.24) * 0.48;
      const gnz = 1.24;
      const len = Math.hypot(gnx, gny, gnz) || 1.0;
      normX[idx] = gnx / len;
      normY[idx] = gny / len;
      normZ[idx] = gnz / len;
    }

    // Soft darkened readability vignette right behind center block typography & phrase bands
    const padC = 4.5;
    const padR = 3.5;
    const minVC = blockBounds.minCol - padC;
    const maxVC = blockBounds.maxCol + padC;
    const minVR = blockBounds.minRow - padR;
    const maxVR = blockBounds.maxRow + padR;
    for (let row = 0; row < rows; row++) {
      const rowOff = row * cols;
      for (let col = 0; col < cols; col++) {
        const idx = rowOff + col;
        if (!insideMask[idx]) continue;
        const dx = col < minVC ? minVC - col : col > maxVC ? col - maxVC : 0;
        const dy = row < minVR ? minVR - row : row > maxVR ? row - maxVR : 0;
        const dist = Math.hypot(dx * 0.72, dy);
        vignetteMask[idx] = 1 - smoothstep(0.0, 5.2, dist);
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
    const fontPx = clamp(heartRadiusPx * (isPortrait ? 0.050 : 0.048), 7.8, 13.5);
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
    rainCols = [];
    const strideCols = Math.max(2, Math.round(14 / cellW));
    for (let c = 0; c < cols; c += strideCols) {
      if (hash2D(c, 5, 401) < 0.38) continue;
      rainCols.push({
        col: c,
        speed: 4.5 + hash2D(c, 11, 401) * 9.5,
        offset: hash2D(c, 17, 401) * rows * 2,
        len: 7 + ((hash2D(c, 23, 401) * 14) | 0),
        bright: hash2D(c, 29, 401),
      });
    }
  }

  function resize() {
    const parent = canvas.parentElement;
    const width = (parent && parent.clientWidth) || document.documentElement.clientWidth || window.innerWidth || 1440;
    const height = (parent && parent.clientHeight) || document.documentElement.clientHeight || window.innerHeight || 900;

    viewW = Math.max(200, width);
    viewH = Math.max(200, height);
    dpr = Math.min(window.devicePixelRatio || 1, 2);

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

    frameW = Math.ceil(cols * cellW * GLYPH_SCALE) + 2;
    frameH = Math.ceil(rows * cellH * GLYPH_SCALE) + 2;
    frameCanvas.width = frameW;
    frameCanvas.height = frameH;
    frameImageData = frameCtx.createImageData(frameW, frameH);
    frameData = frameImageData.data;
    frameU32 = new Uint32Array(frameData.buffer);
    frameU32.fill(BG_U32);

    const bw = Math.max(48, Math.floor(cols / 3));
    const bh = Math.max(48, Math.floor(rows / 3));
    brightCanvas.width = bw;
    brightCanvas.height = bh;
    brightImageData = brightCtx.createImageData(bw, bh);
    brightU32 = new Uint32Array(brightImageData.data.buffer);

    buildGlyphAtlas();
    buildGreetingGeometry();
    buildHeartField();
    buildParticles();
    buildPhrasesLayout();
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

      // Spawn along outer rim and upper crest of heart
      const ang = (r1 - 0.5) * Math.PI * 1.9;
      const hx = Math.sin(ang) * lerp(0.86, 1.12, r2);
      const hz = Math.cos(ang) * lerp(0.68, 1.05, r3) + 0.14;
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

  function renderFrame(dt) {
    if (!frameImageData || !brightImageData || cols === 0 || rows === 0) return;

    const T = config.timings;
    const total = cols * rows;
    cellAlpha.fill(0);

    // Smooth interactive parallax & ripple progression
    const pSmooth = 1 - Math.exp(-6.5 * dt);
    ptr.smoothX += ((ptr.active ? ptr.normX : 0) - ptr.smoothX) * pSmooth;
    ptr.smoothY += ((ptr.active ? ptr.normY : 0) - ptr.smoothY) * pSmooth;
    if (ptr.rippleAge < 2.0) ptr.rippleAge += dt;

    // 1. Background faint vertical rose-burgundy ASCII code rain
    const { rainDeep, rainBright } = config.colors;
    for (let rc = 0; rc < rainCols.length; rc++) {
      const colSpec = rainCols[rc];
      const c = colSpec.col;
      if (c >= cols) continue;
      const head = (colSpec.offset + elapsed * colSpec.speed) % (rows + colSpec.len * 1.4);
      for (let k = 0; k < colSpec.len; k++) {
        const r = Math.floor(head - k);
        if (r < 0 || r >= rows) continue;
        const idx = r * cols + c;
        const fade = Math.pow(1 - k / colSpec.len, 1.35);
        const lum = k === 0 ? 1.0 : fade * (0.45 + 0.55 * colSpec.bright);
        cellR[idx] = lerp(rainDeep[0], rainBright[0], lum) | 0;
        cellG[idx] = lerp(rainDeep[1], rainBright[1], lum) | 0;
        cellB[idx] = lerp(rainDeep[2], rainBright[2], lum) | 0;
        cellGlyph[idx] = ((r * 3 + c * 7 + ((elapsed * 4) | 0)) % 9);
        cellAlpha[idx] = Math.max(40, (lum * 165) | 0);
      }
    }

    // Double lub-dub organic heartbeat wave (~72 bpm = 0.833s period) + radial expanding pulse ring
    const beatCycle = ((elapsed * 1.20) % 1 + 1) % 1;
    const lub = Math.exp(-Math.pow((beatCycle - 0.14) / 0.065, 2));
    const dub = Math.exp(-Math.pow((beatCycle - 0.31) / 0.085, 2)) * 0.65;
    const beatEnv = clamp(lub + dub, 0, 1.15);

    // 2. Heart field visibility & 3D volumetric ASCII surface rendering (Phase 2 -> infinity)
    const heartFade = smoothstep(T.phase1End + 0.55, T.phase2End - 0.25, elapsed);
    const pulseActive = smoothstep(T.phase2End - 0.5, T.phase2End + 0.5, elapsed);
    const { specIvory, specBlush, specRose, midBright, midCore, midDeep, rimDark, rimDeep } = config.colors;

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
      vignetteFactor = blockAlpha * 0.52;
    } else if (elapsed < T.fadeEnd) {
      // Phase 5 smooth shimmer fade-out of all text over 2.5s (18.0 -> 20.5)
      const fadeOutT = smoothstep(T.holdEnd, T.fadeEnd, elapsed);
      blockAlpha = 1.0 - fadeOutT;
      phraseGlobalFade = 1.0 - fadeOutT;
      vignetteFactor = blockAlpha * 0.52;
    } else {
      blockAlpha = 0.0;
      phraseGlobalFade = 0.0;
      vignetteFactor = 0.0;
      if (!fadeCallbackFired) {
        fadeCallbackFired = true;
        if (typeof config.onTextFadeComplete === "function") {
          config.onTextFadeComplete();
        }
      }
    }

    // Dynamic 3D specular light directions responding subtly to cursor parallax
    const lx1 = -0.52 + ptr.smoothX * 0.30;
    const ly1 = 0.64 - ptr.smoothY * 0.24;
    const lz1 = 0.56;
    const lLen = Math.hypot(lx1, ly1, lz1) || 1;
    const kx = lx1 / lLen, ky = ly1 / lLen, kz = lz1 / lLen;
    // Halfway vector for specular cushion gleam
    const hx = kx, hy = ky, hz = kz + 1.0;
    const hLen = Math.hypot(hx, hy, hz) || 1;
    const hvx = hx / hLen, hvy = hy / hLen, hvz = hz / hLen;

    if (heartFade > 0.01) {
      const rippleR = ptr.rippleAge * heartRadiusPx * 1.45;
      const hasRipple = ptr.rippleAge < 1.35;

      for (let hi = 0; hi < heartCellsList.length; hi++) {
        const idx = heartCellsList[hi];
        const row = (idx / cols) | 0;
        const col = idx - row * cols;

        const nx = normX[idx];
        const ny = normY[idx];
        const nz = normZ[idx];
        const dC = distC[idx];
        const rimT = edgeDist[idx];

        // Diffuse + soft secondary lobe + silky pillow specular gleam
        const keyDot = Math.max(0, nx * kx + ny * ky + nz * kz);
        const rimBounce = Math.max(0, nx * 0.45 + ny * 0.42 + nz * 0.48) * 0.36;
        const hDot = Math.max(0, nx * hvx + ny * hvy + nz * hvz);
        const spec = Math.pow(hDot, 11) * (0.36 + 0.64 * rimT);

        // Gentle expanding concentric pulse wave radiating outward from heart core
        const waveArg = dC * 7.8 - elapsed * 2.8;
        const waveBand = Math.pow(0.5 + 0.5 * Math.sin(waveArg), 3.0) * 0.14 * pulseActive;
        const beatGlow = beatEnv * (0.12 + 0.09 * (1 - dC)) * pulseActive;

        // Interactive cursor proximity ripple highlight
        let ptrRipple = 0;
        if (hasRipple) {
          const sx = (col + 0.5) * cellW;
          const sy = (row + 0.5) * cellH;
          const dR = Math.abs(Math.hypot(sx - ptr.rippleX, sy - ptr.rippleY) - rippleR);
          if (dR < 42) {
            ptrRipple = (1 - dR / 42) * (1 - ptr.rippleAge / 1.35) * 0.35;
          }
        }

        const rimShade = smoothstep(0.0, 0.52, rimT);
        const light = clamp(
          (keyDot * 0.62 + rimBounce * 0.44 + spec * 0.46) * (0.40 + 0.60 * rimShade) +
            waveBand +
            beatGlow +
            ptrRipple,
          0.06,
          1.18
        );

        // Continuous smooth gradient across deep velvet -> rose-crimson -> blush specular crest
        const lt = smoothstep(0.05, 1.12, light);
        let r, g, b;
        if (lt > 0.78) {
          const t = (lt - 0.78) / 0.22;
          r = lerp(specRose[0], specIvory[0], t);
          g = lerp(specRose[1], specIvory[1], t);
          b = lerp(specRose[2], specIvory[2], t);
        } else if (lt > 0.54) {
          const t = (lt - 0.54) / 0.24;
          r = lerp(midBright[0], specRose[0], t);
          g = lerp(midBright[1], specRose[1], t);
          b = lerp(midBright[2], specRose[2], t);
        } else if (lt > 0.30) {
          const t = (lt - 0.30) / 0.24;
          r = lerp(midDeep[0], midCore[0], t);
          g = lerp(midDeep[1], midCore[1], t);
          b = lerp(midDeep[2], midCore[2], t);
        } else {
          const t = lt / 0.30;
          r = lerp(rimDeep[0], rimDark[0], t * 0.7) * 0.4 + lerp(rimDark[0], midDeep[0], t) * 0.6;
          g = lerp(rimDeep[1], rimDark[1], t * 0.7) * 0.4 + lerp(rimDark[1], midDeep[1], t) * 0.6;
          b = lerp(rimDeep[2], rimDark[2], t * 0.7) * 0.4 + lerp(rimDark[2], midDeep[2], t) * 0.6;
        }

        // Subtle dark contrast cradle directly behind central "I love you" block text while visible
        const vig = vignetteFactor * vignetteMask[idx];
        const shadeMul = (1 - vig * 0.58) * heartFade;
        r *= shadeMul;
        g *= shadeMul;
        b *= shadeMul;

        // Soft ordered halftone dither breaks contour plateaus into silky ASCII shading
        const dither = (hash2D(col, row, 991) - 0.5) * 0.13;
        const dIdx = clamp(Math.floor((light + dither) * 8.4), 0, DENSITY_RAMP.length - 1);
        cellR[idx] = clamp(r, 0, 255) | 0;
        cellG[idx] = clamp(g, 0, 255) | 0;
        cellB[idx] = clamp(b, 0, 255) | 0;
        cellGlyph[idx] = DENSITY_RAMP[dIdx];
        cellAlpha[idx] = Math.round(clamp(255 * heartFade * smoothstep(0.02, 0.24, rimT + 0.12), 0, 255));
      }
    }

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
        if (t < 0.48) {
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
          cellGlyph[idx] = BLOCK_GLYPH_CHARS[(bc.col + bc.row) % BLOCK_GLYPH_CHARS.length];
        }

        cellR[idx] = clamp(lerp(cellR[idx], r, localVis), 0, 255) | 0;
        cellG[idx] = clamp(lerp(cellG[idx], g, localVis), 0, 255) | 0;
        cellB[idx] = clamp(lerp(cellB[idx], b, localVis), 0, 255) | 0;
        cellAlpha[idx] = Math.max(cellAlpha[idx], Math.min(255, (localVis * 255) | 0));
      }
    }

    // 5. Blit ASCII Frame Layer + Bright-Pass Screen Bloom onto Canvas
    frameU32.fill(BG_U32);
    const bw = brightCanvas.width;
    const bh = brightCanvas.height;
    brightU32.fill(0);
    const brightData = brightImageData.data;

    const minCX = glyphPadX;
    const maxCX = frameW - 1 - glyphPadX;
    const minCY = glyphPadY;
    const maxCY = frameH - 1 - glyphPadY;
    const stepX = cellW * GLYPH_SCALE;
    const stepY = cellH * GLYPH_SCALE;

    for (let row = 0; row < rows; row++) {
      const cyRaw = ((row + 0.5) * stepY + 0.5) | 0;
      if (cyRaw < minCY || cyRaw > maxCY) continue;
      const rowOff = row * cols;

      for (let col = 0; col < cols; col++) {
        const idx = rowOff + col;
        const aCell = cellAlpha[idx];
        if (aCell < 24) continue;

        const cxRaw = ((col + 0.5) * stepX + 0.5) | 0;
        if (cxRaw < minCX || cxRaw > maxCX) continue;

        const r = GAMMA_LUT[cellR[idx]];
        const g = GAMMA_LUT[cellG[idx]];
        const b = GAMMA_LUT[cellB[idx]];
        const gi = cellGlyph[idx];

        const gdx = glyphDX[gi];
        const gdy = glyphDY[gi];
        const gal = glyphAlphas[gi];
        const aMul = aCell / 255;

        for (let k = 0; k < gal.length; k++) {
          const a = (gal[k] * aMul) | 0;
          if (a < 6) continue;
          const off = ((cyRaw + gdy[k]) * frameW + (cxRaw + gdx[k])) << 2;
          const inv = 255 - a;
          frameData[off] = (r * a + frameData[off] * inv + 128) >> 8;
          frameData[off + 1] = (g * a + frameData[off + 1] * inv + 128) >> 8;
          frameData[off + 2] = (b * a + frameData[off + 2] * inv + 128) >> 8;
        }

        // Accumulate bright regions accurately onto aligned 0.33x bloom layer
        const lum = ((r * 77 + g * 150 + b * 29) >> 8) / 255;
        if (lum > 0.38 && aCell > 90) {
          const gx = clamp(((col * bw) / cols) | 0, 1, bw - 2);
          const gy = clamp(((row * bh) / rows) | 0, 1, bh - 2);
          const bp = (gy * bw + gx) << 2;
          const w = clamp((lum - 0.30) * 1.05 * aMul, 0, 1);
          brightData[bp] = Math.max(brightData[bp], (r * w) | 0);
          brightData[bp + 1] = Math.max(brightData[bp + 1], (g * w) | 0);
          brightData[bp + 2] = Math.max(brightData[bp + 2], (b * w) | 0);
          brightData[bp + 3] = Math.max(brightData[bp + 3], (165 * w) | 0);
        }
      }
    }

    ctx.fillStyle = config.colors.bg;
    ctx.fillRect(0, 0, viewW, viewH);

    frameCtx.putImageData(frameImageData, 0, 0);
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(frameCanvas, 0, 0, frameW, frameH, 0, 0, frameW / GLYPH_SCALE, frameH / GLYPH_SCALE);

    brightCtx.putImageData(brightImageData, 0, 0);
    ctx.globalCompositeOperation = "screen";
    ctx.globalAlpha = 0.44;
    ctx.drawImage(brightCanvas, 0, 0, bw, bh, 0, 0, frameW / GLYPH_SCALE, frameH / GLYPH_SCALE);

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

        // Dark translucent backdrop & crisp glow halo behind each phrase for effortless readability over highlights
        ctx.globalAlpha = alpha * 0.46;
        ctx.fillStyle = "#16030a";
        const padW = displayStr.length * ph.fontPx * 0.32 + 6;
        const padH = ph.fontPx * 0.62;
        ctx.fillRect(ph.x - padW, ph.y - padH * 0.85, padW * 2, padH * 1.7);

        ctx.globalAlpha = alpha * 0.96;
        ctx.shadowColor = "rgba(5, 5, 7, 0.95)";
        ctx.shadowBlur = 8;
        ctx.fillStyle = i % 2 === 0 ? config.colors.wordText : config.colors.wordTint;
        ctx.fillText(displayStr, ph.x, ph.y);
        ctx.shadowBlur = 0;
        ctx.globalAlpha = alpha * 0.65;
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
      const sparkGlyphs = ["*", "·", "+", "."];
      const sparkColors = ["#fff0f5", "#fda4af", "#f43f5e"];

      for (let i = 0; i < MAX_SPARKS; i++) {
        if (!sparkActive[i]) continue;
        const ageNorm = sparkAge[i] / sparkLife[i];
        const fade = smoothstep(0.0, 0.18, ageNorm) * (1 - smoothstep(0.55, 1.0, ageNorm));
        if (fade <= 0.02) continue;
        const twinkle = 0.65 + 0.35 * Math.sin(elapsed * 5.0 + sparkPhase[i]);
        ctx.globalAlpha = fade * twinkle * 0.9;
        ctx.fillStyle = sparkColors[sparkKind[i] % sparkColors.length];
        ctx.fillText(sparkGlyphs[(i + ((elapsed * 2) | 0)) % sparkGlyphs.length], sparkX[i], sparkY[i]);
      }
      ctx.restore();
    }
  }

  function stepFrame(ts) {
    if (destroyed || !running) return;

    if (lastTs === 0) lastTs = ts;
    const dt = clamp((ts - lastTs) / 1000, 0, 0.033);
    lastTs = ts;

    if (fixedTimeOpt !== null) {
      elapsed = fixedTimeOpt;
    } else if (!paused) {
      elapsed += dt;
    }

    const sparkActiveStrength = smoothstep(config.timings.phase2End - 0.4, config.timings.phase3End, elapsed);
    updateSparks(paused ? 0 : dt, elapsed, sparkActiveStrength);
    renderFrame(dt);

    rafId = window.requestAnimationFrame(stepFrame);
  }

  // Event listeners (cursor/touch ripple & parallax)
  function onPointerMove(e) {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const prevX = ptr.x;
    const prevY = ptr.y;
    ptr.x = x;
    ptr.y = y;
    ptr.active = true;
    ptr.normX = clamp(((x - centerX) / Math.max(viewW * 0.5, 1)), -1, 1);
    ptr.normY = clamp(((y - centerY) / Math.max(viewH * 0.5, 1)), -1, 1);
    if (Math.hypot(x - prevX, y - prevY) > 16 && ptr.rippleAge > 0.32) {
      ptr.rippleX = x;
      ptr.rippleY = y;
      ptr.rippleAge = 0;
    }
  }

  function onPointerDown(e) {
    const rect = canvas.getBoundingClientRect();
    ptr.x = e.clientX - rect.left;
    ptr.y = e.clientY - rect.top;
    ptr.active = true;
    ptr.rippleX = ptr.x;
    ptr.rippleY = ptr.y;
    ptr.rippleAge = 0;
  }

  function onPointerLeave() {
    ptr.active = false;
  }

  function onResize() {
    resize();
    if (paused || fixedTimeOpt !== null) {
      renderFrame(0.016);
    }
  }

  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointerleave", onPointerLeave);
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
    destroyed = true;
    canvas.removeEventListener("pointermove", onPointerMove);
    canvas.removeEventListener("pointerdown", onPointerDown);
    canvas.removeEventListener("pointerleave", onPointerLeave);
    window.removeEventListener("resize", onResize);
  }

  function getState() {
    return {
      elapsed,
      paused,
      running,
      fadeCallbackFired,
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
