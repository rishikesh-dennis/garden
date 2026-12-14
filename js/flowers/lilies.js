// Self-Contained Oriental Lily (Lilium Orientalis — Stargazer) Botanical Module

import {
  KIND_PETAL,
  KIND_MIDRIB,
  KIND_SPECKLE,
  KIND_ANTHER,
  KIND_BUD,
  KIND_STIGMA,
  KIND_LILY_WHITE_PETAL,
  KIND_LILY_PINK_PETAL,
  KIND_LILY_GOLD_PETAL,
  KIND_LILAC_PETAL,
  COL_STEM_DEEP,
  COL_STEM_HIGH,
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
  buildArcLengthLUT,
  mapArcLengthToT,
  createSpringArray,
  stepBudPivotSpring,
  stepSpring,
} from "../flora-engine.js";

export const METADATA = {
  id: "lilies",
  label: "[ lilies ]",
  subtitle: "Lilium Orientalis — Pearl White",
  title: "Garden Gift — Pearl White Lilies",
};

export const LAYOUT_PROFILE = {
  scaleDivW: 0.84,
  scaleDivH: 1.02,
  maxScale: 720,
};

export const LILY_HULL_PTS = [
  [-0.38, 0.0, -0.14],
  [0.40, 0.0, -0.14],
  [-0.38, 1.05, -0.14],
  [0.40, 1.05, -0.14],
  [-0.38, 0.0, 0.34],
  [0.40, 0.0, 0.34],
  [-0.38, 1.05, 0.34],
  [0.40, 1.05, 0.34],
];

// Multi-palette Lily definitions: Pearl White Stargazer (default), Rose-Pink Stargazer, Golden-Amber Asiatic
export const LILY_THEMES = {
  white: {
    key: "white",
    petalKind: KIND_LILY_WHITE_PETAL,
    outerEdge: [226, 232, 240],       // #e2e8f0 cool pearl margin shading
    outerMid: [248, 250, 252],        // #f8fafc porcelain-white body
    outerTip: [255, 255, 255],        // #ffffff crisp pearl-white rim
    reverseSepal: [216, 234, 212],
    veinTint: [253, 164, 175],        // #fda4af subtle blush veining
    pastelEdge: [248, 250, 252],
    blush: [253, 164, 175],           // #fda4af blush rose midrib feather
    spineLow: [244, 114, 182],        // #f472b6 delicate rose midrib base
    spineMid: [251, 146, 188],
    spineHigh: [253, 164, 175],
    spineCrease: [190, 18, 60],       // #be123c crimson midrib groove
    throatTint: [244, 114, 182],
    throatWeight: 0.42,
    flameWidth: 0.27,                 // Narrow delicate rose midrib keeping petals unmistakably pearl-white
    flameFeatherEnd: 0.72,
    starCore: [206, 250, 112],
    starMid: [225, 253, 165],
    nectary: [236, 252, 203],
    speckleCount: 52,
    speckleMaxU: 0.56,
    speckleMaxV: 0.44,
    speckleA: [190, 18, 60],          // #be123c crimson speckles
    speckleB: [159, 18, 57],
    speckleC: [122, 14, 46],
    antherDark: [180, 83, 9],         // #b45309 -> #f59e0b -> #fbbf24
    antherMid: [245, 158, 11],
    antherBright: [251, 191, 36],
    budBase: [248, 250, 252],
    budTip: [253, 164, 175],
    bounceTint: [253, 210, 224],
    sssTint: [240, 244, 255],
  },
  pink: {
    key: "pink",
    petalKind: KIND_LILY_PINK_PETAL,
    outerEdge: [251, 207, 232],       // #fbcfe8 soft blush petal margin
    outerMid: [255, 228, 238],
    outerTip: [255, 241, 242],        // #fff1f2 blush-white tips
    reverseSepal: [226, 240, 206],
    veinTint: [244, 114, 182],
    pastelEdge: [251, 207, 232],
    blush: [244, 114, 182],           // #f472b6 sakura-pink blade
    spineLow: [219, 39, 119],         // #db2777 deep rose-magenta
    spineMid: [236, 72, 153],         // #ec4899 vibrant Stargazer pink
    spineHigh: [244, 114, 182],
    spineCrease: [136, 19, 55],       // #881337 deep crimson crease
    throatTint: [190, 24, 93],
    throatWeight: 0.78,
    flameWidth: 0.84,                 // Rich wide sakura-pink/magenta blade flooding outward to blush margins
    flameFeatherEnd: 0.88,
    starCore: [206, 250, 112],
    starMid: [225, 253, 165],
    nectary: [236, 252, 203],
    speckleCount: 74,
    speckleMaxU: 0.68,
    speckleMaxV: 0.56,
    speckleA: [159, 18, 57],          // #9f1239 burgundy-crimson spots
    speckleB: [136, 19, 55],          // #881337
    speckleC: [88, 7, 30],
    antherDark: [161, 98, 7],
    antherMid: [234, 179, 8],
    antherBright: [253, 224, 71],     // #fde047 bright gold stamens
    budBase: [249, 168, 212],
    budTip: [219, 39, 119],
    bounceTint: [244, 148, 195],
    sssTint: [255, 228, 242],
  },
  gold: {
    key: "gold",
    petalKind: KIND_LILY_GOLD_PETAL,
    outerEdge: [253, 224, 71],        // #fde047 luminous sunlit gold outer body
    outerMid: [254, 240, 138],        // #fef08a sunlit cream-gold highlights
    outerTip: [254, 249, 195],
    reverseSepal: [217, 232, 154],
    veinTint: [217, 119, 6],          // #d97706 honey-amber veins
    pastelEdge: [254, 240, 138],
    blush: [251, 191, 36],            // #fbbf24 honey gold
    spineLow: [217, 119, 6],          // #d97706 marigold amber throat
    spineMid: [245, 158, 11],         // #f59e0b amber flame
    spineHigh: [253, 224, 71],        // #fde047 sunlit gold
    spineCrease: [180, 83, 9],        // warm amber midrib crease
    throatTint: [217, 119, 6],
    throatWeight: 0.72,
    flameWidth: 0.78,                 // Rich honey-amber center diffusing smoothly into sunlit marigold petals
    flameFeatherEnd: 0.88,
    starCore: [214, 236, 102],
    starMid: [246, 242, 148],
    nectary: [254, 240, 138],
    speckleCount: 64,
    speckleMaxU: 0.62,
    speckleMaxV: 0.50,
    speckleA: [154, 52, 18],          // #9a3412 burnt-sienna freckles
    speckleB: [132, 46, 16],
    speckleC: [124, 45, 18],          // #7c2d12 deep sienna spots
    antherDark: [154, 52, 18],
    antherMid: [234, 88, 12],         // #ea580c rich copper-amber anthers
    antherBright: [251, 191, 36],     // #fbbf24
    budBase: [253, 224, 71],
    budTip: [217, 119, 6],
    bounceTint: [254, 215, 110],
    sssTint: [255, 248, 200],
  },
  lilac: {
    key: "lilac",
    petalKind: KIND_LILAC_PETAL,
    outerEdge: [233, 213, 255],       // #e9d5ff soft lilac rim mist
    outerMid: [245, 243, 255],        // #f5f3ff pearl-lavender blade
    outerTip: [255, 255, 255],
    reverseSepal: [214, 228, 218],
    veinTint: [192, 132, 252],        // #c084fc orchid veining
    pastelEdge: [243, 232, 255],
    blush: [216, 180, 254],           // #d8b4fe soft lavender flame feather
    spineLow: [147, 51, 234],         // #9333ea rich amethyst throat
    spineMid: [168, 85, 247],         // #a855f7 luminous twilight purple
    spineHigh: [192, 132, 252],
    spineCrease: [107, 33, 168],      // #6b21a8 deep plum midrib crease
    throatTint: [168, 85, 247],
    throatWeight: 0.62,
    flameWidth: 0.62,
    flameFeatherEnd: 0.84,
    starCore: [214, 245, 176],
    starMid: [232, 250, 208],
    nectary: [243, 252, 224],
    speckleCount: 58,
    speckleMaxU: 0.60,
    speckleMaxV: 0.48,
    speckleA: [107, 33, 168],
    speckleB: [88, 28, 135],
    speckleC: [59, 7, 100],
    antherDark: [161, 98, 7],
    antherMid: [234, 179, 8],
    antherBright: [254, 240, 138],
    budBase: [233, 213, 255],
    budTip: [168, 85, 247],
    bounceTint: [233, 213, 255],
    sssTint: [243, 232, 255],
  },
};

const TEX_U = 128;
const TEX_V = 64;

