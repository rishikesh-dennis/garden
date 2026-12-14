// Self-Contained Pastel-Pink Hybrid Tea Rose (Rosa) Botanical Module

import {
  KIND_BG,
  KIND_CALYX,
  KIND_LEAF,
  KIND_MIDRIB,
  KIND_ROSE_PETAL,
  KIND_ROSE_EDGE,
  KIND_CARN_GOLD_PETAL,
  KIND_CARN_GOLD_EDGE,
  KIND_LILAC_PETAL,
  KIND_LILAC_EDGE,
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
  evalCubicTanInto,
  createSpringArray,
  stepBudPivotSpring,
  stepSpring,
} from "../flora-engine.js";

export const METADATA = {
  id: "roses",
  label: "[ roses ]",
  subtitle: "Rosa — Pastel Pink",
  title: "Garden Gift — Pastel Pink Roses",
};

export const LAYOUT_PROFILE = {
  scaleDivW: 0.78,
  scaleDivH: 0.94,
  maxScale: 750,
};

export const ROSE_HULL_PTS = [
  [-0.38, 0.0, -0.14],
  [0.38, 0.0, -0.14],
  [-0.38, 0.96, -0.14],
  [0.38, 0.96, -0.14],
  [-0.38, 0.0, 0.34],
  [0.38, 0.0, 0.34],
  [-0.38, 0.96, 0.34],
  [0.38, 0.96, 0.34],
];

const GOLDEN_ANGLE = 2.399963229728653; // 137.507764 deg Fibonacci spiral phyllotaxis

const COL_CALYX_DEEP = [54, 102, 49];
const COL_CALYX_MID = [86, 145, 76];
const COL_CALYX_HIGH = [139, 198, 120];

const COL_ROSE_LEAF_DEEP = [18, 76, 40];
const COL_ROSE_LEAF_MID = [28, 114, 62];
const COL_ROSE_LEAF_HIGH = [82, 214, 124];

const ROSE_U = 96;
const ROSE_V = 128;

const PINK_ROSE_PALETTE = {
  stops: [
    [212, 66, 104],
    [236, 98, 138],
    [252, 146, 178],
    [255, 184, 208],
    [255, 224, 236],
  ],
  lipRgb: [255, 234, 242],
  lipMix: 0.88,
  crestRgb: [255, 247, 251],
  crestMix: 0.96,
  veinWeight: 0.28,
  grooveRgb: null,
  grooveMix: 0,
  warmCore: null,
  petalKind: KIND_ROSE_PETAL,
  edgeKind: KIND_ROSE_EDGE,
};

export function createRosePetalTextureLUT(seed, palette = PINK_ROSE_PALETTE) {
  const tex = new Uint8Array(ROSE_U * ROSE_V * 4);
  const veinFreq = 11 + (seed % 4);
  const broadFreq = 4 + (seed % 3);
  const stops = palette.stops || PINK_ROSE_PALETTE.stops;
  const lipRgb = palette.lipRgb || PINK_ROSE_PALETTE.lipRgb;
  const lipMix = palette.lipMix ?? 0.88;
  const crestRgb = palette.crestRgb || PINK_ROSE_PALETTE.crestRgb;
  const crestMix = palette.crestMix ?? 0.96;
  const veinWeight = palette.veinWeight ?? 0.28;
  const grooveRgb = palette.grooveRgb || null;
  const grooveMix = palette.grooveMix ?? 0;
  const warmCore = palette.warmCore || null;
  const baseKind = palette.petalKind ?? KIND_ROSE_PETAL;
  const edgeKind = palette.edgeKind ?? KIND_ROSE_EDGE;

  for (let iu = 0; iu < ROSE_U; iu++) {
    const u = (iu + 0.5) / ROSE_U;
    for (let iv = 0; iv < ROSE_V; iv++) {
      const v = ((iv + 0.5) / ROSE_V) * 2 - 1;
      const absV = Math.abs(v);
      const idx = (iu * ROSE_V + iv) * 4;

      // Smooth hybrid-tea broad shell tapering at claw with a gentle triangular folded crown point
      const rimWave = 0.008 * Math.cos(v * 4.0 + seed * 0.7);
      const centerCusp = 0.046 * Math.pow(Math.max(0, 1 - absV * 1.55), 1.45);
      const shoulderArc = 0.945 - 0.12 * Math.pow(absV, 1.9) + centerCusp + rimWave;
      const rimU = clamp(shoulderArc, 0.25, 0.996);

      const latMax = lerp(0.30, 1.0, smoothstep(0.0, 0.32, u));
      if (u > rimU || absV > latMax) {
        tex[idx + 3] = KIND_BG;
        continue;
      }

      const dEdge = rimU - u;

      // Delicate radiating longitudinal micro-veins fanning smoothly across the curved petal shell
      const fanV = v / Math.max(0.32 + 0.68 * u, 0.32);
      const fineVein = 0.5 + 0.5 * Math.cos(fanV * Math.PI * veinFreq + seed * 0.9);
      const broadFold = 0.5 + 0.5 * Math.cos(fanV * Math.PI * broadFreq + seed * 1.4);
      const veinDelta = (fineVein - 0.5) * 0.09 + (broadFold - 0.5) * 0.08;

      const uTone = clamp(u + veinDelta * veinWeight, 0, 1);
      let r, g, b;
      if (uTone < 0.24) {
        const t = uTone / 0.24;
        r = lerp(stops[0][0], stops[1][0], t);
        g = lerp(stops[0][1], stops[1][1], t);
        b = lerp(stops[0][2], stops[1][2], t);
      } else if (uTone < 0.56) {
        const t = (uTone - 0.24) / 0.32;
        r = lerp(stops[1][0], stops[2][0], t);
        g = lerp(stops[1][1], stops[2][1], t);
        b = lerp(stops[1][2], stops[2][2], t);
      } else if (uTone < 0.86) {
        const t = (uTone - 0.56) / 0.30;
        r = lerp(stops[2][0], stops[3][0], t);
        g = lerp(stops[2][1], stops[3][1], t);
        b = lerp(stops[2][2], stops[3][2], t);
      } else {
        const t = smoothstep(0.86, 0.99, uTone);
        r = lerp(stops[3][0], stops[4][0], t);
        g = lerp(stops[3][1], stops[4][1], t);
        b = lerp(stops[3][2], stops[4][2], t);
      }

      if (warmCore && u < warmCore.reachU) {
        const wt = (1 - smoothstep(0.04, warmCore.reachU, u)) * warmCore.strength * (0.58 + 0.42 * (1 - absV));
        r = lerp(r, warmCore.rgb[0], wt);
        g = lerp(g, warmCore.rgb[1], wt);
        b = lerp(b, warmCore.rgb[2], wt);
      }

      if (grooveRgb && grooveMix > 0 && dEdge >= 0.068 && dEdge < 0.165) {
        const gt = Math.sin(clamp((dEdge - 0.068) / 0.097, 0, 1) * Math.PI) * grooveMix;
        r = lerp(r, grooveRgb[0], gt);
        g = lerp(g, grooveRgb[1], gt);
        b = lerp(b, grooveRgb[2], gt);
      }

      // Crisp highlight tracing EVERY concentric spiral lip
      let kind = baseKind;
      if (dEdge < 0.092) {
        const lipT = smoothstep(0.092, 0.022, dEdge);
        const crestT = smoothstep(0.048, 0.0, dEdge);
        r = lerp(r, lipRgb[0], lipT * lipMix);
        g = lerp(g, lipRgb[1], lipT * lipMix);
        b = lerp(b, lipRgb[2], lipT * lipMix);
        if (crestT > 0.02) {
          r = lerp(r, crestRgb[0], crestT * crestMix);
          g = lerp(g, crestRgb[1], crestT * crestMix);
          b = lerp(b, crestRgb[2], crestT * crestMix);
          kind = edgeKind;
        }
      }

      // Imbricate left-wing tuck shadow so concentric spiral overlaps separate cleanly
      const tuckShadow = v < 0 ? 1 - 0.11 * smoothstep(-0.35, -0.98, v) : 1.0;
      const rightRimAO = v > 0.72 ? 1 - 0.07 * smoothstep(0.72, 1.0, v) : 1.0;
      const edgeMult = tuckShadow * rightRimAO;

      tex[idx] = clamp(r * edgeMult, 0, 255) | 0;
      tex[idx + 1] = clamp(g * edgeMult, 0, 255) | 0;
      tex[idx + 2] = clamp(b * edgeMult, 0, 255) | 0;
      tex[idx + 3] = kind;
    }
  }
  return tex;
}

export function buildRosePetalTextures(palette = PINK_ROSE_PALETTE) {
  return Array.from({ length: 8 }, (_, i) =>
    createRosePetalTextureLUT(131 + i * 31, palette)
  );
}

const LEAF_U = 72;
const LEAF_V = 80;

