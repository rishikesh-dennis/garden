// Self-Contained Light-Pink Carnation (Dianthus caryophyllus — Pastel Pink) Botanical Module

import {
  KIND_BG,
  KIND_CARN_PETAL,
  KIND_CARN_EDGE,
  KIND_CARN_GOLD_PETAL,
  KIND_CARN_GOLD_EDGE,
  KIND_LILAC_PETAL,
  KIND_LILAC_EDGE,
  KIND_CALYX,
  KEY_DIR,
  RIM_DIR,
  S_STRIDE,
  B_STRIDE,
  clamp,
  lerp,
  smoothstep,
  easeOutCubic,
  hash2D,
  normalizeVec,
  rotateEulerInto,
  evalCubicInto,
  createSpringArray,
  stepBudPivotSpring,
  stepSpring,
} from "../flora-engine.js";

export const METADATA = {
  id: "carnations",
  label: "[ carnations ]",
  subtitle: "Dianthus caryophyllus — Pastel Pink",
  title: "Garden Gift — Light-Pink Carnations",
};

export const LAYOUT_PROFILE = {
  scaleDivW: 0.74,
  scaleDivH: 0.90,
  maxScale: 760,
};

export const CARN_HULL_PTS = [
  [-0.36, 0.0, -0.14],
  [0.36, 0.0, -0.14],
  [-0.36, 0.90, -0.14],
  [0.36, 0.90, -0.14],
  [-0.36, 0.0, 0.32],
  [0.36, 0.0, 0.32],
  [-0.36, 0.90, 0.32],
  [0.36, 0.90, 0.32],
];

const COL_CALYX_DEEP = [63, 110, 58];
const COL_CALYX_MID = [93, 147, 84];
const COL_CALYX_HIGH = [139, 195, 122];

const CARN_U = 96;
const CARN_V = 128;

const PINK_PALETTE = {
  stops: [
    [182, 62, 90],
    [224, 92, 120],
    [244, 138, 162],
    [250, 166, 188],
    [255, 198, 214],
  ],
  rimRgb: [255, 226, 236],
  rimMix: 0.90,
  toothRgb: [255, 245, 249],
  toothMix: 0.95,
  striaWeight: 0.40,
  grooveRgb: null,
  grooveMix: 0,
  warmCore: null,
  petalKind: KIND_CARN_PETAL,
  edgeKind: KIND_CARN_EDGE,
};

export function createCarnationTextureLUT(seed, palette = PINK_PALETTE) {
  const tex = new Uint8Array(CARN_U * CARN_V * 4);
  const teeth = 5 + (seed % 3); // 5..7 bold visible zigzag teeth across each fan arc
  const freqMain = 14 + (seed % 4);
  const freqBroad = 5 + (seed % 3);
  const stops = palette.stops || PINK_PALETTE.stops;
  const rimRgb = palette.rimRgb || PINK_PALETTE.rimRgb;
  const rimMix = palette.rimMix ?? 0.90;
  const toothRgb = palette.toothRgb || PINK_PALETTE.toothRgb;
  const toothMix = palette.toothMix ?? 0.95;
  const striaWeight = palette.striaWeight ?? 0.40;
  const grooveRgb = palette.grooveRgb || null;
  const grooveMix = palette.grooveMix ?? 0;
  const warmCore = palette.warmCore || null;
  const baseKind = palette.petalKind ?? KIND_CARN_PETAL;
  const edgeKind = palette.edgeKind ?? KIND_CARN_EDGE;

  for (let iu = 0; iu < CARN_U; iu++) {
    const u = (iu + 0.5) / CARN_U;
    for (let iv = 0; iv < CARN_V; iv++) {
      const v = ((iv + 0.5) / CARN_V) * 2 - 1;
      const absV = Math.abs(v);
      const idx = (iu * CARN_V + iv) * 4;

      // Rounded broad fan silhouette with bold pinked zigzag serrations & crisp frosted tooth margins
      const domeArc = 0.99 - 0.22 * Math.pow(absV, 2.2) - 0.03 * Math.sin(v * 3.4 + seed * 1.1);
      const tPos = ((v + 1) * 0.5) * teeth + 0.06 * Math.sin(v * 4.5 + seed);
      const tIdx = Math.floor(tPos);
      const tFrac = tPos - tIdx;
      const peakPos = lerp(0.38, 0.62, hash2D(tIdx, 7, seed));
      const saw = tFrac < peakPos ? tFrac / Math.max(peakPos, 0.05) : (1 - tFrac) / Math.max(1 - peakPos, 0.05);
      const sharpSaw = Math.pow(clamp(saw, 0, 1), 0.72);
      const toothHeight = (0.19 + 0.055 * hash2D(tIdx, 13, seed)) * (1 - 0.25 * absV * absV);
      const notchBias = (hash2D(tIdx, 23, seed) - 0.5) * 0.04;
      const rimU = clamp(domeArc + notchBias - toothHeight * (1 - sharpSaw), 0.14, 0.995);

      // Lateral notch taper near base claw
      const latMax = lerp(0.40, 1.0, smoothstep(0.0, 0.34, u));
      if (u > rimU || absV > latMax) {
        tex[idx + 3] = KIND_BG;
        continue;
      }

      const dEdge = rimU - u;
      // Radiating longitudinal petal striations from base claw to sawtooth margin
      const fanV = v / Math.max(0.28 + 0.72 * u, 0.28);
      const fineVein = 0.5 + 0.5 * Math.cos(fanV * Math.PI * freqMain + seed * 0.6);
      const broadVein = 0.5 + 0.5 * Math.cos(fanV * Math.PI * freqBroad + seed * 1.3);
      const striaLift = (fineVein - 0.5) * 0.18 + (broadVein - 0.5) * 0.14;

      // Radial petal color gradient + rich inner fold + luminous sawtooth margins
      let r, g, b;
      const uTone = clamp(u + striaLift * striaWeight, 0, 1);
      if (uTone < 0.22) {
        const t = uTone / 0.22;
        r = lerp(stops[0][0], stops[1][0], t);
        g = lerp(stops[0][1], stops[1][1], t);
        b = lerp(stops[0][2], stops[1][2], t);
      } else if (uTone < 0.44) {
        const t = (uTone - 0.22) / 0.22;
        r = lerp(stops[1][0], stops[2][0], t);
        g = lerp(stops[1][1], stops[2][1], t);
        b = lerp(stops[1][2], stops[2][2], t);
      } else if (uTone < 0.66) {
        const t = (uTone - 0.44) / 0.22;
        r = lerp(stops[2][0], stops[3][0], t);
        g = lerp(stops[2][1], stops[3][1], t);
        b = lerp(stops[2][2], stops[3][2], t);
      } else {
        const t = smoothstep(0.66, 0.90, uTone);
        r = lerp(stops[3][0], stops[4][0], t);
        g = lerp(stops[3][1], stops[4][1], t);
        b = lerp(stops[3][2], stops[4][2], t);
      }

      if (warmCore && u < warmCore.reachU) {
        const wt = (1 - smoothstep(0.04, warmCore.reachU, u)) * warmCore.strength * (0.55 + 0.45 * (1 - absV));
        r = lerp(r, warmCore.rgb[0], wt);
        g = lerp(g, warmCore.rgb[1], wt);
        b = lerp(b, warmCore.rgb[2], wt);
      }

      if (grooveRgb && grooveMix > 0 && dEdge >= 0.14 && dEdge < 0.30) {
        const gt = Math.sin(clamp((dEdge - 0.14) / 0.16, 0, 1) * Math.PI) * grooveMix;
        r = lerp(r, grooveRgb[0], gt);
        g = lerp(g, grooveRgb[1], gt);
        b = lerp(b, grooveRgb[2], gt);
      }

      // Crisp bright edge highlighting EVERY zigzag tooth
      let kind = baseKind;
      if (dEdge < 0.24) {
        const rimT = smoothstep(0.24, 0.055, dEdge);
        const toothHi = smoothstep(0.11, 0.0, dEdge);
        r = lerp(r, rimRgb[0], rimT * rimMix);
        g = lerp(g, rimRgb[1], rimT * rimMix);
        b = lerp(b, rimRgb[2], rimT * rimMix);
        if (toothHi > 0.01) {
          r = lerp(r, toothRgb[0], toothHi * toothMix);
          g = lerp(g, toothRgb[1], toothHi * toothMix);
          b = lerp(b, toothRgb[2], toothHi * toothMix);
          kind = edgeKind;
        }
      }

      // Subtle lateral edge shadow to separate overlapping fan sides cleanly
      const sideAO = 1 - 0.14 * smoothstep(latMax * 0.78, latMax, absV);
      tex[idx] = clamp(r * sideAO, 0, 255) | 0;
      tex[idx + 1] = clamp(g * sideAO, 0, 255) | 0;
      tex[idx + 2] = clamp(b * sideAO, 0, 255) | 0;
      tex[idx + 3] = kind;
    }
  }
  return tex;
}

export function buildCarnationTextures(palette = PINK_PALETTE) {
  return Array.from({ length: 8 }, (_, i) =>
    createCarnationTextureLUT(101 + i * 29, palette)
  );
}

const CARN_TEXTURES = buildCarnationTextures(PINK_PALETTE);

export const PINK_CARN_THEME = {
  textures: CARN_TEXTURES,
  petalKind: KIND_CARN_PETAL,
  edgeKind: KIND_CARN_EDGE,
  throatRgb: [196, 84, 114],
  sssRgb: [255, 232, 245],
  sssMix: 0.15,
  litMinLo: 0.75,
  litMinHi: 0.80,
  litBase: 0.89,
  litKey: 0.22,
  litMax: 1.15,
  pocketAOFloor: 0.85,
  pocketAOSpan: 0.22,
  tierAOStrength: 0,
  calyxDeep: COL_CALYX_DEEP,
  calyxMid: COL_CALYX_MID,
  calyxHigh: COL_CALYX_HIGH,
  glaucousStem: true,
  pollenOffset: 3,
};