function createTepalTextureLUT(seed, isInner, theme = LILY_THEMES.white) {
  const tex = new Uint8Array(TEX_U * TEX_V * 4);
  const dots = [];
  const count = theme.speckleCount;
  const maxU = theme.speckleMaxU;
  const maxV = theme.speckleMaxV;
  for (let i = 0; i < count; i++) {
    const r1 = hash2D(i, 1, seed);
    const r2 = hash2D(i, 2, seed);
    const r3 = hash2D(i, 3, seed);
    const r4 = hash2D(i, 4, seed);
    const u = 0.13 + Math.pow(r1, 0.88) * (maxU - 0.13);
    const bandHalfW = lerp(maxV * 0.92, maxV * 0.48, smoothstep(0.16, maxU, u));
    const sideSign = i % 2 === 0 ? 1 : -1;
    const latNorm = 0.12 + Math.pow(r2, 0.72) * 0.86;
    const v = clamp(sideSign * latNorm * bandHalfW + (r4 - 0.5) * 0.06, -maxV, maxV);
    const sizeScale = 1 - 0.30 * smoothstep(0.24, maxU, u);
    const radius = (0.022 + r3 * 0.017) * sizeScale;
    dots.push({ u, v, rSq: radius * radius, darkness: r4 });
  }

  for (let iu = 0; iu < TEX_U; iu++) {
    const u = (iu + 0.5) / TEX_U;
    for (let iv = 0; iv < TEX_V; iv++) {
      const v = ((iv + 0.5) / TEX_V) * 2 - 1;
      const absV = Math.abs(v);

      const midMix = smoothstep(0.14, 0.72, u * 0.58 + absV * 0.45);
      const edgeRimMix = smoothstep(0.70, 0.98, absV);
      let r = lerp(lerp(theme.outerMid[0], theme.outerTip[0], midMix), theme.outerEdge[0], edgeRimMix * 0.65);
      let g = lerp(lerp(theme.outerMid[1], theme.outerTip[1], midMix), theme.outerEdge[1], edgeRimMix * 0.65);
      let bCol = lerp(lerp(theme.outerMid[2], theme.outerTip[2], midMix), theme.outerEdge[2], edgeRimMix * 0.65);

      if (u > 0.14 && u < 0.94 && absV > 0.12 && absV < 0.92) {
        const fanCoord = (absV / (0.38 + 0.62 * u)) * 28;
        const veinWave = Math.pow(0.5 + 0.5 * Math.cos(fanCoord), 6);
        const veinVis = veinWave * (1 - smoothstep(0.65, 0.95, u)) * 0.20;
        r = lerp(r, theme.veinTint[0], veinVis);
        g = lerp(g, theme.veinTint[1], veinVis);
        bCol = lerp(bCol, theme.veinTint[2], veinVis);
      }

      const lenNorm = smoothstep(theme.flameFeatherEnd, 0.12, u);
      const flameHalfW = (isInner ? theme.flameWidth + 0.05 : theme.flameWidth) * Math.pow(Math.max(lenNorm, 0), 0.44);
      if (u > 0.06 && u < theme.flameFeatherEnd && absV < flameHalfW) {
        const wFrac = absV / Math.max(flameHalfW, 0.01);
        const uAlong = smoothstep(0.12, theme.flameFeatherEnd - 0.02, u);
        let spineR, spineG, spineB;
        if (uAlong < 0.36) {
          const t = uAlong / 0.36;
          spineR = lerp(theme.spineLow[0], theme.spineMid[0], t);
          spineG = lerp(theme.spineLow[1], theme.spineMid[1], t);
          spineB = lerp(theme.spineLow[2], theme.spineMid[2], t);
        } else if (uAlong < 0.72) {
          const t = (uAlong - 0.36) / 0.36;
          spineR = lerp(theme.spineMid[0], theme.spineHigh[0], t);
          spineG = lerp(theme.spineMid[1], theme.spineHigh[1], t);
          spineB = lerp(theme.spineMid[2], theme.spineHigh[2], t);
        } else {
          const t = (uAlong - 0.72) / 0.28;
          spineR = lerp(theme.spineHigh[0], theme.blush[0], t);
          spineG = lerp(theme.spineHigh[1], theme.blush[1], t);
          spineB = lerp(theme.spineHigh[2], theme.blush[2], t);
        }

        let flameR, flameG, flameB, blendW;
        if (wFrac < 0.50) {
          const t = smoothstep(0.10, 0.50, wFrac);
          flameR = lerp(spineR, theme.blush[0], t * 0.40);
          flameG = lerp(spineG, theme.blush[1], t * 0.40);
          flameB = lerp(spineB, theme.blush[2], t * 0.40);
          blendW = 0.98 - 0.06 * t;
        } else {
          const t = smoothstep(0.50, 1.0, wFrac);
          flameR = lerp(theme.blush[0], theme.pastelEdge[0], t);
          flameG = lerp(theme.blush[1], theme.pastelEdge[1], t);
          flameB = lerp(theme.blush[2], theme.pastelEdge[2], t);
          blendW = 0.92 * (1 - smoothstep(0.50, 0.99, wFrac));
        }
        const tipFeather = smoothstep(theme.flameFeatherEnd, theme.flameFeatherEnd - 0.14, u);
        blendW *= tipFeather;
        r = lerp(r, flameR, blendW);
        g = lerp(g, flameG, blendW);
        bCol = lerp(bCol, flameB, blendW);
      }

      if (u > 0.10 && u < 0.38 && absV < 0.48) {
        const thU = smoothstep(0.10, 0.18, u) * smoothstep(0.38, 0.22, u);
        const thV = 1 - smoothstep(0.16, 0.48, absV);
        const thMix = thU * thV * theme.throatWeight;
        r = lerp(r, theme.throatTint[0], thMix * 0.56);
        g = lerp(g, theme.throatTint[1], thMix * 0.56);
        bCol = lerp(bCol, theme.throatTint[2], thMix * 0.56);
      }

      let kind = theme.petalKind;
      if (absV < 0.045 && u > 0.22 && u < 0.86) {
        const spineEdge = 1 - absV / 0.045;
        const uFade = smoothstep(0.22, 0.30, u) * smoothstep(0.86, 0.74, u);
        const coreCol = u < 0.55 ? theme.spineCrease : theme.spineLow;
        r = lerp(r, coreCol[0], spineEdge * uFade * 0.68);
        g = lerp(g, coreCol[1], spineEdge * uFade * 0.68);
        bCol = lerp(bCol, coreCol[2], spineEdge * uFade * 0.68);
        kind = KIND_MIDRIB;
      } else if (absV >= 0.045 && absV < 0.10 && u > 0.24 && u < 0.84) {
        const crest = smoothstep(0.10, 0.055, absV) * smoothstep(0.84, 0.72, u) * 0.26;
        r = lerp(r, theme.outerTip[0], crest);
        g = lerp(g, theme.outerTip[1], crest);
        bCol = lerp(bCol, theme.outerTip[2], crest);
      }

      const starReachU = 0.34 - absV * 0.44;
      if (u < starReachU && absV < 0.42) {
        const uStar = 1 - smoothstep(0.05, Math.max(0.08, starReachU), u);
        const vStar = 1 - smoothstep(0.04, 0.28 + (1 - clamp(u / 0.24, 0, 1)) * 0.14, absV);
        const starMix = clamp(uStar * (0.50 + 0.50 * vStar), 0, 1);
        const tTone = smoothstep(0.04, 0.32, u);
        const lr = lerp(theme.starCore[0], lerp(theme.starMid[0], theme.nectary[0], 0.45), tTone);
        const lg = lerp(theme.starCore[1], lerp(theme.starMid[1], theme.nectary[1], 0.45), tTone);
        const lb = lerp(theme.starCore[2], lerp(theme.starMid[2], theme.nectary[2], 0.45), tTone);
        r = lerp(r, lr, starMix * 0.96);
        g = lerp(g, lg, starMix * 0.96);
        bCol = lerp(bCol, lb, starMix * 0.96);
        if (absV < 0.075 && u > 0.06) kind = KIND_MIDRIB;
      }

      if (u > 0.12 && u < maxU && absV < maxV) {
        for (let d = 0; d < dots.length; d++) {
          const sp = dots[d];
          const du = u - sp.u;
          const dv = (v - sp.v) * 0.72;
          if (du * du + dv * dv < sp.rSq) {
            const cA = sp.darkness > 0.55 ? theme.speckleC : sp.darkness > 0.25 ? theme.speckleB : theme.speckleA;
            r = cA[0];
            g = cA[1];
            bCol = cA[2];
            kind = KIND_SPECKLE;
            break;
          }
        }
      }

      const rimFalloff = 1 - (isInner ? 0.08 : 0.06) * smoothstep(0.84, 0.99, absV);
      const p = ((iu * TEX_V) + iv) * 4;
      tex[p] = clamp(r * rimFalloff, 0, 255) | 0;
      tex[p + 1] = clamp(g * rimFalloff, 0, 255) | 0;
      tex[p + 2] = clamp(bCol * rimFalloff, 0, 255) | 0;
      tex[p + 3] = kind;
    }
  }
  return tex;
}

const LILY_STEMS = [
  {
    id: "stem-left",
    p0: [-0.020, 0.0, 0.01],
    p1: [-0.072, 0.32, 0.03],
    p2: [-0.095, 0.66, 0.02],
    p3: [-0.045, 0.90, 0.02],
    radius: 0.0128,
    growDelay: 0.0,
    growDuration: 2.05,
    windPhase: 0.0,
  },
  {
    id: "stem-center",
    p0: [0.002, 0.0, 0.03],
    p1: [-0.028, 0.28, 0.06],
    p2: [0.048, 0.56, 0.02],
    p3: [0.068, 0.75, -0.04],
    radius: 0.0132,
    growDelay: 0.14,
    growDuration: 2.0,
    windPhase: 1.15,
  },
  {
    id: "stem-right",
    p0: [0.024, 0.0, -0.01],
    p1: [0.078, 0.27, -0.02],
    p2: [0.135, 0.55, -0.02],
    p3: [0.182, 0.80, 0.0],
    radius: 0.0118,
    growDelay: 0.24,
    growDuration: 2.05,
    windPhase: 2.25,
  },
];
const STEM_LUTS = LILY_STEMS.map((s) => buildArcLengthLUT(s.p0, s.p1, s.p2, s.p3));