export function createRoseLeafletLUT(seed = 17) {
  const tex = new Uint8Array(LEAF_U * LEAF_V * 4);
  const teethPerSide = 9;

  for (let iu = 0; iu < LEAF_U; iu++) {
    const u = (iu + 0.5) / LEAF_U;
    // Ovate-acuminate rose leaflet silhouette (broad at u ~ 0.36, pointed drip tip)
    const baseRound = Math.pow(Math.sin(Math.pow(u, 0.66) * Math.PI * 0.96), 0.78);
    const tipPinch = 1 - 0.24 * Math.pow(u, 2.2);
    const baseWidth = clamp(baseRound * tipPinch, 0.04, 1.0);

    // Finely serrated rose teeth along margin between u = 0.12 and u = 0.94
    const serrEnv = smoothstep(0.10, 0.22, u) * smoothstep(0.98, 0.84, u);
    const tPos = ((u - 0.10) / 0.86) * teethPerSide;
    const tFrac = tPos - Math.floor(tPos);
    // Forward-pointing asymmetric botanical sawtooth
    const saw = tFrac < 0.72 ? tFrac / 0.72 : (1 - tFrac) / 0.28;
    const serratedW = baseWidth * (1 - serrEnv * 0.145 * (1 - Math.pow(saw, 0.8)));

    for (let iv = 0; iv < LEAF_V; iv++) {
      const v = ((iv + 0.5) / LEAF_V) * 2 - 1;
      const absV = Math.abs(v);
      const idx = (iu * LEAF_V + iv) * 4;

      if (absV > serratedW) {
        tex[idx + 3] = KIND_BG;
        continue;
      }

      const dEdge = serratedW - absV;
      const isMidvein = absV < 0.085 && u < 0.94;

      // Pinnate branching side veins angled forward toward marginal teeth
      const veinCoord = (u - absV * 0.42) * 8.5 + seed * 0.1;
      const pinnate = Math.pow(0.5 + 0.5 * Math.cos(veinCoord * Math.PI * 2), 3.0);
      const isSideVein = !isMidvein && pinnate > 0.78 && absV < serratedW * 0.88;

      const glossyHalf = v < 0 ? 0.16 : -0.10;
      const ribArch = 0.12 * (1 - absV / Math.max(serratedW, 0.05));
      const light = clamp(0.46 + 0.28 * (1 - u * 0.35) + glossyHalf + ribArch, 0.22, 1.0);

      let r = lerp(COL_ROSE_LEAF_DEEP[0], COL_ROSE_LEAF_MID[0], light);
      let g = lerp(COL_ROSE_LEAF_DEEP[1], COL_ROSE_LEAF_MID[1], light);
      let b = lerp(COL_ROSE_LEAF_DEEP[2], COL_ROSE_LEAF_MID[2], light);

      let kind = KIND_LEAF;
      if (isMidvein || isSideVein) {
        const vh = isMidvein ? 0.72 : 0.42;
        r = lerp(r, COL_ROSE_LEAF_HIGH[0], vh);
        g = lerp(g, COL_ROSE_LEAF_HIGH[1], vh);
        b = lerp(b, COL_ROSE_LEAF_HIGH[2], vh);
        if (isMidvein) kind = KIND_MIDRIB;
      } else if (dEdge < 0.11 * baseWidth) {
        // Subtle crisp serrated margin glint
        const gt = smoothstep(0.11 * baseWidth, 0.0, dEdge);
        r = lerp(r, COL_ROSE_LEAF_HIGH[0], gt * 0.48);
        g = lerp(g, COL_ROSE_LEAF_HIGH[1], gt * 0.48);
        b = lerp(b, COL_ROSE_LEAF_HIGH[2], gt * 0.48);
      } else if (light > 0.72) {
        const shine = (light - 0.72) * 1.4;
        r = lerp(r, COL_ROSE_LEAF_HIGH[0], shine);
        g = lerp(g, COL_ROSE_LEAF_HIGH[1], shine);
        b = lerp(b, COL_ROSE_LEAF_HIGH[2], shine);
      }

      tex[idx] = clamp(r, 0, 255) | 0;
      tex[idx + 1] = clamp(g, 0, 255) | 0;
      tex[idx + 2] = clamp(b, 0, 255) | 0;
      tex[idx + 3] = kind;
    }
  }
  return tex;
}

const ROSE_TEXTURES = buildRosePetalTextures(PINK_ROSE_PALETTE);
const LEAFLET_TEXTURE = createRoseLeafletLUT(29);

export const PINK_ROSE_THEME = {
  textures: ROSE_TEXTURES,
  petalKind: KIND_ROSE_PETAL,
  edgeKind: KIND_ROSE_EDGE,
  heartRgb: [206, 82, 114],
  coreBounceRgb: [225, 82, 122],
  coreBounceMix: 0.10,
  sssRgb: [255, 238, 246],
  sssMix: 0.16,
  cupAOLo: 0.86,
  cupAOHi: 1.04,
  litBase: 0.91,
  litKey: 0.18,
  litMin: 0.78,
  litMax: 1.14,
  calyxDeep: COL_CALYX_DEEP,
  calyxMid: COL_CALYX_MID,
  calyxHigh: COL_CALYX_HIGH,
  sepalTipRgb: [178, 134, 128],
  glaucousStem: false,
  pollenOffset: 3,
};

const GOLD_ROSE_PALETTE = {
  stops: [
    [152, 82, 12],   // warm toasted-honey spiral depth
    [206, 128, 22],  // sunlit amber inner cup
    [245, 182, 48],  // champagne marigold midtone
    [253, 218, 102], // buttercream gold petal shell
    [254, 245, 198], // luminous ivory-gold scroll
  ],
  lipRgb: [255, 250, 224],
  lipMix: 0.90,
  crestRgb: [255, 254, 244],
  crestMix: 0.96,
  veinWeight: 0.30,
  grooveRgb: [188, 114, 24],
  grooveMix: 0.16,
  warmCore: {
    rgb: [254, 243, 199],
    reachU: 0.48,
    strength: 0.25,
  },
  petalKind: KIND_CARN_GOLD_PETAL,
  edgeKind: KIND_CARN_GOLD_EDGE,
};

const LAVENDER_ROSE_PALETTE = {
  stops: [
    [104, 42, 158],  // deep plum-orchid spiral heart
    [146, 78, 206],  // muted amethyst inner shell
    [186, 134, 242], // soft lilac petal body
    [218, 188, 252], // dreamy lavender-blush cup
    [244, 234, 255], // pearl-lilac outer lip
  ],
  lipRgb: [248, 242, 255],
  lipMix: 0.88,
  crestRgb: [253, 248, 255],
  crestMix: 0.96,
  veinWeight: 0.30,
  grooveRgb: [132, 70, 188],
  grooveMix: 0.15,
  warmCore: null,
  petalKind: KIND_LILAC_PETAL,
  edgeKind: KIND_LILAC_EDGE,
};

let _goldRoseTextures = null;
let _lavenderRoseTextures = null;
export function getGoldRoseTheme() {
  if (!_goldRoseTextures) _goldRoseTextures = buildRosePetalTextures(GOLD_ROSE_PALETTE);
  return {
    textures: _goldRoseTextures,
    petalKind: KIND_CARN_GOLD_PETAL,
    edgeKind: KIND_CARN_GOLD_EDGE,
    heartRgb: [168, 92, 14],
    coreBounceRgb: [245, 178, 48],
    coreBounceMix: 0.14,
    sssRgb: [255, 246, 204],
    sssMix: 0.18,
    cupAOLo: 0.85,
    cupAOHi: 1.05,
    litBase: 0.94,
    litKey: 0.20,
    litMin: 0.78,
    litMax: 1.15,
    calyxDeep: [54, 104, 62],
    calyxMid: [86, 145, 92],
    calyxHigh: [136, 196, 136],
    sepalTipRgb: [192, 168, 118],
    glaucousStem: true,
    pollenOffset: 18,
  };
}
export function getLavenderRoseTheme() {
  if (!_lavenderRoseTextures) _lavenderRoseTextures = buildRosePetalTextures(LAVENDER_ROSE_PALETTE);
  return {
    textures: _lavenderRoseTextures,
    petalKind: KIND_LILAC_PETAL,
    edgeKind: KIND_LILAC_EDGE,
    heartRgb: [112, 48, 168],
    coreBounceRgb: [176, 114, 236],
    coreBounceMix: 0.12,
    sssRgb: [243, 232, 255],
    sssMix: 0.17,
    cupAOLo: 0.85,
    cupAOHi: 1.04,
    litBase: 0.92,
    litKey: 0.19,
    litMin: 0.78,
    litMax: 1.14,
    calyxDeep: COL_CALYX_DEEP,
    calyxMid: COL_CALYX_MID,
    calyxHigh: COL_CALYX_HIGH,
    sepalTipRgb: [178, 152, 206],
    glaucousStem: false,
    pollenOffset: 21,
  };
}

// 7 Open Pastel-Pink Hybrid Tea Roses in a balanced, sculpted domed cluster
export const ROSE_BLOOMS_SPEC = [
  {
    id: "rose-hero-front",
    p0: [-0.005, 0.0, 0.02],
    c1Bias: [-0.012, 0.24, 0.10],
    headPos: [0.008, 0.50, 0.25],
    scale: 0.160,
    pitch: 0.86,
    yaw: -0.06,
    roll: 0.05,
    growDelay: 0.0,
    growDuration: 1.85,
    calyxDelay: 1.42,
    calyxDuration: 1.28,
    openDelay: 2.02,
    openDuration: 2.48,
    windPhase: 0.35,
    seed: 11,
    thorns: [0.24, 0.50],
  },
  {
    id: "rose-upper-left",
    p0: [-0.024, 0.0, 0.01],
    c1Bias: [-0.085, 0.31, 0.05],
    headPos: [-0.180, 0.68, 0.13],
    scale: 0.146,
    pitch: 0.74,
    yaw: -0.34,
    roll: -0.14,
    growDelay: 0.08,
    growDuration: 1.85,
    calyxDelay: 1.46,
    calyxDuration: 1.25,
    openDelay: 2.08,
    openDuration: 2.45,
    windPhase: 1.05,
    seed: 23,
    thorns: [0.28, 0.56],
  },
  {
    id: "rose-upper-right",
    p0: [0.024, 0.0, 0.0],
    c1Bias: [0.082, 0.30, 0.05],
    headPos: [0.175, 0.67, 0.13],
    scale: 0.144,
    pitch: 0.70,
    yaw: 0.34,
    roll: 0.14,
    growDelay: 0.12,
    growDuration: 1.85,
    calyxDelay: 1.50,
    calyxDuration: 1.25,
    openDelay: 2.12,
    openDuration: 2.45,
    windPhase: 1.75,
    seed: 37,
    thorns: [0.26, 0.54],
  },
  {
    id: "rose-crown-peak",
    p0: [0.0, 0.0, -0.02],
    c1Bias: [-0.008, 0.40, -0.01],
    headPos: [-0.012, 0.82, 0.01],
    scale: 0.142,
    pitch: 0.66,
    yaw: 0.06,
    roll: -0.05,
    growDelay: 0.16,
    growDuration: 1.92,
    calyxDelay: 1.55,
    calyxDuration: 1.24,
    openDelay: 2.18,
    openDuration: 2.42,
    windPhase: 2.45,
    seed: 53,
    thorns: [0.34, 0.64],
  },
  {
    id: "rose-mid-left",
    p0: [-0.032, 0.0, 0.01],
    c1Bias: [-0.118, 0.21, 0.06],
    headPos: [-0.228, 0.44, 0.16],
    scale: 0.134,
    pitch: 0.64,
    yaw: -0.44,
    roll: -0.16,
    growDelay: 0.14,
    growDuration: 1.76,
    calyxDelay: 1.48,
    calyxDuration: 1.22,
    openDelay: 2.14,
    openDuration: 2.38,
    windPhase: 0.80,
    seed: 67,
    thorns: [0.30, 0.62],
  },
  {
    id: "rose-low-center-left",
    p0: [-0.014, 0.0, 0.03],
    c1Bias: [-0.048, 0.14, 0.10],
    headPos: [-0.095, 0.29, 0.23],
    scale: 0.134,
    pitch: 0.86,
    yaw: -0.14,
    roll: 0.10,
    growDelay: 0.22,
    growDuration: 1.65,
    calyxDelay: 1.50,
    calyxDuration: 1.20,
    openDelay: 2.22,
    openDuration: 2.32,
    windPhase: 2.95,
    seed: 79,
    thorns: [0.38],
  },
  {
    id: "rose-low-right",
    p0: [0.022, 0.0, 0.02],
    c1Bias: [0.092, 0.17, 0.08],
    headPos: [0.178, 0.36, 0.18],
    scale: 0.136,
    pitch: 0.72,
    yaw: 0.34,
    roll: 0.16,
    growDelay: 0.18,
    growDuration: 1.72,
    calyxDelay: 1.52,
    calyxDuration: 1.22,
    openDelay: 2.20,
    openDuration: 2.35,
    windPhase: 2.10,
    seed: 97,
    thorns: [0.32, 0.64],
  },
];