const GOLD_CARN_PALETTE = {
  stops: [
    [168, 92, 12],   // honey-amber deep core shadow
    [217, 132, 22],  // warm marigold fold
    [245, 178, 52],  // sunlit champagne-gold midtone
    [253, 220, 108], // soft butter-gold ruffle
    [254, 245, 196], // luminous ivory-cream crest
  ],
  rimRgb: [255, 250, 220],
  rimMix: 0.90,
  toothRgb: [255, 253, 238],
  toothMix: 0.96,
  striaWeight: 0.42,
  grooveRgb: [194, 120, 24],
  grooveMix: 0.16,
  warmCore: null,
  petalKind: KIND_CARN_GOLD_PETAL,
  edgeKind: KIND_CARN_GOLD_EDGE,
};

const LAVENDER_CARN_PALETTE = {
  stops: [
    [107, 46, 168],  // deep violet-plum inner crease
    [147, 82, 212],  // rich orchid fold
    [186, 134, 244], // luminous pastel lavender blade
    [218, 186, 252], // soft lilac ruffle
    [243, 232, 255], // pearl-lilac outer body
  ],
  rimRgb: [248, 240, 255],
  rimMix: 0.88,
  toothRgb: [253, 248, 255],
  toothMix: 0.95,
  striaWeight: 0.42,
  grooveRgb: [134, 68, 194],
  grooveMix: 0.15,
  warmCore: null,
  petalKind: KIND_LILAC_PETAL,
  edgeKind: KIND_LILAC_EDGE,
};

let _goldCarnTextures = null;
let _lavenderCarnTextures = null;
export function getGoldCarnTheme() {
  if (!_goldCarnTextures) _goldCarnTextures = buildCarnationTextures(GOLD_CARN_PALETTE);
  return {
    textures: _goldCarnTextures,
    petalKind: KIND_CARN_GOLD_PETAL,
    edgeKind: KIND_CARN_GOLD_EDGE,
    throatRgb: [176, 98, 16],
    sssRgb: [255, 246, 200],
    sssMix: 0.18,
    litMinLo: 0.78,
    litMinHi: 0.84,
    litBase: 0.93,
    litKey: 0.22,
    litMax: 1.15,
    pocketAOFloor: 0.84,
    pocketAOSpan: 0.22,
    tierAOStrength: 0.04,
    calyxDeep: [56, 108, 66],
    calyxMid: [88, 146, 94],
    calyxHigh: [136, 194, 138],
    glaucousStem: true,
    pollenOffset: 18,
  };
}
export function getLavenderCarnTheme() {
  if (!_lavenderCarnTextures) _lavenderCarnTextures = buildCarnationTextures(LAVENDER_CARN_PALETTE);
  return {
    textures: _lavenderCarnTextures,
    petalKind: KIND_LILAC_PETAL,
    edgeKind: KIND_LILAC_EDGE,
    throatRgb: [122, 54, 184],
    sssRgb: [243, 232, 255],
    sssMix: 0.16,
    litMinLo: 0.76,
    litMinHi: 0.82,
    litBase: 0.91,
    litKey: 0.22,
    litMax: 1.14,
    pocketAOFloor: 0.84,
    pocketAOSpan: 0.22,
    tierAOStrength: 0.03,
    calyxDeep: COL_CALYX_DEEP,
    calyxMid: COL_CALYX_MID,
    calyxHigh: COL_CALYX_HIGH,
    glaucousStem: true,
    pollenOffset: 21,
  };
}

// 5 Concentric Plump Globular Pom-Pom Whorls
const CARN_TIERS = [
  { count: 7, rMid: 0.70, yMid: 0.52, rEnd: 0.78, yEnd: 0.34, fanArc: 0.74, cFreq: 3.0, cAmp: 0.095, twist: 0.26, delay: 0.00, span: 0.58, uS: 3, vS: 5 },
  { count: 6, rMid: 0.72, yMid: 0.68, rEnd: 0.80, yEnd: 0.64, fanArc: 0.76, cFreq: 3.5, cAmp: 0.108, twist: 0.32, delay: 0.10, span: 0.65, uS: 3, vS: 5 },
  { count: 5, rMid: 0.60, yMid: 0.82, rEnd: 0.66, yEnd: 0.92, fanArc: 0.78, cFreq: 3.5, cAmp: 0.114, twist: 0.38, delay: 0.19, span: 0.68, uS: 3, vS: 5 },
  { count: 4, rMid: 0.40, yMid: 0.96, rEnd: 0.46, yEnd: 1.12, fanArc: 0.84, cFreq: 3.0, cAmp: 0.110, twist: 0.44, delay: 0.28, span: 0.66, uS: 3, vS: 4 },
  { count: 3, rMid: 0.18, yMid: 1.02, rEnd: 0.26, yEnd: 1.20, fanArc: 0.94, cFreq: 2.5, cAmp: 0.104, twist: 0.52, delay: 0.36, span: 0.62, uS: 2, vS: 4 },
];

// Condensed 3-whorl high-speed dome LOD for multi-dozen bouquet arrangements
const CARN_TIERS_MID = [
  { count: 5, rMid: 0.74, yMid: 0.54, rEnd: 0.82, yEnd: 0.36, fanArc: 1.06, cFreq: 2.5, cAmp: 0.098, twist: 0.28, delay: 0.00, span: 0.58, uS: 2, vS: 3 },
  { count: 4, rMid: 0.68, yMid: 0.76, rEnd: 0.76, yEnd: 0.76, fanArc: 1.12, cFreq: 2.5, cAmp: 0.108, twist: 0.36, delay: 0.14, span: 0.65, uS: 2, vS: 3 },
  { count: 3, rMid: 0.24, yMid: 1.00, rEnd: 0.34, yEnd: 1.18, fanArc: 1.14, cFreq: 2.0, cAmp: 0.106, twist: 0.48, delay: 0.28, span: 0.62, uS: 2, vS: 2 },
];

// Standalone 8-bloom Light-Pink Carnation cluster
export const CARN_BLOOMS_SPEC = [
  {
    id: "carn-hero-center",
    p0: [-0.008, 0.0, 0.02],
    c1Bias: [-0.025, 0.24, 0.10],
    headPos: [-0.015, 0.56, 0.24],
    scale: 0.168,
    pitch: 0.92,
    yaw: -0.06,
    roll: 0.08,
    growDelay: 0.0,
    growDuration: 1.85,
    calyxDelay: 1.45,
    calyxDuration: 1.30,
    openDelay: 2.05,
    openDuration: 2.45,
    windPhase: 0.4,
    seed: 13,
    nodeTs: [0.34, 0.66],
  },
  {
    id: "carn-front-left",
    p0: [-0.028, 0.0, 0.01],
    c1Bias: [-0.095, 0.22, 0.07],
    headPos: [-0.195, 0.48, 0.16],
    scale: 0.156,
    pitch: 0.58,
    yaw: -0.44,
    roll: 0.16,
    growDelay: 0.08,
    growDuration: 1.80,
    calyxDelay: 1.50,
    calyxDuration: 1.28,
    openDelay: 2.15,
    openDuration: 2.40,
    windPhase: 1.1,
    seed: 29,
    nodeTs: [0.36, 0.68],
  },
  {
    id: "carn-front-right",
    p0: [0.022, 0.0, 0.01],
    c1Bias: [0.092, 0.22, 0.07],
    headPos: [0.185, 0.50, 0.17],
    scale: 0.158,
    pitch: 0.54,
    yaw: 0.42,
    roll: -0.15,
    growDelay: 0.12,
    growDuration: 1.82,
    calyxDelay: 1.54,
    calyxDuration: 1.28,
    openDelay: 2.20,
    openDuration: 2.40,
    windPhase: 1.85,
    seed: 43,
    nodeTs: [0.35, 0.66],
  },
  {
    id: "carn-low-center-right",
    p0: [0.012, 0.0, 0.03],
    c1Bias: [0.045, 0.16, 0.09],
    headPos: [0.095, 0.34, 0.23],
    scale: 0.146,
    pitch: 0.78,
    yaw: 0.22,
    roll: 0.24,
    growDelay: 0.18,
    growDuration: 1.65,
    calyxDelay: 1.52,
    calyxDuration: 1.22,
    openDelay: 2.25,
    openDuration: 2.25,
    windPhase: 2.5,
    seed: 59,
    nodeTs: [0.42, 0.72],
  },
  {
    id: "carn-low-left",
    p0: [-0.018, 0.0, 0.02],
    c1Bias: [-0.072, 0.16, 0.05],
    headPos: [-0.135, 0.32, 0.12],
    scale: 0.142,
    pitch: 0.68,
    yaw: -0.26,
    roll: -0.20,
    growDelay: 0.22,
    growDuration: 1.65,
    calyxDelay: 1.58,
    calyxDuration: 1.20,
    openDelay: 2.30,
    openDuration: 2.25,
    windPhase: 3.1,
    seed: 71,
    nodeTs: [0.40, 0.72],
  },
  {
    id: "carn-crown-top-left",
    p0: [-0.015, 0.0, 0.0],
    c1Bias: [-0.068, 0.34, 0.03],
    headPos: [-0.112, 0.73, 0.05],
    scale: 0.152,
    pitch: 0.50,
    yaw: -0.22,
    roll: -0.10,
    growDelay: 0.06,
    growDuration: 1.75,
    calyxDelay: 1.38,
    calyxDuration: 1.22,
    openDelay: 2.02,
    openDuration: 2.40,
    windPhase: 0.85,
    seed: 83,
    nodeTs: [0.30, 0.60],
  },
  {
    id: "carn-crown-top-right",
    p0: [0.015, 0.0, -0.01],
    c1Bias: [0.068, 0.36, 0.01],
    headPos: [0.112, 0.76, 0.02],
    scale: 0.148,
    pitch: 0.42,
    yaw: 0.24,
    roll: 0.12,
    growDelay: 0.10,
    growDuration: 1.78,
    calyxDelay: 1.42,
    calyxDuration: 1.22,
    openDelay: 2.08,
    openDuration: 2.40,
    windPhase: 1.55,
    seed: 97,
    nodeTs: [0.31, 0.62],
  },
  {
    id: "carn-mid-back-upper",
    p0: [0.002, 0.0, -0.02],
    c1Bias: [-0.010, 0.32, -0.03],
    headPos: [-0.005, 0.66, -0.06],
    scale: 0.144,
    pitch: 0.62,
    yaw: 0.06,
    roll: -0.08,
    growDelay: 0.20,
    growDuration: 1.90,
    calyxDelay: 1.68,
    calyxDuration: 1.22,
    openDelay: 2.38,
    openDuration: 2.35,
    windPhase: 2.25,
    seed: 109,
    nodeTs: [0.32, 0.64],
  },
];