const LILY_BLOOMS = [
  {
    id: "lily-front-hero",
    stemIndex: 0,
    branchT: 0.28,
    headPos: [-0.08, 0.41, 0.28],
    scale: 0.215,
    pitch: -0.18,
    yaw: -0.08,
    roll: 0.06,
    growDelay: 0.85,
    openDelay: 2.0,
    openDuration: 2.15,
    windPhase: 0.5,
    seed: 11,
  },
  {
    id: "lily-upper-left",
    stemIndex: 0,
    branchT: 0.54,
    headPos: [-0.185, 0.69, 0.16],
    scale: 0.205,
    pitch: -0.26,
    yaw: -0.44,
    roll: -0.20,
    growDelay: 1.0,
    openDelay: 2.15,
    openDuration: 2.1,
    windPhase: 1.2,
    seed: 23,
  },
  {
    id: "lily-side-right",
    stemIndex: 1,
    branchT: 0.46,
    headPos: [0.215, 0.53, 0.14],
    scale: 0.20,
    pitch: -0.15,
    yaw: 0.66,
    roll: 0.22,
    growDelay: 1.05,
    openDelay: 2.25,
    openDuration: 2.1,
    windPhase: 1.9,
    seed: 37,
  },
  {
    id: "lily-upper-emerging",
    stemIndex: 1,
    branchT: 0.78,
    headPos: [0.055, 0.76, -0.04],
    scale: 0.182,
    pitch: -0.32,
    yaw: 0.34,
    roll: -0.10,
    growDelay: 1.2,
    openDelay: 2.45,
    openDuration: 2.0,
    windPhase: 2.6,
    seed: 51,
  },
  {
    id: "lily-lower-right",
    stemIndex: 2,
    branchT: 0.24,
    headPos: [0.155, 0.29, 0.08],
    scale: 0.178,
    pitch: -0.16,
    yaw: 0.42,
    roll: 0.36,
    growDelay: 0.95,
    openDelay: 2.35,
    openDuration: 2.0,
    windPhase: 3.1,
    seed: 67,
  },
];

const LILY_BUDS = [
  {
    id: "bud-crown-top",
    stemIndex: 0,
    branchT: 1.0,
    headPos: [-0.045, 0.96, 0.03],
    length: 0.142,
    radius: 0.036,
    pitch: -0.10,
    yaw: -0.14,
    roll: -0.10,
    growDelay: 1.35,
    swellDelay: 1.55,
    swellDuration: 1.45,
    windPhase: 0.3,
  },
  {
    id: "bud-crown-right",
    stemIndex: 2,
    branchT: 1.0,
    headPos: [0.20, 0.85, 0.01],
    length: 0.124,
    radius: 0.032,
    pitch: -0.16,
    yaw: 0.32,
    roll: 0.25,
    growDelay: 1.45,
    swellDelay: 1.7,
    swellDuration: 1.4,
    windPhase: 2.3,
  },
];

const LILY_LEAVES = [
  { stemIndex: 0, t: 0.08, side: -1, yaw: -0.14, len: 0.27, width: 0.062, droop: 0.14, delay: 0.80 },
  { stemIndex: 0, t: 0.18, side: 1, yaw: 0.26, len: 0.25, width: 0.058, droop: 0.12, delay: 0.98 },
  { stemIndex: 0, t: 0.29, side: -1, yaw: 0.18, len: 0.24, width: 0.055, droop: 0.11, delay: 1.15 },
  { stemIndex: 1, t: 0.13, side: 1, yaw: -0.16, len: 0.27, width: 0.060, droop: 0.13, delay: 0.90 },
  { stemIndex: 1, t: 0.26, side: -1, yaw: 0.32, len: 0.24, width: 0.054, droop: 0.10, delay: 1.10 },
  { stemIndex: 1, t: 0.39, side: 1, yaw: 0.14, len: 0.21, width: 0.050, droop: 0.09, delay: 1.30 },
  { stemIndex: 2, t: 0.09, side: 1, yaw: 0.12, len: 0.28, width: 0.062, droop: 0.14, delay: 0.85 },
  { stemIndex: 2, t: 0.22, side: -1, yaw: -0.26, len: 0.23, width: 0.052, droop: 0.10, delay: 1.15 },
  { stemIndex: 2, t: 0.54, side: 1, yaw: -0.10, len: 0.19, width: 0.046, droop: 0.08, delay: 1.40 },
];

const BOUQUET_BLOOM_COLORS = ["pink", "white", "gold", "pink", "white"];
const BOUQUET_BUD_COLORS = ["pink", "gold"];

const BLOOM_TEXTURES_BY_THEME = {
  white: LILY_BLOOMS.map((b) =>
    Array.from({ length: 6 }, (_, p) => createTepalTextureLUT(b.seed * 19 + p * 37, p % 2 === 1, LILY_THEMES.white))
  ),
  pink: LILY_BLOOMS.map((b) =>
    Array.from({ length: 6 }, (_, p) => createTepalTextureLUT(b.seed * 19 + p * 37, p % 2 === 1, LILY_THEMES.pink))
  ),
  gold: LILY_BLOOMS.map((b) =>
    Array.from({ length: 6 }, (_, p) => createTepalTextureLUT(b.seed * 19 + p * 37, p % 2 === 1, LILY_THEMES.gold))
  ),
  lilac: LILY_BLOOMS.map((b) =>
    Array.from({ length: 6 }, (_, p) => createTepalTextureLUT(b.seed * 19 + p * 37, p % 2 === 1, LILY_THEMES.lilac))
  ),
};

const STAMP_TEX_CACHE = {};
export function getLilyStampTextures(themeKey = "white") {
  const key = LILY_THEMES[themeKey] ? themeKey : "white";
  if (!STAMP_TEX_CACHE[key]) {
    const theme = LILY_THEMES[key];
    STAMP_TEX_CACHE[key] = Array.from({ length: 6 }, (_, p) =>
      createTepalTextureLUT(311 + p * 37, p % 2 === 1, theme)
    );
  }
  return STAMP_TEX_CACHE[key];
}