// 2 Unobstructed Half-Open Pointed Spiral Rosebuds + 1 Delicate Tight Side-Shoot Bud
export const ROSE_BUDS_SPEC = [
  {
    id: "rose-bud-upper-left",
    p0: [-0.034, 0.0, 0.0],
    c1Bias: [-0.140, 0.36, 0.03],
    headPos: [-0.226, 0.81, 0.05],
    scale: 0.126,
    pitch: 0.34,
    yaw: -0.32,
    roll: 0.16,
    growDelay: 0.28,
    growDuration: 1.85,
    swellDelay: 1.62,
    swellDuration: 1.50,
    budOpen: 0.34,
    isTightShoot: false,
    windPhase: 0.55,
    seed: 113,
    thorns: [0.32, 0.62],
  },
  {
    id: "rose-bud-upper-right",
    p0: [0.034, 0.0, -0.01],
    c1Bias: [0.148, 0.35, 0.02],
    headPos: [0.242, 0.78, 0.05],
    scale: 0.122,
    pitch: 0.30,
    yaw: 0.32,
    roll: -0.18,
    growDelay: 0.34,
    growDuration: 1.85,
    swellDelay: 1.68,
    swellDuration: 1.48,
    budOpen: 0.30,
    isTightShoot: false,
    windPhase: 1.95,
    seed: 127,
    thorns: [0.34, 0.66],
  },
  // Tall tapered green-to-blush pointed bud geometry
  {
    id: "rose-shoot-low-left",
    p0: [-0.038, 0.0, 0.02],
    c1Bias: [-0.165, 0.16, 0.05],
    headPos: [-0.295, 0.28, 0.11],
    scale: 0.095,
    pitch: 0.42,
    yaw: -0.44,
    roll: 0.24,
    growDelay: 0.42,
    growDuration: 1.68,
    swellDelay: 1.75,
    swellDuration: 1.25,
    budOpen: 0.12,
    isTightShoot: true,
    windPhase: 2.75,
    seed: 149,
    thorns: [],
  },
];

// Compound 3-to-5 leaflet glossy serrated rose leaves tilted diagonally for organic foliar angles
export const ROSE_LEAVES_SPEC = [
  { stemIndex: 0, t: 0.28, side: -1, yaw: -0.22, slopeY: 0.34, len: 0.180, leaflets: 5, droop: 0.14, delay: 0.82 },
  { stemIndex: 0, t: 0.44, side: 1, yaw: 0.24, slopeY: 0.38, len: 0.170, leaflets: 5, droop: 0.14, delay: 0.96 },
  { stemIndex: 1, t: 0.34, side: -1, yaw: -0.18, slopeY: 0.42, len: 0.175, leaflets: 5, droop: 0.15, delay: 0.90 },
  { stemIndex: 2, t: 0.36, side: 1, yaw: 0.20, slopeY: 0.40, len: 0.175, leaflets: 5, droop: 0.15, delay: 0.94 },
  { stemIndex: 4, t: 0.42, side: -1, yaw: -0.24, slopeY: 0.28, len: 0.165, leaflets: 3, droop: 0.16, delay: 1.02 },
  { stemIndex: 5, t: 0.34, side: -1, yaw: -0.16, slopeY: 0.24, len: 0.160, leaflets: 3, droop: 0.15, delay: 1.06 },
  { stemIndex: 6, t: 0.40, side: 1, yaw: 0.22, slopeY: 0.28, len: 0.170, leaflets: 3, droop: 0.15, delay: 1.00 },
  { stemIndex: 6, t: 0.64, side: 1, yaw: 0.28, slopeY: 0.32, len: 0.150, leaflets: 3, droop: 0.14, delay: 1.22 },
  { stemIndex: 7, t: 0.46, side: -1, yaw: -0.28, slopeY: 0.46, len: 0.145, leaflets: 3, droop: 0.13, delay: 1.16 },
  { stemIndex: 8, t: 0.48, side: 1, yaw: 0.26, slopeY: 0.44, len: 0.145, leaflets: 3, droop: 0.13, delay: 1.20 },
  { stemIndex: 9, t: 0.44, side: -1, yaw: -0.18, slopeY: 0.36, len: 0.115, leaflets: 3, droop: 0.11, delay: 1.28 },
];