export const CARN_BUDS_SPEC = [
  {
    id: "carn-bud-left",
    p0: [-0.034, 0.0, 0.0],
    c1Bias: [-0.145, 0.32, 0.01],
    headPos: [-0.245, 0.71, 0.02],
    scale: 0.132,
    pitch: 0.24,
    yaw: -0.32,
    roll: 0.26,
    growDelay: 0.32,
    growDuration: 1.85,
    swellDelay: 1.65,
    swellDuration: 1.50,
    windPhase: 0.65,
    nodeTs: [0.33, 0.65],
  },
  {
    id: "carn-bud-right",
    p0: [0.032, 0.0, -0.01],
    c1Bias: [0.150, 0.30, -0.01],
    headPos: [0.255, 0.68, -0.02],
    scale: 0.126,
    pitch: 0.20,
    yaw: 0.36,
    roll: -0.24,
    growDelay: 0.38,
    growDuration: 1.85,
    swellDelay: 1.72,
    swellDuration: 1.48,
    windPhase: 2.05,
    nodeTs: [0.34, 0.66],
  },
];

export const CARN_LEAVES_SPEC = [
  { stemIndex: 0, t: 0.34, side: -1, yaw: -0.20, len: 0.17, width: 0.028, droop: 0.16, delay: 0.85, glaucous: true },
  { stemIndex: 0, t: 0.34, side: 1, yaw: 0.20, len: 0.16, width: 0.027, droop: 0.15, delay: 0.90, glaucous: true },
  { stemIndex: 1, t: 0.36, side: -1, yaw: -0.14, len: 0.19, width: 0.029, droop: 0.17, delay: 0.92, glaucous: true },
  { stemIndex: 1, t: 0.68, side: 1, yaw: 0.28, len: 0.14, width: 0.025, droop: 0.15, delay: 1.25, glaucous: true },
  { stemIndex: 2, t: 0.35, side: 1, yaw: 0.16, len: 0.19, width: 0.029, droop: 0.17, delay: 0.96, glaucous: true },
  { stemIndex: 2, t: 0.66, side: -1, yaw: -0.26, len: 0.14, width: 0.025, droop: 0.15, delay: 1.28, glaucous: true },
  { stemIndex: 3, t: 0.42, side: 1, yaw: 0.22, len: 0.15, width: 0.026, droop: 0.16, delay: 1.05, glaucous: true },
  { stemIndex: 4, t: 0.40, side: -1, yaw: -0.22, len: 0.16, width: 0.027, droop: 0.16, delay: 1.08, glaucous: true },
  { stemIndex: 5, t: 0.58, side: -1, yaw: -0.16, len: 0.15, width: 0.026, droop: 0.15, delay: 1.18, glaucous: true },
  { stemIndex: 6, t: 0.60, side: 1, yaw: 0.18, len: 0.15, width: 0.026, droop: 0.15, delay: 1.22, glaucous: true },
  { stemIndex: 8, t: 0.30, side: -1, yaw: -0.26, len: 0.16, width: 0.027, droop: 0.13, delay: 1.15, glaucous: true },
  { stemIndex: 9, t: 0.32, side: 1, yaw: 0.24, len: 0.16, width: 0.027, droop: 0.13, delay: 1.20, glaucous: true },
];

// Bouquet-tier 7 carnations nested around the mid-lower tiers of the Oriental Lilies
export const BQ_CARN_BLOOMS_SPEC = [
  {
    id: "bq-carn-low-left",
    p0: [-0.036, 0.0, 0.02],
    c1Bias: [-0.145, 0.16, 0.08],
    headPos: [-0.268, 0.34, 0.16],
    scale: 0.136,
    pitch: 0.62,
    yaw: -0.40,
    roll: 0.16,
    growDelay: 0.20,
    growDuration: 1.70,
    calyxDelay: 1.55,
    calyxDuration: 1.25,
    openDelay: 2.25,
    openDuration: 2.35,
    windPhase: 0.9,
    seed: 17,
    nodeTs: [0.38, 0.70],
  },
  {
    id: "bq-carn-mid-left",
    p0: [-0.042, 0.0, 0.0],
    c1Bias: [-0.165, 0.24, 0.02],
    headPos: [-0.292, 0.52, 0.04],
    scale: 0.132,
    pitch: 0.48,
    yaw: -0.46,
    roll: -0.14,
    growDelay: 0.26,
    growDuration: 1.80,
    calyxDelay: 1.62,
    calyxDuration: 1.25,
    openDelay: 2.35,
    openDuration: 2.35,
    windPhase: 1.6,
    seed: 31,
    nodeTs: [0.34, 0.66],
  },
  {
    id: "bq-carn-low-center-left",
    p0: [-0.018, 0.0, 0.04],
    c1Bias: [-0.068, 0.09, 0.12],
    headPos: [-0.142, 0.19, 0.26],
    scale: 0.134,
    pitch: 0.76,
    yaw: -0.18,
    roll: 0.20,
    growDelay: 0.24,
    growDuration: 1.50,
    calyxDelay: 1.48,
    calyxDuration: 1.18,
    openDelay: 2.20,
    openDuration: 2.25,
    windPhase: 2.2,
    seed: 47,
    nodeTs: [0.46, 0.76],
  },
  {
    id: "bq-carn-low-center",
    p0: [0.004, 0.0, 0.045],
    c1Bias: [0.015, 0.10, 0.14],
    headPos: [0.028, 0.20, 0.28],
    scale: 0.138,
    pitch: 0.78,
    yaw: 0.08,
    roll: -0.15,
    growDelay: 0.28,
    growDuration: 1.50,
    calyxDelay: 1.50,
    calyxDuration: 1.20,
    openDelay: 2.28,
    openDuration: 2.25,
    windPhase: 2.8,
    seed: 61,
    nodeTs: [0.45, 0.76],
  },
  {
    id: "bq-carn-mid-center-fill",
    p0: [0.012, 0.0, -0.02],
    c1Bias: [0.032, 0.22, -0.02],
    headPos: [0.060, 0.45, -0.04],
    scale: 0.132,
    pitch: 0.56,
    yaw: 0.16,
    roll: 0.10,
    growDelay: 0.30,
    growDuration: 1.75,
    calyxDelay: 1.60,
    calyxDuration: 1.22,
    openDelay: 2.40,
    openDuration: 2.35,
    windPhase: 1.2,
    seed: 79,
    nodeTs: [0.36, 0.68],
  },
  {
    id: "bq-carn-low-right-outer",
    p0: [0.036, 0.0, 0.01],
    c1Bias: [0.175, 0.15, 0.05],
    headPos: [0.320, 0.31, 0.10],
    scale: 0.128,
    pitch: 0.56,
    yaw: 0.44,
    roll: -0.18,
    growDelay: 0.32,
    growDuration: 1.70,
    calyxDelay: 1.58,
    calyxDuration: 1.22,
    openDelay: 2.38,
    openDuration: 2.30,
    windPhase: 2.4,
    seed: 89,
    nodeTs: [0.38, 0.70],
  },
  {
    id: "bq-carn-low-right-base",
    p0: [0.025, 0.0, 0.03],
    c1Bias: [0.095, 0.08, 0.11],
    headPos: [0.185, 0.16, 0.24],
    scale: 0.128,
    pitch: 0.68,
    yaw: 0.28,
    roll: 0.18,
    growDelay: 0.35,
    growDuration: 1.48,
    calyxDelay: 1.52,
    calyxDuration: 1.18,
    openDelay: 2.32,
    openDuration: 2.25,
    windPhase: 3.3,
    seed: 103,
    nodeTs: [0.46, 0.76],
  },
];

