// Living ASCII Christmas Tree, Sweeping Ribbon Sash, Wrought-Iron Stand & 5-Gift Unwrapping Engine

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

const MONO_FONT =
  '"JetBrains Mono", "Fira Code", "Cascadia Code", "SF Mono", Menlo, Consolas, monospace';

// Deep pine & candlelight-warmed foliage greens (no cold neon)
const PINE_DEEP = "#0a2e1a";
const PINE_CORE = "#14532d";
const PINE_MID = "#166534";
const PINE_RICH = "#1e5631";
const PINE_SAGE = "#2d6a4f";
const PINE_WARM_OLIVE = "#4d7c0f";
const PINE_LIT_OLIVE = "#65a30d";
const PINE_PALETTE = ["#0d3820", "#14532d", "#166534", "#1e5631", "#2d6a4f", "#4d7c0f", "#65a30d"];

// Champagne-gold & crimson velvet sash palettes
const GOLD_SATIN = ["#b45309", "#d4af37", "#f3e5ab", "#fef3c7"];
const CRIMSON_VELVET = ["#881337", "#9f1239", "#be123c", "#e11d48"];
const STAR_PALETTE = ["#fffbeb", "#fef08a", "#fde047", "#d97706"];

// Wrought-iron stand & woven jute tree skirt palettes
const IRON_PALETTE = ["#3f3f46", "#52525b", "#71717a"];
const JUTE_PALETTE = ["#8a7052", "#b39570", "#e0cfb2"];
const FROST_TRIM = ["#cbd5e1", "#e2e8f0", "#f8fafc"];

// Coordinated luxury ornament & warm candlelight nodes
const PEARL_COLORS = ["#ffffff", "#f5f5f4", "#e7e5e4"];
const GOLD_ORN_COLORS = ["#fef08a", "#fbbf24", "#d97706"];
const CRIMSON_ORN_COLORS = ["#9f1239", "#be123c", "#e11d48"];
const FAIRY_COLORS = ["#fffbeb", "#fef08a", "#fde68a"];
const SNOW_GLYPHS = ["*", "·", ".", "+", "❄"];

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

function makeGlowSprite(rgbInner, rgbMid, size = 128) {
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const gctx = c.getContext("2d");
  const grad = gctx.createRadialGradient(size * 0.5, size * 0.5, 1, size * 0.5, size * 0.5, size * 0.5);
  grad.addColorStop(0.0, `rgba(${rgbInner}, 0.56)`);
  grad.addColorStop(0.32, `rgba(${rgbMid}, 0.22)`);
  grad.addColorStop(0.72, `rgba(${rgbMid}, 0.06)`);
  grad.addColorStop(1.0, `rgba(${rgbMid}, 0)`);
  gctx.fillStyle = grad;
  gctx.fillRect(0, 0, size, size);
  return c;
}

