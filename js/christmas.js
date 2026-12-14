// Living ASCII Christmas Tree, Tiered Pine Foliage, Full-Screen Interactive Physics & 5-Gift Unwrapping Engine

export const GIFTS_DATA = [
  {
    id: "gift-01",
    label: "gift 01",
    boxColor: "#f5f5f4",
    boxHi: "#ffffff",
    boxShade: "#d6d3d1",
    ribbonColor: "#be123c",
    bowColor: "#fda4af",
    sprigColor: null,
    rattleHint: "warm cream paper crinkles softly inside...",
    rattlePeak: "ribbon is trembling with warmth! tap to open",
    title: "a little christmas note",
    date: "december · for you",
    message:
      "even across every quiet mile between us,\nyou still manage to make every ordinary night\nfeel warm, bright, and worth keeping forever.\n\n(customize this gift note anytime in js/christmas.js)",
  },
  {
    id: "gift-02",
    label: "gift 02",
    boxColor: "#be123c",
    boxHi: "#e11d48",
    boxShade: "#881337",
    ribbonColor: "#fde047",
    bowColor: "#fef08a",
    sprigColor: null,
    rattleHint: "something golden hums beneath the crimson velvet...",
    rattlePeak: "almost bursting with candlelight! tap to unwrap",
    title: "one of my favorite memories",
    date: "under golden sunlight",
    message:
      "i still catch myself smiling whenever i think\nabout laughing beside you until the light faded.\ni would replay that afternoon a thousand times.\n\n(replace with your favorite shared memory in js/christmas.js)",
  },
  {
    id: "gift-03",
    label: "gift 03",
    boxColor: "#d97706",
    boxHi: "#f59e0b",
    boxShade: "#b45309",
    ribbonColor: "#881337",
    bowColor: "#f43f5e",
    sprigColor: null,
    rattleHint: "a soft starlight chime shifts inside the gold lid...",
    rattlePeak: "the burgundy bow is ready to pop! tap to unwrap",
    title: "a promise for the new year",
    date: "for 2027 & beyond",
    message:
      "more late-night talks, more unhurried mornings,\nmore new places to stand side by side—\nand every gentle version of home with you.\n\n(edit this promise anytime in js/christmas.js)",
  },
  {
    id: "gift-04",
    label: "gift 04",
    boxColor: "#e7e5e4",
    boxHi: "#fafaf9",
    boxShade: "#a8a29e",
    ribbonColor: "#fbbf24",
    bowColor: "#fef08a",
    sprigColor: "#22c55e",
    rattleHint: "pine needles rustle gently against pearl paper...",
    rattlePeak: "sparks gleam beneath the pine sprig! tap to open",
    title: "reasons i adore you",
    date: "tiny things i notice",
    message:
      "1. the way your eyes light up mid-story.\n2. your quiet warmth when a day feels heavy.\n3. how even a screenshot or a smile stays with me all week.\n\n(add your personal list in js/christmas.js)",
  },
  {
    id: "gift-05",
    label: "gift 05",
    boxColor: "#be123c",
    boxHi: "#fb7185",
    boxShade: "#9f1239",
    ribbonColor: "#fef3c7",
    bowColor: "#ffffff",
    sprigColor: null,
    rattleHint: "something heavy with warmth knocks softly inside...",
    rattlePeak: "the ivory ribbon is coming untied! tap to unwrap",
    title: "open whenever you miss me",
    date: "tucked under the boughs",
    message:
      "whenever distance feels a little too loud tonight,\nlook up at the same sky—brush the tree,\nwatch the snow drift down, and remember you are deeply loved.\n\n(customize this keepsake note anytime in js/christmas.js)",
  },
];

const OPENED_STORAGE_KEY = "garden_christmas_opened_gifts";

const MONO_FONT =
  '"JetBrains Mono", "Fira Code", "Cascadia Code", "SF Mono", Menlo, Consolas, "Segoe UI Symbol", "Apple Symbols", monospace';

// 5 botanical pine tones + upper-tier frosted snow-dusted needle glints
const PINE_DEEP_SHADOW = ["#052e16", "#064e3b"];
const PINE_FOREST_MID = ["#047857", "#059669"];
const PINE_SUNLIT_TIPS = ["#10b981", "#34d399"];
const PINE_FROST_GLINTS = ["#a7f3d0", "#e2e8f0"];
const PINE_PALETTE = [
  ...PINE_DEEP_SHADOW,
  ...PINE_FOREST_MID,
  ...PINE_SUNLIT_TIPS,
  ...PINE_FROST_GLINTS,
];

// Sweeping golden & crimson tinsel garlands
const GOLD_SATIN = ["#b45309", "#d97706", "#fbbf24", "#fde047", "#fef3c7"];
const CRIMSON_VELVET = ["#881337", "#9f1239", "#be123c", "#f43f5e"];

// 8-point ASCII Bethlehem Star crown
const STAR_PALETTE = ["#fffbeb", "#fef08a", "#fde047", "#fbbf24", "#d97706"];

// Warm-bark textured trunk & subtle snow-dusted pine ground shadow
const TRUNK_PALETTE = ["#4a2c18", "#6b4226", "#8b5a2b", "#a47148"];
const SHADOW_PALETTE = ["#0b2b1a", "#14532d", "#475569", "#94a3b8", "#e2e8f0"];

// Coordinated jewel-toned ornaments & out-of-phase warm fairy lights
const ORNAMENT_COLORS = ["#fbbf24", "#f43f5e", "#fff1f2", "#7dd3fc"];
const FAIRY_COLORS = ["#fffbeb", "#fef08a", "#fde68a", "#fbbf24"];
const SNOW_GLYPHS = ["*", "·", ".", "+", "❄"];

// Full-screen interactive stardust ribbon glyphs & colors
const STARDUST_GLYPHS = ["✦", "·", "*", "+", "˚"];
const STARDUST_COLORS = ["#fffbeb", "#fef08a", "#f3e5ab", "#fbbf24", "#e0f2fe", "#7dd3fc"];

// Brush needle sparks & snowfall shed particles
const NEEDLE_SPARK_COLORS = ["#fbbf24", "#fef08a", "#10b981", "#a7f3d0", "#f8fafc", "#e0f2fe"];

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function randomRange(lo, hi) {
  return lo + Math.random() * (hi - lo);
}

function hash2D(x, y) {
  let n = Math.imul(x + 37, 374761393) + Math.imul(y + 71, 668265263);
  n = (n ^ (n >> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >> 16)) >>> 0) / 4294967295;
}

function easeOutCubic(t) {
  const u = 1 - clamp(t, 0, 1);
  return 1 - u * u * u;
}