export const BQ_CARN_LEAVES_SPEC = [
  { stemIndex: 0, t: 0.38, side: -1, yaw: -0.22, len: 0.18, width: 0.027, droop: 0.17, delay: 0.96, glaucous: true },
  { stemIndex: 0, t: 0.70, side: 1, yaw: 0.28, len: 0.14, width: 0.024, droop: 0.15, delay: 1.25, glaucous: true },
  { stemIndex: 1, t: 0.34, side: -1, yaw: -0.14, len: 0.19, width: 0.027, droop: 0.17, delay: 1.00, glaucous: true },
  { stemIndex: 2, t: 0.46, side: -1, yaw: -0.26, len: 0.15, width: 0.025, droop: 0.16, delay: 1.05, glaucous: true },
  { stemIndex: 3, t: 0.45, side: 1, yaw: 0.20, len: 0.15, width: 0.025, droop: 0.16, delay: 1.08, glaucous: true },
  { stemIndex: 4, t: 0.36, side: 1, yaw: -0.22, len: 0.16, width: 0.025, droop: 0.15, delay: 1.12, glaucous: true },
  { stemIndex: 5, t: 0.38, side: 1, yaw: 0.18, len: 0.18, width: 0.027, droop: 0.17, delay: 1.06, glaucous: true },
  { stemIndex: 5, t: 0.70, side: -1, yaw: -0.26, len: 0.14, width: 0.024, droop: 0.15, delay: 1.32, glaucous: true },
  { stemIndex: 6, t: 0.46, side: 1, yaw: 0.26, len: 0.15, width: 0.025, droop: 0.16, delay: 1.14, glaucous: true },
];