/** Smooth diagonal S-ribbon passes matching the reference tree's champagne & crimson wrap. */
const RIBBON_PASSES = [
  // Upper-right down to mid-left (luminous champagne-gold satin)
  { f0: 0.14, f1: 0.30, u0: 0.56, u1: -0.82, sag: 0.024, style: "gold", widthRows: 3.0 },
  // Mid-right down to center-left (champagne-gold satin + crimson edge)
  { f0: 0.29, f1: 0.46, u0: 0.76, u1: -0.78, sag: 0.028, style: "paired", widthRows: 3.5 },
  // Mid-left swooping down-right (wide paired champagne gold + crimson velvet sash)
  { f0: 0.45, f1: 0.66, u0: -0.78, u1: 0.84, sag: 0.036, style: "paired", widthRows: 3.8 },
  // Lower-left sweeping down-right across bottom tiers
  { f0: 0.70, f1: 0.88, u0: -0.84, u1: 0.70, sag: 0.032, style: "paired", widthRows: 3.6 },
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

  // Warm candlelight screen-blend halo sprites
  const glowCandle = makeGlowSprite("255, 251, 235", "245, 158, 11", 128);
  const glowGold = makeGlowSprite("254, 240, 138", "217, 119, 6", 112);
  const glowCrimson = makeGlowSprite("253, 164, 175", "190, 18, 60", 96);
  const glowPearl = makeGlowSprite("255, 255, 255", "245, 245, 244", 72);

  // Pre-baked glyph/color atlas for crisp <3ms rendering
  const ATLAS_COLOR_SET = Array.from(
    new Set([
      ...PINE_PALETTE,
      ...GOLD_SATIN,
      ...CRIMSON_VELVET,
      ...STAR_PALETTE,
      ...IRON_PALETTE,
      ...JUTE_PALETTE,
      ...FROST_TRIM,
      ...PEARL_COLORS,
      ...GOLD_ORN_COLORS,
      ...CRIMSON_ORN_COLORS,
      ...FAIRY_COLORS,
      "#fef9c3",
      "#e0f2fe",
    ])
  );
  const COLOR_TO_ROW = new Map();
  ATLAS_COLOR_SET.forEach((c, i) => COLOR_TO_ROW.set(c, i));

  const ATLAS_CHARS = Array.from(
    new Set(["✦", "*", "#", "+", "·", ".", "/", "\\", "|", "^", "@", "~", "=", ":", "█", "▓", "•", "❄"])
  );
  const CHAR_TO_COL = new Map();
  ATLAS_CHARS.forEach((ch, i) => CHAR_TO_COL.set(ch, i));

  const atlasCanvas = document.createElement("canvas");
  const atlasCtx = atlasCanvas.getContext("2d");
  let atlasTileW = 16;
  let atlasTileH = 24;

  // Row dimensions: 6 star topper + 51 slender foliage + 5 wrought-iron stand = 62 rows
  const TREE_STAR_ROWS = 6;
  const TREE_BOUGH_ROWS = 51;
  const TREE_STAND_ROWS = 5;
  const TOTAL_TREE_ROWS = TREE_STAR_ROWS + TREE_BOUGH_ROWS + TREE_STAND_ROWS; // 62 rows

  let cellW = 7.8;
  let cellH = 10.6;
  let fontSize = 12.6;
  let treeCenterX = width * 0.5;
  let treeTopY = 64;
  let standBaseY = height * 0.78;

  const rowCells = new Array(TOTAL_TREE_ROWS);
  const rowHalfSpan = new Float32Array(TOTAL_TREE_ROWS);
  const rowDx = new Float32Array(TOTAL_TREE_ROWS);
  const rowVx = new Float32Array(TOTAL_TREE_ROWS);
  const rowSparkBoost = new Float32Array(TOTAL_TREE_ROWS);

  const fairyLights = [];
  const baubles = []; // Pearl, champagne-gold round/star, crimson baubles, crimson berry clusters
  const ribbonBows = []; // Dramatic sculpted crimson velvet bows with swinging tails
  const skirtCells = []; // Textured circular woven jute tree skirt + winter frost border

  // Ambient falling sky snow & shed snow/sparkle bursts
  const MAX_SKY_SNOW = 120;
  const skySnowX = new Float32Array(MAX_SKY_SNOW);
  const skySnowY = new Float32Array(MAX_SKY_SNOW);
  const skySnowVy = new Float32Array(MAX_SKY_SNOW);
  const skySnowAmp = new Float32Array(MAX_SKY_SNOW);
  const skySnowPhase = new Float32Array(MAX_SKY_SNOW);
  const skySnowDepth = new Float32Array(MAX_SKY_SNOW);
  const skySnowGlyph = new Uint8Array(MAX_SKY_SNOW);

  const MAX_SHED = 220;
  const shedX = new Float32Array(MAX_SHED);
  const shedY = new Float32Array(MAX_SHED);
  const shedVx = new Float32Array(MAX_SHED);
  const shedVy = new Float32Array(MAX_SHED);
  const shedLife = new Float32Array(MAX_SHED);
  const shedMaxLife = new Float32Array(MAX_SHED);
  const shedColor = new Array(MAX_SHED);
  const shedGlyph = new Uint8Array(MAX_SHED);
  let shedCursor = 0;

  // 5 coordinated luxury presents
  const gifts = GIFTS_DATA.map((spec, idx) => ({
    ...spec,
    index: idx,
    homeX: 0,
    homeY: 0,
    boxCols: 10,
    boxRows: 5,
    hoverLift: 0,
    opened: false,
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
    x: 0,
    y: 0,
    prevX: 0,
    prevY: 0,
    vx: 0,
    downX: 0,
    downY: 0,
    shakeStrokeDir: 0,
    shakeAccumTravel: 0,
  };

  function rebuildGlyphAtlas() {
    atlasTileW = Math.max(12, Math.ceil(cellW * dpr * 1.48));
    atlasTileH = Math.max(15, Math.ceil(cellH * dpr * 1.38));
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
      if (f < rp.f0 - 0.04 || f > rp.f1 + 0.04) continue;
      if (uNorm < Math.min(rp.u0, rp.u1) - 0.08 || uNorm > Math.max(rp.u0, rp.u1) + 0.08) {
        continue;
      }
      const s = clamp((uNorm - rp.u0) / (rp.u1 - rp.u0 || 1), 0, 1);
      const centerF = rp.f0 + (rp.f1 - rp.f0) * s + Math.sin(s * Math.PI) * rp.sag;
      const distRows = (f - centerF) / fPerRow;
      const halfBand = rp.widthRows * 0.5;
      if (Math.abs(distRows) <= halfBand) {
        // Taper nicely near side edges
        const edgeFade = Math.sin(s * Math.PI);
        if (edgeFade > 0.10) {
          bestHit = { passIdx: p, style: rp.style, distRows, halfBand, s };
          break;
        }
      }
    }
    return bestHit;
  }

  function buildTreeStructure() {
    fairyLights.length = 0;
    baubles.length = 0;
    ribbonBows.length = 0;
    skirtCells.length = 0;

    // 1. Radiant Champagne-Gold 5-Point Star Topper (rows 0..5)
    const starPattern = [
      { text: "*", tones: [0] },
      { text: "/*\\", tones: [1, 0, 1] },
      { text: "*==+✦+==*", tones: [2, 2, 1, 0, 0, 0, 1, 2, 2] },
      { text: "\\*+*/", tones: [2, 1, 0, 1, 2] },
      { text: "/* *\\", tones: [1, 2, 0, 2, 1] },
      { text: "*   *", tones: [3, 0, 0, 0, 3] },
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

    // First pass: generous warm internal candlelight fairy lights (~52 bulbs) bathing pine needles in amber-olive glow
    const preLights = [];
    for (let b = 2; b < TREE_BOUGH_ROWS - 1; b++) {
      const f = b / (TREE_BOUGH_ROWS - 1);
      const roughHalf = 1.4 + Math.pow(f, 0.90) * 14.8;
      const minC = -Math.floor(roughHalf * 0.88);
      const maxC = Math.floor(roughHalf * 0.88);
      for (let c = minC; c <= maxC; c++) {
        const lh = hash2D(c * 13 + 5, b * 17 + 7);
        if (lh > 0.865) {
          preLights.push({ b, c });
        }
      }
    }

    // 2. Tall Slender Feathery Spruce Boughs + Sweeping Champagne & Crimson Ribbon Sash (rows 6..56)
    const tierCount = 8;
    const rowsPerTier = TREE_BOUGH_ROWS / tierCount;

    for (let b = 0; b < TREE_BOUGH_ROWS; b++) {
      const r = TREE_STAR_ROWS + b;
      const f = b / (TREE_BOUGH_ROWS - 1);
      const tierFloat = b / rowsPerTier;
      const tierIdx = Math.floor(tierFloat);
      const inTier = tierFloat - tierIdx;

      // Graceful slender cone (~1.85:1 height-to-base ratio) with layered spruce bough ledges
      const coneHalf = 1.2 + Math.pow(f, 0.90) * 14.8;
      const branchFlare = 0.76 + 0.28 * Math.pow(inTier, 0.68);
      const baseHalfW = coneHalf * branchFlare;
      const asymL = (hash2D(b, 13) - 0.5) * 1.4;
      const asymR = (hash2D(b, 29) - 0.5) * 1.4;
      const minCol = -Math.round(baseHalfW + asymL);
      const maxCol = Math.round(baseHalfW + asymR);
      rowHalfSpan[r] = Math.max(Math.abs(minCol), Math.abs(maxCol)) + 0.9;

      const cells = [];

      for (let c = minCol; c <= maxCol; c++) {
        const uNorm = clamp(c / Math.max(1, baseHalfW), -1, 1);
        const absU = Math.abs(uNorm);
        const rnd = hash2D(c + 44, b + 17);

        // Feathery irregular spruce needle overhang gaps
        if (absU > 0.90 && rnd < 0.25) continue;

        const ribbonHit = evaluateRibbonPasses(b, uNorm);
        if (ribbonHit) {
          let ch;
          let color;
          const relY = ribbonHit.distRows; // negative upper half, positive lower half
          if (ribbonHit.style === "paired" && relY > 0.42) {
            // Lower ribbon band: deep crimson velvet sash
            ch = rnd > 0.62 ? "█" : rnd > 0.28 ? "▓" : "#";
            const crimIdx = clamp(Math.floor((1 - absU * 0.45) * CRIMSON_VELVET.length), 0, CRIMSON_VELVET.length - 1);
            color = CRIMSON_VELVET[crimIdx];
          } else {
            // Luminous champagne-gold satin ribbon band
            ch = rnd > 0.62 ? "=" : rnd > 0.30 ? "~" : "#";
            const satIdx = clamp(Math.floor((0.45 + (1 - absU) * 0.55) * GOLD_SATIN.length), 1, GOLD_SATIN.length - 1);
            color = GOLD_SATIN[satIdx];
          }
          cells.push({ dxCols: c, ch, color, kind: "ribbon" });
          continue;
        }

        // Check proximity to warm candlelight bulbs to infuse golden-olive pine glow
        let warmLightBoost = 0;
        for (let li = 0; li < preLights.length; li++) {
          const pl = preLights[li];
          const db = pl.b - b;
          const dc = pl.c - c;
          const dSq = db * db + dc * dc * 0.85;
          if (dSq <= 5.2) {
            warmLightBoost = Math.max(warmLightBoost, 1 - dSq / 5.5);
          }
        }

        const needleGlyphs = ["^", "/", "\\", "*", "#", "@", "~", "·"];
        let ch;
        if (absU > 0.82) {
          ch = c < 0 ? (rnd > 0.45 ? "/" : "*") : rnd > 0.45 ? "\\" : "*";
        } else {
          ch = needleGlyphs[Math.floor(rnd * needleGlyphs.length)];
        }

        const baseDepth = clamp(absU * 0.42 + inTier * 0.36 + (rnd - 0.5) * 0.22, 0, 1);
        const litScore = clamp(baseDepth * 0.65 + warmLightBoost * 0.72, 0, 1);
        const pIdx = clamp(Math.floor(litScore * PINE_PALETTE.length), 0, PINE_PALETTE.length - 1);

        cells.push({
          dxCols: c,
          ch,
          color: PINE_PALETTE[pIdx],
          kind: "pine",
        });
      }

      rowCells[r] = cells;

      // Record actual warm fairy lights for this row (avoiding overlapping ribbon)
      for (let li = 0; li < preLights.length; li++) {
        const pl = preLights[li];
        if (pl.b !== b) continue;
        const uN = clamp(pl.c / Math.max(1, baseHalfW), -1, 1);
        if (evaluateRibbonPasses(b, uN)) continue;
        const hL = hash2D(pl.c * 5, b * 11);
        fairyLights.push({
          row: r,
          dxCols: pl.c,
          ch: hL > 0.66 ? "*" : hL > 0.33 ? "+" : "•",
          color: FAIRY_COLORS[Math.floor(hL * FAIRY_COLORS.length)],
          phase: hash2D(pl.c + 3, b + 9) * Math.PI * 2,
          speed: randomRange(1.8, 3.6),
        });
      }
    }

    // 3. Coordinated Pearl-White, Champagne-Gold, Crimson Baubles & Berry Clusters
    const ornamentSlots = [
      // Upper crown & mid-upper
      { b: 7, u: -0.22, type: "goldStar" },
      { b: 10, u: 0.30, type: "pearl" },
      { b: 14, u: -0.42, type: "crimson" },
      { b: 17, u: 0.16, type: "pearl" },
      { b: 20, u: 0.52, type: "goldBall" },
      { b: 22, u: -0.28, type: "berries" },
      // Mid body
      { b: 25, u: 0.08, type: "pearl" },
      { b: 28, u: -0.52, type: "goldStar" },
      { b: 30, u: 0.44, type: "crimson" },
      { b: 33, u: -0.10, type: "pearl" },
      { b: 35, u: -0.60, type: "berries" },
      { b: 37, u: 0.58, type: "goldBall" },
      // Lower fuller boughs
      { b: 39, u: -0.34, type: "pearl" },
      { b: 41, u: 0.18, type: "crimson" },
      { b: 43, u: -0.68, type: "goldBall" },
      { b: 45, u: 0.42, type: "pearl" },
      { b: 46, u: -0.14, type: "goldStar" },
      { b: 47, u: 0.72, type: "berries" },
      { b: 48, u: -0.48, type: "crimson" },
      { b: 49, u: 0.04, type: "pearl" },
    ];

    for (let i = 0; i < ornamentSlots.length; i++) {
      const slot = ornamentSlots[i];
      const f = slot.b / (TREE_BOUGH_ROWS - 1);
      const approxHalf = 1.2 + Math.pow(f, 0.90) * 14.8;
      const dxCols = slot.u * approxHalf;
      let glyph;
      let color;
      if (slot.type === "pearl") {
        glyph = i % 2 === 0 ? "(o)" : "(@)";
        color = PEARL_COLORS[i % PEARL_COLORS.length];
      } else if (slot.type === "goldStar") {
        glyph = "*✦*";
        color = GOLD_ORN_COLORS[0];
      } else if (slot.type === "goldBall") {
        glyph = "(●)";
        color = GOLD_ORN_COLORS[1];
      } else if (slot.type === "crimson") {
        glyph = "(o)";
        color = CRIMSON_ORN_COLORS[i % CRIMSON_ORN_COLORS.length];
      } else {
        glyph = "•••";
        color = "#be123c";
      }
      baubles.push({
        row: TREE_STAR_ROWS + slot.b,
        dxCols,
        glyph,
        color,
        type: slot.type,
        angle: 0,
        angleVel: 0,
      });
    }

    // 4. Sculpted Crimson Velvet Ribbon Bows at the S-sash bends (tucked neatly inside foliage)
    const bowSpecs = [
      { b: 9, u: 0.40 },
      { b: 17, u: 0.60 },
      { b: 25, u: -0.64 },
      { b: 43, u: 0.60 },
    ];
    for (let i = 0; i < bowSpecs.length; i++) {
      const bs = bowSpecs[i];
      const f = bs.b / (TREE_BOUGH_ROWS - 1);
      const approxHalf = 1.2 + Math.pow(f, 0.90) * 14.8;
      ribbonBows.push({
        row: TREE_STAR_ROWS + bs.b,
        dxCols: bs.u * approxHalf,
        angle: 0,
        angleVel: 0,
      });
    }

    // 5. Dark Charcoal Wrought-Iron 4-Leg Stand (rows 57..61)
    const standArt = [
      { text: "|#|", tones: [0, 2, 0] },
      { text: "|#|", tones: [0, 1, 0] },
      { text: "/|#\\ ", tones: [1, 0, 2, 1, 0] },
      { text: "// | \\\\", tones: [2, 1, 0, 1, 0, 1, 2] },
      { text: "/   |   \\", tones: [1, 0, 0, 0, 2, 0, 0, 0, 1] },
    ];
    for (let s = 0; s < TREE_STAND_ROWS; s++) {
      const r = TREE_STAR_ROWS + TREE_BOUGH_ROWS + s;
      const sa = standArt[s];
      const cells = [];
      const half = (sa.text.length - 1) * 0.5;
      rowHalfSpan[r] = half + 1;
      for (let i = 0; i < sa.text.length; i++) {
        if (sa.text[i] === " ") continue;
        cells.push({
          dxCols: i - half,
          ch: sa.text[i],
          color: IRON_PALETTE[sa.tones[i]],
          kind: "stand",
        });
      }
      rowCells[r] = cells;
    }

    // 6. Elliptical Woven Jute Tree Skirt + Soft Frost/Snow Perimeter Ring
    const rxCols = 20.5;
    const ryRows = 4.4;
    for (let dr = -4; dr <= 4; dr++) {
      for (let dc = -22; dc <= 22; dc++) {
        const ell = Math.hypot(dc / rxCols, dr / ryRows);
        if (ell > 1.12) continue;
        const h = hash2D(dc + 91, dr + 47);
        if (ell > 0.96) {
          // Subtle winter frost rim around the woven jute skirt
          if (h > 0.42) {
            skirtCells.push({
              dc,
              dr,
              ch: h > 0.72 ? "*" : "·",
              color: FROST_TRIM[Math.floor(h * FROST_TRIM.length)],
              alpha: 0.48,
            });
          }
        } else {
          // Textured circular woven jute weave
          if (h > 0.24) {
            const weaveGlyphs = ["~", "=", ":", "·"];
            const ch = weaveGlyphs[Math.floor(h * weaveGlyphs.length)];
            const rimTone = clamp(1 - ell * 0.65 + (h - 0.5) * 0.35, 0, 1);
            const jIdx = clamp(Math.floor(rimTone * JUTE_PALETTE.length), 0, JUTE_PALETTE.length - 1);
            skirtCells.push({
              dc,
              dr,
              ch,
              color: JUTE_PALETTE[jIdx],
              alpha: 0.72,
            });
          }
        }
      }
    }
  }

  function initSkySnow() {
    for (let i = 0; i < MAX_SKY_SNOW; i++) {
      skySnowX[i] = Math.random() * width;
      skySnowY[i] = Math.random() * height;
      const depth = randomRange(0.35, 1.1);
      skySnowDepth[i] = depth;
      skySnowVy[i] = 15 + depth * 24;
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
    if (isMobile) {
      treeTopY = Math.max(76, height * 0.095);
      standBaseY = Math.min(height * 0.615, height - 295);
      const treeH = Math.max(360, standBaseY - treeTopY);
      cellH = treeH / TOTAL_TREE_ROWS;
      cellW = clamp(width / 54, 5.2, 7.2);
      fontSize = clamp(cellH * 0.94, 8.6, 11.4);
      treeCenterX = width * 0.5;

      // 5 luxury presents neatly arranged around & below the skirt on mobile (3 + 2 staggered)
      const row1Y = standBaseY + Math.min(62, (height - standBaseY) * 0.22);
      const row2Y = standBaseY + Math.min(148, (height - standBaseY) * 0.56);
      const spots = [
        [width * 0.20, row1Y, 9, 4],
        [width * 0.50, row1Y + 8, 9, 4],
        [width * 0.80, row1Y, 9, 4],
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
      treeTopY = Math.max(54, height * 0.062);
      standBaseY = Math.min(height * 0.78, height - 180);
      const treeH = Math.max(460, standBaseY - treeTopY);
      cellH = treeH / TOTAL_TREE_ROWS;
      cellW = clamp(cellH * 0.72, 7.2, 9.8);
      fontSize = clamp(cellH * 0.94, 10.6, 14.0);
      treeCenterX = width * 0.5;

      // 5 presents clustered organically around left, right, and lower rim of woven skirt
      // keeping the wrought-iron stand center legs cleanly visible!
      const spreadX = Math.min(width * 0.32, 340);
      const spots = [
        [treeCenterX - spreadX * 0.98, standBaseY + 12, 10, 5],
        [treeCenterX - spreadX * 0.54, standBaseY + 46, 11, 5],
        [treeCenterX + 0, standBaseY + 86, 11, 5],
        [treeCenterX + spreadX * 0.54, standBaseY + 46, 11, 5],
        [treeCenterX + spreadX * 0.98, standBaseY + 12, 10, 5],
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

  function spawnShedSnow(x, y, vx, vy, color = "#f8fafc", count = 1) {
    for (let k = 0; k < count; k++) {
      const i = shedCursor;
      shedCursor = (shedCursor + 1) % MAX_SHED;
      shedX[i] = x + randomRange(-10, 10);
      shedY[i] = y + randomRange(-5, 5);
      shedVx[i] = vx + randomRange(-32, 32);
      shedVy[i] = vy + randomRange(-14, 22);
      const maxL = randomRange(1.4, 2.7);
      shedMaxLife[i] = maxL;
      shedLife[i] = maxL;
      shedColor[i] = color;
      shedGlyph[i] = Math.floor(Math.random() * 4);
    }
  }

  function disturbTree(px, py, impulseX = 0, radialPush = false) {
    const startY = treeTopY;
    const treeHeight = TOTAL_TREE_ROWS * cellH;
    if (px < treeCenterX - 20 * cellW || px > treeCenterX + 20 * cellW) return;
    if (py < startY - 22 || py > startY + treeHeight + 10) return;

    const hitRow = clamp(Math.floor((py - startY) / cellH), 0, TOTAL_TREE_ROWS - 1);
    const hitSpan = rowHalfSpan[hitRow] * cellW + (width < 700 ? 30 : 44);
    if (Math.abs(px - treeCenterX) > hitSpan) return;

    const dirSign = radialPush
      ? px >= treeCenterX ? -1 : 1
      : impulseX !== 0 ? Math.sign(impulseX) : px >= treeCenterX ? -1 : 1;
    const strength = radialPush ? 132 : clamp(Math.abs(impulseX) * 0.24, 28, 175);

    for (let r = Math.max(0, hitRow - 6); r <= Math.min(TOTAL_TREE_ROWS - 6, hitRow + 6); r++) {
      const dist = Math.abs(r - hitRow);
      const falloff = 1 - dist / 7;
      const heightFlex = 0.35 + 0.65 * (1 - r / TOTAL_TREE_ROWS);
      rowVx[r] += dirSign * strength * falloff * heightFlex;
      rowSparkBoost[r] = Math.max(rowSparkBoost[r], falloff);
    }

    for (let i = 0; i < baubles.length; i++) {
      const b = baubles[i];
      if (Math.abs(b.row - hitRow) <= 6) {
        const f = 1 - Math.abs(b.row - hitRow) / 7;
        b.angleVel += dirSign * f * randomRange(3.2, 6.2);
      }
    }

    for (let i = 0; i < ribbonBows.length; i++) {
      const bow = ribbonBows[i];
      if (Math.abs(bow.row - hitRow) <= 6) {
        const f = 1 - Math.abs(bow.row - hitRow) / 7;
        bow.angleVel += dirSign * f * randomRange(2.4, 4.6);
      }
    }

    const shedCount = radialPush ? 8 : 3;
    const shedCols = ["#f8fafc", "#e0f2fe", "#fef9c3"];
    for (let s = 0; s < shedCount; s++) {
      spawnShedSnow(
        px + randomRange(-22, 22),
        py + randomRange(-12, 12),
        dirSign * randomRange(14, 52),
        randomRange(-14, 18),
        shedCols[s % shedCols.length],
        1
      );
    }
  }

  function stepPhysics(dt) {
    // 1. Continuous gentle night breeze & per-row spring sway anchored at wrought-iron stand
    for (let r = 0; r < TOTAL_TREE_ROWS; r++) {
      const isStand = r >= TREE_STAR_ROWS + TREE_BOUGH_ROWS;
      const heightFlex = isStand ? 0.0 : 0.22 + 0.78 * (1 - r / TOTAL_TREE_ROWS);
      const targetDx = Math.sin(time * 1.1 - r * 0.085) * 1.15 * heightFlex;
      const stiffness = 62;
      const damping = 5.4;
      const acc = -stiffness * (rowDx[r] - targetDx) - damping * rowVx[r];
      rowVx[r] += acc * dt;
      rowDx[r] = isStand ? 0 : clamp(rowDx[r] + rowVx[r] * dt, -30, 30);
      if (rowSparkBoost[r] > 0) {
        rowSparkBoost[r] = Math.max(0, rowSparkBoost[r] - dt * 0.85);
      }
    }

    // 2. Baubles & ribbon bows pendulum physics
    for (let i = 0; i < baubles.length; i++) {
      const b = baubles[i];
      const push = -rowVx[b.row] * 0.055;
      const acc = -28 * b.angle - 3.2 * b.angleVel + push;
      b.angleVel += acc * dt;
      b.angle = clamp(b.angle + b.angleVel * dt, -0.65, 0.65);
    }
    for (let i = 0; i < ribbonBows.length; i++) {
      const bow = ribbonBows[i];
      const push = -rowVx[bow.row] * 0.045;
      const acc = -24 * bow.angle - 3.6 * bow.angleVel + push;
      bow.angleVel += acc * dt;
      bow.angle = clamp(bow.angle + bow.angleVel * dt, -0.42, 0.42);
    }

    // 3. Ambient gentle snowfall
    for (let i = 0; i < MAX_SKY_SNOW; i++) {
      skySnowY[i] += skySnowVy[i] * dt;
      skySnowX[i] += Math.sin(time * 0.75 + skySnowPhase[i]) * skySnowAmp[i] * dt;
      if (skySnowY[i] > standBaseY + 135) {
        skySnowY[i] = -12;
        skySnowX[i] = Math.random() * width;
      }
      if (skySnowX[i] < -10) skySnowX[i] = width + 8;
      if (skySnowX[i] > width + 10) skySnowX[i] = -8;
    }

    // 4. Shed snow & gift sparkle bursts settling onto the woven skirt
    for (let i = 0; i < MAX_SHED; i++) {
      if (shedLife[i] <= 0) continue;
      shedLife[i] -= dt;
      shedVx[i] *= Math.exp(-1.9 * dt);
      shedVy[i] += 52 * dt;
      shedX[i] += (shedVx[i] + Math.sin(time * 4.5 + i) * 12) * dt;
      shedY[i] += shedVy[i] * dt;
      if (
        shedY[i] >= standBaseY + 12 &&
        shedColor[i] !== "#fde047" &&
        shedColor[i] !== "#fef08a" &&
        shedColor[i] !== "#fda4af"
      ) {
        shedVy[i] = 0;
        shedVx[i] *= 0.8;
        shedY[i] = standBaseY + 12 + (i % 5) * 3;
      }
    }

    // 5. Gift boxes hover, rattle spring & unwrap progress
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
    ctx.font = `700 ${(fontSize * scale * 0.94).toFixed(1)}px ${MONO_FONT}`;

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

    // 1. Soft background snowfall
    for (let i = 0; i < MAX_SKY_SNOW; i++) {
      const d = skySnowDepth[i];
      ctx.globalAlpha = 0.20 + d * 0.36;
      stampGlyph(SNOW_GLYPHS[skySnowGlyph[i]], d > 0.8 ? "#fef9c3" : "#e0f2fe", skySnowX[i], skySnowY[i]);
    }

    // 2. Woven Jute Tree Skirt & Frost Trim centered underneath the wrought-iron stand
    const skirtCenterY = treeTopY + (TREE_STAR_ROWS + TREE_BOUGH_ROWS + TREE_STAND_ROWS - 0.8) * cellH;
    for (let i = 0; i < skirtCells.length; i++) {
      const sc = skirtCells[i];
      ctx.globalAlpha = sc.alpha;
      stampGlyph(sc.ch, sc.color, treeCenterX + sc.dc * cellW, skirtCenterY + sc.dr * cellH * 0.82);
    }

    // 3. Warm candlelight halo behind champagne star topper & inner fairy light pools
    ctx.globalCompositeOperation = "screen";
    const starY = treeTopY + cellH * 2.5;
    const starX = treeCenterX + rowDx[2];
    const starPulse = 0.80 + 0.20 * Math.sin(time * 2.5);
    ctx.globalAlpha = 0.65 * starPulse;
    const starR = cellH * 8.4;
    ctx.drawImage(glowCandle, starX - starR, starY - starR, starR * 2, starR * 2);

    for (let i = 0; i < fairyLights.length; i++) {
      const fl = fairyLights[i];
      const boost = rowSparkBoost[fl.row];
      const tw = 0.5 + 0.5 * Math.sin(time * fl.speed + fl.phase);
      const glowAlpha = (0.30 + 0.34 * tw + boost * 0.46) * 0.92;
      if (glowAlpha < 0.14) continue;
      const fx = treeCenterX + rowDx[fl.row] + fl.dxCols * cellW;
      const fy = treeTopY + (fl.row + 0.5) * cellH;
      const rHalo = cellH * (2.8 + boost * 1.6);
      ctx.globalAlpha = glowAlpha;
      ctx.drawImage(glowGold, fx - rHalo, fy - rHalo, rHalo * 2, rHalo * 2);
    }

    // Soft pearl shimmer halos behind pearl-white ornaments
    for (let i = 0; i < baubles.length; i++) {
      const b = baubles[i];
      if (b.type !== "pearl") continue;
      const bx = treeCenterX + rowDx[b.row] + b.dxCols * cellW;
      const by = treeTopY + (b.row + 0.5) * cellH;
      const pr = cellH * 2.1;
      ctx.globalAlpha = 0.34;
      ctx.drawImage(glowPearl, bx - pr, by - pr, pr * 2, pr * 2);
    }

    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;

    // 4. Layered pine tree rows (star + slender boughs + diagonal ribbon sash + wrought-iron stand over skirt)
    for (let r = 0; r < TOTAL_TREE_ROWS; r++) {
      const cells = rowCells[r];
      if (!cells) continue;
      const ry = treeTopY + (r + 0.5) * cellH;
      const rxBase = treeCenterX + rowDx[r];
      const isStand = r >= TREE_STAR_ROWS + TREE_BOUGH_ROWS;
      for (let i = 0; i < cells.length; i++) {
        const cell = cells[i];
        const cx = rxBase + cell.dxCols * cellW;
        if (isStand) {
          // Clear tiny dark pitch mask behind wrought-iron stand legs so they read distinctly atop woven jute skirt
          ctx.fillStyle = "#050507";
          ctx.fillRect(cx - cellW * 0.48, ry - cellH * 0.48, cellW * 0.96, cellH * 0.96);
        }
        stampGlyph(cell.ch, cell.color, cx, ry);
      }
    }

    // 5. Twinkling warm fairy light bulbs
    for (let i = 0; i < fairyLights.length; i++) {
      const fl = fairyLights[i];
      const tw = 0.5 + 0.5 * Math.sin(time * fl.speed + fl.phase);
      const boost = rowSparkBoost[fl.row];
      ctx.globalAlpha = clamp(0.48 + 0.52 * tw + boost * 0.45, 0.40, 1.0);
      const fx = treeCenterX + rowDx[fl.row] + fl.dxCols * cellW;
      const fy = treeTopY + (fl.row + 0.5) * cellH;
      stampGlyph(fl.ch, boost > 0.40 || tw > 0.82 ? "#fffbeb" : fl.color, fx, fy);
    }
    ctx.globalAlpha = 1;

    // 6. Sculpted Crimson Velvet Ribbon Bows at S-sash bends (with pendulum tail sway)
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
      // Soft crimson glow behind sculpted velvet bow
      ctx.globalCompositeOperation = "screen";
      ctx.globalAlpha = 0.36;
      const bHalo = cellH * 2.4;
      ctx.drawImage(glowCrimson, -bHalo, -bHalo, bHalo * 2, bHalo * 2);
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
      ctx.fillStyle = "#9f1239";
      ctx.fillText("(\\#/)", 0, -cellH * 0.32);
      ctx.fillStyle = "#e11d48";
      ctx.fillText(">*<", 0, cellH * 0.20);
      ctx.fillStyle = "#be123c";
      ctx.fillText("/ \\", 0, cellH * 0.85);
      ctx.restore();
    }

    // 7. Pearl-white, gold star/round, crimson baubles & berry clusters
    for (let i = 0; i < baubles.length; i++) {
      const b = baubles[i];
      const bx = treeCenterX + rowDx[b.row] + b.dxCols * cellW;
      const by = treeTopY + (b.row + 0.5) * cellH;
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(b.angle);
      ctx.fillStyle = b.color;
      ctx.fillText(b.glyph, 0, cellH * 0.35);
      ctx.restore();
    }

    // 8. 5 luxury wrapped presents arranged around the woven skirt
    for (let i = 0; i < gifts.length; i++) {
      const g = gifts[i];
      if (activeGift === g && liftProgress > 0.02) continue;
      const rect = getGiftRect(g, false);
      drawGiftBox(g, rect.cx, rect.cy, 1.0, g.rattleAngle * 0.5, 0);

      ctx.globalAlpha = g.hoverLift > 0.25 ? 0.94 : g.opened ? 0.44 : 0.72;
      ctx.fillStyle = g.opened ? "#a1a1aa" : g.ribbonColor;
      ctx.font = `500 ${(fontSize * 0.74).toFixed(1)}px ${MONO_FONT}`;
      ctx.fillText(g.opened ? `[0${i + 1} ✓]` : `[0${i + 1}]`, rect.cx, rect.cy + rect.bh * 0.5 + cellH * 0.82);
      ctx.globalAlpha = 1;
    }

    // 9. Soft translucent dark veil so live tree & warm candlelight stay visible behind foreground gift
    if (liftProgress > 0.01) {
      ctx.fillStyle = `rgba(5, 5, 7, ${(0.42 * liftProgress).toFixed(3)})`;
      ctx.fillRect(0, 0, width, height);
    }

    // 10. Raised foreground gift box during inspecting & unwrap pop
    if (activeGift && liftProgress > 0.01 && viewMode !== "reading") {
      const rect = getGiftRect(activeGift, true);
      drawGiftBox(activeGift, rect.cx, rect.cy, rect.scale, activeGift.rattleAngle, activeGift.unwrapProgress);
    }

    // 11. Shed snow & unwrapping celebration sparkles
    ctx.font = `700 ${(fontSize * 0.96).toFixed(1)}px ${MONO_FONT}`;
    for (let i = 0; i < MAX_SHED; i++) {
      const life = shedLife[i];
      if (life <= 0) continue;
      const t = life / shedMaxLife[i];
      ctx.globalAlpha = clamp(t * 1.15, 0, 1);
      ctx.fillStyle = shedColor[i];
      ctx.fillText(SNOW_GLYPHS[shedGlyph[i]], shedX[i], shedY[i]);
    }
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
      const padY = Math.max(16, cellH * 1.4);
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
        1
      );
    }
    hooks.onGiftShake?.(activeGift, activeGift.shakeScore);
  }

  function unwrapActiveGift() {
    if (!activeGift || viewMode !== "inspecting") return;
    viewMode = "unwrapping";
    activeGift.unwrapProgress = 0;
    const rect = getGiftRect(activeGift, true);
    const confetti = [activeGift.bowColor, activeGift.ribbonColor, "#fef08a", "#fffbeb"];
    for (let i = 0; i < 28; i++) {
      const ang = (i / 28) * Math.PI * 2 + randomRange(-0.15, 0.15);
      const spd = randomRange(65, 195);
      spawnShedSnow(
        rect.cx,
        rect.cy - rect.bh * 0.25,
        Math.cos(ang) * spd,
        Math.sin(ang) * spd - 55,
        confetti[i % confetti.length],
        1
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
    const dx = pointer.active ? x - pointer.prevX : 0;
    pointer.vx = dx * 60;
    pointer.x = x;
    pointer.y = y;
    pointer.prevX = x;
    pointer.prevY = y;
    pointer.active = true;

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
    const hitG = findHitGift(x, y);
    hoveredGiftIndex = hitG ? hitG.index : -1;
    canvas.style.cursor = hitG ? "pointer" : "crosshair";

    if (!hitG && Math.abs(dx) > 1.5) {
      disturbTree(x, y, pointer.vx, false);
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
      return {
        viewMode,
        activeGiftId: activeGift?.id || null,
        liftProgress: +liftProgress.toFixed(2),
        shakeScore: activeGift ? +activeGift.shakeScore.toFixed(2) : 0,
        openedCount: gifts.filter((g) => g.opened).length,
        maxTreeDx: +maxTreeDx.toFixed(2),
        activeShedSnow: activeShed,
        avgCpuMs: +avgCpuMs.toFixed(2),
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