function easeOutBack(t) {
  const x = clamp(t, 0, 1);
  const c1 = 1.45;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

function loadOpenedGiftIds() {
  try {
    const raw = window.localStorage?.getItem(OPENED_STORAGE_KEY);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? new Set(arr) : new Set();
  } catch {
    return new Set();
  }
}

function saveOpenedGiftIds(gifts) {
  try {
    const openedIds = gifts.filter((g) => g.opened).map((g) => g.id);
    window.localStorage?.setItem(OPENED_STORAGE_KEY, JSON.stringify(openedIds));
  } catch {
    // Storage optional
  }
}

function makeGlowSprite(rgbInner, rgbMid, size = 128) {
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const gctx = c.getContext("2d");
  const grad = gctx.createRadialGradient(
    size * 0.5,
    size * 0.5,
    1,
    size * 0.5,
    size * 0.5,
    size * 0.5
  );
  grad.addColorStop(0.0, `rgba(${rgbInner}, 0.58)`);
  grad.addColorStop(0.32, `rgba(${rgbMid}, 0.24)`);
  grad.addColorStop(0.72, `rgba(${rgbMid}, 0.06)`);
  grad.addColorStop(1.0, `rgba(${rgbMid}, 0)`);
  gctx.fillStyle = grad;
  gctx.fillRect(0, 0, size, size);
  return c;
}

// 3 sweeping golden & crimson ASCII tinsel garlands draping cleanly across the 7 evergreen tiers
const RIBBON_PASSES = [
  { f0: 0.13, f1: 0.29, u0: -0.78, u1: 0.84, sag: 0.044, style: "gold", widthRows: 2.5 },
  { f0: 0.34, f1: 0.55, u0: 0.88, u1: -0.88, sag: 0.052, style: "paired", widthRows: 3.1 },
  { f0: 0.61, f1: 0.83, u0: -0.90, u1: 0.90, sag: 0.058, style: "paired", widthRows: 3.3 },
];

export function createChristmasScene(canvas, hooks = {}) {
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) return null;

  let width = document.documentElement.clientWidth || window.innerWidth || 1280;
  let height = document.documentElement.clientHeight || window.innerHeight || 720;
  let dpr = clamp(window.devicePixelRatio || 1, 1, 2);
  let paused = false;
  let running = false;
  let rafId = 0;
  let lastTimestamp = 0;
  let time = hooks.fixedTime !== undefined ? Number(hooks.fixedTime) : 0;
  const fixedTime = hooks.fixedTime !== undefined ? Number(hooks.fixedTime) : null;
  let avgCpuMs = 0;

  // Screen-blend ambient halos
  const glowCandle = makeGlowSprite("255, 251, 235", "245, 158, 11", 128);
  const glowGold = makeGlowSprite("254, 240, 138", "217, 119, 6", 112);
  const glowCrimson = makeGlowSprite("253, 164, 175", "190, 18, 60", 96);
  const glowPearl = makeGlowSprite("255, 241, 242", "244, 244, 245", 72);
  const glowIce = makeGlowSprite("224, 242, 254", "56, 189, 248", 80);

  // Pre-baked glyph/color atlas for <4ms frame times
  const ATLAS_COLOR_SET = Array.from(
    new Set([
      ...PINE_PALETTE,
      ...GOLD_SATIN,
      ...CRIMSON_VELVET,
      ...STAR_PALETTE,
      ...TRUNK_PALETTE,
      ...SHADOW_PALETTE,
      ...ORNAMENT_COLORS,
      ...FAIRY_COLORS,
      ...STARDUST_COLORS,
      ...NEEDLE_SPARK_COLORS,
      "#fef9c3",
      "#e0f2fe",
      "#f8fafc",
    ])
  );
  const COLOR_TO_ROW = new Map();
  ATLAS_COLOR_SET.forEach((c, i) => COLOR_TO_ROW.set(c, i));

  const ATLAS_CHARS = Array.from(
    new Set([
      "#",
      "@",
      "%",
      "&",
      "*",
      "+",
      "^",
      "/",
      "\\",
      "~",
      "-",
      "=",
      "|",
      ":",
      ".",
      "·",
      "✦",
      "●",
      "◉",
      "◈",
      "✿",
      "˚",
      "❄",
      "█",
      "▓",
      "•",
    ])
  );
  const CHAR_TO_COL = new Map();
  ATLAS_CHARS.forEach((ch, i) => CHAR_TO_COL.set(ch, i));

  const atlasCanvas = document.createElement("canvas");
  const atlasCtx = atlasCanvas.getContext("2d");
  let atlasTileW = 16;
  let atlasTileH = 24;

  // Row layout: 7 star topper + 54 layered foliage (7 overlapping sculpted tiers) + 5 warm-bark trunk = 66 rows
  const TREE_STAR_ROWS = 7;
  const TREE_BOUGH_ROWS = 54;
  const TREE_TRUNK_ROWS = 5;
  const TOTAL_TREE_ROWS = TREE_STAR_ROWS + TREE_BOUGH_ROWS + TREE_TRUNK_ROWS; // 66 rows

  let cellW = 9.0;
  let cellH = 8.6;
  let fontSize = 10.2;
  let treeCenterX = width * 0.5;
  let treeTopY = 50;
  let trunkBaseY = height * 0.675;
  let maxRowSpanCols = 32;

  const rowCells = new Array(TOTAL_TREE_ROWS);
  const rowHalfSpan = new Float32Array(TOTAL_TREE_ROWS);
  const rowDx = new Float32Array(TOTAL_TREE_ROWS);
  const rowVx = new Float32Array(TOTAL_TREE_ROWS);
  const rowSparkBoost = new Float32Array(TOTAL_TREE_ROWS);

  const fairyLights = [];
  const baubles = [];
  const ribbonBows = [];
  const pineShadowCells = [];

  // Background snowfield (with vortex wake velocity offsets)
  const MAX_SKY_SNOW = 140;
  const skySnowX = new Float32Array(MAX_SKY_SNOW);
  const skySnowY = new Float32Array(MAX_SKY_SNOW);
  const skySnowVy = new Float32Array(MAX_SKY_SNOW);
  const skySnowVx = new Float32Array(MAX_SKY_SNOW);
  const skySnowVyOff = new Float32Array(MAX_SKY_SNOW);
  const skySnowAmp = new Float32Array(MAX_SKY_SNOW);
  const skySnowPhase = new Float32Array(MAX_SKY_SNOW);
  const skySnowDepth = new Float32Array(MAX_SKY_SNOW);
  const skySnowGlyph = new Uint8Array(MAX_SKY_SNOW);

  // Brush needle sparks / shed snow / gift bursts
  const MAX_SHED = 260;
  const shedX = new Float32Array(MAX_SHED);
  const shedY = new Float32Array(MAX_SHED);
  const shedVx = new Float32Array(MAX_SHED);
  const shedVy = new Float32Array(MAX_SHED);
  const shedLife = new Float32Array(MAX_SHED);
  const shedMaxLife = new Float32Array(MAX_SHED);
  const shedColor = new Array(MAX_SHED);
  const shedGlyph = new Array(MAX_SHED);
  let shedCursor = 0;

  // Full-screen interactive stardust ribbon trail
  const MAX_STARDUST = 320;
  const sdX = new Float32Array(MAX_STARDUST);
  const sdY = new Float32Array(MAX_STARDUST);
  const sdVx = new Float32Array(MAX_STARDUST);
  const sdVy = new Float32Array(MAX_STARDUST);
  const sdLife = new Float32Array(MAX_STARDUST);
  const sdMaxLife = new Float32Array(MAX_STARDUST);
  const sdColor = new Array(MAX_STARDUST);
  const sdGlyph = new Array(MAX_STARDUST);
  let sdCursor = 0;

  // Restore opened gifts from localStorage
  const persistedOpened = loadOpenedGiftIds();
  const gifts = GIFTS_DATA.map((spec, idx) => ({
    ...spec,
    index: idx,
    homeX: 0,
    homeY: 0,
    boxCols: 10,
    boxRows: 5,
    hoverLift: 0,
    opened: persistedOpened.has(spec.id),
    unwrapProgress: 0,
    rattleAngle: 0,
    rattleAngleVel: 0,
    rattleDx: 0,
    rattleVx: 0,
    rattleDy: 0,
    rattleVy: 0,
    shakeScore: 0,
  }));

  let viewMode = "tree"; // "tree" | "inspecting" | "unwrapping" | "reading"
  let activeGift = null;
  let liftProgress = 0;
  let inspectCenterX = width * 0.5;
  let inspectCenterY = height * 0.38;
  let inspectScale = 2.4;
  let hoveredGiftIndex = -1;

  const pointer = {
    active: false,
    down: false,
    pickedOnThisPress: false,
    lastTouchMs: -999,
    lastMoveMs: -9999,
    x: 0,
    y: 0,
    prevX: 0,
    prevY: 0,
    vx: 0,
    vy: 0,
    downX: 0,
    downY: 0,
    shakeStrokeDir: 0,
    shakeAccumTravel: 0,
  };

  function rebuildGlyphAtlas() {
    atlasTileW = Math.max(11, Math.ceil(cellW * dpr * 1.56));
    atlasTileH = Math.max(13, Math.ceil(cellH * dpr * 1.48));
    atlasCanvas.width = ATLAS_CHARS.length * atlasTileW;
    atlasCanvas.height = ATLAS_COLOR_SET.length * atlasTileH;
    atlasCtx.clearRect(0, 0, atlasCanvas.width, atlasCanvas.height);
    atlasCtx.font = `600 ${(fontSize * dpr).toFixed(2)}px ${MONO_FONT}`;
    atlasCtx.textAlign = "center";
    atlasCtx.textBaseline = "middle";
    for (let r = 0; r < ATLAS_COLOR_SET.length; r++) {
      atlasCtx.fillStyle = ATLAS_COLOR_SET[r];
      const cy = r * atlasTileH + atlasTileH * 0.52;
      for (let c = 0; c < ATLAS_CHARS.length; c++) {
        atlasCtx.fillText(ATLAS_CHARS[c], c * atlasTileW + atlasTileW * 0.5, cy);
      }
    }
  }

  function stampGlyph(ch, color, x, y) {
    const col = CHAR_TO_COL.get(ch);
    const row = COLOR_TO_ROW.get(color);
    if (col === undefined || row === undefined) {
      ctx.fillStyle = color;
      ctx.fillText(ch, x, y);
      return;
    }
    const drawW = atlasTileW / dpr;
    const drawH = atlasTileH / dpr;
    ctx.drawImage(
      atlasCanvas,
      col * atlasTileW,
      row * atlasTileH,
      atlasTileW,
      atlasTileH,
      x - drawW * 0.5,
      y - drawH * 0.5,
      drawW,
      drawH
    );
  }

  function evaluateRibbonPasses(bRow, uNorm) {
    const f = bRow / (TREE_BOUGH_ROWS - 1);
    const fPerRow = 1 / (TREE_BOUGH_ROWS - 1);
    let bestHit = null;

    for (let p = 0; p < RIBBON_PASSES.length; p++) {
      const rp = RIBBON_PASSES[p];
      if (f < rp.f0 - 0.045 || f > rp.f1 + 0.045) continue;
      if (
        uNorm < Math.min(rp.u0, rp.u1) - 0.09 ||
        uNorm > Math.max(rp.u0, rp.u1) + 0.09
      ) {
        continue;
      }
      const s = clamp((uNorm - rp.u0) / (rp.u1 - rp.u0 || 1), 0, 1);
      const centerF = rp.f0 + (rp.f1 - rp.f0) * s + Math.sin(s * Math.PI) * rp.sag;
      const distRows = (f - centerF) / fPerRow;
      const halfBand = rp.widthRows * 0.5;
      if (Math.abs(distRows) <= halfBand) {
        const edgeFade = Math.sin(s * Math.PI);
        if (edgeFade > 0.08) {
          bestHit = { passIdx: p, style: rp.style, distRows, halfBand, s };
          break;
        }
      }
    }
    return bestHit;
  }

  function computeBoughProfile(b) {
    const tierCount = 7;
    const rowsPerTier = TREE_BOUGH_ROWS / tierCount;
    const f = b / (TREE_BOUGH_ROWS - 1);
    const tierFloat = b / rowsPerTier;
    const tierIdx = Math.floor(tierFloat);
    const inTier = tierFloat - tierIdx;

    // Wide, lush sculpted evergreen profile (~62–66 cols span at widest lower skirt hem)
    const coneHalf = 2.1 + Math.pow(f, 0.78) * 29.0;
    const flare =
      inTier < 0.84
        ? 0.65 + 0.42 * Math.pow(inTier / 0.84, 0.68)
        : 1.07 - 0.16 * ((inTier - 0.84) / 0.16);
    // Gentle organic bottom skirt curve on lowest 2 rows so base tucks softly over trunk
    const skirtTuck = f > 0.94 ? 1 - ((f - 0.94) / 0.06) * 0.14 : 1.0;
    return {
      f,
      tierIdx,
      inTier,
      baseHalfW: coneHalf * flare * skirtTuck,
    };
  }

  function buildTreeStructure() {
    fairyLights.length = 0;
    baubles.length = 0;
    ribbonBows.length = 0;
    pineShadowCells.length = 0;
    maxRowSpanCols = 0;

    // 1. Multi-layered 8-Point ASCII Bethlehem Star Crown (rows 0..6)
    const starPattern = [
      { text: "    ·    ", tones: [0, 0, 0, 0, 0, 0, 0, 0, 0] },
      { text: "  \\ | /  ", tones: [0, 0, 2, 0, 1, 0, 2, 0, 0] },
      { text: " ·\\*+*/· ", tones: [0, 2, 2, 1, 0, 1, 2, 2, 0] },
      { text: "--=+✦+=--", tones: [4, 3, 2, 1, 0, 1, 2, 3, 4] },
      { text: " ·/*+*\\· ", tones: [0, 2, 2, 1, 0, 1, 2, 2, 0] },
      { text: "  / | \\  ", tones: [0, 0, 2, 0, 1, 0, 2, 0, 0] },
      { text: "    |    ", tones: [0, 0, 0, 0, 3, 0, 0, 0, 0] },
    ];
    for (let r = 0; r < TREE_STAR_ROWS; r++) {
      const sp = starPattern[r];
      const cells = [];
      const half = (sp.text.length - 1) * 0.5;
      rowHalfSpan[r] = half + 1;
      for (let i = 0; i < sp.text.length; i++) {
        if (sp.text[i] === " ") continue;
        cells.push({
          dxCols: i - half,
          ch: sp.text[i],
          color: STAR_PALETTE[sp.tones[i]],
          kind: "star",
        });
      }
      rowCells[r] = cells;
    }

    // Pre-pass: ~82 out-of-phase twinkling warm fairy light nodes inside the 7 tiers
    const preLights = [];
    for (let b = 2; b < TREE_BOUGH_ROWS - 1; b++) {
      const prof = computeBoughProfile(b);
      const minC = -Math.floor(prof.baseHalfW * 0.88);
      const maxC = Math.floor(prof.baseHalfW * 0.88);
      for (let c = minC; c <= maxC; c++) {
        const lh = hash2D(c * 19 + 11, b * 23 + 13);
        if (lh > 0.946) {
          preLights.push({ b, c });
        }
      }
    }

    // 2. 7 Overlapping Sculpted Evergreen Tiers + Sweeping Tinsel Garlands (rows 7..60)
    const coreGlyphs = ["#", "@", "%", "&"];
    const midGlyphs = ["%", "&", "*", "+", "^", "~", "#"];

    for (let b = 0; b < TREE_BOUGH_ROWS; b++) {
      const r = TREE_STAR_ROWS + b;
      const prof = computeBoughProfile(b);
      const { inTier, baseHalfW } = prof;

      const asymL = (hash2D(b, 13) - 0.5) * 1.8;
      const asymR = (hash2D(b, 29) - 0.5) * 1.8;
      const minCol = -Math.round(baseHalfW + asymL);
      const maxCol = Math.round(baseHalfW + asymR);
      const spanHere = Math.max(Math.abs(minCol), Math.abs(maxCol)) + 0.9;
      rowHalfSpan[r] = spanHere;
      if (spanHere > maxRowSpanCols) maxRowSpanCols = spanHere;

      const cells = [];

      for (let c = minCol; c <= maxCol; c++) {
        const uNorm = clamp(c / Math.max(1, baseHalfW), -1, 1);
        const absU = Math.abs(uNorm);
        const rnd = hash2D(c + 64, b + 31);
        const edgeJitter = hash2D(c * 7 + 3, b * 5 + 1);

        // Organic scalloped needle tips along outer skirt rim
        if (absU > 0.91 && edgeJitter < 0.24) continue;

        const ribbonHit = evaluateRibbonPasses(b, uNorm);
        if (ribbonHit) {
          let ch;
          let color;
          const relY = ribbonHit.distRows;
          if (ribbonHit.style === "paired" && relY > 0.32) {
            ch = rnd > 0.65 ? "#" : rnd > 0.34 ? "~" : "*";
            const crimIdx = clamp(
              Math.floor((0.45 + (1 - absU * 0.4) * 0.55) * CRIMSON_VELVET.length),
              0,
              CRIMSON_VELVET.length - 1
            );
            color = CRIMSON_VELVET[crimIdx];
          } else {
            ch = rnd > 0.72 ? "✦" : rnd > 0.44 ? "*" : rnd > 0.2 ? "~" : "=";
            const satIdx = clamp(
              Math.floor((0.42 + (1 - absU * 0.45) * 0.58) * GOLD_SATIN.length),
              1,
              GOLD_SATIN.length - 1
            );
            color = GOLD_SATIN[satIdx];
          }
          cells.push({ dxCols: c, ch, color, kind: "ribbon" });
          continue;
        }

        // Check proximity to warm internal fairy lights
        let warmLightBoost = 0;
        for (let li = 0; li < preLights.length; li++) {
          const pl = preLights[li];
          const db = pl.b - b;
          const dc = pl.c - c;
          const dSq = db * db + dc * dc * 0.75;
          if (dSq <= 6.2) {
            warmLightBoost = Math.max(warmLightBoost, 1 - dSq / 6.5);
          }
        }

        // 5 botanical green depth zones arranged as 3D convex evergreen tier shells (avoiding flat center stripe)
        const boughWave = Math.sin(c * 0.48 + prof.tierIdx * 2.1 + Math.cos(b * 0.55) * 1.1);
        const shelfCurve = clamp(inTier + (1 - absU * absU) * 0.14 + boughWave * 0.08, 0, 1);
        const isUnderTierShadow = inTier < 0.24 || (shelfCurve < 0.30 && rnd < 0.72);
        const isFrostShoulder =
          ((inTier >= 0.16 && inTier <= 0.44 && absU > 0.44) || absU > 0.85) &&
          rnd > 0.78;

        let ch;
        let color;

        if (isFrostShoulder) {
          ch = rnd > 0.90 ? "*" : rnd > 0.82 ? "·" : "^";
          color = rnd > 0.89 ? PINE_FROST_GLINTS[1] : PINE_FROST_GLINTS[0];
        } else if (isUnderTierShadow && warmLightBoost < 0.42) {
          // Deep interior bough shadow tucked under upper tier (#052e16, #064e3b)
          ch = coreGlyphs[Math.floor(rnd * coreGlyphs.length)];
          color = PINE_DEEP_SHADOW[inTier > 0.13 && rnd > 0.42 ? 1 : 0];
        } else if (absU > 0.72 || shelfCurve > 0.76 || warmLightBoost > 0.52) {
          // Sunlit emerald needle tips across lower tier skirts, front convex crests & branch rims
          if (absU > 0.83) {
            ch = c < 0 ? (rnd > 0.38 ? "/" : "*") : rnd > 0.38 ? "\\" : "*";
          } else {
            ch = rnd > 0.64 ? "^" : rnd > 0.32 ? "*" : "~";
          }
          color = absU > 0.84 || warmLightBoost > 0.68 || shelfCurve > 0.84
            ? PINE_SUNLIT_TIPS[1]
            : PINE_SUNLIT_TIPS[0];
        } else {
          // Rich forest mid-tones (#047857, #059669)
          ch = midGlyphs[Math.floor(rnd * midGlyphs.length)];
          color = rnd > 0.44 || shelfCurve > 0.50 ? PINE_FOREST_MID[1] : PINE_FOREST_MID[0];
        }

        cells.push({ dxCols: c, ch, color, kind: "pine" });
      }

      rowCells[r] = cells;

      // Record fairy lights for this row (avoiding ribbon center collision)
      for (let li = 0; li < preLights.length; li++) {
        const pl = preLights[li];
        if (pl.b !== b) continue;
        const uN = clamp(pl.c / Math.max(1, baseHalfW), -1, 1);
        if (evaluateRibbonPasses(b, uN)) continue;
        const hL = hash2D(pl.c * 5, b * 11);
        fairyLights.push({
          row: r,
          dxCols: pl.c,
          ch: hL > 0.68 ? "✦" : hL > 0.34 ? "*" : "·",
          color: FAIRY_COLORS[Math.floor(hL * FAIRY_COLORS.length)],
          phase: hash2D(pl.c + 3, b + 9) * Math.PI * 2,
          speed: randomRange(1.7, 3.5),
        });
      }
    }

    // 3. Varied Jewel-Toned Ornaments (●, ◉, ✦, ◈, ✿) across all 7 tiers
    const ornamentGlyphs = ["●", "◉", "✦", "◈", "✿"];
    const ornamentSlots = [
      { b: 5, u: -0.24 },
      { b: 7, u: 0.34 },
      { b: 10, u: -0.52 },
      { b: 12, u: 0.16 },
      { b: 15, u: -0.20 },
      { b: 17, u: 0.56 },
      { b: 19, u: -0.66 },
      { b: 22, u: 0.24 },
      { b: 24, u: -0.34 },
      { b: 26, u: 0.64 },
      { b: 28, u: -0.06 },
      { b: 30, u: -0.74 },
      { b: 32, u: 0.40 },
      { b: 34, u: -0.44 },
      { b: 36, u: 0.72 },
      { b: 38, u: 0.08 },
      { b: 40, u: -0.76 },
      { b: 42, u: 0.52 },
      { b: 44, u: -0.26 },
      { b: 45, u: 0.80 },
      { b: 47, u: -0.56 },
      { b: 48, u: 0.22 },
      { b: 50, u: -0.82 },
      { b: 51, u: 0.66 },
      { b: 52, u: -0.14 },
      { b: 52, u: 0.38 },
    ];

    for (let i = 0; i < ornamentSlots.length; i++) {
      const slot = ornamentSlots[i];
      const prof = computeBoughProfile(slot.b);
      baubles.push({
        row: TREE_STAR_ROWS + slot.b,
        dxCols: slot.u * prof.baseHalfW,
        ch: ornamentGlyphs[i % ornamentGlyphs.length],
        color: ORNAMENT_COLORS[(i + Math.floor(i / 4)) % ORNAMENT_COLORS.length],
        angle: 0,
        angleVel: 0,
      });
    }

    // 4. Crimson Velvet Bows tucked at garland curves
    const bowSpecs = [
      { b: 10, u: 0.52 },
      { b: 21, u: -0.56 },
      { b: 32, u: 0.64 },
      { b: 44, u: 0.70 },
    ];
    for (let i = 0; i < bowSpecs.length; i++) {
      const bs = bowSpecs[i];
      const prof = computeBoughProfile(bs.b);
      ribbonBows.push({
        row: TREE_STAR_ROWS + bs.b,
        dxCols: bs.u * prof.baseHalfW,
        angle: 0,
        angleVel: 0,
      });
    }

    // 5. Sturdy Textured Warm-Bark ASCII Trunk (rows 61..65)
    const trunkArt = [
      { text: "|##|", tones: [1, 2, 3, 1] },
      { text: "|#%%|", tones: [1, 2, 3, 2, 1] },
      { text: "|#%@#|", tones: [1, 2, 3, 2, 1] },
      { text: "/|%#@|\\", tones: [0, 1, 2, 3, 2, 1, 0] },
      { text: "/#|%%|#\\", tones: [0, 1, 2, 3, 2, 2, 1, 0] },
    ];
    for (let t = 0; t < TREE_TRUNK_ROWS; t++) {
      const r = TREE_STAR_ROWS + TREE_BOUGH_ROWS + t;
      const ta = trunkArt[t];
      const text = ta.text.trimEnd();
      const cells = [];
      const half = (text.length - 1) * 0.5;
      rowHalfSpan[r] = half + 1;
      for (let i = 0; i < text.length; i++) {
        if (text[i] === " ") continue;
        cells.push({
          dxCols: i - half,
          ch: text[i],
          color: TRUNK_PALETTE[ta.tones[i] % TRUNK_PALETTE.length],
          kind: "trunk",
        });
      }
      rowCells[r] = cells;
    }

    // 6. Soft Snow-Dusted Pine Floor Shadow under Trunk (subtle & compact so >=24px above gifts)
    const rxCols = 22.0;
    const ryRows = 2.0;
    for (let dr = -1.5; dr <= 1.2; dr += 0.75) {
      for (let dc = -22; dc <= 22; dc++) {
        const ell = Math.hypot(dc / rxCols, dr / ryRows);
        if (ell > 1.05) continue;
        const h = hash2D(dc + 91, Math.round(dr * 10) + 47);
        if (h < 0.34) continue;
        const isFrostRim = ell > 0.72 && h > 0.64;
        const ch = isFrostRim ? (h > 0.84 ? "*" : "·") : h > 0.66 ? "~" : ":";
        const color = isFrostRim
          ? SHADOW_PALETTE[h > 0.84 ? 4 : 3]
          : ell < 0.48
            ? SHADOW_PALETTE[0]
            : SHADOW_PALETTE[1];
        pineShadowCells.push({
          dc,
          dr,
          ch,
          color,
          alpha: (1 - ell * 0.55) * (isFrostRim ? 0.52 : 0.68),
        });
      }
    }
  }

  function initSkySnow() {
    for (let i = 0; i < MAX_SKY_SNOW; i++) {
      skySnowX[i] = Math.random() * width;
      skySnowY[i] = Math.random() * height;
      const depth = randomRange(0.35, 1.12);
      skySnowDepth[i] = depth;
      skySnowVy[i] = 15 + depth * 23;
      skySnowVx[i] = 0;
      skySnowVyOff[i] = 0;
      skySnowAmp[i] = 5 + depth * 11;
      skySnowPhase[i] = Math.random() * Math.PI * 2;
      skySnowGlyph[i] = Math.floor(Math.random() * SNOW_GLYPHS.length);
    }
  }

  function computeLayout() {
    dpr = clamp(window.devicePixelRatio || 1, 1, 2);
    width = document.documentElement.clientWidth || window.innerWidth || 1280;
    height = document.documentElement.clientHeight || window.innerHeight || 720;

    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    const isMobile = width < 700;
    const totalBoughWidthCols = Math.max(56, maxRowSpanCols * 2);

    if (isMobile) {
      treeTopY = Math.max(76, height * 0.092);
      trunkBaseY = Math.min(height * 0.56, height - 305);
      const treeH = Math.max(350, trunkBaseY - treeTopY);
      cellH = treeH / TOTAL_TREE_ROWS;

      // Mobile base bough span ~78%–84% of viewport width (390x844 -> ~316px = 81%)
      const targetTreeWidth = clamp(width * 0.81, 270, 460);
      cellW = targetTreeWidth / totalBoughWidthCols;
      fontSize = clamp(Math.min(cellH * 1.14, cellW * 1.38), 6.2, 9.6);
      treeCenterX = width * 0.5;

      // 5 luxury presents neatly arranged with >=24px clearance below trunk/pine shadow
      const minGapY = trunkBaseY + cellH * 1.35 + 28 + cellH * 3.5 + 6;
      const row1Y = Math.max(minGapY, trunkBaseY + 64);
      const row2Y = Math.min(height - 62, row1Y + Math.min(94, (height - row1Y - 56) * 0.52));
      const spots = [
        [width * 0.20, row1Y, 9, 5],
        [width * 0.50, row1Y + 8, 9, 5],
        [width * 0.80, row1Y, 9, 5],
        [width * 0.33, row2Y, 10, 5],
        [width * 0.67, row2Y, 10, 5],
      ];
      for (let i = 0; i < gifts.length; i++) {
        gifts[i].homeX = spots[i][0];
        gifts[i].homeY = spots[i][1];
        gifts[i].boxCols = spots[i][2];
        gifts[i].boxRows = spots[i][3];
      }
      inspectCenterX = width * 0.5;
      inspectCenterY = height * 0.36;
      inspectScale = clamp(width / 172, 2.0, 2.4);
    } else {
      treeTopY = Math.max(46, height * 0.052);
      trunkBaseY = Math.min(height * 0.675, height - 222);
      const treeH = Math.max(410, trunkBaseY - treeTopY);
      cellH = treeH / TOTAL_TREE_ROWS;

      // Desktop base bough span ~38%–44% of viewport width (1440x900 -> ~590px = 41%)
      const targetTreeWidth = clamp(width * 0.41, 410, 625);
      cellW = targetTreeWidth / totalBoughWidthCols;
      fontSize = clamp(Math.min(cellH * 1.12, cellW * 1.24), 8.6, 13.0);
      treeCenterX = width * 0.5;

      // 5 luxury presents arranged gracefully with >=24px vertical clearance beneath lowest boughs & trunk shadow
      const spreadX = Math.min(width * 0.31, 345);
      const minOuterY = trunkBaseY + cellH * 1.35 + 32 + cellH * 3.4 + 6;
      const baseRowY = Math.max(minOuterY, trunkBaseY + 76);
      const spots = [
        [treeCenterX - spreadX * 0.98, baseRowY, 10, 5],
        [treeCenterX - spreadX * 0.52, Math.min(height - 96, baseRowY + 34), 11, 5],
        [treeCenterX + 0, Math.min(height - 64, baseRowY + 62), 11, 5],
        [treeCenterX + spreadX * 0.52, Math.min(height - 96, baseRowY + 34), 11, 5],
        [treeCenterX + spreadX * 0.98, baseRowY, 10, 5],
      ];
      for (let i = 0; i < gifts.length; i++) {
        gifts[i].homeX = spots[i][0];
        gifts[i].homeY = spots[i][1];
        gifts[i].boxCols = spots[i][2];
        gifts[i].boxRows = spots[i][3];
      }
      inspectCenterX = width * 0.5;
      inspectCenterY = height * 0.38;
      inspectScale = 2.42;
    }

    rebuildGlyphAtlas();
  }

  function resize() {
    computeLayout();
    initSkySnow();
  }

  function spawnShedSnow(x, y, vx, vy, color = "#f8fafc", count = 1, glyph = null) {
    for (let k = 0; k < count; k++) {
      const i = shedCursor;
      shedCursor = (shedCursor + 1) % MAX_SHED;
      shedX[i] = x + randomRange(-10, 10);
      shedY[i] = y + randomRange(-6, 6);
      shedVx[i] = vx + randomRange(-36, 36);
      shedVy[i] = vy + randomRange(-18, 22);
      const maxL = randomRange(1.3, 2.6);
      shedMaxLife[i] = maxL;
      shedLife[i] = maxL;
      shedColor[i] = color;
      shedGlyph[i] = glyph || SNOW_GLYPHS[Math.floor(Math.random() * 4)];
    }
  }

  function spawnStardust(x, y, vx, vy) {
    const i = sdCursor;
    sdCursor = (sdCursor + 1) % MAX_STARDUST;
    sdX[i] = x + randomRange(-5, 5);
    sdY[i] = y + randomRange(-5, 5);
    sdVx[i] = clamp(vx * randomRange(0.14, 0.28), -220, 220) + randomRange(-28, 28);
    sdVy[i] = clamp(vy * randomRange(0.14, 0.28), -220, 220) + randomRange(-26, 22);
    const maxL = randomRange(0.75, 1.45);
    sdMaxLife[i] = maxL;
    sdLife[i] = maxL;
    sdGlyph[i] = STARDUST_GLYPHS[Math.floor(Math.random() * STARDUST_GLYPHS.length)];
    sdColor[i] = STARDUST_COLORS[Math.floor(Math.random() * STARDUST_COLORS.length)];
  }

  function emitStardustSegment(x0, y0, x1, y1, vx, vy) {
    const dist = Math.hypot(x1 - x0, y1 - y0);
    const steps = clamp(Math.ceil(dist / 9), 1, 9);
    for (let s = 0; s < steps; s++) {
      const t = (s + Math.random()) / steps;
      const sx = x0 + (x1 - x0) * t;
      const sy = y0 + (y1 - y0) * t;
      spawnStardust(sx, sy, vx, vy);
    }
  }

  function disturbTree(px, py, impulseX = 0, radialPush = false) {
    const startY = treeTopY;
    const treeHeight = TOTAL_TREE_ROWS * cellH;
    const maxBoundX = (maxRowSpanCols + 4) * cellW;
    if (px < treeCenterX - maxBoundX || px > treeCenterX + maxBoundX) return;
    if (py < startY - 24 || py > startY + treeHeight + 12) return;

    const hitRow = clamp(Math.floor((py - startY) / cellH), 0, TOTAL_TREE_ROWS - 1);
    const hitSpan = rowHalfSpan[hitRow] * cellW + (width < 700 ? 28 : 44);
    if (Math.abs(px - treeCenterX) > hitSpan) return;

    const dirSign = radialPush
      ? px >= treeCenterX
        ? -1
        : 1
      : impulseX !== 0
        ? Math.sign(impulseX)
        : px >= treeCenterX
          ? -1
          : 1;
    const strength = radialPush ? 148 : clamp(Math.abs(impulseX) * 0.25, 32, 185);

    const maxAffectRow = TREE_STAR_ROWS + TREE_BOUGH_ROWS - 1;
    for (let r = Math.max(0, hitRow - 7); r <= Math.min(maxAffectRow, hitRow + 7); r++) {
      const dist = Math.abs(r - hitRow);
      const falloff = 1 - dist / 8;
      const heightFlex = 0.32 + 0.68 * (1 - r / TOTAL_TREE_ROWS);
      rowVx[r] += dirSign * strength * falloff * heightFlex;
      rowSparkBoost[r] = Math.max(rowSparkBoost[r], falloff);
    }

    for (let i = 0; i < baubles.length; i++) {
      const b = baubles[i];
      if (Math.abs(b.row - hitRow) <= 7) {
        const f = 1 - Math.abs(b.row - hitRow) / 8;
        b.angleVel += dirSign * f * randomRange(3.2, 6.0);
      }
    }

    for (let i = 0; i < ribbonBows.length; i++) {
      const bow = ribbonBows[i];
      if (Math.abs(bow.row - hitRow) <= 7) {
        const f = 1 - Math.abs(bow.row - hitRow) / 8;
        bow.angleVel += dirSign * f * randomRange(2.4, 4.4);
      }
    }

    // Shed golden needle sparks, pine glints & frost crystals when tree is brushed
    const sparkCount = radialPush ? 10 : 4;
    const sparkGlyphs = ["✦", "·", "*", "+"];
    for (let s = 0; s < sparkCount; s++) {
      spawnShedSnow(
        px + randomRange(-24, 24),
        py + randomRange(-12, 12),
        dirSign * randomRange(18, 62),
        randomRange(-16, 22),
        NEEDLE_SPARK_COLORS[(s + Math.floor(Math.random() * 6)) % NEEDLE_SPARK_COLORS.length],
        1,
        sparkGlyphs[s % sparkGlyphs.length]
      );
    }
  }

  function stepPhysics(dt) {
    // 1. Critically-damped harmonic springs across tree rows anchored at trunk base
    const trunkStart = TREE_STAR_ROWS + TREE_BOUGH_ROWS;
    for (let r = 0; r < TOTAL_TREE_ROWS; r++) {
      const isBaseRoot = r >= TOTAL_TREE_ROWS - 2;
      const isTrunk = r >= trunkStart;
      const heightFlex = isBaseRoot
        ? 0.0
        : isTrunk
          ? 0.06 * (TOTAL_TREE_ROWS - 1 - r)
          : 0.22 + 0.78 * (1 - r / TOTAL_TREE_ROWS);
      const targetDx = Math.sin(time * 1.05 - r * 0.08) * 1.2 * heightFlex;
      const stiffness = 64;
      const damping = 15.4; // near-critical damping (~2*sqrt(64)=16) for silky ripple with zero ringing
      const acc = -stiffness * (rowDx[r] - targetDx) - damping * rowVx[r];
      rowVx[r] += acc * dt;
      rowDx[r] = isBaseRoot ? 0 : clamp(rowDx[r] + rowVx[r] * dt, -28, 28);
      if (rowSparkBoost[r] > 0) {
        rowSparkBoost[r] = Math.max(0, rowSparkBoost[r] - dt * 0.9);
      }
    }

    // 2. Ornaments & velvet ribbon bows pendulum physics
    for (let i = 0; i < baubles.length; i++) {
      const b = baubles[i];
      const push = -rowVx[b.row] * 0.055;
      const acc = -28 * b.angle - 3.6 * b.angleVel + push;
      b.angleVel += acc * dt;
      b.angle = clamp(b.angle + b.angleVel * dt, -0.62, 0.62);
    }
    for (let i = 0; i < ribbonBows.length; i++) {
      const bow = ribbonBows[i];
      const push = -rowVx[bow.row] * 0.045;
      const acc = -24 * bow.angle - 3.8 * bow.angleVel + push;
      bow.angleVel += acc * dt;
      bow.angle = clamp(bow.angle + bow.angleVel * dt, -0.40, 0.40);
    }

    // 3. Ambient snowfall + 140px fluid cursor repulsion / vortex wake
    const wakeRadius = 140;
    const wakeRadiusSq = wakeRadius * wakeRadius;
    const nowMs = performance.now();
    const wakeActive = pointer.active && (nowMs - pointer.lastMoveMs < 2200 || pointer.down);
    const swirlDir = pointer.vx >= 0 ? 1 : -1;

    for (let i = 0; i < MAX_SKY_SNOW; i++) {
      if (wakeActive) {
        const rx = skySnowX[i] - pointer.x;
        const ry = skySnowY[i] - pointer.y;
        const dSq = rx * rx + ry * ry;
        if (dSq > 1 && dSq < wakeRadiusSq) {
          const dist = Math.sqrt(dSq);
          const fall = 1 - dist / wakeRadius;
          const w = fall * fall;
          const invD = 1 / dist;
          const nx = rx * invD;
          const ny = ry * invD;
          // Radial push + tangential vortex swirl + cursor wake velocity coupling
          const pushAcc = 360 * w;
          const swirlAcc = 260 * w * swirlDir;
          skySnowVx[i] +=
            (nx * pushAcc - ny * swirlAcc + clamp(pointer.vx, -800, 800) * 0.35 * w) * dt;
          skySnowVyOff[i] +=
            (ny * pushAcc + nx * swirlAcc + clamp(pointer.vy, -800, 800) * 0.35 * w) * dt;
        }
      }

      const damp = Math.exp(-2.6 * dt);
      skySnowVx[i] *= damp;
      skySnowVyOff[i] *= damp;

      skySnowX[i] += (Math.sin(time * 0.75 + skySnowPhase[i]) * skySnowAmp[i] + skySnowVx[i]) * dt;
      skySnowY[i] += (skySnowVy[i] + skySnowVyOff[i]) * dt;

      if (skySnowY[i] > height + 14) {
        skySnowY[i] = -12;
        skySnowX[i] = Math.random() * width;
        skySnowVx[i] = 0;
        skySnowVyOff[i] = 0;
      } else if (skySnowY[i] < -20) {
        skySnowY[i] = height + 10;
      }
      if (skySnowX[i] < -12) skySnowX[i] = width + 8;
      if (skySnowX[i] > width + 12) skySnowX[i] = -8;
    }

    // 4. Full-screen shimmering stardust trail particles
    const sdDrag = Math.exp(-1.55 * dt);
    for (let i = 0; i < MAX_STARDUST; i++) {
      if (sdLife[i] <= 0) continue;
      sdLife[i] -= dt;
      sdVx[i] *= sdDrag;
      sdVy[i] = sdVy[i] * sdDrag + 24 * dt;
      sdX[i] += (sdVx[i] + Math.sin(time * 3.8 + i) * 9) * dt;
      sdY[i] += sdVy[i] * dt;
    }

    // 5. Shed needle sparks, snow & gift bursts
    for (let i = 0; i < MAX_SHED; i++) {
      if (shedLife[i] <= 0) continue;
      shedLife[i] -= dt;
      shedVx[i] *= Math.exp(-1.9 * dt);
      shedVy[i] += 52 * dt;
      shedX[i] += (shedVx[i] + Math.sin(time * 4.5 + i) * 12) * dt;
      shedY[i] += shedVy[i] * dt;
    }

    // 6. Gift boxes hover, rattle spring & unwrap progress
    for (let i = 0; i < gifts.length; i++) {
      const g = gifts[i];
      const targetHover = i === hoveredGiftIndex && viewMode === "tree" ? 1 : 0;
      g.hoverLift += (targetHover - g.hoverLift) * Math.min(1, dt * 10);

      const ax = -220 * g.rattleDx - 16 * g.rattleVx;
      const ay = -220 * g.rattleDy - 16 * g.rattleVy;
      const aa = -260 * g.rattleAngle - 15 * g.rattleAngleVel;
      g.rattleVx += ax * dt;
      g.rattleVy += ay * dt;
      g.rattleAngleVel += aa * dt;
      g.rattleDx = clamp(g.rattleDx + g.rattleVx * dt, -24, 24);
      g.rattleDy = clamp(g.rattleDy + g.rattleVy * dt, -18, 18);
      g.rattleAngle = clamp(g.rattleAngle + g.rattleAngleVel * dt, -0.34, 0.34);
    }

    if (viewMode === "inspecting" || viewMode === "unwrapping" || viewMode === "reading") {
      liftProgress = Math.min(1, liftProgress + dt * 3.1);
    } else {
      liftProgress = Math.max(0, liftProgress - dt * 3.4);
    }

    if (viewMode === "unwrapping" && activeGift) {
      activeGift.unwrapProgress = Math.min(1, activeGift.unwrapProgress + dt * 2.15);
      if (activeGift.unwrapProgress >= 1) {
        activeGift.opened = true;
        saveOpenedGiftIds(gifts);
        viewMode = "reading";
        hooks.onGiftOpened?.(activeGift);
      }
    }
  }

  function getGiftRect(g, useForeground) {
    const scale = useForeground ? 1 + (inspectScale - 1) * easeOutBack(liftProgress) : 1;
    const bw = g.boxCols * cellW * scale;
    const bh = g.boxRows * cellH * scale;
    const cx = useForeground
      ? g.homeX + (inspectCenterX - g.homeX) * easeOutCubic(liftProgress) + g.rattleDx
      : g.homeX;
    const cy = useForeground
      ? g.homeY + (inspectCenterY - g.homeY) * easeOutCubic(liftProgress) + g.rattleDy
      : g.homeY - g.hoverLift * 5;
    return { cx, cy, bw, bh, scale };
  }

  function drawGiftBox(g, cx, cy, scale, angle = 0, lidPop = 0) {
    const cols = g.boxCols;
    const rows = g.boxRows;
    const cw = cellW * scale;
    const ch = cellH * scale;
    const midCol = Math.floor(cols / 2);
    const midRow = Math.floor(rows / 2);
    const totalW = cols * cw;
    const totalH = rows * ch;
    const lidRise = g.opened ? ch * 0.55 : lidPop * ch * 2.2;
    const lidTilt = g.opened ? -0.18 : -lidPop * 0.42;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);

    if (scale > 1.2 || g.hoverLift > 0.1 || g.opened) {
      const rGlow = Math.max(totalW, totalH) * 0.92;
      ctx.globalCompositeOperation = "screen";
      ctx.globalAlpha = scale > 1.2 ? 0.34 : 0.20;
      ctx.drawImage(glowGold, -rGlow, -rGlow, rGlow * 2, rGlow * 2);
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
    }

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const giftFont = clamp(fontSize * scale * 0.96, 8.2, 28);
    ctx.font = `700 ${giftFont.toFixed(1)}px ${MONO_FONT}`;

    // Plush woven box body
    for (let r = 1; r < rows; r++) {
      const ry = (r - rows * 0.5 + 0.5) * ch;
      const isHorizRibbon = r === midRow;
      for (let c = 0; c < cols; c++) {
        const rx = (c - cols * 0.5 + 0.5) * cw;
        const isVertRibbon = c === midCol;

        ctx.fillStyle = "#050507";
        ctx.fillRect(rx - cw * 0.55, ry - ch * 0.55, cw * 1.10, ch * 1.10);

        let glyph;
        let colHex;
        if (isVertRibbon && isHorizRibbon) {
          glyph = "+";
          colHex = g.bowColor;
        } else if (isVertRibbon) {
          glyph = "|";
          colHex = g.ribbonColor;
          ctx.fillStyle = g.boxShade;
          ctx.fillRect(rx - cw * 0.44, ry - ch * 0.50, cw * 0.88, ch);
        } else if (isHorizRibbon) {
          glyph = "=";
          colHex = g.ribbonColor;
          ctx.fillStyle = g.boxShade;
          ctx.fillRect(rx - cw * 0.52, ry - ch * 0.42, cw * 1.04, ch * 0.84);
        } else {
          glyph = c === 0 || r === 1 ? "#" : c === cols - 1 || r === rows - 1 ? "%" : "@";
          colHex = c <= 1 ? g.boxHi : c >= cols - 2 ? g.boxShade : g.boxColor;
        }

        ctx.fillStyle = colHex;
        ctx.fillText(glyph, rx, ry);
      }
    }

    // Animated lid + bow (+ optional pine-sprig trim on Gift 04)
    ctx.save();
    ctx.translate(0, (-rows * 0.5 + 0.5) * ch - lidRise);
    ctx.rotate(lidTilt);

    const bowY = -ch * 0.88;
    if (g.sprigColor) {
      ctx.fillStyle = g.sprigColor;
      ctx.fillText("~", -2.5 * cw, bowY + ch * 0.14);
      ctx.fillText("~", 2.5 * cw, bowY + ch * 0.14);
    }

    ctx.fillStyle = g.bowColor;
    const bowOffsets = [
      [-1.75 * cw, "("],
      [-0.95 * cw, "o"],
      [-0.35 * cw, ">"],
      [0, "*"],
      [0.35 * cw, "<"],
      [0.95 * cw, "o"],
      [1.75 * cw, ")"],
    ];
    for (let bi = 0; bi < bowOffsets.length; bi++) {
      ctx.fillText(bowOffsets[bi][1], bowOffsets[bi][0], bowY);
    }

    for (let c = 0; c < cols; c++) {
      const rx = (c - cols * 0.5 + 0.5) * cw;
      ctx.fillStyle = "#050507";
      ctx.fillRect(rx - cw * 0.55, -ch * 0.55, cw * 1.10, ch * 1.10);
      const isRib = c === midCol;
      ctx.fillStyle = isRib ? g.bowColor : g.boxHi;
      ctx.fillText(isRib ? "+" : "#", rx, 0);
    }
    ctx.restore();
    ctx.restore();
  }

  function render() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = "#050507";
    ctx.fillRect(0, 0, width, height);

    // 1. Soft background snowfall (reacting dynamically around cursor vortex)
    for (let i = 0; i < MAX_SKY_SNOW; i++) {
      const d = skySnowDepth[i];
      ctx.globalAlpha = 0.22 + d * 0.36;
      stampGlyph(
        SNOW_GLYPHS[skySnowGlyph[i]],
        d > 0.82 ? "#fef9c3" : "#e0f2fe",
        skySnowX[i],
        skySnowY[i]
      );
    }

    // 2. Subtle snow-dusted pine shadow under trunk (compact so >=24px above gifts)
    const shadowCenterY = treeTopY + (TOTAL_TREE_ROWS - 0.8) * cellH;
    for (let i = 0; i < pineShadowCells.length; i++) {
      const sc = pineShadowCells[i];
      ctx.globalAlpha = sc.alpha;
      stampGlyph(
        sc.ch,
        sc.color,
        treeCenterX + sc.dc * cellW,
        shadowCenterY + sc.dr * cellH * 0.82
      );
    }

    // 3. Radiant Bethlehem Star Halo Rays & Warm Fairy Light Pools
    ctx.globalCompositeOperation = "screen";
    const starY = treeTopY + cellH * 3.2;
    const starX = treeCenterX + rowDx[3];
    const starPulse = 0.82 + 0.18 * Math.sin(time * 2.4);
    ctx.globalAlpha = 0.72 * starPulse;
    const starR = cellH * 9.5;
    ctx.drawImage(glowCandle, starX - starR, starY - starR, starR * 2, starR * 2);

    // Subtle 8-point golden star halo rays
    ctx.save();
    ctx.strokeStyle = "rgba(254, 240, 138, 0.28)";
    ctx.lineWidth = 1.25;
    for (let ray = 0; ray < 8; ray++) {
      const ang = (ray * Math.PI) / 4;
      const rayLen = ray % 2 === 0 ? cellH * 6.4 : cellH * 4.4;
      ctx.beginPath();
      ctx.moveTo(starX + Math.cos(ang) * cellH * 0.8, starY + Math.sin(ang) * cellH * 0.8);
      ctx.lineTo(starX + Math.cos(ang) * rayLen * starPulse, starY + Math.sin(ang) * rayLen * starPulse);
      ctx.stroke();
    }
    ctx.restore();

    for (let i = 0; i < fairyLights.length; i++) {
      const fl = fairyLights[i];
      const boost = rowSparkBoost[fl.row];
      const tw = 0.5 + 0.5 * Math.sin(time * fl.speed + fl.phase);
      const glowAlpha = (0.28 + 0.34 * tw + boost * 0.44) * 0.88;
      if (glowAlpha < 0.14) continue;
      const fx = treeCenterX + rowDx[fl.row] + fl.dxCols * cellW;
      const fy = treeTopY + (fl.row + 0.5) * cellH;
      const rHalo = cellH * (2.6 + boost * 1.5);
      ctx.globalAlpha = glowAlpha;
      ctx.drawImage(glowGold, fx - rHalo, fy - rHalo, rHalo * 2, rHalo * 2);
    }

    // Soft halos behind varied ornaments
    for (let i = 0; i < baubles.length; i++) {
      const b = baubles[i];
      const bx = treeCenterX + rowDx[b.row] + b.dxCols * cellW;
      const by = treeTopY + (b.row + 0.5) * cellH;
      const pr = cellH * 2.0;
      ctx.globalAlpha = 0.30;
      const sprite =
        b.color === "#fbbf24"
          ? glowGold
          : b.color === "#f43f5e"
            ? glowCrimson
            : b.color === "#7dd3fc"
              ? glowIce
              : glowPearl;
      ctx.drawImage(sprite, bx - pr, by - pr, pr * 2, pr * 2);
    }

    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;

    // 4. Layered Evergreen Pine Tree Rows (Star Crown + 7 Sculpted Tiers + Garlands + Warm Bark Trunk)
    const trunkStart = TREE_STAR_ROWS + TREE_BOUGH_ROWS;
    for (let r = 0; r < TOTAL_TREE_ROWS; r++) {
      const cells = rowCells[r];
      if (!cells) continue;
      const ry = treeTopY + (r + 0.5) * cellH;
      const rxBase = treeCenterX + rowDx[r];
      const isTrunk = r >= trunkStart;
      for (let i = 0; i < cells.length; i++) {
        const cell = cells[i];
        const cx = rxBase + cell.dxCols * cellW;
        if (isTrunk) {
          ctx.fillStyle = "#050507";
          ctx.fillRect(cx - cellW * 0.48, ry - cellH * 0.48, cellW * 0.96, cellH * 0.96);
        }
        stampGlyph(cell.ch, cell.color, cx, ry);
      }
    }

    // 5. Out-of-phase Twinkling Warm Fairy Lights
    for (let i = 0; i < fairyLights.length; i++) {
      const fl = fairyLights[i];
      const tw = 0.5 + 0.5 * Math.sin(time * fl.speed + fl.phase);
      const boost = rowSparkBoost[fl.row];
      ctx.globalAlpha = clamp(0.45 + 0.55 * tw + boost * 0.45, 0.36, 1.0);
      const fx = treeCenterX + rowDx[fl.row] + fl.dxCols * cellW;
      const fy = treeTopY + (fl.row + 0.5) * cellH;
      stampGlyph(fl.ch, boost > 0.40 || tw > 0.84 ? "#fffbeb" : fl.color, fx, fy);
    }
    ctx.globalAlpha = 1;

    // 6. Sculpted Crimson Velvet Bows tucked at garland bends
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `700 ${fontSize.toFixed(1)}px ${MONO_FONT}`;
    for (let i = 0; i < ribbonBows.length; i++) {
      const bow = ribbonBows[i];
      const bx = treeCenterX + rowDx[bow.row] + bow.dxCols * cellW;
      const by = treeTopY + (bow.row + 0.5) * cellH;
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(bow.angle);
      ctx.globalCompositeOperation = "screen";
      ctx.globalAlpha = 0.36;
      const bHalo = cellH * 2.4;
      ctx.drawImage(glowCrimson, -bHalo, -bHalo, bHalo * 2, bHalo * 2);
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
      ctx.fillStyle = "#9f1239";
      ctx.fillText("(\\#/)", 0, -cellH * 0.30);
      ctx.fillStyle = "#e11d48";
      ctx.fillText(">*<", 0, cellH * 0.22);
      ctx.fillStyle = "#be123c";
      ctx.fillText("/ \\", 0, cellH * 0.82);
      ctx.restore();
    }

    // 7. Varied Ornaments (●, ◉, ✦, ◈, ✿) via fast pre-baked glyph atlas
    for (let i = 0; i < baubles.length; i++) {
      const b = baubles[i];
      const bx = treeCenterX + rowDx[b.row] + b.dxCols * cellW;
      const by = treeTopY + (b.row + 0.5) * cellH;
      if (Math.abs(b.angle) > 0.02) {
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(b.angle);
        stampGlyph(b.ch, b.color, 0, cellH * 0.28);
        ctx.restore();
      } else {
        stampGlyph(b.ch, b.color, bx, by + cellH * 0.28);
      }
    }

    // 8. 5 luxury wrapped presents cleanly spaced below the tree
    for (let i = 0; i < gifts.length; i++) {
      const g = gifts[i];
      if (activeGift === g && liftProgress > 0.02) continue;
      const rect = getGiftRect(g, false);
      drawGiftBox(g, rect.cx, rect.cy, 1.0, g.rattleAngle * 0.5, 0);

      ctx.globalAlpha = g.hoverLift > 0.25 ? 0.94 : g.opened ? 0.46 : 0.74;
      ctx.fillStyle = g.opened ? "#a1a1aa" : g.ribbonColor;
      const labelFont = clamp(fontSize * 0.82, 8.5, 11.8);
      ctx.font = `500 ${labelFont.toFixed(1)}px ${MONO_FONT}`;
      ctx.fillText(g.opened ? `[0${i + 1} ✓]` : `[0${i + 1}]`, rect.cx, rect.cy + rect.bh * 0.5 + Math.max(9, cellH * 0.95));
      ctx.globalAlpha = 1;
    }

    // 9. Soft translucent veil when foreground gift inspects
    if (liftProgress > 0.01) {
      ctx.fillStyle = `rgba(5, 5, 7, ${(0.42 * liftProgress).toFixed(3)})`;
      ctx.fillRect(0, 0, width, height);
    }

    // 10. Raised foreground gift box during inspecting & unwrap pop
    if (activeGift && liftProgress > 0.01 && viewMode !== "reading") {
      const rect = getGiftRect(activeGift, true);
      drawGiftBox(
        activeGift,
        rect.cx,
        rect.cy,
        rect.scale,
        activeGift.rattleAngle,
        activeGift.unwrapProgress
      );
    }

    // 11. Brush sparks, snow glints & unwrapping confetti
    for (let i = 0; i < MAX_SHED; i++) {
      const life = shedLife[i];
      if (life <= 0) continue;
      ctx.globalAlpha = clamp((life / shedMaxLife[i]) * 1.12, 0, 1);
      stampGlyph(shedGlyph[i], shedColor[i], shedX[i], shedY[i]);
    }

    // 12. Full-screen glowing stardust ribbon trail + subtle luminescence
    ctx.globalCompositeOperation = "screen";
    for (let i = 0; i < MAX_STARDUST; i++) {
      const life = sdLife[i];
      if (life <= 0) continue;
      const t = life / sdMaxLife[i];
      if (t > 0.42 && i % 2 === 0) {
        const sHalo = 11 * t;
        const sprite = sdColor[i] === "#7dd3fc" || sdColor[i] === "#e0f2fe" ? glowIce : glowGold;
        ctx.globalAlpha = clamp(t * 0.26, 0, 0.3);
        ctx.drawImage(sprite, sdX[i] - sHalo, sdY[i] - sHalo, sHalo * 2, sHalo * 2);
      }
      ctx.globalAlpha = clamp(t * 0.96, 0, 1);
      stampGlyph(sdGlyph[i], sdColor[i], sdX[i], sdY[i]);
    }
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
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
        time += dt;
      }
      stepPhysics(dt);
    }
    render();
    const cpu = performance.now() - t0;
    avgCpuMs = avgCpuMs ? avgCpuMs * 0.92 + cpu * 0.08 : cpu;

    rafId = requestAnimationFrame(frame);
  }

  function findHitGift(px, py) {
    for (let i = 0; i < gifts.length; i++) {
      const g = gifts[i];
      const rect = getGiftRect(g, false);
      const padX = Math.max(18, cellW * 2.2);
      const padY = Math.max(16, cellH * 1.5);
      if (
        Math.abs(px - rect.cx) <= rect.bw * 0.5 + padX &&
        Math.abs(py - rect.cy) <= rect.bh * 0.5 + padY
      ) {
        return g;
      }
    }
    return null;
  }

  function isOnForegroundGift(px, py) {
    if (!activeGift || viewMode !== "inspecting") return false;
    const rect = getGiftRect(activeGift, true);
    return (
      Math.abs(px - rect.cx) <= rect.bw * 0.62 + 24 &&
      Math.abs(py - rect.cy) <= rect.bh * 0.68 + 24
    );
  }

  function pickUpGift(gift) {
    if (!gift) return;
    activeGift = gift;
    activeGift.unwrapProgress = 0;
    activeGift.shakeScore = 0;
    if (gift.opened) {
      liftProgress = Math.max(liftProgress, 0.85);
      viewMode = "reading";
      hooks.onGiftOpened?.(gift);
      return;
    }
    viewMode = "inspecting";
    hooks.onGiftPicked?.(gift);
  }

  function shakeForegroundGift(impulseDir = 1) {
    if (!activeGift || viewMode !== "inspecting") return;
    activeGift.rattleVx += impulseDir * randomRange(115, 175);
    activeGift.rattleVy += randomRange(-55, 45);
    activeGift.rattleAngleVel += impulseDir * randomRange(4.8, 7.2);
    activeGift.shakeScore = Math.min(1, activeGift.shakeScore + 0.25);

    const rect = getGiftRect(activeGift, true);
    const burstColors = [activeGift.bowColor, "#fde047", "#fffbeb", "#fef9c3"];
    for (let i = 0; i < 6; i++) {
      spawnShedSnow(
        rect.cx + randomRange(-rect.bw * 0.45, rect.bw * 0.45),
        rect.cy + randomRange(-rect.bh * 0.45, rect.bh * 0.35),
        randomRange(-75, 75),
        randomRange(-65, 20),
        burstColors[i % burstColors.length],
        1,
        "✦"
      );
    }
    hooks.onGiftShake?.(activeGift, activeGift.shakeScore);
  }

  function unwrapActiveGift() {
    if (!activeGift || viewMode !== "inspecting") return;
    viewMode = "unwrapping";
    activeGift.unwrapProgress = 0;
    window.GardenSound?.playGiftUnwrap?.();
    const rect = getGiftRect(activeGift, true);
    const confetti = [activeGift.bowColor, activeGift.ribbonColor, "#fde047", "#fffbeb"];
    for (let i = 0; i < 30; i++) {
      const ang = (i / 30) * Math.PI * 2 + randomRange(-0.15, 0.15);
      const spd = randomRange(65, 195);
      spawnShedSnow(
        rect.cx,
        rect.cy - rect.bh * 0.25,
        Math.cos(ang) * spd,
        Math.sin(ang) * spd - 55,
        confetti[i % confetti.length],
        1,
        i % 2 === 0 ? "✦" : "*"
      );
    }
    hooks.onGiftUnwrapping?.(activeGift);
  }

  function setGiftBackDown() {
    if (!activeGift) return;
    viewMode = "tree";
    activeGift.unwrapProgress = 0;
    activeGift = null;
    hooks.onGiftReturned?.();
  }

  function handleMove(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const oldX = pointer.active ? pointer.prevX : x;
    const oldY = pointer.active ? pointer.prevY : y;
    const dx = pointer.active ? x - pointer.prevX : 0;
    const dy = pointer.active ? y - pointer.prevY : 0;
    pointer.vx = dx * 60;
    pointer.vy = dy * 60;
    pointer.x = x;
    pointer.y = y;
    pointer.prevX = x;
    pointer.prevY = y;
    pointer.active = true;
    pointer.lastMoveMs = performance.now();

    if (viewMode === "inspecting") {
      if (isOnForegroundGift(x, y) && Math.abs(dx) > 4) {
        const dir = Math.sign(dx);
        pointer.shakeAccumTravel += Math.abs(dx);
        if (dir !== pointer.shakeStrokeDir || pointer.shakeAccumTravel > 36) {
          pointer.shakeStrokeDir = dir;
          pointer.shakeAccumTravel = 0;
          shakeForegroundGift(dir);
        }
      }
      return;
    }

    if (viewMode !== "tree") return;

    // Emit shimmering stardust ribbon anywhere across 100% of screen & sky
    const moveDist = Math.hypot(dx, dy);
    if (moveDist > 1.2) {
      emitStardustSegment(oldX, oldY, x, y, pointer.vx, pointer.vy);
    }

    const hitG = findHitGift(x, y);
    hoveredGiftIndex = hitG ? hitG.index : -1;
    canvas.style.cursor = hitG ? "pointer" : "crosshair";

    if (!hitG && moveDist > 1.5) {
      disturbTree(x, y, pointer.vx, false);
      if (moveDist > 2.5) {
        window.GardenSound?.playStardustSparkle?.();
      }
    }
  }

  function handleDown(clientX, clientY, isTouch = false) {
    const now = performance.now();
    if (!isTouch && now - pointer.lastTouchMs < 400) return;
    if (isTouch) pointer.lastTouchMs = now;

    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    pointer.active = true;
    pointer.down = true;
    pointer.lastMoveMs = now;
    pointer.pickedOnThisPress = false;
    pointer.x = x;
    pointer.y = y;
    pointer.prevX = x;
    pointer.prevY = y;
    pointer.downX = x;
    pointer.downY = y;
    pointer.shakeAccumTravel = 0;

    if (viewMode === "tree") {
      const hitG = findHitGift(x, y);
      if (hitG) {
        pointer.pickedOnThisPress = true;
        pickUpGift(hitG);
      } else {
        for (let i = 0; i < 6; i++) {
          spawnStardust(
            x,
            y,
            Math.cos((i / 6) * Math.PI * 2) * 180,
            Math.sin((i / 6) * Math.PI * 2) * 180
          );
        }
        disturbTree(x, y, 0, true);
      }
    }
  }

  function handleUp(clientX, clientY, isTouch = false) {
    const now = performance.now();
    if (!isTouch && now - pointer.lastTouchMs < 400) return;
    if (!pointer.down) return;
    pointer.down = false;
    const justPicked = pointer.pickedOnThisPress;
    pointer.pickedOnThisPress = false;

    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const travel = Math.hypot(x - pointer.downX, y - pointer.downY);

    if (!justPicked && viewMode === "inspecting" && travel < 18 && isOnForegroundGift(x, y)) {
      unwrapActiveGift();
    }
  }

  const onPointerMove = (e) => handleMove(e.clientX, e.clientY);
  const onPointerDown = (e) => handleDown(e.clientX, e.clientY, e.pointerType === "touch");
  const onPointerUp = (e) => handleUp(e.clientX, e.clientY, e.pointerType === "touch");
  const onTouchStart = (e) => {
    if (e.touches && e.touches.length === 1) {
      handleDown(e.touches[0].clientX, e.touches[0].clientY, true);
    }
  };
  const onTouchMove = (e) => {
    if (e.touches && e.touches.length === 1) {
      handleMove(e.touches[0].clientX, e.touches[0].clientY);
    }
  };
  const onTouchEnd = (e) => {
    if (e.changedTouches && e.changedTouches.length === 1) {
      handleUp(e.changedTouches[0].clientX, e.changedTouches[0].clientY, true);
    }
  };
  const onResize = () => resize();

  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerdown", onPointerDown);
  window.addEventListener("pointerup", onPointerUp);
  canvas.addEventListener("touchstart", onTouchStart, { passive: true });
  canvas.addEventListener("touchmove", onTouchMove, { passive: true });
  canvas.addEventListener("touchend", onTouchEnd, { passive: true });
  window.addEventListener("resize", onResize);

  buildTreeStructure();
  computeLayout();
  initSkySnow();

  function start() {
    if (running) return;
    running = true;
    lastTimestamp = 0;
    rafId = requestAnimationFrame(frame);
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
    canvas.removeEventListener("pointermove", onPointerMove);
    canvas.removeEventListener("pointerdown", onPointerDown);
    window.removeEventListener("pointerup", onPointerUp);
    canvas.removeEventListener("touchstart", onTouchStart);
    canvas.removeEventListener("touchmove", onTouchMove);
    canvas.removeEventListener("touchend", onTouchEnd);
    window.removeEventListener("resize", onResize);
  }

  return {
    start,
    stop,
    destroy,
    resize,
    disturbTree,
    shakeForegroundGift,
    unwrapActiveGift,
    setGiftBackDown,
    pickUpGiftByIndex: (idx) => pickUpGift(gifts[idx]),
    togglePause: () => {
      paused = !paused;
      return paused;
    },
    getState: () => {
      let maxTreeDx = 0;
      for (let r = 0; r < TOTAL_TREE_ROWS; r++) {
        if (Math.abs(rowDx[r]) > maxTreeDx) maxTreeDx = Math.abs(rowDx[r]);
      }
      let activeShed = 0;
      for (let i = 0; i < MAX_SHED; i++) {
        if (shedLife[i] > 0) activeShed++;
      }
      let activeStardust = 0;
      for (let i = 0; i < MAX_STARDUST; i++) {
        if (sdLife[i] > 0) activeStardust++;
      }
      const treeBottomY = treeTopY + TOTAL_TREE_ROWS * cellH + cellH * 1.25;
      let minGiftTopY = Infinity;
      for (let i = 0; i < gifts.length; i++) {
        const g = gifts[i];
        const giftTopY = g.homeY - (g.boxRows * 0.5 + 1.35) * cellH;
        if (giftTopY < minGiftTopY) minGiftTopY = giftTopY;
      }
      return {
        viewMode,
        activeGiftId: activeGift?.id || null,
        liftProgress: +liftProgress.toFixed(2),
        shakeScore: activeGift ? +activeGift.shakeScore.toFixed(2) : 0,
        openedCount: gifts.filter((g) => g.opened).length,
        maxTreeDx: +maxTreeDx.toFixed(2),
        activeShedSnow: activeShed,
        activeStardust,
        avgCpuMs: +avgCpuMs.toFixed(2),
        treeWidthPx: Math.round(maxRowSpanCols * 2 * cellW),
        treeWidthPct: +(((maxRowSpanCols * 2 * cellW) / width) * 100).toFixed(1),
        clearancePx: Math.round(minGiftTopY - treeBottomY),
        snowPositionsSample: [
          Math.round(skySnowX[0]),
          Math.round(skySnowY[0]),
          Math.round(skySnowX[15]),
          Math.round(skySnowY[15]),
        ],
        gifts: gifts.map((g) => ({
          id: g.id,
          homeX: Math.round(g.homeX),
          homeY: Math.round(g.homeY),
          opened: g.opened,
        })),
        treeCenterX: Math.round(treeCenterX),
        treeMidY: Math.round(treeTopY + TOTAL_TREE_ROWS * cellH * 0.45),
      };
    },
  };
}