export function createCarnationStamp(eng) {
  const {
    cam, rotOut, projOut, nTmp, shadeOut,
    meshWX, meshWY, meshWZ, meshPX, meshPY, meshPZ, meshNX, meshNY, meshNZ, meshU, meshV,
  } = eng;

  let _activeTheme = PINK_CARN_THEME;
  let _cxA = 0, _cxB = 0, _cxC = 0;
  function shadeCalyxHoisted(w0, w1, w2) {
    const a = _cxA, b = _cxB, c = _cxC;
    const u = w0 * meshU[a] + w1 * meshU[b] + w2 * meshU[c];
    const theta = w0 * meshV[a] + w1 * meshV[b] + w2 * meshV[c];
    const nx = w0 * meshNX[a] + w1 * meshNX[b] + w2 * meshNX[c];
    const ny = w0 * meshNY[a] + w1 * meshNY[b] + w2 * meshNY[c];
    const nz = w0 * meshNZ[a] + w1 * meshNZ[b] + w2 * meshNZ[c];

    const vnx = nx * cam.cosYaw + (ny * cam.sinPitch + nz * cam.cosPitch) * cam.sinYaw;
    const vny = ny * cam.cosPitch - nz * cam.sinPitch;
    const vnz = -nx * cam.sinYaw + (ny * cam.sinPitch + nz * cam.cosPitch) * cam.cosYaw;

    const diff = clamp((vnx * KEY_DIR[0] + vny * KEY_DIR[1] + vnz * KEY_DIR[2] + 0.52) / 1.52, 0.30, 1.0);
    const rib = 0.5 + 0.5 * Math.cos(theta * 5);
    const toothBand = smoothstep(0.74, 0.98, u);
    const light = clamp(diff * 0.78 + rib * 0.14 + toothBand * 0.16, 0.22, 1.0);

    const cDeep = _activeTheme.calyxDeep;
    const cMid = _activeTheme.calyxMid;
    const cHigh = _activeTheme.calyxHigh;
    let r = lerp(cDeep[0], cMid[0], light);
    let g = lerp(cDeep[1], cMid[1], light);
    let bCol = lerp(cDeep[2], cMid[2], light);
    if (light > 0.62 || toothBand > 0.15) {
      const hi = clamp((light > 0.62 ? (light - 0.62) * 2.1 : 0) + toothBand * 0.42, 0, 0.92);
      r = lerp(r, cHigh[0], hi);
      g = lerp(g, cHigh[1], hi);
      bCol = lerp(bCol, cHigh[2], hi);
    }
    shadeOut[0] = clamp(r, 0, 255);
    shadeOut[1] = clamp(g, 0, 255);
    shadeOut[2] = clamp(bCol, 0, 255);
    shadeOut[3] = 255;
    shadeOut[4] = KIND_CALYX;
    shadeOut[5] = Math.atan2(-vny, vnx);
    return true;
  }

  function shadeCarnThroatHoisted() {
    const tr = _activeTheme.throatRgb;
    shadeOut[0] = tr[0];
    shadeOut[1] = tr[1];
    shadeOut[2] = tr[2];
    shadeOut[3] = 255;
    shadeOut[4] = _activeTheme.petalKind;
    shadeOut[5] = 0;
    return true;
  }

  let _cA = 0, _cB = 0, _cC = 0, _cTierFrac = 0, _cDirAngle = 0, _cTex = null, _cFoldBias = 0;
  function shadeCarnationPetalHoisted(w0, w1, w2) {
    const a = _cA, b = _cB, c = _cC;
    const u = w0 * meshU[a] + w1 * meshU[b] + w2 * meshU[c];
    const v = w0 * meshV[a] + w1 * meshV[b] + w2 * meshV[c];
    const iu = clamp((u * CARN_U) | 0, 0, CARN_U - 1);
    const iv = clamp((((v + 1) * 0.5) * CARN_V) | 0, 0, CARN_V - 1);
    const tp = (iu * CARN_V + iv) * 4;
    const kind = _cTex[tp + 3];
    if (kind === KIND_BG) {
      return false;
    }

    const nnx = w0 * meshNX[a] + w1 * meshNX[b] + w2 * meshNX[c];
    const nny = w0 * meshNY[a] + w1 * meshNY[b] + w2 * meshNY[c];
    const nnz = w0 * meshNZ[a] + w1 * meshNZ[b] + w2 * meshNZ[c];
    const vnx = nnx * cam.cosYaw + (nny * cam.sinPitch + nnz * cam.cosPitch) * cam.sinYaw;
    const vny = nny * cam.cosPitch - nnz * cam.sinPitch;
    const vnz = -nnx * cam.sinYaw + (nny * cam.sinPitch + nnz * cam.cosPitch) * cam.cosYaw;

    let r = _cTex[tp];
    let g = _cTex[tp + 1];
    let bCol = _cTex[tp + 2];

    const keyDot = Math.abs(vnx * KEY_DIR[0] + vny * KEY_DIR[1] + vnz * KEY_DIR[2]);
    const absNZ = vnz < 0 ? -vnz : vnz;
    const invNZ = 1 - absNZ;
    const rimGraze = invNZ * invNZ;
    const backRaw = -(vnx * RIM_DIR[0] + vny * RIM_DIR[1] + vnz * RIM_DIR[2]) * 0.5 + 0.5;
    const backAlign = backRaw < 0 ? 0 : backRaw > 1 ? 1 : backRaw;
    const isEdgeKind = kind === _activeTheme.edgeKind;
    const sss = (isEdgeKind ? 0.60 : rimGraze * 0.68) * (0.45 + 0.55 * backAlign);

    const uLift = clamp((u + _cTierFrac * 0.30 - 0.06) * 1.95, 0, 1);
    const pocketAO = _activeTheme.pocketAOFloor + _activeTheme.pocketAOSpan * uLift;
    const tierMul = _activeTheme.tierAOStrength ? lerp(1 - _activeTheme.tierAOStrength, 1 + _activeTheme.tierAOStrength * 0.35, _cTierFrac) : 1;
    const minLit = _cTierFrac > 0.35 ? _activeTheme.litMinHi : _activeTheme.litMinLo;
    const lit = clamp(((_activeTheme.litBase + _activeTheme.litKey * keyDot) * pocketAO + _cFoldBias * 0.04) * tierMul, minLit, _activeTheme.litMax);
    const sssRgb = _activeTheme.sssRgb;
    const sssMix = _activeTheme.sssMix;
    r = r * lit + sssRgb[0] * sss * sssMix;
    g = g * lit + sssRgb[1] * sss * (sssMix * 0.84);
    bCol = bCol * lit + sssRgb[2] * sss * sssMix;

    shadeOut[0] = clamp(r, 0, 255);
    shadeOut[1] = clamp(g, 0, 255);
    shadeOut[2] = clamp(bCol, 0, 255);
    shadeOut[3] = 255;
    shadeOut[4] = kind;
    shadeOut[5] = _cDirAngle;
    return true;
  }

  function drawCalyx(wx0, wy0, wz0, scale, p, y, rRoll, calyxGrow, bloomOpen, petalPeek, theme = PINK_CARN_THEME, lod = "hero") {
    if (calyxGrow <= 0.04) return;
    _activeTheme = theme;

    const calyxH = scale * 0.36 * (0.38 + 0.62 * calyxGrow);
    const maxR = scale * 0.146 * (0.36 + 0.64 * calyxGrow);
    const socketR = 0.0086 * clamp(calyxGrow * 2.2, 0.45, 1.0);
    const uSegs = lod === "mid" ? 3 : 6;
    const tSegs = lod === "mid" ? 6 : 12;
    const stride = tSegs + 1;

    for (let iu = 0; iu <= uSegs; iu++) {
      const u = iu / uSegs;
      const belly = Math.sin(Math.pow(u, 0.56) * Math.PI * 0.86);
      const lipFlare = smoothstep(0.76, 1.0, u) * (0.04 + 0.08 * bloomOpen);
      const collarWeight = smoothstep(0.18, 0.0, u);
      const baseR = Math.max(maxR * (0.32 + 0.70 * belly + lipFlare), socketR * collarWeight);

      for (let it = 0; it <= tSegs; it++) {
        const theta = (it / tSegs) * Math.PI * 2;
        const toothWave = Math.pow(0.5 + 0.5 * Math.cos(theta * 5), 1.6);
        const toothLift = smoothstep(0.76, 1.0, u) * toothWave * 0.11 * calyxH;
        const rad = baseR * (1 + 0.05 * Math.cos(theta * 5));
        const idx = iu * stride + it;

        rotateEulerInto(Math.cos(theta) * rad, u * calyxH + toothLift, Math.sin(theta) * rad, p, y, rRoll, rotOut);
        eng.projectToBufferInto(wx0 + rotOut[0], wy0 + rotOut[1], wz0 + rotOut[2], nTmp);
        meshPX[idx] = nTmp[0];
        meshPY[idx] = nTmp[1];
        meshPZ[idx] = nTmp[2];

        rotateEulerInto(Math.cos(theta), 0.15 * (u - 0.5), Math.sin(theta), p, y, rRoll, rotOut);
        normalizeVec(rotOut[0], rotOut[1], rotOut[2], rotOut);
        meshNX[idx] = rotOut[0];
        meshNY[idx] = rotOut[1];
        meshNZ[idx] = rotOut[2];
        meshU[idx] = u;
        meshV[idx] = theta;
      }
    }

    for (let iu = 0; iu < uSegs; iu++) {
      for (let it = 0; it < tSegs; it++) {
        const iA = iu * stride + it;
        const iB = iA + 1;
        const iC = (iu + 1) * stride + it;
        const iD = iC + 1;

        _cxA = iA; _cxB = iB; _cxC = iD;
        eng.rasterizeTri(meshPX[iA], meshPY[iA], meshPZ[iA], meshPX[iB], meshPY[iB], meshPZ[iB], meshPX[iD], meshPY[iD], meshPZ[iD], shadeCalyxHoisted);
        _cxA = iA; _cxB = iD; _cxC = iC;
        eng.rasterizeTri(meshPX[iA], meshPY[iA], meshPZ[iA], meshPX[iD], meshPY[iD], meshPZ[iD], meshPX[iC], meshPY[iC], meshPZ[iC], shadeCalyxHoisted);
      }
    }

    const bractH = calyxH * 0.44;
    const bractCount = lod === "mid" ? 0 : 4;
    for (let ib = 0; ib < bractCount; ib++) {
      const ang = (ib / bractCount) * Math.PI * 2 + 0.38;
      const bR = maxR * 0.68;
      const latA = 0.42;
      const cosB = Math.cos(ang), sinB = Math.sin(ang);
      const cosL = Math.cos(ang - latA), sinL = Math.sin(ang - latA);
      const cosR = Math.cos(ang + latA), sinR = Math.sin(ang + latA);

      rotateEulerInto(cosB * socketR * 0.9, 0.0, sinB * socketR * 0.9, p, y, rRoll, rotOut);
      eng.projectToBufferInto(wx0 + rotOut[0], wy0 + rotOut[1], wz0 + rotOut[2], nTmp);
      meshPX[0] = nTmp[0]; meshPY[0] = nTmp[1]; meshPZ[0] = nTmp[2];
      meshNX[0] = cosB; meshNY[0] = -0.2; meshNZ[0] = sinB; meshU[0] = 0.05; meshV[0] = ang;

      rotateEulerInto(cosL * bR, bractH * 0.45, sinL * bR, p, y, rRoll, rotOut);
      eng.projectToBufferInto(wx0 + rotOut[0], wy0 + rotOut[1], wz0 + rotOut[2], nTmp);
      meshPX[1] = nTmp[0]; meshPY[1] = nTmp[1]; meshPZ[1] = nTmp[2];
      meshNX[1] = cosL; meshNY[1] = 0.1; meshNZ[1] = sinL; meshU[1] = 0.45; meshV[1] = ang;

      rotateEulerInto(cosR * bR, bractH * 0.45, sinR * bR, p, y, rRoll, rotOut);
      eng.projectToBufferInto(wx0 + rotOut[0], wy0 + rotOut[1], wz0 + rotOut[2], nTmp);
      meshPX[2] = nTmp[0]; meshPY[2] = nTmp[1]; meshPZ[2] = nTmp[2];
      meshNX[2] = cosR; meshNY[2] = 0.1; meshNZ[2] = sinR; meshU[2] = 0.45; meshV[2] = ang;

      rotateEulerInto(cosB * (bR + 0.032 * scale), bractH, sinB * (bR + 0.032 * scale), p, y, rRoll, rotOut);
      eng.projectToBufferInto(wx0 + rotOut[0], wy0 + rotOut[1], wz0 + rotOut[2], nTmp);
      meshPX[3] = nTmp[0]; meshPY[3] = nTmp[1]; meshPZ[3] = nTmp[2];
      meshNX[3] = cosB; meshNY[3] = 0.35; meshNZ[3] = sinB; meshU[3] = 0.92; meshV[3] = ang;

      _cxA = 0; _cxB = 1; _cxC = 2;
      eng.rasterizeTri(meshPX[0], meshPY[0], meshPZ[0], meshPX[1], meshPY[1], meshPZ[1], meshPX[2], meshPY[2], meshPZ[2], shadeCalyxHoisted);
      _cxA = 1; _cxB = 3; _cxC = 2;
      eng.rasterizeTri(meshPX[1], meshPY[1], meshPZ[1], meshPX[3], meshPY[3], meshPZ[3], meshPX[2], meshPY[2], meshPZ[2], shadeCalyxHoisted);
    }

    if (petalPeek > 0.03 && bloomOpen <= 0.08) {
      const peekH = scale * (0.20 + 0.22 * petalPeek);
      const peekR = maxR * (0.64 + 0.34 * petalPeek);
      rotateEulerInto(0, calyxH + peekH, 0, p, y, rRoll, rotOut);
      eng.projectToBufferInto(wx0 + rotOut[0], wy0 + rotOut[1], wz0 + rotOut[2], projOut);
      const tx = projOut[0], ty = projOut[1], tz = projOut[2];
      _cTierFrac = 0.65;
      _cDirAngle = Math.atan2(-Math.cos(p), Math.sin(p) || 0.2);
      _cFoldBias = 0.25;
      _cTex = theme.textures[0];
      for (let i = 0; i < 6; i++) {
        const a0 = (i / 6) * Math.PI * 2;
        const a1 = ((i + 1) / 6) * Math.PI * 2;
        rotateEulerInto(Math.cos(a0) * peekR, calyxH * 0.90, Math.sin(a0) * peekR, p, y, rRoll, rotOut);
        eng.projectToBufferInto(wx0 + rotOut[0], wy0 + rotOut[1], wz0 + rotOut[2], nTmp);
        meshPX[0] = nTmp[0]; meshPY[0] = nTmp[1]; meshPZ[0] = nTmp[2];
        meshNX[0] = Math.cos(a0); meshNY[0] = 0.4; meshNZ[0] = Math.sin(a0); meshU[0] = 0.34; meshV[0] = -0.65;

        rotateEulerInto(Math.cos(a1) * peekR, calyxH * 0.90, Math.sin(a1) * peekR, p, y, rRoll, rotOut);
        eng.projectToBufferInto(wx0 + rotOut[0], wy0 + rotOut[1], wz0 + rotOut[2], nTmp);
        meshPX[1] = nTmp[0]; meshPY[1] = nTmp[1]; meshPZ[1] = nTmp[2];
        meshNX[1] = Math.cos(a1); meshNY[1] = 0.4; meshNZ[1] = Math.sin(a1); meshU[1] = 0.34; meshV[1] = 0.65;

        meshPX[2] = tx; meshPY[2] = ty; meshPZ[2] = tz;
        meshNX[2] = 0; meshNY[2] = 1; meshNZ[2] = 0; meshU[2] = 0.92; meshV[2] = 0.0;
        _cA = 0; _cB = 1; _cC = 2;
        eng.rasterizeTri(meshPX[0], meshPY[0], meshPZ[0], meshPX[1], meshPY[1], meshPZ[1], meshPX[2], meshPY[2], meshPZ[2], shadeCarnationPetalHoisted);
      }
    }
  }

  function drawBloom(wx0, wy0, wz0, spec, calyxGrow, openProgress, windPitch, windYaw, whorlSprings, whorlBaseIdx, time, theme = PINK_CARN_THEME, lod = "hero") {
    _activeTheme = theme;
    const scale = spec.scale;
    const p = spec.pitch + windPitch;
    const y = spec.yaw + windYaw;
    const rRoll = spec.roll;
    const petalPeek = smoothstep(0.45, 0.98, calyxGrow);

    drawCalyx(wx0, wy0, wz0, scale, p, y, rRoll, calyxGrow, openProgress, petalPeek, theme, lod);
    if (openProgress <= 0.01) return;

    const cupR = scale * 0.135;
    rotateEulerInto(0, scale * 0.32, 0, p, y, rRoll, rotOut);
    eng.projectToBufferInto(wx0 + rotOut[0], wy0 + rotOut[1], wz0 + rotOut[2], projOut);
    const tcX = projOut[0], tcY = projOut[1], tcZ = projOut[2];
    const cupSegs = lod === "mid" ? 5 : 6;
    for (let ic = 0; ic < cupSegs; ic++) {
      const th0 = (ic / cupSegs) * Math.PI * 2;
      const th1 = ((ic + 1) / cupSegs) * Math.PI * 2;
      rotateEulerInto(Math.cos(th0) * cupR, scale * 0.35, Math.sin(th0) * cupR, p, y, rRoll, rotOut);
      eng.projectToBufferInto(wx0 + rotOut[0], wy0 + rotOut[1], wz0 + rotOut[2], nTmp);
      const ax = nTmp[0], ay = nTmp[1], az = nTmp[2];
      rotateEulerInto(Math.cos(th1) * cupR, scale * 0.35, Math.sin(th1) * cupR, p, y, rRoll, rotOut);
      eng.projectToBufferInto(wx0 + rotOut[0], wy0 + rotOut[1], wz0 + rotOut[2], nTmp);
      eng.rasterizeTri(tcX, tcY, tcZ, ax, ay, az, nTmp[0], nTmp[1], nTmp[2], shadeCarnThroatHoisted);
    }

    const { cellW, cellH } = eng.getCellPitch();
    const isSmall = scale < 0.142;
    const tiers = lod === "mid" ? CARN_TIERS_MID : CARN_TIERS;
    const nTiers = tiers.length;

    for (let ti = 0; ti < nTiers; ti++) {
      const tier = tiers[ti];
      const tierRaw = clamp((openProgress - tier.delay) / tier.span, 0, 1);
      if (tierRaw <= 0.01) continue;
      const tierOpen = tierRaw * tierRaw * (3 - 2 * tierRaw) * 0.42 + easeOutCubic(tierRaw) * 0.58;

      let wSpX = 0, wSpY = 0, wSpZ = 0, wBend = 0;
      if (whorlSprings) {
        const wOff = (whorlBaseIdx + ti) * S_STRIDE;
        wSpX = whorlSprings[wOff];
        wSpY = whorlSprings[wOff + 1];
        wSpZ = whorlSprings[wOff + 2];
        wBend = whorlSprings[wOff + 6];
      }

      const uSegs = tier.uS;
      const vSegs = (lod === "hero" && isSmall && tier.vS > 4) ? tier.vS - 1 : tier.vS;
      const stride = vSegs + 1;
      _cTierFrac = ti / Math.max(nTiers - 1, 1);

      for (let pi = 0; pi < tier.count; pi++) {
        const jitPhi = (hash2D(pi, ti, spec.seed) - 0.5) * 0.28;
        const stepStagger = pi % 2 === 0 ? 0.045 : -0.045;
        const jitRad = stepStagger + (hash2D(ti, pi, 41 + spec.seed) - 0.5) * 0.07;
        const twistBias = (hash2D(pi, ti, 31 + spec.seed) - 0.5) * tier.twist;
        const phi0 = (pi / tier.count) * Math.PI * 2 + ti * 0.52 + jitPhi + wBend * 0.22;
        const flutter = Math.sin(time * 2.25 + spec.windPhase + ti * 1.15 + pi * 1.7) * 0.045 * tierOpen;

        const r0 = scale * (0.045 + ti * 0.008);
        const y0 = scale * (0.35 + ti * 0.032);
        const rMid = scale * lerp(0.085, tier.rMid + jitRad * 0.5, tierOpen);
        const yMid = scale * lerp(0.50, tier.yMid + stepStagger * 0.6, tierOpen);
        const rEnd = scale * lerp(0.095, tier.rEnd + jitRad + flutter, tierOpen);
        const yEnd = scale * lerp(0.62, tier.yEnd + stepStagger * 0.4 + flutter * 0.4, tierOpen);

        for (let iu = 0; iu <= uSegs; iu++) {
          const u = iu / uSegs;
          const mt = 1 - u;
          const u2 = u * u;
          const b0 = mt * mt;
          const b1 = 2 * mt * u;
          const b2 = u2;
          const radSpine = b0 * r0 + b1 * rMid + b2 * rEnd;
          const ySpine = b0 * y0 + b1 * yMid + b2 * yEnd;

          const uEnv = clamp(u / 0.44, 0, 1);
          const uSmooth = uEnv * uEnv * (3 - 2 * uEnv);
          const arcHalf = tier.fanArc * (0.28 + 0.72 * uSmooth) * (0.45 + 0.55 * tierOpen);
          const cEnvRaw = clamp((u - 0.14) / 0.64, 0, 1);
          const crimpEnv = cEnvRaw * cEnvRaw * (3 - 2 * cEnvRaw) * tierOpen;

          for (let iv = 0; iv <= vSegs; iv++) {
            const v = (iv / vSegs) * 2 - 1;
            const phi = phi0 + v * arcHalf;
            const p1W = Math.sin(v * Math.PI * tier.cFreq + pi * 1.9 + ti * 1.3 + spec.seed);
            const p2W = Math.sin(v * Math.PI * (tier.cFreq * 2.15) + u * 2.2 + pi * 0.7);
            const crimp = (p1W * 0.76 + p2W * 0.24) * tier.cAmp * scale * crimpEnv;

            const rad = radSpine + crimp * 0.55;
            const localY = ySpine + crimp * 0.68 + v * twistBias * scale * 0.24 * u * tierOpen;

            rotateEulerInto(Math.cos(phi) * rad, localY, Math.sin(phi) * rad, p, y, rRoll, rotOut);
            const wx = wx0 + rotOut[0] + wSpX * u2;
            const wy = wy0 + rotOut[1] + wSpY * u2;
            const wz = wz0 + rotOut[2] + wSpZ * u2;

            const idx = iu * stride + iv;
            meshWX[idx] = wx;
            meshWY[idx] = wy;
            meshWZ[idx] = wz;
            eng.projectToBufferInto(wx, wy, wz, nTmp);
            meshPX[idx] = nTmp[0];
            meshPY[idx] = nTmp[1];
            meshPZ[idx] = nTmp[2];
            meshU[idx] = u;
            meshV[idx] = v;
          }
        }

        for (let iu = 0; iu <= uSegs; iu++) {
          const iu0 = Math.max(0, iu - 1);
          const iu1 = Math.min(uSegs, iu + 1);
          for (let iv = 0; iv <= vSegs; iv++) {
            const iv0 = Math.max(0, iv - 1);
            const iv1 = Math.min(vSegs, iv + 1);
            const pU0 = iu0 * stride + iv, pU1 = iu1 * stride + iv;
            const pV0 = iu * stride + iv0, pV1 = iu * stride + iv1;
            const dux = meshWX[pU1] - meshWX[pU0], duy = meshWY[pU1] - meshWY[pU0], duz = meshWZ[pU1] - meshWZ[pU0];
            const dvx = meshWX[pV1] - meshWX[pV0], dvy = meshWY[pV1] - meshWY[pV0], dvz = meshWZ[pV1] - meshWZ[pV0];
            normalizeVec(duy * dvz - duz * dvy, duz * dvx - dux * dvz, dux * dvy - duy * dvx, nTmp);
            const idx = iu * stride + iv;
            meshNX[idx] = nTmp[0];
            meshNY[idx] = nTmp[1];
            meshNZ[idx] = nTmp[2];
          }
        }

        const midCol = vSegs >> 1;
        const tipMidIdx = uSegs * stride + midCol;
        const baseMidIdx = midCol;
        _cDirAngle = Math.atan2((meshPY[tipMidIdx] - meshPY[baseMidIdx]) * cellH, (meshPX[tipMidIdx] - meshPX[baseMidIdx]) * cellW);
        const texPool = _activeTheme.textures;
        _cTex = texPool[(spec.seed + ti * 3 + pi) % texPool.length];
        _cFoldBias = (hash2D(pi, ti, spec.seed + 7) - 0.5) * 2.0;

        for (let iu = 0; iu < uSegs; iu++) {
          for (let iv = 0; iv < vSegs; iv++) {
            const iA = iu * stride + iv;
            const iB = iA + 1;
            const iC = (iu + 1) * stride + iv;
            const iD = iC + 1;

            _cA = iA; _cB = iB; _cC = iD;
            eng.rasterizeTri(meshPX[iA], meshPY[iA], meshPZ[iA], meshPX[iB], meshPY[iB], meshPZ[iB], meshPX[iD], meshPY[iD], meshPZ[iD], shadeCarnationPetalHoisted);
            _cA = iA; _cB = iD; _cC = iC;
            eng.rasterizeTri(meshPX[iA], meshPY[iA], meshPZ[iA], meshPX[iD], meshPY[iD], meshPZ[iD], meshPX[iC], meshPY[iC], meshPZ[iC], shadeCarnationPetalHoisted);
          }
        }
      }
    }
  }

  function drawBud(wx0, wy0, wz0, spec, swellGrow, windPitch, windYaw, rollOffset = 0, theme = PINK_CARN_THEME) {
    if (swellGrow <= 0.04) return;
    _activeTheme = theme;
    const p = spec.pitch + windPitch;
    const y = spec.yaw + windYaw;
    const rRoll = spec.roll + rollOffset;
    const petalPeek = smoothstep(0.28, 0.96, swellGrow);
    drawCalyx(wx0, wy0, wz0, spec.scale, p, y, rRoll, swellGrow, 0.04, petalPeek * 0.95, theme, "hero");
  }

  return { drawBloom, drawBud };
}