export function createLilyStamp(eng) {
  const {
    cam, rotOut, projOut, nTmp, shadeOut,
    meshWX, meshWY, meshWZ, meshPX, meshPY, meshPZ, meshNX, meshNY, meshNZ, meshU, meshV,
    tubeLX, tubeLY, tubeLZ, tubeMX, tubeMY, tubeMZ, tubeRX, tubeRY, tubeRZ, tubeT,
  } = eng;

  let _bA = 0, _bB = 0, _bC = 0;
  let _activeBudTheme = LILY_THEMES.white;
  function shadeBudHoisted(w0, w1, w2) {
    const a = _bA, b = _bB, c = _bC;
    const u = w0 * meshU[a] + w1 * meshU[b] + w2 * meshU[c];
    const theta = w0 * meshV[a] + w1 * meshV[b] + w2 * meshV[c];
    const nx = w0 * meshNX[a] + w1 * meshNX[b] + w2 * meshNX[c];
    const ny = w0 * meshNY[a] + w1 * meshNY[b] + w2 * meshNY[c];
    const nz = w0 * meshNZ[a] + w1 * meshNZ[b] + w2 * meshNZ[c];

    const vnx = nx * cam.cosYaw + (ny * cam.sinPitch + nz * cam.cosPitch) * cam.sinYaw;
    const vny = ny * cam.cosPitch - nz * cam.sinPitch;
    const vnz = -nx * cam.sinYaw + (ny * cam.sinPitch + nz * cam.cosPitch) * cam.cosYaw;

    const diff = clamp((vnx * KEY_DIR[0] + vny * KEY_DIR[1] + vnz * KEY_DIR[2] + 0.48) / 1.48, 0.28, 1.0);
    const seam = Math.pow(0.5 + 0.5 * Math.cos(theta * 3 + Math.PI), 6);
    const stripe = 0.5 + 0.5 * Math.cos(theta * 6);
    const tipMix = smoothstep(0.18, 0.74, u + stripe * 0.08);

    const gr = lerp(COL_STEM_DEEP[0], COL_STEM_HIGH[0], 0.58);
    const gg = lerp(COL_STEM_DEEP[1], COL_STEM_HIGH[1], 0.58);
    const gb = lerp(COL_STEM_DEEP[2], COL_STEM_HIGH[2], 0.58);

    const pt = smoothstep(0.52, 0.94, u);
    const pr = lerp(_activeBudTheme.budBase[0], _activeBudTheme.budTip[0], pt);
    const pg = lerp(_activeBudTheme.budBase[1], _activeBudTheme.budTip[1], pt);
    const pb = lerp(_activeBudTheme.budBase[2], _activeBudTheme.budTip[2], pt);

    const seamShade = 1 - seam * 0.34;
    const s = (0.48 + 0.62 * diff) * seamShade;
    shadeOut[0] = clamp(lerp(gr, pr, tipMix) * s, 0, 255);
    shadeOut[1] = clamp(lerp(gg, pg, tipMix) * s, 0, 255);
    shadeOut[2] = clamp(lerp(gb, pb, tipMix) * s, 0, 255);
    shadeOut[3] = 255;
    shadeOut[4] = KIND_BUD;
    shadeOut[5] = Math.atan2(-vny, vnx);
    return true;
  }

  function drawBud(wx0, wy0, wz0, spec, swellGrow, windPitch, windYaw, rollOffset = 0, theme = LILY_THEMES.white) {
    if (swellGrow <= 0.04) return;
    _activeBudTheme = theme;
    const len = spec.length * (0.42 + 0.58 * swellGrow);
    const maxR = spec.radius * (0.46 + 0.54 * swellGrow);
    const socketCollarR = 0.0086 * clamp(swellGrow * 2.2, 0.45, 1.0);
    const uSegs = 9;
    const tSegs = 14;
    const stride = tSegs + 1;

    const p = spec.pitch + windPitch;
    const y = spec.yaw + windYaw;
    const rRoll = spec.roll + rollOffset;

    for (let iu = 0; iu <= uSegs; iu++) {
      const u = iu / uSegs;
      const profile = Math.sin(Math.pow(u, 0.54) * Math.PI) * (1 - 0.10 * u * u);
      const collarWeight = smoothstep(0.16, 0.0, u);
      const rBase = Math.max(maxR * profile, socketCollarR * collarWeight);

      for (let it = 0; it <= tSegs; it++) {
        const theta = (it / tSegs) * Math.PI * 2;
        const flute = 1 + 0.15 * Math.cos(theta * 3) * (1 - collarWeight * 0.75);
        const rad = rBase * flute;
        const idx = iu * stride + it;

        rotateEulerInto(Math.cos(theta) * rad, u * len, Math.sin(theta) * rad, p, y, rRoll, rotOut);
        eng.projectToBufferInto(wx0 + rotOut[0], wy0 + rotOut[1], wz0 + rotOut[2], nTmp);
        meshPX[idx] = nTmp[0];
        meshPY[idx] = nTmp[1];
        meshPZ[idx] = nTmp[2];

        rotateEulerInto(Math.cos(theta), 0.18 * (u - 0.4), Math.sin(theta), p, y, rRoll, rotOut);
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

        _bA = iA; _bB = iB; _bC = iD;
        eng.rasterizeTri(meshPX[iA], meshPY[iA], meshPZ[iA], meshPX[iB], meshPY[iB], meshPZ[iB], meshPX[iD], meshPY[iD], meshPZ[iD], shadeBudHoisted);
        _bA = iA; _bB = iD; _bC = iC;
        eng.rasterizeTri(meshPX[iA], meshPY[iA], meshPZ[iA], meshPX[iD], meshPY[iD], meshPZ[iD], meshPX[iC], meshPY[iC], meshPZ[iC], shadeBudHoisted);
      }
    }
  }

  let _tA = 0, _tB = 0, _tC = 0;
  let _tIsInner = false, _tDirAngle = 0, _tClosedBlend = 0, _tTex = null;
  let _activeBloomTheme = LILY_THEMES.white;

  function shadeCupHoisted(w0) {
    const m = smoothstep(0.15, 0.85, w0);
    shadeOut[0] = lerp(_activeBloomTheme.throatTint[0], _activeBloomTheme.starCore[0], m);
    shadeOut[1] = lerp(_activeBloomTheme.throatTint[1], _activeBloomTheme.starCore[1], m);
    shadeOut[2] = lerp(_activeBloomTheme.throatTint[2], _activeBloomTheme.starCore[2], m);
    shadeOut[3] = 255;
    shadeOut[4] = _activeBloomTheme.petalKind;
    shadeOut[5] = 0;
    return true;
  }

  let _anTa = 0, _anTb = 0, _anSideMode = 0, _anAng = 0;
  function shadeAntherHoisted(w0, w1, w2) {
    const u = w0 * _anTa + (w1 + w2) * _anTb;
    let v;
    if (_anSideMode === 0) v = -w0;
    else if (_anSideMode === 1) v = -(w0 + w2);
    else if (_anSideMode === 2) v = w1 + w2;
    else v = w1;
    const hi = clamp(0.95 - (v < 0 ? -v : v) * 0.42 - Math.abs(u - 0.42) * 0.28, 0.38, 1);
    let r = lerp(_activeBloomTheme.antherDark[0], _activeBloomTheme.antherMid[0], hi);
    let g = lerp(_activeBloomTheme.antherDark[1], _activeBloomTheme.antherMid[1], hi);
    let b = lerp(_activeBloomTheme.antherDark[2], _activeBloomTheme.antherMid[2], hi);
    if (hi > 0.54) {
      const k = (hi - 0.54) * 2.15;
      r = lerp(r, _activeBloomTheme.antherBright[0], k);
      g = lerp(g, _activeBloomTheme.antherBright[1], k);
      b = lerp(b, _activeBloomTheme.antherBright[2], k);
    }
    shadeOut[0] = r; shadeOut[1] = g; shadeOut[2] = b;
    shadeOut[3] = 255;
    shadeOut[4] = KIND_ANTHER;
    shadeOut[5] = _anAng;
    return true;
  }

  function shadeStigmaHoisted() {
    shadeOut[0] = 190; shadeOut[1] = 236; shadeOut[2] = 156;
    shadeOut[3] = 255; shadeOut[4] = KIND_STIGMA; shadeOut[5] = 0;
    return true;
  }

  function shadeTepalHoisted(w0, w1, w2) {
    const a = _tA, b = _tB, c = _tC;
    const u = w0 * meshU[a] + w1 * meshU[b] + w2 * meshU[c];
    const v = w0 * meshV[a] + w1 * meshV[b] + w2 * meshV[c];
    const nnx = w0 * meshNX[a] + w1 * meshNX[b] + w2 * meshNX[c];
    const nny = w0 * meshNY[a] + w1 * meshNY[b] + w2 * meshNY[c];
    const nnz = w0 * meshNZ[a] + w1 * meshNZ[b] + w2 * meshNZ[c];

    const vnx = nnx * cam.cosYaw + (nny * cam.sinPitch + nnz * cam.cosPitch) * cam.sinYaw;
    const vny = nny * cam.cosPitch - nnz * cam.sinPitch;
    const vnz = -nnx * cam.sinYaw + (nny * cam.sinPitch + nnz * cam.cosPitch) * cam.cosYaw;
    const isReverseSide = vnz < -0.10;

    const iu = clamp((u * TEX_U) | 0, 0, TEX_U - 1);
    const iv = clamp((((v + 1) * 0.5) * TEX_V) | 0, 0, TEX_V - 1);
    const tp = ((iu * TEX_V) + iv) * 4;

    let r = _tTex[tp];
    let g = _tTex[tp + 1];
    let bCol = _tTex[tp + 2];
    const kind = _tTex[tp + 3];

    if (_tClosedBlend > 0.02 || (isReverseSide && !_tIsInner && u < 0.62)) {
      const extMix = _tClosedBlend > 0.02
        ? _tClosedBlend * (0.45 + 0.55 * (1 - u * 0.35))
        : smoothstep(0.62, 0.10, u) * 0.85;
      const extPink = smoothstep(0.20, 0.78, u);
      const er = lerp(_activeBloomTheme.reverseSepal[0], _activeBloomTheme.blush[0], extPink);
      const eg = lerp(_activeBloomTheme.reverseSepal[1], _activeBloomTheme.blush[1], extPink);
      const eb = lerp(_activeBloomTheme.reverseSepal[2], _activeBloomTheme.blush[2], extPink);
      r = lerp(r, er, extMix);
      g = lerp(g, eg, extMix);
      bCol = lerp(bCol, eb, extMix);
    }

    const keyDot = Math.abs(vnx * KEY_DIR[0] + vny * KEY_DIR[1] + vnz * KEY_DIR[2]);
    const absNZ = vnz < 0 ? -vnz : vnz;
    const invNZ = 1 - absNZ;
    const rimGraze = invNZ * invNZ;
    const backAlign = clamp(-(vnx * RIM_DIR[0] + vny * RIM_DIR[1] + vnz * RIM_DIR[2]) * 0.5 + 0.5, 0, 1);
    const uSss = clamp((u - 0.32) * 1.88, 0, 1);
    const sss = rimGraze * (0.45 + 0.55 * backAlign) * uSss;
    const throatBounce = clamp(1 - u * 2.3, 0, 1) * 0.20;

    const lit = clamp(0.84 + 0.22 * keyDot, 0.82, 1.08);
    r = r * lit + _activeBloomTheme.sssTint[0] * sss * 0.20 + _activeBloomTheme.bounceTint[0] * throatBounce * 0.08;
    g = g * lit + _activeBloomTheme.sssTint[1] * sss * 0.18 + _activeBloomTheme.bounceTint[1] * throatBounce * 0.06;
    bCol = bCol * lit + _activeBloomTheme.sssTint[2] * sss * 0.22 + _activeBloomTheme.bounceTint[2] * throatBounce * 0.08;

    shadeOut[0] = clamp(r, 0, 255);
    shadeOut[1] = clamp(g, 0, 255);
    shadeOut[2] = clamp(bCol, 0, 255);
    shadeOut[3] = 255;
    shadeOut[4] = kind;
    shadeOut[5] = _tDirAngle;
    return true;
  }

  const p0W = [0, 0, 0];
  const p1W = [0, 0, 0];
  const p2W = [0, 0, 0];
  const p3W = [0, 0, 0];

  function drawBloom(bloomIdx, wx0, wy0, wz0, spec, openProgress, windPitch, windYaw, time, tepalSprings, tepalBaseIdx, theme, textures6, lod = "hero") {
    if (openProgress <= 0.01) return;
    _activeBloomTheme = theme;

    const scale = spec.scale;
    const pitchBlend = smoothstep(0.02, 0.62, openProgress);
    const pitch = lerp(spec.pitch - Math.PI * 0.28, spec.pitch, pitchBlend) + windPitch;
    const yaw = spec.yaw + windYaw;
    const roll = spec.roll;

    const isMid = lod === "mid";
    const cupSegs = isMid ? 5 : 8;
    const cupR = scale * lerp(0.05, 0.11, smoothstep(0.0, 0.5, openProgress));
    rotateEulerInto(0, 0, 0.005 * scale, pitch, yaw, roll, rotOut);
    eng.projectToBufferInto(wx0 + rotOut[0], wy0 + rotOut[1], wz0 + rotOut[2], projOut);
    const cx0 = projOut[0], cy0 = projOut[1], cz0 = projOut[2];

    for (let ic = 0; ic < cupSegs; ic++) {
      const th0 = (ic / cupSegs) * Math.PI * 2;
      const th1 = ((ic + 1) / cupSegs) * Math.PI * 2;
      rotateEulerInto(Math.cos(th0) * cupR, Math.sin(th0) * cupR, 0.014 * scale, pitch, yaw, roll, rotOut);
      eng.projectToBufferInto(wx0 + rotOut[0], wy0 + rotOut[1], wz0 + rotOut[2], nTmp);
      const ax = nTmp[0], ay = nTmp[1], az = nTmp[2];

      rotateEulerInto(Math.cos(th1) * cupR, Math.sin(th1) * cupR, 0.014 * scale, pitch, yaw, roll, rotOut);
      eng.projectToBufferInto(wx0 + rotOut[0], wy0 + rotOut[1], wz0 + rotOut[2], nTmp);
      eng.rasterizeTri(cx0, cy0, cz0, ax, ay, az, nTmp[0], nTmp[1], nTmp[2], shadeCupHoisted);
    }

    const uSegs = isMid ? 4 : 8;
    const vSegs = isMid ? 3 : 5;
    const stride = vSegs + 1;

    for (let p = 0; p < 6; p++) {
      const isInner = p % 2 === 1;
      const rawT = clamp((openProgress - (isInner ? 0.06 : 0.0)) / (isInner ? 0.94 : 0.88), 0, 1);
      const tepalOpen = rawT * rawT * (3 - 2 * rawT) * 0.45 + easeOutCubic(rawT) * 0.55;

      let tSpX = 0, tSpY = 0, tSpZ = 0, tSpBend = 0;
      if (tepalSprings) {
        const tpIdx = (tepalBaseIdx + p) * S_STRIDE;
        tSpX = tepalSprings[tpIdx];
        tSpY = tepalSprings[tpIdx + 1];
        tSpZ = tepalSprings[tpIdx + 2];
        tSpBend = tepalSprings[tpIdx + 6];
      }

      const radialAngle = (p / 6) * Math.PI * 2 - Math.PI / 2 + tSpBend * 0.25;
      const cosR = Math.cos(radialAngle);
      const sinR = Math.sin(radialAngle);

      const petalLen = scale * lerp(0.62, isInner ? 1.08 : 1.06, tepalOpen);
      const maxHalfW = scale * lerp(0.132, isInner ? 0.315 : 0.245, tepalOpen);
      const radMorph = smoothstep(0.0, 0.72, tepalOpen);
      const hMorph = smoothstep(0.04, 0.78, tepalOpen);

      const baseTilt = lerp(0.06, isInner ? 1.15 : 1.25, tepalOpen);
      const past40 = smoothstep(0.35, 1.0, tepalOpen);
      const recurveAmt = lerp(0.0, isInner ? 0.62 : 0.72, past40) + tSpBend * 0.35;
      const flutter = Math.sin(time * 2.1 + spec.windPhase + p * 1.35) * 0.052 * tepalOpen;
      const closedCup = clamp(1 - tepalOpen * 2.2, 0, 1);
      const chaliceArch = Math.sin(tepalOpen * Math.PI) * 0.125 * scale;

      for (let iu = 0; iu <= uSegs; iu++) {
        const u = iu / uSegs;
        const u2 = u * u;
        const sAngle = baseTilt + recurveAmt * u2 + flutter * u2;
        const closedR = Math.sin(Math.pow(u, 0.54) * Math.PI) * (1 - 0.10 * u2) * 0.135 * scale * (1 + (isInner ? -0.05 : 0.10));
        const openR = u * petalLen * Math.sin(sAngle * 0.90) + Math.sin(u * Math.PI) * chaliceArch;
        const r = lerp(closedR, openR, radMorph);

        const closedH = u * petalLen * 0.98;
        const openH = u * petalLen * Math.cos(sAngle * 0.72) * 0.60 + (isInner ? 0.016 * scale : 0.0) + Math.sin(u * Math.PI * 0.8) * chaliceArch * 0.65;
        const h = lerp(closedH, openH, hMorph);

        const swell = Math.pow(Math.max(0, Math.sin(Math.pow(u, isInner ? 0.76 : 0.68) * Math.PI)), isInner ? 0.74 : 0.86);
        const taper = isInner ? 1 - 0.24 * u : 1 - 0.34 * Math.pow(u, 1.25);
        const collar = 0.08 * (1 - u) * (1 - u);
        const envelope = clamp(swell * taper + collar, 0, 1.05);
        const budEnv = Math.sin(Math.pow(u, 0.54) * Math.PI) * (1 - 0.10 * u2);
        const halfW = maxHalfW * lerp(budEnv, envelope, smoothstep(0.0, 0.65, tepalOpen));

        const midBand = smoothstep(0.14, 0.32, u) * smoothstep(0.92, 0.68, u);
        const ruffleAmp = (isInner ? 0.028 : 0.014) * scale * midBand * tepalOpen;

        for (let iv = 0; iv <= vSegs; iv++) {
          const v = (iv / vSegs) * 2 - 1;
          const ruffle = Math.sin(u * 22 + p * 2.1 + spec.seed) * ruffleAmp * (v * v);
          const midribKeel = (isInner ? 0.038 : 0.028) * scale * Math.max(0, 1 - Math.abs(v) * 2.5) * Math.sin(u * Math.PI);
          const cupLift = (1 - v * v) * 0.024 * scale * Math.sin(u * Math.PI);

          const lat = v * halfW;
          const bowlWrap = (v * v) * halfW * (0.35 * closedCup + 0.18 * (1 - past40));
          const localRad = r + ruffle * 0.35 - bowlWrap;
          const localZ = h + (midribKeel + cupLift) * tepalOpen + ruffle;

          const px = cosR * localRad - sinR * lat;
          const py = sinR * localRad + cosR * lat;

          rotateEulerInto(px, py, localZ, pitch, yaw, roll, rotOut);
          const wx = wx0 + rotOut[0] + tSpX * u2;
          const wy = wy0 + rotOut[1] + tSpY * u2;
          const wz = wz0 + rotOut[2] + tSpZ * u2;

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
      const baseMidIdx = Math.min(2, uSegs) * stride + midCol;
      _tIsInner = isInner;
      _tDirAngle = Math.atan2(meshPY[tipMidIdx] - meshPY[baseMidIdx], meshPX[tipMidIdx] - meshPX[baseMidIdx]);
      _tClosedBlend = closedCup;
      _tTex = textures6[p];

      for (let iu = 0; iu < uSegs; iu++) {
        for (let iv = 0; iv < vSegs; iv++) {
          const iA = iu * stride + iv;
          const iB = iA + 1;
          const iC = (iu + 1) * stride + iv;
          const iD = iC + 1;

          _tA = iA; _tB = iB; _tC = iD;
          eng.rasterizeTri(meshPX[iA], meshPY[iA], meshPZ[iA], meshPX[iB], meshPY[iB], meshPZ[iB], meshPX[iD], meshPY[iD], meshPZ[iD], shadeTepalHoisted);
          _tA = iA; _tB = iD; _tC = iC;
          eng.rasterizeTri(meshPX[iA], meshPY[iA], meshPZ[iA], meshPX[iD], meshPY[iD], meshPZ[iD], meshPX[iC], meshPY[iC], meshPZ[iC], shadeTepalHoisted);
        }
      }
    }

    const stamenExtend = easeOutCubic(clamp((openProgress - 0.45) / 0.55, 0, 1));
    if (stamenExtend > 0.05) {
      const stamenLen = scale * 0.56 * stamenExtend;
      p0W[0] = wx0; p0W[1] = wy0; p0W[2] = wz0;
      const antherZBias = 0.028;
      const filSegs = isMid ? 3 : 7;
      const aSteps = isMid ? 2 : 4;
      const stamenCount = 6;

      for (let s = 0; s < stamenCount; s++) {
        const angle = (s / 6) * Math.PI * 2 + 0.26;
        const cosA = Math.cos(angle);
        const sinA = Math.sin(angle);
        const spread = 0.46 + (s % 2) * 0.07;
        const microSway = Math.sin(time * 2.5 + spec.windPhase + s) * 0.014 * scale;

        rotateEulerInto(0, 0, 0.03 * scale, pitch, yaw, roll, rotOut);
        p0W[0] = wx0 + rotOut[0]; p0W[1] = wy0 + rotOut[1]; p0W[2] = wz0 + rotOut[2];

        rotateEulerInto(cosA * spread * stamenLen * 0.34, sinA * spread * stamenLen * 0.34, stamenLen * 0.44, pitch, yaw, roll, rotOut);
        p1W[0] = wx0 + rotOut[0]; p1W[1] = wy0 + rotOut[1]; p1W[2] = wz0 + rotOut[2];

        rotateEulerInto(cosA * spread * stamenLen * 0.76, sinA * spread * stamenLen * 0.76 + 0.03 * scale, stamenLen * 0.68, pitch, yaw, roll, rotOut);
        p2W[0] = wx0 + rotOut[0]; p2W[1] = wy0 + rotOut[1]; p2W[2] = wz0 + rotOut[2];

        rotateEulerInto(cosA * spread * stamenLen + microSway, sinA * spread * stamenLen + 0.068 * scale, stamenLen * 0.78, pitch, yaw, roll, rotOut);
        p3W[0] = wx0 + rotOut[0]; p3W[1] = wy0 + rotOut[1]; p3W[2] = wz0 + rotOut[2];

        eng.drawTube(p0W, p1W, p2W, p3W, 1.0, 0.0095 * scale, 0.0070 * scale, filSegs, true);

        const antherLen = scale * 0.132 * stamenExtend;
        const antherW = scale * 0.042 * stamenExtend;
        const tangAngle = angle + Math.PI * 0.5 + 0.32;

        for (let ia = 0; ia <= aSteps; ia++) {
          const u = ia / aSteps;
          const along = (u - 0.5) * antherLen;
          const bulge = Math.sin(u * Math.PI);
          const curve = (u - 0.5) * (u - 0.5) * antherW * 0.85;
          const rx = Math.cos(tangAngle) * along - Math.sin(tangAngle) * curve;
          const ry = Math.sin(tangAngle) * along + Math.cos(tangAngle) * curve;
          const px = -Math.sin(tangAngle) * antherW * bulge;
          const py = Math.cos(tangAngle) * antherW * bulge;

          rotateEulerInto(rx - px, ry - py, 0.014 * scale * bulge, pitch, yaw, roll, rotOut);
          eng.projectToBufferInto(p3W[0] + rotOut[0], p3W[1] + rotOut[1], p3W[2] + rotOut[2], nTmp);
          tubeLX[ia] = nTmp[0]; tubeLY[ia] = nTmp[1]; tubeLZ[ia] = nTmp[2] + antherZBias;

          rotateEulerInto(rx, ry, 0.032 * scale * bulge, pitch, yaw, roll, rotOut);
          eng.projectToBufferInto(p3W[0] + rotOut[0], p3W[1] + rotOut[1], p3W[2] + rotOut[2], nTmp);
          tubeMX[ia] = nTmp[0]; tubeMY[ia] = nTmp[1]; tubeMZ[ia] = nTmp[2] + antherZBias;

          rotateEulerInto(rx + px, ry + py, 0.014 * scale * bulge, pitch, yaw, roll, rotOut);
          eng.projectToBufferInto(p3W[0] + rotOut[0], p3W[1] + rotOut[1], p3W[2] + rotOut[2], nTmp);
          tubeRX[ia] = nTmp[0]; tubeRY[ia] = nTmp[1]; tubeRZ[ia] = nTmp[2] + antherZBias;
          tubeT[ia] = u;
        }

        _anAng = tangAngle;
        for (let ia = 0; ia < aSteps; ia++) {
          _anTa = tubeT[ia]; _anTb = tubeT[ia + 1];
          _anSideMode = 0;
          eng.rasterizeTri(tubeLX[ia], tubeLY[ia], tubeLZ[ia], tubeMX[ia], tubeMY[ia], tubeMZ[ia], tubeMX[ia + 1], tubeMY[ia + 1], tubeMZ[ia + 1], shadeAntherHoisted);
          _anSideMode = 1;
          eng.rasterizeTri(tubeLX[ia], tubeLY[ia], tubeLZ[ia], tubeMX[ia + 1], tubeMY[ia + 1], tubeMZ[ia + 1], tubeLX[ia + 1], tubeLY[ia + 1], tubeLZ[ia + 1], shadeAntherHoisted);
          _anSideMode = 2;
          eng.rasterizeTri(tubeMX[ia], tubeMY[ia], tubeMZ[ia], tubeRX[ia], tubeRY[ia], tubeRZ[ia], tubeRX[ia + 1], tubeRY[ia + 1], tubeRZ[ia + 1], shadeAntherHoisted);
          _anSideMode = 3;
          eng.rasterizeTri(tubeMX[ia], tubeMY[ia], tubeMZ[ia], tubeRX[ia + 1], tubeRY[ia + 1], tubeRZ[ia + 1], tubeMX[ia + 1], tubeMY[ia + 1], tubeMZ[ia + 1], shadeAntherHoisted);
        }
      }

      const pistilLen = stamenLen * 1.18;
      rotateEulerInto(0, 0.025 * scale, pistilLen * 0.48, pitch, yaw, roll, rotOut);
      p1W[0] = wx0 + rotOut[0]; p1W[1] = wy0 + rotOut[1]; p1W[2] = wz0 + rotOut[2];
      rotateEulerInto(0, 0.055 * scale, pistilLen * 0.88, pitch, yaw, roll, rotOut);
      p2W[0] = wx0 + rotOut[0]; p2W[1] = wy0 + rotOut[1]; p2W[2] = wz0 + rotOut[2];
      rotateEulerInto(0, 0.08 * scale, pistilLen, pitch, yaw, roll, rotOut);
      p3W[0] = wx0 + rotOut[0]; p3W[1] = wy0 + rotOut[1]; p3W[2] = wz0 + rotOut[2];
      eng.drawTube(p0W, p1W, p2W, p3W, 1.0, 0.0095 * scale, 0.0125 * scale, isMid ? 4 : 6, true);

      const lobeR = scale * 0.024 * stamenExtend;
      for (let l = 0; l < 3; l++) {
        const la = (l / 3) * Math.PI * 2;
        rotateEulerInto(Math.cos(la) * lobeR, 0.08 * scale + Math.sin(la) * lobeR, pistilLen + 0.012 * scale, pitch, yaw, roll, rotOut);
        eng.projectToBufferInto(wx0 + rotOut[0], wy0 + rotOut[1], wz0 + rotOut[2], nTmp);
        const lx = nTmp[0], ly = nTmp[1], lz = nTmp[2] + antherZBias;
        const lSize = 1.65;
        eng.rasterizeTri(lx, ly - lSize, lz, lx - lSize, ly + lSize, lz, lx + lSize, ly + lSize, lz, shadeStigmaHoisted);
      }
    }
  }

  return { drawBud, drawBloom };
}

export function createScene(eng, variantKey = "white") {
  const {
    cam, rotOut, projOut, bezOut, nTmp, anchorPosTmp,
  } = eng;
  const lilyStamp = createLilyStamp(eng);

  const isMixed = variantKey === "bouquet";
  const singleTheme = LILY_THEMES[variantKey] || LILY_THEMES.white;
  const bloomThemes = LILY_BLOOMS.map((_, idx) =>
    isMixed ? LILY_THEMES[BOUQUET_BLOOM_COLORS[idx % BOUQUET_BLOOM_COLORS.length]] : singleTheme
  );
  const budThemes = LILY_BUDS.map((_, idx) =>
    isMixed ? LILY_THEMES[BOUQUET_BUD_COLORS[idx % BOUQUET_BUD_COLORS.length]] : singleTheme
  );
  const activeBloomTextures = LILY_BLOOMS.map((_, idx) => BLOOM_TEXTURES_BY_THEME[bloomThemes[idx].key][idx]);

  const stemSprings = createSpringArray(LILY_STEMS.length);
  const budSprings = new Float32Array(LILY_BUDS.length * B_STRIDE);
  const bloomSprings = createSpringArray(LILY_BLOOMS.length);
  const tepalSprings = createSpringArray(LILY_BLOOMS.length * 6);
  const leafSprings = createSpringArray(LILY_LEAVES.length);
  const bloomEmitCooldown = new Float32Array(LILY_BLOOMS.length);

  const stemP0 = LILY_STEMS.map((s) => new Float32Array(s.p0));
  const stemP1 = LILY_STEMS.map((s) => new Float32Array(s.p1));
  const stemP2 = LILY_STEMS.map((s) => new Float32Array(s.p2));
  const stemP3 = LILY_STEMS.map((s) => new Float32Array(s.p3));
  const stemGrow = new Float32Array(LILY_STEMS.length);

  const budStemAnchor = LILY_BUDS.map(() => new Float32Array(3));
  const budSocketPos = LILY_BUDS.map((b) => new Float32Array(b.headPos));
  const budPedC1 = LILY_BUDS.map(() => new Float32Array(3));
  const budPedC2 = LILY_BUDS.map((b) => new Float32Array(b.headPos));
  const budPedGrow = new Float32Array(LILY_BUDS.length);
  const budWindPitch = new Float32Array(LILY_BUDS.length);
  const budWindYaw = new Float32Array(LILY_BUDS.length);
  const budRollOffset = new Float32Array(LILY_BUDS.length);
  const budStemBrushForce = LILY_STEMS.map(() => new Float32Array(4));
  const _budAxis = new Float32Array(3);
  const _stemTipRef = new Float32Array(3);
  const _pedC1 = new Float32Array(3);
  const _pedC2 = new Float32Array(3);
  const _pedTip = new Float32Array(3);
  const _anchorTan = new Float32Array(3);

  function drawBud(wx0, wy0, wz0, spec, swellGrow, windPitch, windYaw, rollOffset = 0, theme = singleTheme) {
    lilyStamp.drawBud(wx0, wy0, wz0, spec, swellGrow, windPitch, windYaw, rollOffset, theme);
  }

  function drawLilyBloom(bloomIdx, wx0, wy0, wz0, spec, openProgress, windPitch, windYaw, time) {
    lilyStamp.drawBloom(
      bloomIdx, wx0, wy0, wz0, spec, openProgress, windPitch, windYaw, time,
      tepalSprings, bloomIdx * 6, bloomThemes[bloomIdx], activeBloomTextures[bloomIdx], "hero"
    );
  }

  function update(info, interaction) {
    const {
      safeDt, time, bloomBrushR, petalBrushR, touchImpulseMul, speedRef,
      subSteps, subDt, ptrSpeed, pollenThreshSpeed,
    } = info;

    for (let i = 0; i < LILY_STEMS.length; i++) {
      budStemBrushForce[i].fill(0);
    }

    for (let i = 0; i < LILY_BUDS.length; i++) {
      const bud = LILY_BUDS[i];
      const si = bud.stemIndex;
      const pedGrow = easeOutCubic(clamp((time - bud.growDelay) / 0.95, 0, 1));
      budPedGrow[i] = pedGrow;
      if (pedGrow <= 0.05) continue;

      const bOff = i * B_STRIDE;
      const pitchOffset = budSprings[bOff];
      const rollOffset = budSprings[bOff + 1];
      const swellGrow = easeOutCubic(clamp((time - bud.swellDelay) / bud.swellDuration, 0, 1));
      const len = bud.length * (0.42 + 0.58 * swellGrow);
      const wPitch = Math.sin(time * 1.1 + bud.windPhase) * 0.04;
      const wYaw = Math.cos(time * 0.9 + bud.windPhase) * 0.05;

      rotateEulerInto(0, len * 0.55, 0, bud.pitch + wPitch + pitchOffset, bud.yaw + wYaw, bud.roll + rollOffset, rotOut);
      eng.projectToScreenInto(budSocketPos[i][0] + rotOut[0], budSocketPos[i][1] + rotOut[1], budSocketPos[i][2] + rotOut[2], projOut);

      const bfBud = eng.computeBrushForce(projOut[0], projOut[1], interaction, bloomBrushR, 10.6 * touchImpulseMul, 6.8 * touchImpulseMul, speedRef);
      budStemBrushForce[si][0] += bfBud[0] * 0.98;
      budStemBrushForce[si][1] += bfBud[1] * 0.78;
      budStemBrushForce[si][2] += bfBud[2] * 0.98;
      budStemBrushForce[si][3] += bfBud[3] * 0.85;

      const cosBY = Math.cos(bud.yaw + wYaw);
      const sinBY = Math.sin(bud.yaw + wYaw);
      const localFx = bfBud[0] * cosBY - bfBud[2] * sinBY;
      const localFz = bfBud[0] * sinBY + bfBud[2] * cosBY;
      const fPitch = clamp(localFz * 0.95 - bfBud[1] * 0.28, -26, 26);
      const fRoll = clamp(-localFx * 1.15, -26, 26);
      for (let st = 0; st < subSteps; st++) {
        stepBudPivotSpring(budSprings, i, 44, 4.9, fPitch, fRoll, subDt, 0.56);
      }
    }

    for (let i = 0; i < LILY_STEMS.length; i++) {
      const s = LILY_STEMS[i];
      const sNorm = easeOutCubic(clamp((time - s.growDelay) / s.growDuration, 0, 1));
      stemGrow[i] = mapArcLengthToT(STEM_LUTS[i], sNorm);

      const sx = s.p2[0] + eng.sampleBreeze(time, s.p2[1], s.windPhase);
      eng.projectToScreenInto(sx, s.p2[1], s.p2[2], projOut);
      const bf = eng.computeBrushForce(projOut[0], projOut[1], interaction, bloomBrushR, 7.0 * touchImpulseMul, 4.9 * touchImpulseMul, speedRef);
      const totalFx = bf[0] + budStemBrushForce[i][0];
      const totalFy = bf[1] + budStemBrushForce[i][1];
      const totalFz = bf[2] + budStemBrushForce[i][2];
      const totalFb = bf[3] + budStemBrushForce[i][3];

      for (let st = 0; st < subSteps; st++) {
        stepSpring(stemSprings, i, 34, 4.5, totalFx, totalFy, totalFz, totalFb, subDt, 0.24, 0.45);
      }

      const off = i * S_STRIDE;
      const spX = stemSprings[off], spY = stemSprings[off + 1], spZ = stemSprings[off + 2];

      stemP1[i][0] = s.p1[0] + eng.sampleBreeze(time, s.p1[1], s.windPhase) + spX * 0.28;
      stemP1[i][1] = s.p1[1] + spY * 0.22;
      stemP1[i][2] = s.p1[2] + spZ * 0.28;

      stemP2[i][0] = s.p2[0] + eng.sampleBreeze(time, s.p2[1], s.windPhase) + spX * 0.68;
      stemP2[i][1] = s.p2[1] + spY * 0.55;
      stemP2[i][2] = s.p2[2] + spZ * 0.68;

      stemP3[i][0] = s.p3[0] + eng.sampleBreeze(time, s.p3[1], s.windPhase) + spX;
      stemP3[i][1] = s.p3[1] + spY * 0.80;
      stemP3[i][2] = s.p3[2] + spZ;
    }

    for (let i = 0; i < LILY_BUDS.length; i++) {
      const bud = LILY_BUDS[i];
      const si = bud.stemIndex;
      const bOff = i * B_STRIDE;
      const pedGrow = budPedGrow[i];

      const anchorT = clamp(Math.min(bud.branchT, stemGrow[si]), 0, 1);
      evalCubicInto(stemP0[si], stemP1[si], stemP2[si], stemP3[si], anchorT, budStemAnchor[i]);
      evalCubicTanInto(stemP0[si], stemP1[si], stemP2[si], stemP3[si], anchorT, _stemTipRef);
      normalizeVec(_stemTipRef[0], _stemTipRef[1], _stemTipRef[2], _stemTipRef);

      const sOff = si * S_STRIDE;
      const spX = stemSprings[sOff], spY = stemSprings[sOff + 1], spZ = stemSprings[sOff + 2];
      const dRestX = bud.headPos[0] - LILY_STEMS[si].p3[0];
      const dRestY = bud.headPos[1] - LILY_STEMS[si].p3[1];
      const dRestZ = bud.headPos[2] - LILY_STEMS[si].p3[2];
      const swayDeltaX =
        eng.sampleBreeze(time, bud.headPos[1], bud.windPhase) -
        eng.sampleBreeze(time, LILY_STEMS[si].p3[1], LILY_STEMS[si].windPhase);
      const slopeDroopY = -(spX * spX + spZ * spZ) * 0.22;

      const sxFull = budStemAnchor[i][0] + dRestX + swayDeltaX + spX * 0.06;
      const syFull = budStemAnchor[i][1] + dRestY + spY * 0.05 + slopeDroopY;
      const szFull = budStemAnchor[i][2] + dRestZ + spZ * 0.06;

      budSocketPos[i][0] = lerp(budStemAnchor[i][0], sxFull, pedGrow);
      budSocketPos[i][1] = lerp(budStemAnchor[i][1], syFull, pedGrow);
      budSocketPos[i][2] = lerp(budStemAnchor[i][2], szFull, pedGrow);

      const windPitch = Math.sin(time * 1.1 + bud.windPhase) * 0.04 + budSprings[bOff];
      const windYaw = Math.cos(time * 0.9 + bud.windPhase) * 0.05;
      const rollOff = budSprings[bOff + 1];
      budWindPitch[i] = windPitch;
      budWindYaw[i] = windYaw;
      budRollOffset[i] = rollOff;

      rotateEulerInto(0, 1, 0, bud.pitch + windPitch, bud.yaw + windYaw, bud.roll + rollOff, _budAxis);
      const span = Math.hypot(
        budSocketPos[i][0] - budStemAnchor[i][0],
        budSocketPos[i][1] - budStemAnchor[i][1],
        budSocketPos[i][2] - budStemAnchor[i][2]
      );
      const ctrlLen = span * 0.42;
      budPedC1[i][0] = budStemAnchor[i][0] + _stemTipRef[0] * ctrlLen;
      budPedC1[i][1] = budStemAnchor[i][1] + _stemTipRef[1] * ctrlLen;
      budPedC1[i][2] = budStemAnchor[i][2] + _stemTipRef[2] * ctrlLen;
      budPedC2[i][0] = budSocketPos[i][0] - _budAxis[0] * ctrlLen;
      budPedC2[i][1] = budSocketPos[i][1] - _budAxis[1] * ctrlLen;
      budPedC2[i][2] = budSocketPos[i][2] - _budAxis[2] * ctrlLen;
    }

    for (let i = 0; i < LILY_LEAVES.length; i++) {
      const leaf = LILY_LEAVES[i];
      const si = leaf.stemIndex;
      if (stemGrow[si] < leaf.t + 0.05) continue;
      evalCubicInto(stemP0[si], stemP1[si], stemP2[si], stemP3[si], leaf.t, bezOut);
      const lx = bezOut[0] + leaf.side * leaf.len * 0.62 * Math.cos(leaf.yaw);
      const ly = bezOut[1] + leaf.len * 0.14;
      eng.projectToScreenInto(lx, ly, bezOut[2], projOut);
      const bf = eng.computeBrushForce(projOut[0], projOut[1], interaction, petalBrushR, 10.0 * touchImpulseMul, 8.6 * touchImpulseMul, speedRef);
      for (let st = 0; st < subSteps; st++) {
        stepSpring(leafSprings, i, 46, 5.2, bf[0], bf[1], bf[2], bf[3], subDt, 0.20, 0.92);
      }
    }

    for (let bIdx = 0; bIdx < LILY_BLOOMS.length; bIdx++) {
      const bloom = LILY_BLOOMS[bIdx];
      const bOff = bIdx * S_STRIDE;
      if (bloomEmitCooldown[bIdx] > 0) {
        bloomEmitCooldown[bIdx] = Math.max(0, bloomEmitCooldown[bIdx] - safeDt);
      }

      const wx = bloom.headPos[0] + eng.sampleBreeze(time, bloom.headPos[1], bloom.windPhase);
      const wz = bloom.headPos[2] + Math.cos(time * 0.78 + bloom.windPhase) * 0.015;
      eng.projectToScreenInto(wx, bloom.headPos[1], wz, projOut);

      const bfHead = eng.computeBrushForce(projOut[0], projOut[1], interaction, bloomBrushR, 12.8 * touchImpulseMul, 7.8 * touchImpulseMul, speedRef);
      for (let st = 0; st < subSteps; st++) {
        stepSpring(bloomSprings, bIdx, 36, 4.5, bfHead[0], bfHead[1], bfHead[2], bfHead[3], subDt, 0.30, 0.88);
      }

      const hWx = wx + bloomSprings[bOff];
      const hWy = bloom.headPos[1] + bloomSprings[bOff + 1];
      const hWz = wz + bloomSprings[bOff + 2];
      const hBend = bloomSprings[bOff + 6];
      const openP = clamp((time - bloom.openDelay) / bloom.openDuration, 0, 1);

      if (
        openP > 0.35 &&
        interaction &&
        interaction.pointerActive &&
        ptrSpeed > pollenThreshSpeed &&
        bloomEmitCooldown[bIdx] <= 0
      ) {
        const dScreen = Math.hypot(interaction.pointerX - projOut[0], interaction.pointerY - projOut[1]);
        if (dScreen < bloomBrushR * 1.05) {
          const emitCount = 2 + Math.floor(clamp((ptrSpeed - pollenThreshSpeed) / 260, 0, 1) * 3.2);
          eng.spawnPollenBurst(hWx, hWy, hWz, interaction.ptrVx, interaction.ptrVy, bloom.scale, emitCount, 0);
          bloomEmitCooldown[bIdx] = 0.09;
        }
      }

      if (openP > 0.1) {
        for (let p = 0; p < 6; p++) {
          const radA = (p / 6) * Math.PI * 2 - Math.PI / 2;
          const midR = bloom.scale * 0.62 * (0.4 + 0.6 * openP);
          rotateEulerInto(
            Math.cos(radA) * midR,
            Math.sin(radA) * midR,
            bloom.scale * 0.15,
            bloom.pitch,
            bloom.yaw + hBend * 0.85,
            bloom.roll,
            rotOut
          );
          eng.projectToScreenInto(hWx + rotOut[0], hWy + rotOut[1], hWz + rotOut[2], projOut);
          const bfTepal = eng.computeBrushForce(projOut[0], projOut[1], interaction, petalBrushR, 11.2 * touchImpulseMul, 9.4 * touchImpulseMul, speedRef);
          const tpIdx = bIdx * 6 + p;
          for (let st = 0; st < subSteps; st++) {
            stepSpring(tepalSprings, tpIdx, 50, 5.2, bfTepal[0], bfTepal[1], bfTepal[2], bfTepal[3], subDt, 0.19, 1.05);
          }
        }
      }
    }
  }

  function render(time) {
    const scale = eng.getLayout().scale;

    for (let i = 0; i < LILY_STEMS.length; i++) {
      eng.drawTube(stemP0[i], stemP1[i], stemP2[i], stemP3[i], stemGrow[i], LILY_STEMS[i].radius, LILY_STEMS[i].radius * 0.72, 16, false, true);
    }

    for (let i = 0; i < LILY_LEAVES.length; i++) {
      const leaf = LILY_LEAVES[i];
      const si = leaf.stemIndex;
      if (stemGrow[si] < leaf.t + 0.05) continue;
      const leafGrow = easeOutCubic(clamp((time - leaf.delay) / 1.35, 0, 1));
      evalCubicInto(stemP0[si], stemP1[si], stemP2[si], stemP3[si], leaf.t, anchorPosTmp);
      eng.drawLeaf(i, anchorPosTmp[0], anchorPosTmp[1], anchorPosTmp[2], leaf, leafGrow, time, leafSprings);

      if (i === 5 && leafGrow > 0.85) {
        const u = 0.68;
        const len = leaf.len * leafGrow;
        const windTip = Math.sin(time * 1.42 + leaf.t * 4 + leaf.side) * 0.018;
        const sOff = i * S_STRIDE;
        eng.pushDewdrop({
          x: anchorPosTmp[0] + leaf.side * u * len * Math.cos(leaf.yaw) + (windTip + leafSprings[sOff]) * u * u,
          y: anchorPosTmp[1] + Math.sin(u * Math.PI * 0.78) * len * 0.36 - u * u * leaf.droop * len * 1.15 + windTip * 0.4 * u + leafSprings[sOff + 1] * u * u + 0.012,
          z: anchorPosTmp[2] + Math.sin(u * Math.PI * 0.6) * len * 0.35 * Math.sin(leaf.yaw) + leafSprings[sOff + 2] * u * u + 0.012,
          phase: 0.4,
          glyph: "*",
        });
      }
    }

    for (let i = 0; i < LILY_BUDS.length; i++) {
      const bud = LILY_BUDS[i];
      const pedGrow = budPedGrow[i];
      if (pedGrow <= 0.05) continue;

      const si = bud.stemIndex;
      const stemTipR = LILY_STEMS[si].radius * 0.72;
      eng.drawTube(budStemAnchor[i], budPedC1[i], budPedC2[i], budSocketPos[i], 1.0, stemTipR, 0.0092, 6, false);

      const swellGrow = easeOutCubic(clamp((time - bud.swellDelay) / bud.swellDuration, 0, 1));
      const bx = budSocketPos[i][0], by = budSocketPos[i][1], bz = budSocketPos[i][2];
      drawBud(bx, by, bz, bud, swellGrow, budWindPitch[i], budWindYaw[i], budRollOffset[i], budThemes[i]);

      eng.projectToScreenInto(bx, by, bz, projOut);
      eng.pushAnchor({
        id: bud.id,
        kind: "bud",
        species: "lily",
        worldPos: [bx, by, bz],
        screenX: projOut[0],
        screenY: projOut[1],
        z: projOut[2],
        scale: bud.length * scale,
        openProgress: swellGrow,
      });
    }

    for (let i = 0; i < LILY_BLOOMS.length; i++) {
      const bloom = LILY_BLOOMS[i];
      const si = bloom.stemIndex;
      const pedGrow = easeOutCubic(clamp((time - bloom.growDelay) / 1.05, 0, 1));
      if (pedGrow <= 0.05) continue;

      evalCubicInto(stemP0[si], stemP1[si], stemP2[si], stemP3[si], bloom.branchT, anchorPosTmp);
      evalCubicTanInto(stemP0[si], stemP1[si], stemP2[si], stemP3[si], bloom.branchT, _anchorTan);
      normalizeVec(_anchorTan[0], _anchorTan[1], _anchorTan[2], _anchorTan);

      const bOff = i * S_STRIDE;
      const swayX = eng.sampleBreeze(time, bloom.headPos[1], bloom.windPhase);
      const swayZ = Math.cos(time * 0.78 + bloom.windPhase) * 0.015;
      _pedTip[0] = bloom.headPos[0] + swayX + bloomSprings[bOff];
      _pedTip[1] = bloom.headPos[1] + bloomSprings[bOff + 1];
      _pedTip[2] = bloom.headPos[2] + swayZ + bloomSprings[bOff + 2];

      const openProgress = clamp((time - bloom.openDelay) / bloom.openDuration, 0, 1);
      const windPitch = Math.sin(time * 1.05 + bloom.windPhase) * 0.045 - bloomSprings[bOff + 1] * 2.2;
      const windYaw = Math.cos(time * 0.85 + bloom.windPhase) * 0.055 + bloomSprings[bOff + 6] * 0.95;

      const span = Math.hypot(_pedTip[0] - anchorPosTmp[0], _pedTip[1] - anchorPosTmp[1], _pedTip[2] - anchorPosTmp[2]);
      _pedC1[0] = anchorPosTmp[0] + _anchorTan[0] * span * 0.44;
      _pedC1[1] = anchorPosTmp[1] + _anchorTan[1] * span * 0.56;
      _pedC1[2] = anchorPosTmp[2] + _anchorTan[2] * span * 0.44;

      rotateEulerInto(0, -0.34, -1.0, bloom.pitch + windPitch, bloom.yaw + windYaw, bloom.roll, rotOut);
      normalizeVec(rotOut[0], rotOut[1], rotOut[2], rotOut);
      _pedC2[0] = _pedTip[0] + rotOut[0] * span * 0.42;
      _pedC2[1] = _pedTip[1] + rotOut[1] * span * 0.42;
      _pedC2[2] = _pedTip[2] + rotOut[2] * span * 0.42;

      eng.drawTube(anchorPosTmp, _pedC1, _pedC2, _pedTip, pedGrow, 0.0112, 0.0092, 8, false);

      evalCubicInto(anchorPosTmp, _pedC1, _pedC2, _pedTip, pedGrow, bezOut);
      const bx = bezOut[0], by = bezOut[1], bz = bezOut[2];

      if (openProgress <= 0.01) {
        const preBudGrow = easeOutCubic(clamp((pedGrow - 0.40) / 0.60, 0, 1));
        if (preBudGrow > 0.05) {
          drawBud(
            bx, by, bz,
            {
              length: bloom.scale * 0.62,
              radius: bloom.scale * 0.135,
              pitch: bloom.pitch + Math.PI * 0.22,
              yaw: bloom.yaw,
              roll: bloom.roll,
            },
            preBudGrow,
            windPitch,
            windYaw,
            0,
            bloomThemes[i]
          );
        }
      } else {
        drawLilyBloom(i, bx, by, bz, bloom, openProgress, windPitch, windYaw, time);

        if (openProgress > 0.82 && (i === 0 || i === 1)) {
          const pIdx = i === 1 ? 4 : 2;
          const u = i === 1 ? 0.80 : 0.76;
          const tpOff = (i * 6 + pIdx) * S_STRIDE;
          const radialA = (pIdx / 6) * Math.PI * 2 - Math.PI / 2 + tepalSprings[tpOff + 6] * 0.25;
          const localR = bloom.scale * 0.86 * u;
          const lat = bloom.scale * (i === 1 ? 0.16 : -0.15);
          rotateEulerInto(
            Math.cos(radialA) * localR - Math.sin(radialA) * lat,
            Math.sin(radialA) * localR + Math.cos(radialA) * lat,
            bloom.scale * 0.10,
            bloom.pitch + windPitch,
            bloom.yaw + windYaw,
            bloom.roll,
            rotOut
          );
          eng.pushDewdrop({
            x: bx + rotOut[0] + tepalSprings[tpOff] * u * u,
            y: by + rotOut[1] + tepalSprings[tpOff + 1] * u * u,
            z: bz + rotOut[2] + tepalSprings[tpOff + 2] * u * u,
            phase: i * 1.9 + 1.2,
            glyph: i === 1 ? "✦" : "*",
          });
        }
      }

      eng.projectToScreenInto(bx, by, bz, projOut);
      eng.pushAnchor({
        id: bloom.id,
        kind: "bloom",
        species: "lily",
        worldPos: [bx, by, bz],
        screenX: projOut[0],
        screenY: projOut[1],
        z: projOut[2],
        scale: bloom.scale * scale,
        openProgress,
      });
    }

    return stemGrow[0];
  }

  function resetPhysics() {
    stemSprings.fill(0);
    budSprings.fill(0);
    bloomSprings.fill(0);
    tepalSprings.fill(0);
    leafSprings.fill(0);
    bloomEmitCooldown.fill(0);
    for (let i = 0; i < budStemBrushForce.length; i++) {
      budStemBrushForce[i].fill(0);
    }
  }

  return {
    metadata: METADATA,
    layoutProfile: LAYOUT_PROFILE,
    hullPts: LILY_HULL_PTS,
    update,
    render,
    resetPhysics,
    getRootGrow: () => stemGrow[0],
  };
}