export function createRoseStamp(eng) {
  const {
    cam, rotOut, projOut, nTmp, shadeOut,
    meshWX, meshWY, meshWZ, meshPX, meshPY, meshPZ, meshNX, meshNY, meshNZ, meshU, meshV,
  } = eng;

  let _activeTheme = PINK_ROSE_THEME;
  let _rxA = 0, _rxB = 0, _rxC = 0, _rxIsSep = false;
  function shadeRoseCalyxHoisted(w0, w1, w2) {
    const a = _rxA, b = _rxB, c = _rxC;
    const u = w0 * meshU[a] + w1 * meshU[b] + w2 * meshU[c];
    const v = w0 * meshV[a] + w1 * meshV[b] + w2 * meshV[c];
    const nx = w0 * meshNX[a] + w1 * meshNX[b] + w2 * meshNX[c];
    const ny = w0 * meshNY[a] + w1 * meshNY[b] + w2 * meshNY[c];
    const nz = w0 * meshNZ[a] + w1 * meshNZ[b] + w2 * meshNZ[c];

    const vnx = nx * cam.cosYaw + (ny * cam.sinPitch + nz * cam.cosPitch) * cam.sinYaw;
    const vny = ny * cam.cosPitch - nz * cam.sinPitch;
    const vnz = -nx * cam.sinYaw + (ny * cam.sinPitch + nz * cam.cosPitch) * cam.cosYaw;

    const diff = clamp((vnx * KEY_DIR[0] + vny * KEY_DIR[1] + vnz * KEY_DIR[2] + 0.56) / 1.56, 0.28, 1.0);
    const midEdge = _rxIsSep ? (1 - Math.abs(v)) * 0.16 : 0;
    const tipWarm = _rxIsSep ? smoothstep(0.68, 1.0, u) * 0.20 : 0;
    const light = clamp(diff * 0.80 + midEdge + tipWarm, 0.24, 1.0);

    const cDeep = _activeTheme.calyxDeep;
    const cMid = _activeTheme.calyxMid;
    const cHigh = _activeTheme.calyxHigh;
    let r = lerp(cDeep[0], cMid[0], light);
    let g = lerp(cDeep[1], cMid[1], light);
    let bCol = lerp(cDeep[2], cMid[2], light);
    if (light > 0.58) {
      const hi = clamp((light - 0.58) * 1.9, 0, 0.92);
      r = lerp(r, cHigh[0], hi);
      g = lerp(g, cHigh[1], hi);
      bCol = lerp(bCol, cHigh[2], hi);
    }
    if (_rxIsSep && u > 0.72) {
      const tipRgb = _activeTheme.sepalTipRgb;
      const st = smoothstep(0.72, 1.0, u) * 0.26;
      r = lerp(r, tipRgb[0], st);
      g = lerp(g, tipRgb[1], st);
      bCol = lerp(bCol, tipRgb[2], st);
    }
    shadeOut[0] = clamp(r, 0, 255);
    shadeOut[1] = clamp(g, 0, 255);
    shadeOut[2] = clamp(bCol, 0, 255);
    shadeOut[3] = 255;
    shadeOut[4] = _rxIsSep ? KIND_LEAF : KIND_CALYX;
    shadeOut[5] = _rxIsSep ? Math.atan2(-vny, vnx) : 0;
    return true;
  }

  function shadeRoseHeartHoisted() {
    const hr = _activeTheme.heartRgb;
    shadeOut[0] = hr[0];
    shadeOut[1] = hr[1];
    shadeOut[2] = hr[2];
    shadeOut[3] = 255;
    shadeOut[4] = _activeTheme.petalKind;
    shadeOut[5] = 0;
    return true;
  }

  let _rpA = 0, _rpB = 0, _rpC = 0, _rpTierFrac = 0, _rpDirAngle = 0, _rpTex = null;
  function shadeRosePetalHoisted(w0, w1, w2) {
    const a = _rpA, b = _rpB, c = _rpC;
    const u = w0 * meshU[a] + w1 * meshU[b] + w2 * meshU[c];
    const v = w0 * meshV[a] + w1 * meshV[b] + w2 * meshV[c];
    const iu = clamp((u * ROSE_U) | 0, 0, ROSE_U - 1);
    const iv = clamp((((v + 1) * 0.5) * ROSE_V) | 0, 0, ROSE_V - 1);
    const tp = (iu * ROSE_V + iv) * 4;
    const kind = _rpTex[tp + 3];
    if (kind === KIND_BG) {
      return false;
    }

    const nnx = w0 * meshNX[a] + w1 * meshNX[b] + w2 * meshNX[c];
    const nny = w0 * meshNY[a] + w1 * meshNY[b] + w2 * meshNY[c];
    const nnz = w0 * meshNZ[a] + w1 * meshNZ[b] + w2 * meshNZ[c];
    const vnx = nnx * cam.cosYaw + (nny * cam.sinPitch + nnz * cam.cosPitch) * cam.sinYaw;
    const vny = nny * cam.cosPitch - nnz * cam.sinPitch;
    const vnz = -nnx * cam.sinYaw + (nny * cam.sinPitch + nnz * cam.cosPitch) * cam.cosYaw;

    let r = _rpTex[tp];
    let g = _rpTex[tp + 1];
    let bCol = _rpTex[tp + 2];

    const keyDot = Math.abs(vnx * KEY_DIR[0] + vny * KEY_DIR[1] + vnz * KEY_DIR[2]);
    const absNZ = vnz < 0 ? -vnz : vnz;
    const invNZ = 1 - absNZ;
    const rimGraze = invNZ * invNZ;
    const backRaw = -(vnx * RIM_DIR[0] + vny * RIM_DIR[1] + vnz * RIM_DIR[2]) * 0.5 + 0.5;
    const backAlign = backRaw < 0 ? 0 : backRaw > 1 ? 1 : backRaw;
    const isEdgeKind = kind === _activeTheme.edgeKind;
    const sss = (isEdgeKind ? 0.55 : rimGraze * 0.58) * (0.45 + 0.55 * backAlign);

    const cupDepthAO = lerp(_activeTheme.cupAOLo, _activeTheme.cupAOHi, clamp(u * 1.12 + _rpTierFrac * 0.24, 0, 1));
    const lit = clamp((_activeTheme.litBase + _activeTheme.litKey * keyDot) * cupDepthAO, _activeTheme.litMin, _activeTheme.litMax);

    const deepCore = (1 - _rpTierFrac) * clamp(1 - u * 1.6, 0, 1) * _activeTheme.coreBounceMix;
    const cb = _activeTheme.coreBounceRgb;
    const sssRgb = _activeTheme.sssRgb;
    const sssMix = _activeTheme.sssMix;
    r = r * lit + cb[0] * deepCore + sssRgb[0] * sss * sssMix;
    g = g * lit + cb[1] * deepCore + sssRgb[1] * sss * (sssMix * 0.82);
    bCol = bCol * lit + cb[2] * deepCore + sssRgb[2] * sss * sssMix;

    shadeOut[0] = clamp(r, 0, 255);
    shadeOut[1] = clamp(g, 0, 255);
    shadeOut[2] = clamp(bCol, 0, 255);
    shadeOut[3] = 255;
    shadeOut[4] = kind;
    shadeOut[5] = _rpDirAngle;
    return true;
  }

  function drawCalyxAndSepals(wx0, wy0, wz0, scale, p, y, rRoll, calyxGrow, bloomOpen, isTightShoot, lod = "hero") {
    if (calyxGrow <= 0.04) return;
    const isMid = lod === "mid";
    const hipH = scale * (isTightShoot ? 0.36 : 0.31) * (0.38 + 0.62 * calyxGrow);
    const maxHipR = scale * (isTightShoot ? 0.14 : 0.158) * (0.36 + 0.64 * calyxGrow);
    const socketR = 0.0088 * clamp(calyxGrow * 2.2, 0.45, 1.0);
    const uSegs = isMid ? 2 : 5;
    const tSegs = isMid ? 6 : 10;
    const stride = tSegs + 1;

    _rxIsSep = false;
    for (let iu = 0; iu <= uSegs; iu++) {
      const u = iu / uSegs;
      const hipCurve = Math.sin(Math.pow(u, 0.64) * Math.PI * 0.88);
      const neckPinch = smoothstep(0.75, 1.0, u) * 0.14;
      const collarW = smoothstep(0.22, 0.0, u);
      const rad = Math.max(maxHipR * (0.34 + 0.70 * hipCurve - neckPinch), socketR * collarW);

      for (let it = 0; it <= tSegs; it++) {
        const theta = (it / tSegs) * Math.PI * 2;
        const idx = iu * stride + it;
        rotateEulerInto(Math.cos(theta) * rad, u * hipH, Math.sin(theta) * rad, p, y, rRoll, rotOut);
        eng.projectToBufferInto(wx0 + rotOut[0], wy0 + rotOut[1], wz0 + rotOut[2], nTmp);
        meshPX[idx] = nTmp[0];
        meshPY[idx] = nTmp[1];
        meshPZ[idx] = nTmp[2];

        rotateEulerInto(Math.cos(theta), 0.18 * (u - 0.45), Math.sin(theta), p, y, rRoll, rotOut);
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
        _rxA = iA; _rxB = iB; _rxC = iD;
        eng.rasterizeTri(meshPX[iA], meshPY[iA], meshPZ[iA], meshPX[iB], meshPY[iB], meshPZ[iB], meshPX[iD], meshPY[iD], meshPZ[iD], shadeRoseCalyxHoisted);
        _rxA = iA; _rxB = iD; _rxC = iC;
        eng.rasterizeTri(meshPX[iA], meshPY[iA], meshPZ[iA], meshPX[iD], meshPY[iD], meshPZ[iD], meshPX[iC], meshPY[iC], meshPZ[iC], shadeRoseCalyxHoisted);
      }
    }

    const sepOpen = smoothstep(0.08, 0.92, bloomOpen);
    const sepLen = scale * (isTightShoot ? 0.56 : 0.42) * clamp(calyxGrow * 1.1, 0.3, 1.0);
    const sepBaseW = scale * 0.090;
    const sUSegs = isMid ? 2 : 4;
    const sepCount = isMid ? 0 : 5;
    _rxIsSep = true;

    for (let isep = 0; isep < sepCount; isep++) {
      const ang = (isep / sepCount) * Math.PI * 2 + 0.34;
      const cosA = Math.cos(ang), sinA = Math.sin(ang);
      const perpX = -sinA, perpZ = cosA;

      for (let iu = 0; iu <= sUSegs; iu++) {
        const u = iu / sUSegs;
        const sAng = isTightShoot
          ? lerp(0.04, 0.18, u)
          : lerp(-0.14 + u * 0.40, 1.38 + u * 0.96, sepOpen);

        const radOut = maxHipR * 0.86 + u * sepLen * Math.sin(sAng);
        const yOff = hipH * 0.92 + u * sepLen * Math.cos(sAng);
        const halfW = sepBaseW * (1 - 0.88 * Math.pow(u, 0.85));

        for (let iv = 0; iv <= 2; iv++) {
          const v = iv - 1;
          const idx = iu * 3 + iv;
          const lx = cosA * radOut + perpX * v * halfW;
          const lz = sinA * radOut + perpZ * v * halfW;
          const ly = yOff - Math.abs(v) * halfW * 0.18;

          rotateEulerInto(lx, ly, lz, p, y, rRoll, rotOut);
          eng.projectToBufferInto(wx0 + rotOut[0], wy0 + rotOut[1], wz0 + rotOut[2], nTmp);
          meshPX[idx] = nTmp[0];
          meshPY[idx] = nTmp[1];
          meshPZ[idx] = nTmp[2];

          rotateEulerInto(cosA * Math.cos(sAng), -Math.sin(sAng) * 0.8, sinA * Math.cos(sAng), p, y, rRoll, rotOut);
          normalizeVec(rotOut[0], rotOut[1], rotOut[2], rotOut);
          meshNX[idx] = rotOut[0];
          meshNY[idx] = rotOut[1];
          meshNZ[idx] = rotOut[2];
          meshU[idx] = u;
          meshV[idx] = v;
        }
      }

      for (let iu = 0; iu < sUSegs; iu++) {
        for (let iv = 0; iv < 2; iv++) {
          const iA = iu * 3 + iv;
          const iB = iA + 1;
          const iC = (iu + 1) * 3 + iv;
          const iD = iC + 1;
          _rxA = iA; _rxB = iB; _rxC = iD;
          eng.rasterizeTri(meshPX[iA], meshPY[iA], meshPZ[iA], meshPX[iB], meshPY[iB], meshPZ[iB], meshPX[iD], meshPY[iD], meshPZ[iD], shadeRoseCalyxHoisted);
          _rxA = iA; _rxB = iD; _rxC = iC;
          eng.rasterizeTri(meshPX[iA], meshPY[iA], meshPZ[iA], meshPX[iD], meshPY[iD], meshPZ[iD], meshPX[iC], meshPY[iC], meshPZ[iC], shadeRoseCalyxHoisted);
        }
      }
    }
  }

  function drawPetalMesh(wx0, wy0, wz0, p, y, rRoll, scale, spec, tierFrac, outerFrac, phi0, twistBias, flutter, r0, y0, rBelly, yBelly, rRim, yRim, arcHalf, rollOutAmt, rollDropAmt, cuspLift, wSpX, wSpY, wSpZ, uSegs, vSegs, texLut) {
    const stride = vSegs + 1;
    const { cellW, cellH } = eng.getCellPitch();

    for (let iu = 0; iu <= uSegs; iu++) {
      const u = iu / uSegs;
      const mt = 1 - u;
      const u2 = u * u;
      const b0 = mt * mt;
      const b1 = 2 * mt * u;
      const b2 = u2;

      const radSpine = b0 * r0 + b1 * rBelly + b2 * rRim;
      const ySpine = b0 * y0 + b1 * yBelly + b2 * yRim;

      const uFan = smoothstep(0.0, 0.42, u);
      const arcHalfU = arcHalf * (0.28 + 0.72 * uFan);
      const curlU = smoothstep(0.60, 1.0, u);
      const imbricateScale = 0.046 * scale * (0.32 + 0.68 * outerFrac) * uFan;

      for (let iv = 0; iv <= vSegs; iv++) {
        const v = (iv / vSegs) * 2 - 1;
        const absV = v < 0 ? -v : v;
        const v2 = v * v;
        const phi = phi0 + v * arcHalfU + twistBias * u * 0.35;

        const centerPoint = Math.pow(Math.max(0, 1 - absV * 1.35), 1.45);
        const wingRoll = Math.pow(absV, 1.65);
        const wingReflexR = rollOutAmt * (wingRoll * 0.55 + centerPoint * 0.85) * curlU * scale;
        const wingReflexY = (-rollDropAmt * wingRoll * 0.78 + cuspLift * centerPoint * 0.75) * curlU * scale;
        const cupBellyInward = -(1 - v2) * 0.020 * scale * Math.sin(u * Math.PI) * (1 - curlU * 0.7);
        const imbricateR = v * imbricateScale;

        const rad = Math.max(0.02 * scale, radSpine + wingReflexR + imbricateR + cupBellyInward + flutter * u2);
        const localY = ySpine + wingReflexY + flutter * 0.45 * u2;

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
    _rpDirAngle = Math.atan2((meshPY[tipMidIdx] - meshPY[baseMidIdx]) * cellH, (meshPX[tipMidIdx] - meshPX[baseMidIdx]) * cellW);
    _rpTierFrac = tierFrac;
    _rpTex = texLut;

    for (let iu = 0; iu < uSegs; iu++) {
      for (let iv = 0; iv < vSegs; iv++) {
        const iA = iu * stride + iv;
        const iB = iA + 1;
        const iC = (iu + 1) * stride + iv;
        const iD = iC + 1;

        _rpA = iA; _rpB = iB; _rpC = iD;
        eng.rasterizeTri(meshPX[iA], meshPY[iA], meshPZ[iA], meshPX[iB], meshPY[iB], meshPZ[iB], meshPX[iD], meshPY[iD], meshPZ[iD], shadeRosePetalHoisted);
        _rpA = iA; _rpB = iD; _rpC = iC;
        eng.rasterizeTri(meshPX[iA], meshPY[iA], meshPZ[iA], meshPX[iD], meshPY[iD], meshPZ[iD], meshPX[iC], meshPY[iC], meshPZ[iC], shadeRosePetalHoisted);
      }
    }
  }

  function drawBloom(wx0, wy0, wz0, spec, calyxGrow, openProgress, windPitch, windYaw, whorlSprings, whorlBaseIdx, time, theme = PINK_ROSE_THEME, lod = "hero") {
    _activeTheme = theme;
    const texPool = theme.textures;
    const scale = spec.scale;
    const p = spec.pitch + windPitch;
    const y = spec.yaw + windYaw;
    const rRoll = spec.roll;
    const isMid = lod === "mid";

    drawCalyxAndSepals(wx0, wy0, wz0, scale, p, y, rRoll, calyxGrow, openProgress, false, lod);

    const heartR = scale * 0.14;
    rotateEulerInto(0, scale * 0.72 * clamp(calyxGrow * 1.15, 0.2, 1), 0, p, y, rRoll, rotOut);
    eng.projectToBufferInto(wx0 + rotOut[0], wy0 + rotOut[1], wz0 + rotOut[2], projOut);
    const hx = projOut[0], hy = projOut[1], hz = projOut[2];
    const heartSegs = isMid ? 5 : 6;
    for (let ih = 0; ih < heartSegs; ih++) {
      const a0 = (ih / heartSegs) * Math.PI * 2;
      const a1 = ((ih + 1) / heartSegs) * Math.PI * 2;
      rotateEulerInto(Math.cos(a0) * heartR, scale * 0.34, Math.sin(a0) * heartR, p, y, rRoll, rotOut);
      eng.projectToBufferInto(wx0 + rotOut[0], wy0 + rotOut[1], wz0 + rotOut[2], nTmp);
      const ax = nTmp[0], ay = nTmp[1], az = nTmp[2];
      rotateEulerInto(Math.cos(a1) * heartR, scale * 0.34, Math.sin(a1) * heartR, p, y, rRoll, rotOut);
      eng.projectToBufferInto(wx0 + rotOut[0], wy0 + rotOut[1], wz0 + rotOut[2], nTmp);
      eng.rasterizeTri(hx, hy, hz, ax, ay, az, nTmp[0], nTmp[1], nTmp[2], shadeRoseHeartHoisted);
    }

    const totalPetals = isMid ? 9 : (scale >= 0.144 ? 24 : 20);
    const budHeightEnv = clamp(calyxGrow * 1.15, 0.25, 1.0);

    for (let pi = 0; pi < totalPetals; pi++) {
      const outerFrac = pi / (totalPetals - 1);
      const petalDelay = (1 - outerFrac) * 0.42;
      const petalSpan = 0.58;
      const rawOpen = clamp((openProgress - petalDelay) / petalSpan, 0, 1);
      const petalOpen = rawOpen * rawOpen * (3 - 2 * rawOpen) * 0.40 + easeOutCubic(rawOpen) * 0.60;

      const wi = outerFrac >= 0.72 ? 0 : outerFrac >= 0.45 ? 1 : outerFrac >= 0.20 ? 2 : 3;
      let wSpX = 0, wSpY = 0, wSpZ = 0, wBend = 0;
      if (whorlSprings) {
        const wOff = (whorlBaseIdx + wi) * S_STRIDE;
        wSpX = roseWhorlSpringsLikeGet(whorlSprings, wOff);
        wSpY = roseWhorlSpringsLikeGet(whorlSprings, wOff + 1);
        wSpZ = roseWhorlSpringsLikeGet(whorlSprings, wOff + 2);
        wBend = roseWhorlSpringsLikeGet(whorlSprings, wOff + 6);
      }

      const jitPhi = (hash2D(pi, spec.seed, 19) - 0.5) * 0.14;
      const jitScale = 1 + (hash2D(spec.seed, pi, 37) - 0.5) * 0.08;
      const phi0 = pi * GOLDEN_ANGLE + spec.seed * 0.71 + jitPhi + wBend * 0.20;
      const flutter = Math.sin(time * 2.0 + spec.windPhase + pi * 1.35) * 0.022 * scale * petalOpen;

      const budR0 = scale * (0.032 + outerFrac * 0.095);
      const budY0 = scale * (0.31 + (1 - outerFrac) * 0.08);
      const budRBelly = scale * (0.075 + outerFrac * 0.21);
      const budYBelly = scale * lerp(0.84, 0.62, outerFrac) * budHeightEnv;
      const budRRim = scale * (0.034 + outerFrac * 0.105);
      const budYRim = scale * lerp(1.06, 0.88, outerFrac) * budHeightEnv;

      const openRBelly = scale * (0.065 + 0.54 * Math.pow(outerFrac, 0.78)) * jitScale;
      const openYBelly = scale * lerp(0.88, 0.56, Math.pow(outerFrac, 0.88));
      let openRRim, openYRim;
      if (outerFrac < 0.28) {
        const eyeT = outerFrac / 0.28;
        openRRim = scale * lerp(0.032, 0.20, eyeT) * jitScale;
        openYRim = scale * lerp(1.06, 1.12, eyeT);
      } else if (outerFrac < 0.70) {
        const midT = (outerFrac - 0.28) / 0.42;
        openRRim = scale * lerp(0.21, 0.58, midT) * jitScale;
        openYRim = scale * lerp(1.12, 0.86, midT);
      } else {
        const guardT = (outerFrac - 0.70) / 0.30;
        openRRim = scale * lerp(0.59, 0.80, guardT) * jitScale;
        openYRim = scale * lerp(0.84, 0.46, guardT);
      }

      const r0 = budR0;
      const y0 = budY0;
      const rBelly = lerp(budRBelly, openRBelly, petalOpen);
      const yBelly = lerp(budYBelly, openYBelly, petalOpen);
      const rRim = lerp(budRRim, openRRim, petalOpen);
      const yRim = lerp(budYRim, openYRim, petalOpen);

      const baseArc = outerFrac < 0.28 ? 1.10 : outerFrac < 0.70 ? 1.00 : 0.90;
      const arcHalf = lerp(0.72, isMid ? baseArc * 1.38 : baseArc, petalOpen);
      const twistBias = outerFrac < 0.28 ? 0.68 : 0.24;

      const reflexGate = smoothstep(0.26, 0.95, petalOpen);
      const rollOutAmt = reflexGate * (outerFrac < 0.26 ? 0.018 : lerp(0.068, 0.135, outerFrac));
      const rollDropAmt = reflexGate * (outerFrac < 0.26 ? 0.010 : lerp(0.048, 0.115, outerFrac));
      const cuspLift = reflexGate * (outerFrac > 0.28 ? lerp(0.024, 0.044, outerFrac) : 0.010);

      const uSegs = isMid ? 2 : (outerFrac >= 0.52 && scale >= 0.142 ? 5 : 4);
      const vSegs = isMid ? 3 : (outerFrac >= 0.52 && scale >= 0.142 ? 6 : 5);
      const texLut = texPool[(spec.seed + pi) % texPool.length];

      drawPetalMesh(
        wx0, wy0, wz0, p, y, rRoll, scale, spec, outerFrac, outerFrac,
        phi0, twistBias, flutter, r0, y0, rBelly, yBelly, rRim, yRim,
        arcHalf, rollOutAmt, rollDropAmt, cuspLift, wSpX, wSpY, wSpZ,
        uSegs, vSegs, texLut
      );
    }
  }

  function drawBud(wx0, wy0, wz0, bud, swellGrow, windPitch, windYaw, rollOffset, theme = PINK_ROSE_THEME) {
    if (swellGrow <= 0.04) return;
    _activeTheme = theme;
    const texPool = theme.textures;
    const scale = bud.scale;
    const p = bud.pitch + windPitch;
    const y = bud.yaw + windYaw;
    const rRoll = bud.roll + rollOffset;
    const openFrac = bud.budOpen * smoothstep(0.32, 0.96, swellGrow);

    drawCalyxAndSepals(wx0, wy0, wz0, scale, p, y, rRoll, swellGrow, openFrac * 0.85, bud.isTightShoot, "hero");

    const conePetals = bud.isTightShoot ? 4 : 7;
    const hGrow = smoothstep(0.16, 0.95, swellGrow);
    if (hGrow <= 0.05) return;

    for (let pi = 0; pi < conePetals; pi++) {
      const f = pi / Math.max(conePetals - 1, 1);
      const phi0 = pi * GOLDEN_ANGLE + bud.seed * 0.6;
      const r0 = scale * (0.040 + f * 0.068);
      const y0 = scale * 0.30;
      const rBelly = scale * (bud.isTightShoot ? 0.105 : lerp(0.10, 0.24, f)) * (0.65 + 0.35 * hGrow);
      const yBelly = scale * (bud.isTightShoot ? 0.68 : lerp(0.82, 0.68, f)) * hGrow;
      const rRim = scale * (bud.isTightShoot ? 0.028 : lerp(0.036, 0.18 + openFrac * 0.28, f)) * (0.65 + 0.35 * hGrow);
      const yRim = scale * (bud.isTightShoot ? 0.98 : lerp(1.18, 0.96, f)) * hGrow;
      const texLut = texPool[(bud.seed + pi) % texPool.length];

      drawPetalMesh(
        wx0, wy0, wz0, p, y, rRoll, scale, bud, f * 0.42, f * 0.55,
        phi0, 0.45, 0, r0, y0, rBelly, yBelly, rRim, yRim,
        0.84, openFrac * f * 0.09, openFrac * f * 0.04, openFrac * 0.035,
        0, 0, 0, 3, 4, texLut
      );
    }
  }

  return { drawBloom, drawBud };
}

function roseWhorlSpringsLikeGet(arr, idx) {
  return arr[idx];
}

export function createScene(eng, options = null) {
  const opts = options || {};
  const sceneMeta = opts.metadata || METADATA;
  const sceneLayoutProfile = opts.layoutProfile || LAYOUT_PROFILE;
  const sceneHullPts = opts.hullPts || ROSE_HULL_PTS;
  const defaultTheme = opts.theme || PINK_ROSE_THEME;
  const themesByKey = opts.themesByKey || null;
  const rBlooms = opts.bloomSpecs || ROSE_BLOOMS_SPEC;
  const rBuds = opts.budSpecs !== undefined ? opts.budSpecs : ROSE_BUDS_SPEC;
  const rLeaves = opts.leafSpecs || ROSE_LEAVES_SPEC;
  const mixedPollenOffset = opts.mixedPollenOffset;
  const totalStems = rBlooms.length + rBuds.length;

  function resolveTheme(spec) {
    if (themesByKey && spec && spec.colorKey && themesByKey[spec.colorKey]) {
      return themesByKey[spec.colorKey];
    }
    return defaultTheme;
  }

  const roseStamp = createRoseStamp(eng);
  const {
    cam,
    rotOut,
    projOut,
    bezOut,
    tanOut,
    nTmp,
    anchorPosTmp,
    shadeOut,
    meshWX,
    meshWY,
    meshWZ,
    meshPX,
    meshPY,
    meshPZ,
    meshNX,
    meshNY,
    meshNZ,
    meshU,
    meshV,
  } = eng;

  const roseStemSprings = createSpringArray(totalStems);
  const roseBloomSprings = createSpringArray(rBlooms.length);
  const roseWhorlSprings = createSpringArray(rBlooms.length * 4);
  const roseBudSprings = new Float32Array(rBuds.length * B_STRIDE);
  const roseLeafSprings = createSpringArray(rLeaves.length);
  const roseEmitCooldown = new Float32Array(rBlooms.length);

  const roseStemP0 = Array.from({ length: totalStems }, () => new Float32Array(3));
  const roseStemP1 = Array.from({ length: totalStems }, () => new Float32Array(3));
  const roseStemP2 = Array.from({ length: totalStems }, () => new Float32Array(3));
  const roseStemP3 = Array.from({ length: totalStems }, () => new Float32Array(3));
  const roseStemGrow = new Float32Array(totalStems);
  const roseCalyxSocket = Array.from({ length: totalStems }, () => new Float32Array(3));
  const roseHeadActual = Array.from({ length: totalStems }, () => new Float32Array(3));
  const roseEffPitch = new Float32Array(totalStems);
  const roseEffYaw = new Float32Array(totalStems);
  const roseEffRoll = new Float32Array(totalStems);
  const _rAxisTmp = new Float32Array(3);
  const _thornTip = new Float32Array(3);
  const _thornBaseA = new Float32Array(3);
  const _thornBaseB = new Float32Array(3);
  const _leafW0 = new Float32Array(3);
  const _leafW1 = new Float32Array(3);

  function shadeThornHoisted() {
    shadeOut[0] = 86;
    shadeOut[1] = 122;
    shadeOut[2] = 68;
    shadeOut[3] = 255;
    shadeOut[4] = KIND_CALYX;
    shadeOut[5] = 0.35;
    return true;
  }

  let _rlA = 0, _rlB = 0, _rlC = 0, _rlDirAngle = 0;
  function shadeRoseLeafletHoisted(w0, w1, w2) {
    const a = _rlA, b = _rlB, c = _rlC;
    const u = w0 * meshU[a] + w1 * meshU[b] + w2 * meshU[c];
    const v = w0 * meshV[a] + w1 * meshV[b] + w2 * meshV[c];
    const iu = clamp((u * LEAF_U) | 0, 0, LEAF_U - 1);
    const iv = clamp((((v + 1) * 0.5) * LEAF_V) | 0, 0, LEAF_V - 1);
    const tp = (iu * LEAF_V + iv) * 4;
    const kind = LEAFLET_TEXTURE[tp + 3];
    if (kind === KIND_BG) {
      return false;
    }

    const nx = w0 * meshNX[a] + w1 * meshNX[b] + w2 * meshNX[c];
    const ny = w0 * meshNY[a] + w1 * meshNY[b] + w2 * meshNY[c];
    const nz = w0 * meshNZ[a] + w1 * meshNZ[b] + w2 * meshNZ[c];
    const vnx = nx * cam.cosYaw + (ny * cam.sinPitch + nz * cam.cosPitch) * cam.sinYaw;
    const vny = ny * cam.cosPitch - nz * cam.sinPitch;
    const vnz = -nx * cam.sinYaw + (ny * cam.sinPitch + nz * cam.cosPitch) * cam.cosYaw;

    const keyDot = Math.abs(vnx * KEY_DIR[0] + vny * KEY_DIR[1] + vnz * KEY_DIR[2]);
    const glossy = Math.pow(keyDot, 2.2) * 0.24;
    const lit = clamp(0.76 + keyDot * 0.34, 0.62, 1.15);

    shadeOut[0] = clamp(LEAFLET_TEXTURE[tp] * lit + 95 * glossy, 0, 255);
    shadeOut[1] = clamp(LEAFLET_TEXTURE[tp + 1] * lit + 220 * glossy, 0, 255);
    shadeOut[2] = clamp(LEAFLET_TEXTURE[tp + 2] * lit + 145 * glossy, 0, 255);
    shadeOut[3] = 255;
    shadeOut[4] = kind;
    shadeOut[5] = _rlDirAngle;
    return true;
  }

  function drawRoseBloom(wx0, wy0, wz0, spec, calyxGrow, openProgress, windPitch, windYaw, whorlBaseIdx, time) {
    roseStamp.drawBloom(wx0, wy0, wz0, spec, calyxGrow, openProgress, windPitch, windYaw, roseWhorlSprings, whorlBaseIdx, time, resolveTheme(spec), "hero");
  }

  function drawRoseBud(wx0, wy0, wz0, bud, swellGrow, windPitch, windYaw, rollOffset) {
    roseStamp.drawBud(wx0, wy0, wz0, bud, swellGrow, windPitch, windYaw, rollOffset, resolveTheme(bud));
  }

  function drawStemThorns(p0, p1, p2, p3, growT, thornTs, windPhase) {
    if (!thornTs || thornTs.length === 0 || growT <= 0.28) return;
    for (let it = 0; it < thornTs.length; it++) {
      const t = thornTs[it];
      if (growT < t + 0.06) continue;
      evalCubicInto(p0, p1, p2, p3, t, bezOut);
      evalCubicTanInto(p0, p1, p2, p3, t, tanOut);
      normalizeVec(tanOut[0], tanOut[1], tanOut[2], tanOut);

      // Alternating sharp hooked prickle side around the curved stem
      const dirSign = (it % 2 === 0 ? 1 : -1) * (windPhase > 1.6 ? -1 : 1);
      const sideX = dirSign * 0.85;
      const sideZ = ((it + 1) % 2 === 0 ? 0.38 : -0.38);
      const thornLen = 0.0155;
      const thornBase = 0.0072;

      _thornBaseA[0] = bezOut[0] + tanOut[0] * thornBase;
      _thornBaseA[1] = bezOut[1] + tanOut[1] * thornBase;
      _thornBaseA[2] = bezOut[2] + tanOut[2] * thornBase;

      _thornBaseB[0] = bezOut[0] - tanOut[0] * thornBase;
      _thornBaseB[1] = bezOut[1] - tanOut[1] * thornBase;
      _thornBaseB[2] = bezOut[2] - tanOut[2] * thornBase;

      // Short, sharp backward-hooked rose prickle curving gently down
      _thornTip[0] = bezOut[0] + sideX * thornLen;
      _thornTip[1] = bezOut[1] - tanOut[1] * (thornLen * 0.52);
      _thornTip[2] = bezOut[2] + sideZ * thornLen * 0.5;

      eng.projectToBufferInto(_thornBaseA[0], _thornBaseA[1], _thornBaseA[2], nTmp);
      const ax = nTmp[0], ay = nTmp[1], az = nTmp[2];
      eng.projectToBufferInto(_thornBaseB[0], _thornBaseB[1], _thornBaseB[2], nTmp);
      const bx = nTmp[0], by = nTmp[1], bz = nTmp[2];
      eng.projectToBufferInto(_thornTip[0], _thornTip[1], _thornTip[2], nTmp);
      eng.rasterizeTri(ax, ay, az, bx, by, bz, nTmp[0], nTmp[1], nTmp[2], shadeThornHoisted);
    }
  }

  function drawRoseLeaflet(wx, wy, wz, dirX, dirY, dirZ, pitchFold, sideSign, len, halfW, spX, spY, spZ, windTip) {
    const uSegs = 4;
    const vSegs = 4;
    const stride = vSegs + 1;
    const { cellW, cellH } = eng.getCellPitch();

    // Orient leaflet normal clearly toward camera upper-front (upRef = [0, 0.38, 0.92])
    // so broad serrated ovate blades never collapse edge-on!
    normalizeVec(dirX, dirY, dirZ, rotOut);
    const fx = rotOut[0], fy = rotOut[1], fz = rotOut[2];
    const vRefY = 0.38, vRefZ = 0.92;
    let rx = fy * vRefZ - fz * vRefY;
    let ry = fz * 0 - fx * vRefZ;
    let rz = fx * vRefY - fy * 0;
    const rLen = Math.hypot(rx, ry, rz);
    if (rLen < 0.08) {
      rx = 1; ry = 0; rz = 0;
    } else {
      rx /= rLen; ry /= rLen; rz /= rLen;
    }
    const ux = ry * fz - rz * fy;
    const uy = rz * fx - rx * fz;
    const uz = rx * fy - ry * fx;

    for (let iu = 0; iu <= uSegs; iu++) {
      const u = iu / uSegs;
      const u2 = u * u;
      const archLift = Math.sin(u * Math.PI * 0.75) * len * 0.14 - u2 * pitchFold * len;

      for (let iv = 0; iv <= vSegs; iv++) {
        const v = (iv / vSegs) * 2 - 1;
        const absV = v < 0 ? -v : v;
        const cupV = absV * 0.14 * halfW * u;
        const lvx = wx + fx * (u * len) + rx * (v * halfW) + ux * (archLift + cupV + windTip * u2) + spX * u2;
        const lvy = wy + fy * (u * len) + ry * (v * halfW) + uy * (archLift + cupV + windTip * u2) + spY * u2;
        const lvz = wz + fz * (u * len) + rz * (v * halfW) + uz * (archLift + cupV + windTip * u2) + spZ * u2;

        const idx = iu * stride + iv;
        meshWX[idx] = lvx;
        meshWY[idx] = lvy;
        meshWZ[idx] = lvz;
        eng.projectToBufferInto(lvx, lvy, lvz, nTmp);
        meshPX[idx] = nTmp[0];
        meshPY[idx] = nTmp[1];
        meshPZ[idx] = nTmp[2];
        meshNX[idx] = ux + rx * v * 0.25;
        meshNY[idx] = uy + sideSign * 0.15;
        meshNZ[idx] = uz + rz * v * 0.25;
        meshU[idx] = u;
        meshV[idx] = v;
      }
    }

    const c0 = 2, c1 = uSegs * stride + 2;
    _rlDirAngle = Math.atan2((meshPY[c1] - meshPY[c0]) * cellH, (meshPX[c1] - meshPX[c0]) * cellW);

    for (let iu = 0; iu < uSegs; iu++) {
      for (let iv = 0; iv < vSegs; iv++) {
        const iA = iu * stride + iv;
        const iB = iA + 1;
        const iC = (iu + 1) * stride + iv;
        const iD = iC + 1;
        _rlA = iA; _rlB = iB; _rlC = iD;
        eng.rasterizeTri(meshPX[iA], meshPY[iA], meshPZ[iA], meshPX[iB], meshPY[iB], meshPZ[iB], meshPX[iD], meshPY[iD], meshPZ[iD], shadeRoseLeafletHoisted);
        _rlA = iA; _rlB = iD; _rlC = iC;
        eng.rasterizeTri(meshPX[iA], meshPY[iA], meshPZ[iA], meshPX[iD], meshPY[iD], meshPZ[iD], meshPX[iC], meshPY[iC], meshPZ[iC], shadeRoseLeafletHoisted);
      }
    }
  }

  function drawRoseCompoundLeaf(leafIdx, ax, ay, az, spec, leafGrow, windTime) {
    if (leafGrow <= 0.05) return;
    const sOff = leafIdx * S_STRIDE;
    const spX = roseLeafSprings[sOff];
    const spY = roseLeafSprings[sOff + 1];
    const spZ = roseLeafSprings[sOff + 2];
    const windTip = Math.sin(windTime * 1.45 + spec.t * 4.2 + spec.side) * 0.014;

    const totalLen = spec.len * leafGrow;
    const cosY = Math.cos(spec.yaw);
    const sinY = Math.sin(spec.yaw);

    // Slender compound leaf petiole/rachis extending at a natural diagonal slope
    const pDx = spec.side * cosY * 0.82;
    const pDy = spec.slopeY || 0.34;
    const pDz = sinY * 0.65 + 0.18;
    normalizeVec(pDx, pDy, pDz, rotOut);
    const rx = rotOut[0], ry = rotOut[1], rz = rotOut[2];

    const rachisLen = totalLen * (spec.leaflets >= 5 ? 0.66 : 0.46);
    _leafW0[0] = ax; _leafW0[1] = ay; _leafW0[2] = az;
    _leafW1[0] = ax + rx * rachisLen + spX * 0.55;
    _leafW1[1] = ay + ry * rachisLen - totalLen * spec.droop * 0.22 + spY * 0.55;
    _leafW1[2] = az + rz * rachisLen + spZ * 0.55;

    // 1. Terminal ovate-serrated leaflet at tip of rachis
    const termLen = totalLen * 0.58;
    drawRoseLeaflet(
      _leafW1[0], _leafW1[1], _leafW1[2],
      rx, ry - 0.16 * leafGrow, rz,
      spec.droop * 0.95, spec.side, termLen, termLen * 0.42,
      spX * 0.6, spY * 0.6, spZ * 0.6, windTip
    );

    // 2. Opposite lateral pair(s) branching angled cleanly along the rachis
    const pairFrac = spec.leaflets >= 5 ? [0.64, 0.34] : [0.56];
    const sidePerpX = -rz, sidePerpZ = rx;
    for (let ip = 0; ip < pairFrac.length; ip++) {
      const f = pairFrac[ip];
      const latLen = termLen * (ip === 0 ? 0.80 : 0.64);
      const px = lerp(_leafW0[0], _leafW1[0], f);
      const py = lerp(_leafW0[1], _leafW1[1], f);
      const pz = lerp(_leafW0[2], _leafW1[2], f);

      for (let s = -1; s <= 1; s += 2) {
        const ldx = rx * 0.48 + sidePerpX * s * 0.72;
        const ldy = ry * 0.85 + s * 0.32 - 0.12;
        const ldz = rz * 0.48 + sidePerpZ * s * 0.72 + 0.18;
        drawRoseLeaflet(
          px, py, pz, ldx, ldy, ldz,
          spec.droop * 0.80, s, latLen, latLen * 0.44,
          spX * f * 0.5, spY * f * 0.5, spZ * f * 0.5, windTip * 0.7
        );
      }
    }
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

    for (let bIdx = 0; bIdx < rBlooms.length; bIdx++) {
      const spec = rBlooms[bIdx];
      const bOff = bIdx * S_STRIDE;

      if (roseEmitCooldown[bIdx] > 0) {
        roseEmitCooldown[bIdx] = Math.max(0, roseEmitCooldown[bIdx] - safeDt);
      }

      const midY = spec.c1Bias[1];
      const midX = spec.p0[0] + spec.c1Bias[0] + eng.sampleBreeze(time, midY, spec.windPhase);
      const midZ = spec.p0[2] + spec.c1Bias[2];
      eng.projectToScreenInto(midX, midY, midZ, projOut);
      const bfStem = eng.computeBrushForce(projOut[0], projOut[1], interaction, bloomBrushR * 0.85, 6.8 * touchImpulseMul, 4.6 * touchImpulseMul, speedRef);
      for (let st = 0; st < subSteps; st++) {
        stepSpring(roseStemSprings, bIdx, 36, 4.6, bfStem[0], bfStem[1], bfStem[2], bfStem[3], subDt, 0.20, 0.42);
      }

      const wx = spec.headPos[0] + eng.sampleBreeze(time, spec.headPos[1], spec.windPhase);
      const wz = spec.headPos[2] + Math.cos(time * 0.76 + spec.windPhase) * 0.015;
      eng.projectToScreenInto(wx, spec.headPos[1], wz, projOut);
      const bfHead = eng.computeBrushForce(projOut[0], projOut[1], interaction, bloomBrushR, 12.6 * touchImpulseMul, 7.6 * touchImpulseMul, speedRef);
      for (let st = 0; st < subSteps; st++) {
        stepSpring(roseBloomSprings, bIdx, 38, 4.7, bfHead[0], bfHead[1], bfHead[2], bfHead[3], subDt, 0.26, 0.82);
      }

      const stSpX = roseStemSprings[bOff], stSpY = roseStemSprings[bOff + 1], stSpZ = roseStemSprings[bOff + 2];
      const hWx = wx + roseBloomSprings[bOff];
      const hWy = spec.headPos[1] + roseBloomSprings[bOff + 1];
      const hWz = wz + roseBloomSprings[bOff + 2];
      const hBend = roseBloomSprings[bOff + 6];
      roseHeadActual[bIdx][0] = hWx;
      roseHeadActual[bIdx][1] = hWy;
      roseHeadActual[bIdx][2] = hWz;

      const wPitch = spec.pitch + Math.sin(time * 1.02 + spec.windPhase) * 0.042 - roseBloomSprings[bOff + 1] * 2.1;
      const wYaw = spec.yaw + Math.cos(time * 0.84 + spec.windPhase) * 0.052 + hBend * 0.88;
      const wRoll = spec.roll + roseBloomSprings[bOff] * 1.25;
      roseEffPitch[bIdx] = wPitch;
      roseEffYaw[bIdx] = wYaw;
      roseEffRoll[bIdx] = wRoll;

      // Welded receptacle base at -0.44 * scale along rose local +Y axis
      rotateEulerInto(0, 1, 0, wPitch, wYaw, wRoll, _rAxisTmp);
      const calyxBaseX = hWx - _rAxisTmp[0] * (spec.scale * 0.44);
      const calyxBaseY = hWy - _rAxisTmp[1] * (spec.scale * 0.44);
      const calyxBaseZ = hWz - _rAxisTmp[2] * (spec.scale * 0.44);

      roseStemP0[bIdx][0] = spec.p0[0];
      roseStemP0[bIdx][1] = spec.p0[1];
      roseStemP0[bIdx][2] = spec.p0[2];
      roseStemP1[bIdx][0] = spec.p0[0] + spec.c1Bias[0] + eng.sampleBreeze(time, spec.c1Bias[1], spec.windPhase) + stSpX * 0.45;
      roseStemP1[bIdx][1] = spec.p0[1] + spec.c1Bias[1] + stSpY * 0.35;
      roseStemP1[bIdx][2] = spec.p0[2] + spec.c1Bias[2] + stSpZ * 0.45;
      roseStemP3[bIdx][0] = calyxBaseX;
      roseStemP3[bIdx][1] = calyxBaseY;
      roseStemP3[bIdx][2] = calyxBaseZ;
      const stemSpan = Math.hypot(calyxBaseX - spec.p0[0], calyxBaseY - spec.p0[1], calyxBaseZ - spec.p0[2]);
      roseStemP2[bIdx][0] = calyxBaseX - _rAxisTmp[0] * (stemSpan * 0.28) + stSpX * 0.24;
      roseStemP2[bIdx][1] = calyxBaseY - _rAxisTmp[1] * (stemSpan * 0.28) + stSpY * 0.20;
      roseStemP2[bIdx][2] = calyxBaseZ - _rAxisTmp[2] * (stemSpan * 0.28) + stSpZ * 0.24;

      const gT = easeOutCubic(clamp((time - spec.growDelay) / spec.growDuration, 0, 1));
      roseStemGrow[bIdx] = gT;
      evalCubicInto(roseStemP0[bIdx], roseStemP1[bIdx], roseStemP2[bIdx], roseStemP3[bIdx], gT, roseCalyxSocket[bIdx]);

      const openP = clamp((time - spec.openDelay) / spec.openDuration, 0, 1);
      if (
        openP > 0.35 &&
        interaction &&
        interaction.pointerActive &&
        ptrSpeed > pollenThreshSpeed &&
        roseEmitCooldown[bIdx] <= 0
      ) {
        const dScreen = Math.hypot(interaction.pointerX - projOut[0], interaction.pointerY - projOut[1]);
        if (dScreen < bloomBrushR * 1.05) {
          const emitCount = 2 + Math.floor(clamp((ptrSpeed - pollenThreshSpeed) / 260, 0, 1) * 3.2);
          const pOff = mixedPollenOffset !== undefined ? mixedPollenOffset : resolveTheme(spec).pollenOffset;
          eng.spawnPollenBurst(hWx, hWy, hWz, interaction.ptrVx, interaction.ptrVy, spec.scale, emitCount, pOff);
          roseEmitCooldown[bIdx] = 0.09;
        }
      }

      if (openP > 0.1) {
        for (let wi = 0; wi < 4; wi++) {
          const wAngle = wi * 1.85 + spec.windPhase;
          const ringR = spec.scale * lerp(0.84, 0.18, wi / 3) * (0.4 + 0.6 * openP);
          rotateEulerInto(
            Math.cos(wAngle) * ringR * 0.72,
            spec.scale * (0.42 + wi * 0.14),
            Math.sin(wAngle) * ringR * 0.72,
            wPitch,
            wYaw,
            wRoll,
            rotOut
          );
          eng.projectToScreenInto(calyxBaseX + rotOut[0], calyxBaseY + rotOut[1], calyxBaseZ + rotOut[2], projOut);
          const bfWhorl = eng.computeBrushForce(projOut[0], projOut[1], interaction, petalBrushR * 1.1, 11.2 * touchImpulseMul, 8.8 * touchImpulseMul, speedRef);
          const wIdx = bIdx * 4 + wi;
          for (let st = 0; st < subSteps; st++) {
            stepSpring(roseWhorlSprings, wIdx, 52, 5.4, bfWhorl[0], bfWhorl[1], bfWhorl[2], bfWhorl[3], subDt, 0.15, 0.95);
          }
        }
      }
    }

    // Rigid Bud-to-Stem Welding (85% of bud force into upper stem; pivot clamped +/-0.14 rad with high damping 11.5)
    for (let j = 0; j < rBuds.length; j++) {
      const bud = rBuds[j];
      const sIdx = rBlooms.length + j;
      const sOff = sIdx * S_STRIDE;
      const bOff = j * B_STRIDE;

      const wx = bud.headPos[0] + eng.sampleBreeze(time, bud.headPos[1], bud.windPhase);
      const wz = bud.headPos[2] + Math.cos(time * 0.78 + bud.windPhase) * 0.014;
      eng.projectToScreenInto(wx, bud.headPos[1], wz, projOut);
      const bfBud = eng.computeBrushForce(projOut[0], projOut[1], interaction, bloomBrushR * 0.95, 10.2 * touchImpulseMul, 6.4 * touchImpulseMul, speedRef);

      const stemFx = bfBud[0] * 0.85;
      const stemFy = bfBud[1] * 0.85;
      const stemFz = bfBud[2] * 0.85;
      const stemFb = bfBud[3] * 0.85;

      for (let st = 0; st < subSteps; st++) {
        stepSpring(roseStemSprings, sIdx, 38, 4.7, stemFx, stemFy, stemFz, stemFb, subDt, 0.22, 0.45);
        stepBudPivotSpring(
          roseBudSprings,
          j,
          72,
          11.5,
          clamp(bfBud[2] * 0.38, -14, 14),
          clamp(-bfBud[0] * 0.44, -14, 14),
          subDt,
          0.14
        );
      }

      const spX = roseStemSprings[sOff], spY = roseStemSprings[sOff + 1], spZ = roseStemSprings[sOff + 2];
      const wPitch = bud.pitch + Math.sin(time * 1.08 + bud.windPhase) * 0.036 + roseBudSprings[bOff];
      const wYaw = bud.yaw + Math.cos(time * 0.9 + bud.windPhase) * 0.044;
      const wRoll = bud.roll + roseBudSprings[bOff + 1];
      roseEffPitch[sIdx] = wPitch;
      roseEffYaw[sIdx] = wYaw;
      roseEffRoll[sIdx] = wRoll;

      const topX = wx + spX, topY = bud.headPos[1] + spY * 0.88, topZ = wz + spZ;
      rotateEulerInto(0, 1, 0, wPitch, wYaw, wRoll, _rAxisTmp);
      const calyxBaseX = topX - _rAxisTmp[0] * (bud.scale * 0.28);
      const calyxBaseY = topY - _rAxisTmp[1] * (bud.scale * 0.28);
      const calyxBaseZ = topZ - _rAxisTmp[2] * (bud.scale * 0.28);

      roseStemP0[sIdx][0] = bud.p0[0];
      roseStemP0[sIdx][1] = bud.p0[1];
      roseStemP0[sIdx][2] = bud.p0[2];
      roseStemP1[sIdx][0] = bud.p0[0] + bud.c1Bias[0] + eng.sampleBreeze(time, bud.c1Bias[1], bud.windPhase) + spX * 0.44;
      roseStemP1[sIdx][1] = bud.p0[1] + bud.c1Bias[1] + spY * 0.36;
      roseStemP1[sIdx][2] = bud.p0[2] + bud.c1Bias[2] + spZ * 0.44;
      roseStemP3[sIdx][0] = calyxBaseX;
      roseStemP3[sIdx][1] = calyxBaseY;
      roseStemP3[sIdx][2] = calyxBaseZ;
      const span = Math.hypot(calyxBaseX - bud.p0[0], calyxBaseY - bud.p0[1], calyxBaseZ - bud.p0[2]);
      roseStemP2[sIdx][0] = calyxBaseX - _rAxisTmp[0] * (span * 0.30) + spX * 0.20;
      roseStemP2[sIdx][1] = calyxBaseY - _rAxisTmp[1] * (span * 0.30) + spY * 0.16;
      roseStemP2[sIdx][2] = calyxBaseZ - _rAxisTmp[2] * (span * 0.30) + spZ * 0.20;

      const gT = easeOutCubic(clamp((time - bud.growDelay) / bud.growDuration, 0, 1));
      roseStemGrow[sIdx] = gT;
      evalCubicInto(roseStemP0[sIdx], roseStemP1[sIdx], roseStemP2[sIdx], roseStemP3[sIdx], gT, roseCalyxSocket[sIdx]);
    }

    for (let i = 0; i < rLeaves.length; i++) {
      const leaf = rLeaves[i];
      const si = leaf.stemIndex;
      if (roseStemGrow[si] < leaf.t + 0.05) continue;
      evalCubicInto(roseStemP0[si], roseStemP1[si], roseStemP2[si], roseStemP3[si], leaf.t, bezOut);
      const lx = bezOut[0] + leaf.side * leaf.len * 0.60 * Math.cos(leaf.yaw);
      const ly = bezOut[1] + leaf.len * 0.10;
      eng.projectToScreenInto(lx, ly, bezOut[2], projOut);
      const bf = eng.computeBrushForce(projOut[0], projOut[1], interaction, petalBrushR, 9.5 * touchImpulseMul, 8.2 * touchImpulseMul, speedRef);
      for (let st = 0; st < subSteps; st++) {
        stepSpring(roseLeafSprings, i, 48, 5.4, bf[0], bf[1], bf[2], bf[3], subDt, 0.18, 0.88);
      }
    }
  }

  function render(time) {
    const layout = eng.getLayout();

    // 1. Woody-green curved rose stems & prickles/thorns
    for (let i = 0; i < rBlooms.length; i++) {
      const bTheme = resolveTheme(rBlooms[i]);
      const useGlaucous = rBlooms[i].glaucousStem !== undefined ? rBlooms[i].glaucousStem : bTheme.glaucousStem;
      eng.drawTube(roseStemP0[i], roseStemP1[i], roseStemP2[i], roseStemP3[i], roseStemGrow[i], 0.0112, 0.0086, 14, false, true, useGlaucous);
      drawStemThorns(roseStemP0[i], roseStemP1[i], roseStemP2[i], roseStemP3[i], roseStemGrow[i], rBlooms[i].thorns, rBlooms[i].windPhase);
    }
    for (let j = 0; j < rBuds.length; j++) {
      const sIdx = rBlooms.length + j;
      const budTheme = resolveTheme(rBuds[j]);
      const useGlaucous = rBuds[j].glaucousStem !== undefined ? rBuds[j].glaucousStem : budTheme.glaucousStem;
      const rB = rBuds[j].isTightShoot ? 0.0072 : 0.0098;
      const rT = rBuds[j].isTightShoot ? 0.0056 : 0.0078;
      eng.drawTube(roseStemP0[sIdx], roseStemP1[sIdx], roseStemP2[sIdx], roseStemP3[sIdx], roseStemGrow[sIdx], rB, rT, 14, false, true, useGlaucous);
      drawStemThorns(roseStemP0[sIdx], roseStemP1[sIdx], roseStemP2[sIdx], roseStemP3[sIdx], roseStemGrow[sIdx], rBuds[j].thorns, rBuds[j].windPhase);
    }

    // 2. Glossy serrated 3-to-5 leaflet compound rose leaves
    for (let i = 0; i < rLeaves.length; i++) {
      const leaf = rLeaves[i];
      const si = leaf.stemIndex;
      if (roseStemGrow[si] < leaf.t + 0.05) continue;
      const leafGrow = easeOutCubic(clamp((time - leaf.delay) / 1.25, 0, 1));
      evalCubicInto(roseStemP0[si], roseStemP1[si], roseStemP2[si], roseStemP3[si], leaf.t, anchorPosTmp);
      drawRoseCompoundLeaf(i, anchorPosTmp[0], anchorPosTmp[1], anchorPosTmp[2], leaf, leafGrow, time);
    }

    // 3. Half-open pointed rosebuds & tight side shoot
    for (let j = 0; j < rBuds.length; j++) {
      const bud = rBuds[j];
      const sIdx = rBlooms.length + j;
      if (roseStemGrow[sIdx] <= 0.12) continue;
      const stemArrived = smoothstep(0.68, 1.0, roseStemGrow[sIdx]);
      const swellGrow = easeOutCubic(clamp((time - bud.swellDelay) / bud.swellDuration, 0, 1)) * (0.28 + 0.72 * stemArrived);
      if (swellGrow <= 0.04) continue;
      const sock = roseCalyxSocket[sIdx];
      drawRoseBud(
        sock[0],
        sock[1],
        sock[2],
        bud,
        swellGrow,
        roseEffPitch[sIdx] - bud.pitch,
        roseEffYaw[sIdx] - bud.yaw,
        roseEffRoll[sIdx] - bud.roll
      );
      eng.projectToScreenInto(sock[0], sock[1] + 0.03, sock[2], projOut);
      eng.pushAnchor({
        id: bud.id,
        kind: "bud",
        species: "rose",
        worldPos: [sock[0], sock[1], sock[2]],
        screenX: projOut[0],
        screenY: projOut[1],
        z: projOut[2],
        scale: bud.scale * layout.scale,
        openProgress: swellGrow,
      });
    }

    // 4. 7 Open Pastel-Pink Hybrid Tea Spiral Roses
    for (let i = 0; i < rBlooms.length; i++) {
      const spec = rBlooms[i];
      if (roseStemGrow[i] <= 0.14) continue;
      const stemArrived = smoothstep(0.65, 1.0, roseStemGrow[i]);
      const calyxGrow = easeOutCubic(clamp((time - spec.calyxDelay) / spec.calyxDuration, 0, 1)) * (0.22 + 0.78 * stemArrived);
      const openProgress = clamp((time - spec.openDelay) / spec.openDuration, 0, 1) * stemArrived;
      if (calyxGrow <= 0.04) continue;

      const sock = roseCalyxSocket[i];
      drawRoseBloom(
        sock[0],
        sock[1],
        sock[2],
        spec,
        calyxGrow,
        openProgress,
        roseEffPitch[i] - spec.pitch,
        roseEffYaw[i] - spec.yaw,
        i * 4,
        time
      );

      const hPos = roseHeadActual[i];
      eng.projectToScreenInto(hPos[0], hPos[1], hPos[2], projOut);
      eng.pushAnchor({
        id: spec.id,
        kind: "rose",
        species: "rose",
        worldPos: [hPos[0], hPos[1], hPos[2]],
        screenX: projOut[0],
        screenY: projOut[1],
        z: projOut[2],
        scale: spec.scale * layout.scale,
        openProgress,
      });
    }

    return roseStemGrow[0] || 0;
  }

  function resetPhysics() {
    roseStemSprings.fill(0);
    roseBloomSprings.fill(0);
    roseWhorlSprings.fill(0);
    roseBudSprings.fill(0);
    roseLeafSprings.fill(0);
    roseEmitCooldown.fill(0);
  }

  return {
    metadata: sceneMeta,
    layoutProfile: sceneLayoutProfile,
    hullPts: sceneHullPts,
    update,
    render,
    resetPhysics,
    getRootGrow: () => roseStemGrow[0] || 0,
  };
}