export function createScene(eng, preset = "solo", options = null) {
  const isBouquetPreset = preset === "bouquet";
  const opts = options || {};
  const sceneMeta = opts.metadata || METADATA;
  const sceneLayoutProfile = opts.layoutProfile || LAYOUT_PROFILE;
  const sceneHullPts = opts.hullPts || CARN_HULL_PTS;
  const defaultTheme = opts.theme || PINK_CARN_THEME;
  const themesByKey = opts.themesByKey || null;
  const cBlooms = opts.bloomSpecs || (isBouquetPreset ? BQ_CARN_BLOOMS_SPEC : CARN_BLOOMS_SPEC);
  const cBuds = opts.budSpecs || (isBouquetPreset ? [] : CARN_BUDS_SPEC);
  const cLeaves = opts.leafSpecs || (isBouquetPreset ? BQ_CARN_LEAVES_SPEC : CARN_LEAVES_SPEC);
  const stemFadeBase = opts.stemFadeBase !== undefined ? opts.stemFadeBase : true;
  const mixedPollenOffset = opts.mixedPollenOffset;
  const totalStems = cBlooms.length + cBuds.length;

  function resolveTheme(spec) {
    if (themesByKey && spec && spec.colorKey && themesByKey[spec.colorKey]) {
      return themesByKey[spec.colorKey];
    }
    return defaultTheme;
  }

  const carnStamp = createCarnationStamp(eng);
  const {
    rotOut,
    projOut,
    bezOut,
    anchorPosTmp,
  } = eng;

  const carnStemSprings = createSpringArray(totalStems);
  const carnBloomSprings = createSpringArray(cBlooms.length);
  const carnWhorlSprings = createSpringArray(cBlooms.length * 5);
  const carnBudSprings = new Float32Array(cBuds.length * B_STRIDE);
  const carnLeafSprings = createSpringArray(cLeaves.length);
  const carnEmitCooldown = new Float32Array(cBlooms.length);

  const carnStemP0 = Array.from({ length: totalStems }, () => new Float32Array(3));
  const carnStemP1 = Array.from({ length: totalStems }, () => new Float32Array(3));
  const carnStemP2 = Array.from({ length: totalStems }, () => new Float32Array(3));
  const carnStemP3 = Array.from({ length: totalStems }, () => new Float32Array(3));
  const carnStemGrow = new Float32Array(totalStems);
  const carnCalyxSocket = Array.from({ length: totalStems }, () => new Float32Array(3));
  const carnHeadActual = Array.from({ length: totalStems }, () => new Float32Array(3));
  const carnEffPitch = new Float32Array(totalStems);
  const carnEffYaw = new Float32Array(totalStems);
  const carnEffRoll = new Float32Array(totalStems);
  const _cAxisTmp = new Float32Array(3);

  function drawCarnationBloom(wx0, wy0, wz0, spec, calyxGrow, openProgress, windPitch, windYaw, whorlBaseIdx, time) {
    carnStamp.drawBloom(wx0, wy0, wz0, spec, calyxGrow, openProgress, windPitch, windYaw, carnWhorlSprings, whorlBaseIdx, time, resolveTheme(spec), "hero");
  }

  function drawCarnationBud(wx0, wy0, wz0, spec, swellGrow, windPitch, windYaw, rollOffset = 0) {
    carnStamp.drawBud(wx0, wy0, wz0, spec, swellGrow, windPitch, windYaw, rollOffset, resolveTheme(spec));
  }

  function update(info, interaction) {
    const {
      safeDt,
      time,
      bloomBrushR,
      petalBrushR,
      touchImpulseMul,
      speedRef,
      subSteps,
      subDt,
      ptrSpeed,
      pollenThreshSpeed,
    } = info;

    for (let bIdx = 0; bIdx < cBlooms.length; bIdx++) {
      const spec = cBlooms[bIdx];
      const bOff = bIdx * S_STRIDE;

      if (carnEmitCooldown[bIdx] > 0) {
        carnEmitCooldown[bIdx] = Math.max(0, carnEmitCooldown[bIdx] - safeDt);
      }

      const midY = spec.c1Bias[1];
      const midX = spec.p0[0] + spec.c1Bias[0] + eng.sampleBreeze(time, midY, spec.windPhase);
      const midZ = spec.p0[2] + spec.c1Bias[2];
      eng.projectToScreenInto(midX, midY, midZ, projOut);
      const bfStem = eng.computeBrushForce(projOut[0], projOut[1], interaction, bloomBrushR * 0.85, 6.8 * touchImpulseMul, 4.6 * touchImpulseMul, speedRef);
      for (let st = 0; st < subSteps; st++) {
        stepSpring(carnStemSprings, bIdx, 36, 4.6, bfStem[0], bfStem[1], bfStem[2], bfStem[3], subDt, 0.20, 0.42);
      }

      const wx = spec.headPos[0] + eng.sampleBreeze(time, spec.headPos[1], spec.windPhase);
      const wz = spec.headPos[2] + Math.cos(time * 0.78 + spec.windPhase) * 0.015;
      eng.projectToScreenInto(wx, spec.headPos[1], wz, projOut);
      const bfHead = eng.computeBrushForce(projOut[0], projOut[1], interaction, bloomBrushR, 12.6 * touchImpulseMul, 7.6 * touchImpulseMul, speedRef);
      for (let st = 0; st < subSteps; st++) {
        stepSpring(carnBloomSprings, bIdx, 38, 4.7, bfHead[0], bfHead[1], bfHead[2], bfHead[3], subDt, 0.26, 0.82);
      }

      const stSpX = carnStemSprings[bOff], stSpY = carnStemSprings[bOff + 1], stSpZ = carnStemSprings[bOff + 2];
      const hWx = wx + carnBloomSprings[bOff];
      const hWy = spec.headPos[1] + carnBloomSprings[bOff + 1];
      const hWz = wz + carnBloomSprings[bOff + 2];
      const hBend = carnBloomSprings[bOff + 6];
      carnHeadActual[bIdx][0] = hWx;
      carnHeadActual[bIdx][1] = hWy;
      carnHeadActual[bIdx][2] = hWz;

      const wPitch = spec.pitch + Math.sin(time * 1.05 + spec.windPhase) * 0.042 - carnBloomSprings[bOff + 1] * 2.1;
      const wYaw = spec.yaw + Math.cos(time * 0.85 + spec.windPhase) * 0.052 + hBend * 0.88;
      const wRoll = spec.roll + carnBloomSprings[bOff] * 1.25;
      carnEffPitch[bIdx] = wPitch;
      carnEffYaw[bIdx] = wYaw;
      carnEffRoll[bIdx] = wRoll;

      // Rigid calyx base welded at -0.44 * scale along carnation local +Y axis
      rotateEulerInto(0, 1, 0, wPitch, wYaw, wRoll, _cAxisTmp);
      const calyxBaseX = hWx - _cAxisTmp[0] * (spec.scale * 0.44);
      const calyxBaseY = hWy - _cAxisTmp[1] * (spec.scale * 0.44);
      const calyxBaseZ = hWz - _cAxisTmp[2] * (spec.scale * 0.44);

      carnStemP0[bIdx][0] = spec.p0[0];
      carnStemP0[bIdx][1] = spec.p0[1];
      carnStemP0[bIdx][2] = spec.p0[2];
      carnStemP1[bIdx][0] = spec.p0[0] + spec.c1Bias[0] + eng.sampleBreeze(time, spec.c1Bias[1], spec.windPhase) + stSpX * 0.45;
      carnStemP1[bIdx][1] = spec.p0[1] + spec.c1Bias[1] + stSpY * 0.35;
      carnStemP1[bIdx][2] = spec.p0[2] + spec.c1Bias[2] + stSpZ * 0.45;
      carnStemP3[bIdx][0] = calyxBaseX;
      carnStemP3[bIdx][1] = calyxBaseY;
      carnStemP3[bIdx][2] = calyxBaseZ;
      const stemSpan = Math.hypot(calyxBaseX - spec.p0[0], calyxBaseY - spec.p0[1], calyxBaseZ - spec.p0[2]);
      carnStemP2[bIdx][0] = calyxBaseX - _cAxisTmp[0] * (stemSpan * 0.28) + stSpX * 0.24;
      carnStemP2[bIdx][1] = calyxBaseY - _cAxisTmp[1] * (stemSpan * 0.28) + stSpY * 0.20;
      carnStemP2[bIdx][2] = calyxBaseZ - _cAxisTmp[2] * (stemSpan * 0.28) + stSpZ * 0.24;

      const gT = easeOutCubic(clamp((time - spec.growDelay) / spec.growDuration, 0, 1));
      carnStemGrow[bIdx] = gT;
      evalCubicInto(carnStemP0[bIdx], carnStemP1[bIdx], carnStemP2[bIdx], carnStemP3[bIdx], gT, carnCalyxSocket[bIdx]);

      const openP = clamp((time - spec.openDelay) / spec.openDuration, 0, 1);
      if (
        openP > 0.35 &&
        interaction &&
        interaction.pointerActive &&
        ptrSpeed > pollenThreshSpeed &&
        carnEmitCooldown[bIdx] <= 0
      ) {
        const dScreen = Math.hypot(interaction.pointerX - projOut[0], interaction.pointerY - projOut[1]);
        if (dScreen < bloomBrushR * 1.05) {
          const emitCount = 2 + Math.floor(clamp((ptrSpeed - pollenThreshSpeed) / 260, 0, 1) * 3.2);
          const pOff = mixedPollenOffset !== undefined ? mixedPollenOffset : resolveTheme(spec).pollenOffset;
          eng.spawnPollenBurst(hWx, hWy, hWz, interaction.ptrVx, interaction.ptrVy, spec.scale, emitCount, pOff);
          carnEmitCooldown[bIdx] = 0.09;
        }
      }

      if (openP > 0.1) {
        for (let ti = 0; ti < 5; ti++) {
          const wAngle = ti * 1.9 + spec.windPhase;
          const ringR = spec.scale * lerp(0.72, 0.20, ti / 4) * (0.4 + 0.6 * openP);
          rotateEulerInto(
            Math.cos(wAngle) * ringR * 0.72,
            spec.scale * (0.35 + ti * 0.12),
            Math.sin(wAngle) * ringR * 0.72,
            wPitch,
            wYaw,
            wRoll,
            rotOut
          );
          eng.projectToScreenInto(calyxBaseX + rotOut[0], calyxBaseY + rotOut[1], calyxBaseZ + rotOut[2], projOut);
          const bfWhorl = eng.computeBrushForce(projOut[0], projOut[1], interaction, petalBrushR * 1.1, 11.0 * touchImpulseMul, 9.0 * touchImpulseMul, speedRef);
          const wIdx = bIdx * 5 + ti;
          for (let st = 0; st < subSteps; st++) {
            stepSpring(carnWhorlSprings, wIdx, 52, 5.4, bfWhorl[0], bfWhorl[1], bfWhorl[2], bfWhorl[3], subDt, 0.15, 0.95);
          }
        }
      }
    }

    for (let j = 0; j < cBuds.length; j++) {
      const bud = cBuds[j];
      const sIdx = cBlooms.length + j;
      const sOff = sIdx * S_STRIDE;
      const bOff = j * B_STRIDE;

      const wx = bud.headPos[0] + eng.sampleBreeze(time, bud.headPos[1], bud.windPhase);
      const wz = bud.headPos[2] + Math.cos(time * 0.78 + bud.windPhase) * 0.014;
      eng.projectToScreenInto(wx, bud.headPos[1], wz, projOut);
      const bfBud = eng.computeBrushForce(projOut[0], projOut[1], interaction, bloomBrushR * 0.95, 9.6 * touchImpulseMul, 6.2 * touchImpulseMul, speedRef);
      for (let st = 0; st < subSteps; st++) {
        stepSpring(carnStemSprings, sIdx, 38, 4.7, bfBud[0], bfBud[1], bfBud[2], bfBud[3], subDt, 0.22, 0.48);
        stepBudPivotSpring(carnBudSprings, j, 46, 5.0, clamp(bfBud[2] * 0.9, -24, 24), clamp(-bfBud[0] * 1.1, -24, 24), subDt, 0.50);
      }

      const spX = carnStemSprings[sOff], spY = carnStemSprings[sOff + 1], spZ = carnStemSprings[sOff + 2];
      const wPitch = bud.pitch + Math.sin(time * 1.1 + bud.windPhase) * 0.04 + carnBudSprings[bOff];
      const wYaw = bud.yaw + Math.cos(time * 0.9 + bud.windPhase) * 0.05;
      const wRoll = bud.roll + carnBudSprings[bOff + 1];
      carnEffPitch[sIdx] = wPitch;
      carnEffYaw[sIdx] = wYaw;
      carnEffRoll[sIdx] = wRoll;

      const topX = wx + spX, topY = bud.headPos[1] + spY * 0.85, topZ = wz + spZ;
      rotateEulerInto(0, 1, 0, wPitch, wYaw, wRoll, _cAxisTmp);
      const calyxBaseX = topX - _cAxisTmp[0] * (bud.scale * 0.28);
      const calyxBaseY = topY - _cAxisTmp[1] * (bud.scale * 0.28);
      const calyxBaseZ = topZ - _cAxisTmp[2] * (bud.scale * 0.28);

      carnStemP0[sIdx][0] = bud.p0[0];
      carnStemP0[sIdx][1] = bud.p0[1];
      carnStemP0[sIdx][2] = bud.p0[2];
      carnStemP1[sIdx][0] = bud.p0[0] + bud.c1Bias[0] + eng.sampleBreeze(time, bud.c1Bias[1], bud.windPhase) + spX * 0.42;
      carnStemP1[sIdx][1] = bud.p0[1] + bud.c1Bias[1] + spY * 0.35;
      carnStemP1[sIdx][2] = bud.p0[2] + bud.c1Bias[2] + spZ * 0.42;
      carnStemP3[sIdx][0] = calyxBaseX;
      carnStemP3[sIdx][1] = calyxBaseY;
      carnStemP3[sIdx][2] = calyxBaseZ;
      const span = Math.hypot(calyxBaseX - bud.p0[0], calyxBaseY - bud.p0[1], calyxBaseZ - bud.p0[2]);
      carnStemP2[sIdx][0] = calyxBaseX - _cAxisTmp[0] * (span * 0.28);
      carnStemP2[sIdx][1] = calyxBaseY - _cAxisTmp[1] * (span * 0.28);
      carnStemP2[sIdx][2] = calyxBaseZ - _cAxisTmp[2] * (span * 0.28);

      const gT = easeOutCubic(clamp((time - bud.growDelay) / bud.growDuration, 0, 1));
      carnStemGrow[sIdx] = gT;
      evalCubicInto(carnStemP0[sIdx], carnStemP1[sIdx], carnStemP2[sIdx], carnStemP3[sIdx], gT, carnCalyxSocket[sIdx]);
    }

    for (let i = 0; i < cLeaves.length; i++) {
      const leaf = cLeaves[i];
      const si = leaf.stemIndex;
      if (carnStemGrow[si] < leaf.t + 0.05) continue;
      evalCubicInto(carnStemP0[si], carnStemP1[si], carnStemP2[si], carnStemP3[si], leaf.t, bezOut);
      const lx = bezOut[0] + leaf.side * leaf.len * 0.62 * Math.cos(leaf.yaw);
      const ly = bezOut[1] + leaf.len * 0.14;
      eng.projectToScreenInto(lx, ly, bezOut[2], projOut);
      const bf = eng.computeBrushForce(projOut[0], projOut[1], interaction, petalBrushR, 9.5 * touchImpulseMul, 8.2 * touchImpulseMul, speedRef);
      for (let st = 0; st < subSteps; st++) {
        stepSpring(carnLeafSprings, i, 48, 5.4, bf[0], bf[1], bf[2], bf[3], subDt, 0.18, 0.88);
      }
    }
  }

  function render(time) {
    const layout = eng.getLayout();

    for (let i = 0; i < cBlooms.length; i++) {
      const bTheme = resolveTheme(cBlooms[i]);
      const useGlaucous = cBlooms[i].glaucousStem !== undefined ? cBlooms[i].glaucousStem : bTheme.glaucousStem;
      eng.drawTube(
        carnStemP0[i],
        carnStemP1[i],
        carnStemP2[i],
        carnStemP3[i],
        carnStemGrow[i],
        0.0102,
        0.0080,
        14,
        false,
        stemFadeBase,
        useGlaucous,
        cBlooms[i].nodeTs
      );
    }
    for (let j = 0; j < cBuds.length; j++) {
      const sIdx = cBlooms.length + j;
      const budTheme = resolveTheme(cBuds[j]);
      const useGlaucous = cBuds[j].glaucousStem !== undefined ? cBuds[j].glaucousStem : budTheme.glaucousStem;
      eng.drawTube(
        carnStemP0[sIdx],
        carnStemP1[sIdx],
        carnStemP2[sIdx],
        carnStemP3[sIdx],
        carnStemGrow[sIdx],
        0.0092,
        0.0074,
        14,
        false,
        stemFadeBase,
        useGlaucous,
        cBuds[j].nodeTs
      );
    }

    for (let i = 0; i < cLeaves.length; i++) {
      const leaf = cLeaves[i];
      const si = leaf.stemIndex;
      if (carnStemGrow[si] < leaf.t + 0.05) continue;
      const leafGrow = easeOutCubic(clamp((time - leaf.delay) / 1.25, 0, 1));
      evalCubicInto(carnStemP0[si], carnStemP1[si], carnStemP2[si], carnStemP3[si], leaf.t, anchorPosTmp);
      eng.drawLeaf(i, anchorPosTmp[0], anchorPosTmp[1], anchorPosTmp[2], leaf, leafGrow, time, carnLeafSprings);
    }

    for (let j = 0; j < cBuds.length; j++) {
      const bud = cBuds[j];
      const sIdx = cBlooms.length + j;
      if (carnStemGrow[sIdx] <= 0.12) continue;
      const stemArrived = smoothstep(0.68, 1.0, carnStemGrow[sIdx]);
      const swellGrow = easeOutCubic(clamp((time - bud.swellDelay) / bud.swellDuration, 0, 1)) * (0.28 + 0.72 * stemArrived);
      if (swellGrow <= 0.04) continue;
      const sock = carnCalyxSocket[sIdx];
      drawCarnationBud(
        sock[0],
        sock[1],
        sock[2],
        bud,
        swellGrow,
        carnEffPitch[sIdx] - bud.pitch,
        carnEffYaw[sIdx] - bud.yaw,
        carnEffRoll[sIdx] - bud.roll
      );
      eng.projectToScreenInto(sock[0], sock[1] + 0.03, sock[2], projOut);
      eng.pushAnchor({
        id: bud.id,
        kind: "bud",
        species: "carnation",
        worldPos: [sock[0], sock[1], sock[2]],
        screenX: projOut[0],
        screenY: projOut[1],
        z: projOut[2],
        scale: bud.scale * layout.scale,
        openProgress: swellGrow,
      });
    }

    for (let i = 0; i < cBlooms.length; i++) {
      const spec = cBlooms[i];
      if (carnStemGrow[i] <= 0.14) continue;
      const stemArrived = smoothstep(0.65, 1.0, carnStemGrow[i]);
      const calyxGrow = easeOutCubic(clamp((time - spec.calyxDelay) / spec.calyxDuration, 0, 1)) * (0.22 + 0.78 * stemArrived);
      const openProgress = clamp((time - spec.openDelay) / spec.openDuration, 0, 1) * stemArrived;
      if (calyxGrow <= 0.04) continue;

      const sock = carnCalyxSocket[i];
      drawCarnationBloom(
        sock[0],
        sock[1],
        sock[2],
        spec,
        calyxGrow,
        openProgress,
        carnEffPitch[i] - spec.pitch,
        carnEffYaw[i] - spec.yaw,
        i * 5,
        time
      );

      const hPos = carnHeadActual[i];
      eng.projectToScreenInto(hPos[0], hPos[1], hPos[2], projOut);
      eng.pushAnchor({
        id: spec.id,
        kind: "carnation",
        species: "carnation",
        worldPos: [hPos[0], hPos[1], hPos[2]],
        screenX: projOut[0],
        screenY: projOut[1],
        z: projOut[2],
        scale: spec.scale * layout.scale,
        openProgress,
      });
    }

    return carnStemGrow[0] || 0;
  }

  function resetPhysics() {
    carnStemSprings.fill(0);
    carnBloomSprings.fill(0);
    carnWhorlSprings.fill(0);
    carnBudSprings.fill(0);
    carnLeafSprings.fill(0);
    carnEmitCooldown.fill(0);
  }

  return {
    metadata: sceneMeta,
    layoutProfile: sceneLayoutProfile,
    hullPts: sceneHullPts,
    update,
    render,
    resetPhysics,
    getRootGrow: () => carnStemGrow[0] || 0,
  };
}
