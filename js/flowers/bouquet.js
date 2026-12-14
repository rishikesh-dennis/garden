// 5-Layer Interactive ASCII Botanical Florist Bouquet
// Supports curated color-harmonized presets + interactive custom recipe builder

import {
  KIND_BG,
  KIND_WRAP,
  KIND_RIBBON,
  KEY_DIR,
  RIM_DIR,
  S_STRIDE,
  clamp,
  lerp,
  smoothstep,
  easeOutCubic,
  hash2D,
  normalizeVec,
  rotateEulerInto,
  evalCubicInto,
  createSpringArray,
  stepSpring,
} from "../flora-engine.js";
import { LILY_THEMES, getLilyStampTextures, createLilyStamp } from "./lilies.js";
import {
  PINK_CARN_THEME,
  getGoldCarnTheme,
  getLavenderCarnTheme,
  createCarnationStamp,
} from "./carnations.js";
import { RED_CARN_THEME } from "./carnations-red.js";
import { WHITE_CARN_THEME } from "./carnations-white.js";
import {
  PINK_ROSE_THEME,
  getGoldRoseTheme,
  getLavenderRoseTheme,
  createRoseStamp,
} from "./roses.js";
import { RED_ROSE_THEME } from "./roses-red.js";
import { WHITE_ROSE_THEME } from "./roses-white.js";

export const METADATA = {
  id: "bouquet",
  label: "[ bouquet ]",
  subtitle: "Custom Florist — Velvet & Blush",
  title: "Garden Gift — Handcrafted Bouquet",
};

export const LAYOUT_PROFILE = {
  scaleDivW: 0.80,
  scaleDivH: 1.04,
  maxScale: 685,
};

export const BOUQUET_HULL_PTS = [
  [-0.48, 0.02, -0.22],
  [0.48, 0.02, -0.22],
  [-0.48, 0.98, -0.22],
  [0.48, 0.98, -0.22],
  [-0.48, 0.02, 0.36],
  [0.48, 0.02, 0.36],
  [-0.48, 0.98, 0.36],
  [0.48, 0.98, 0.36],
];

export const CUSTOM_BOUQUET_STORAGE = "garden_custom_bouquet";

// Unified registry of every (species, colorVariant) in the garden + bouquet harmonies
export const BOUQUET_CATALOG = [
  { id: "lilies:white", species: "lily", colorKey: "white", label: "pearl lily", swatch: "#f8fafc", accent: "#fda4af", glyph: "✿" },
  { id: "lilies:pink", species: "lily", colorKey: "pink", label: "stargazer lily", swatch: "#ec4899", accent: "#fbcfe8", glyph: "✿" },
  { id: "lilies:gold", species: "lily", colorKey: "gold", label: "golden lily", swatch: "#fbbf24", accent: "#fde047", glyph: "✿" },
  { id: "lilies:lilac", species: "lily", colorKey: "lilac", label: "lilac lily", swatch: "#c084fc", accent: "#e9d5ff", glyph: "✿" },

  { id: "carnations:pink", species: "carnation", colorKey: "pink", label: "pink carnation", swatch: "#fda4af", accent: "#ffe4e6", glyph: "*" },
  { id: "carnations:red", species: "carnation", colorKey: "red", label: "red carnation", swatch: "#ef4444", accent: "#fca5a5", glyph: "*" },
  { id: "carnations:white", species: "carnation", colorKey: "white", label: "white carnation", swatch: "#f8fafc", accent: "#cbd5e1", glyph: "*" },
  { id: "carnations:gold", species: "carnation", colorKey: "gold", label: "gold carnation", swatch: "#fde047", accent: "#fef9c3", glyph: "*" },
  { id: "carnations:lavender", species: "carnation", colorKey: "lavender", label: "lilac carnation", swatch: "#d8b4fe", accent: "#f3e8ff", glyph: "*" },

  { id: "roses:red", species: "rose", colorKey: "red", label: "crimson rose", swatch: "#e11d48", accent: "#fb7185", glyph: "@" },
  { id: "roses:pink", species: "rose", colorKey: "pink", label: "pastel rose", swatch: "#fb7185", accent: "#ffe4e6", glyph: "@" },
  { id: "roses:white", species: "rose", colorKey: "white", label: "ivory rose", swatch: "#fafcff", accent: "#fef9c3", glyph: "@" },
  { id: "roses:gold", species: "rose", colorKey: "gold", label: "champagne rose", swatch: "#fbbf24", accent: "#fef08a", glyph: "@" },
  { id: "roses:lavender", species: "rose", colorKey: "lavender", label: "twilight rose", swatch: "#c084fc", accent: "#e9d5ff", glyph: "@" },
];

export const BABYS_BREATH_STYLES = [
  {
    id: "pearl",
    label: "pearl white",
    colors: ["#ffffff", "#f8fafc", "#e2e8f0"],
    rgbs: [[255, 255, 255], [248, 250, 252], [226, 232, 240]],
    twigDeep: [54, 108, 44],
    twigHigh: [122, 212, 134],
    pollenOffset: 9,
  },
  {
    id: "blush",
    label: "blush rose",
    colors: ["#f8fafc", "#fbcfe8", "#f9a8d4", "#ffe4e6"],
    rgbs: [[248, 250, 252], [251, 207, 232], [249, 168, 212], [255, 228, 230]],
    twigDeep: [52, 114, 48],
    twigHigh: [134, 239, 172],
    pollenOffset: 15,
  },
  {
    id: "gold",
    label: "champagne gold",
    colors: ["#fef3c7", "#fde68a", "#fffbeb", "#f8fafc"],
    rgbs: [[254, 243, 199], [253, 230, 138], [255, 251, 235], [248, 250, 252]],
    twigDeep: [77, 124, 15],
    twigHigh: [163, 230, 53],
    pollenOffset: 18,
  },
  {
    id: "twilight",
    label: "twilight pastel",
    colors: ["#e9d5ff", "#d8b4fe", "#fbcfe8", "#bae6fd", "#f8fafc"],
    rgbs: [[233, 213, 255], [216, 180, 254], [251, 207, 232], [186, 230, 253], [248, 250, 252]],
    twigDeep: [59, 110, 92],
    twigHigh: [159, 209, 190],
    pollenOffset: 21,
  },
  {
    id: "rainbow",
    label: "rainbow pastel",
    colors: ["#fbcfe8", "#fde68a", "#e9d5ff", "#bae6fd", "#bbf7d0"],
    rgbs: [[251, 207, 232], [253, 230, 138], [233, 213, 255], [186, 230, 253], [187, 247, 208]],
    twigDeep: [66, 124, 58],
    twigHigh: [134, 239, 172],
    pollenOffset: 24,
  },
  {
    id: "none",
    label: "none",
    colors: [],
    rgbs: [],
    twigDeep: [54, 108, 44],
    twigHigh: [122, 212, 134],
    pollenOffset: 12,
  },
];

export const WRAP_STYLES = [
  {
    id: "ivory-crimson",
    label: "ivory & crimson",
    paperFront: [238, 230, 216],
    paperShade: [176, 162, 144],
    paperRim: [252, 248, 240],
    paperLiner: [76, 48, 44],
    ribbonDeep: [136, 14, 48],
    ribbonMid: [212, 24, 68],
    ribbonHigh: [251, 113, 133],
    leafDeep: [10, 68, 46],
    leafMid: [18, 126, 78],
    leafHigh: [74, 222, 128],
    glaucous: false,
  },
  {
    id: "kraft-gold",
    label: "kraft & gold",
    paperFront: [216, 186, 144],
    paperShade: [148, 116, 76],
    paperRim: [242, 224, 194],
    paperLiner: [74, 52, 30],
    ribbonDeep: [168, 86, 6],
    ribbonMid: [234, 146, 14],
    ribbonHigh: [253, 224, 71],
    leafDeep: [20, 83, 45],
    leafMid: [38, 136, 64],
    leafHigh: [112, 210, 116],
    glaucous: false,
  },
  {
    id: "twilight-lilac",
    label: "twilight & lilac",
    paperFront: [208, 214, 232],
    paperShade: [132, 142, 168],
    paperRim: [238, 242, 252],
    paperLiner: [44, 40, 68],
    ribbonDeep: [107, 33, 168],
    ribbonMid: [176, 108, 246],
    ribbonHigh: [233, 213, 255],
    leafDeep: [28, 78, 66],
    leafMid: [64, 136, 116],
    leafHigh: [144, 212, 192],
    glaucous: true,
  },
  {
    id: "obsidian-silver",
    label: "obsidian & silver",
    paperFront: [82, 86, 100],
    paperShade: [46, 48, 60],
    paperRim: [152, 162, 184],
    paperLiner: [22, 24, 32],
    ribbonDeep: [100, 116, 139],
    ribbonMid: [186, 198, 216],
    ribbonHigh: [248, 250, 252],
    leafDeep: [14, 74, 52],
    leafMid: [30, 128, 84],
    leafHigh: [94, 212, 148],
    glaucous: false,
  },
];

export const BOUQUET_PRESETS = [
  {
    id: "velvet-blush",
    buttonLabel: "[ 01 · velvet & blush ]",
    subtitle: "Custom Florist — Velvet & Blush",
    accent: "#fda4af",
    weights: {
      "roses:red": 4,
      "roses:pink": 3,
      "roses:white": 2,
      "carnations:pink": 3,
      "carnations:red": 2,
      "carnations:white": 2,
      "lilies:pink": 3,
      "lilies:white": 2,
    },
    babysBreath: "blush",
    wrap: "ivory-crimson",
  },
  {
    id: "sunlit-gold",
    buttonLabel: "[ 02 · sunlit gold & ivory ]",
    subtitle: "Custom Florist — Sunlit Gold & Ivory",
    accent: "#fde047",
    weights: {
      "lilies:gold": 5,
      "roses:gold": 4,
      "roses:white": 4,
      "carnations:gold": 4,
      "carnations:white": 4,
    },
    babysBreath: "gold",
    wrap: "kraft-gold",
  },
  {
    id: "twilight-pastel",
    buttonLabel: "[ 03 · twilight pastel ]",
    subtitle: "Custom Florist — Twilight Pastel",
    accent: "#d8b4fe",
    weights: {
      "lilies:lilac": 3,
      "lilies:pink": 2,
      "lilies:white": 2,
      "roses:lavender": 3,
      "roses:pink": 3,
      "roses:white": 2,
      "carnations:lavender": 3,
      "carnations:pink": 2,
      "carnations:white": 2,
    },
    babysBreath: "twilight",
    wrap: "twilight-lilac",
  },
];

const BABYS_BY_ID = new Map(BABYS_BREATH_STYLES.map((s) => [s.id, s]));
const WRAP_BY_ID = new Map(WRAP_STYLES.map((w) => [w.id, w]));
const PRESET_BY_ID = new Map(BOUQUET_PRESETS.map((p) => [p.id, p]));
const CATALOG_BY_ID = new Map(BOUQUET_CATALOG.map((c) => [c.id, c]));

// 34 Carefully Sculpted Florist Dome Slots across Layers 2, 3 & 5:
// - 6 Layer-5 foreground hero focal slots
// - 9 Layer-2 upper crown arch slots (-32° to +32°)
// - 19 Layer-3 lush mid-dome cushion & lateral cheek slots
const DOME_SLOTS = [
  // Layer 5: 6 Foreground Hero Focal Blooms (lod: "hero")
  { layer: 5, lod: "hero", x: -0.01, y: 0.65, z: 0.30, pitch: 1.04, yaw: -0.02, roll: 0.04, scaleMul: 1.12, delay: 0.00 },
  { layer: 5, lod: "hero", x: -0.18, y: 0.56, z: 0.27, pitch: 0.96, yaw: -0.24, roll: -0.12, scaleMul: 1.08, delay: 0.08 },
  { layer: 5, lod: "hero", x:  0.19, y: 0.55, z: 0.27, pitch: 0.94, yaw:  0.24, roll:  0.12, scaleMul: 1.08, delay: 0.12 },
  { layer: 5, lod: "hero", x: -0.09, y: 0.40, z: 0.31, pitch: 0.78, yaw: -0.16, roll: -0.08, scaleMul: 1.05, delay: 0.16 },
  { layer: 5, lod: "hero", x:  0.09, y: 0.39, z: 0.31, pitch: 0.78, yaw:  0.16, roll:  0.08, scaleMul: 1.05, delay: 0.20 },
  { layer: 5, lod: "hero", x:  0.00, y: 0.51, z: 0.35, pitch: 0.92, yaw:  0.02, roll: -0.04, scaleMul: 1.10, delay: 0.24 },

  // Layer 2: 9 Upper Crown Arch Slots (-32° to +32°)
  { layer: 2, lod: "mid", x:  0.00, y: 0.91, z:  0.00, pitch: 0.74, yaw:  0.00, roll:  0.02, scaleMul: 0.98, delay: 0.18 },
  { layer: 2, lod: "mid", x: -0.13, y: 0.89, z: -0.01, pitch: 0.70, yaw: -0.18, roll: -0.10, scaleMul: 0.95, delay: 0.24 },
  { layer: 2, lod: "mid", x:  0.14, y: 0.88, z: -0.01, pitch: 0.70, yaw:  0.18, roll:  0.10, scaleMul: 0.95, delay: 0.28 },
  { layer: 2, lod: "mid", x: -0.25, y: 0.83, z: -0.03, pitch: 0.64, yaw: -0.34, roll: -0.16, scaleMul: 0.92, delay: 0.32 },
  { layer: 2, lod: "mid", x:  0.26, y: 0.82, z: -0.03, pitch: 0.64, yaw:  0.34, roll:  0.16, scaleMul: 0.92, delay: 0.36 },
  { layer: 2, lod: "mid", x: -0.07, y: 0.80, z:  0.09, pitch: 0.84, yaw: -0.10, roll: -0.05, scaleMul: 1.00, delay: 0.38 },
  { layer: 2, lod: "mid", x:  0.08, y: 0.79, z:  0.09, pitch: 0.84, yaw:  0.10, roll:  0.05, scaleMul: 1.00, delay: 0.42 },
  { layer: 2, lod: "mid", x: -0.35, y: 0.74, z: -0.05, pitch: 0.56, yaw: -0.48, roll: -0.22, scaleMul: 0.88, delay: 0.46 },
  { layer: 2, lod: "mid", x:  0.36, y: 0.73, z: -0.05, pitch: 0.56, yaw:  0.48, roll:  0.22, scaleMul: 0.88, delay: 0.48 },

  // Layer 3: 19 Lush Mid-Dome Cushion & Lateral Cheek Slots (seamlessly filling upper-center pockets)
  { layer: 3, lod: "mid", x:  0.00, y: 0.73, z:  0.18, pitch: 0.94, yaw:  0.00, roll:  0.02, scaleMul: 1.02, delay: 0.30 },
  { layer: 3, lod: "mid", x: -0.22, y: 0.72, z:  0.11, pitch: 0.82, yaw: -0.28, roll: -0.12, scaleMul: 0.96, delay: 0.32 },
  { layer: 3, lod: "mid", x:  0.22, y: 0.71, z:  0.11, pitch: 0.82, yaw:  0.28, roll:  0.12, scaleMul: 0.96, delay: 0.34 },
  { layer: 3, lod: "mid", x: -0.40, y: 0.63, z:  0.00, pitch: 0.54, yaw: -0.54, roll: -0.24, scaleMul: 0.88, delay: 0.40 },
  { layer: 3, lod: "mid", x:  0.40, y: 0.62, z:  0.00, pitch: 0.54, yaw:  0.54, roll:  0.24, scaleMul: 0.88, delay: 0.44 },
  { layer: 3, lod: "mid", x: -0.31, y: 0.63, z:  0.13, pitch: 0.74, yaw: -0.40, roll: -0.18, scaleMul: 0.94, delay: 0.48 },
  { layer: 3, lod: "mid", x:  0.31, y: 0.62, z:  0.13, pitch: 0.74, yaw:  0.40, roll:  0.18, scaleMul: 0.94, delay: 0.50 },
  { layer: 3, lod: "mid", x: -0.11, y: 0.72, z:  0.20, pitch: 0.96, yaw: -0.14, roll: -0.06, scaleMul: 0.98, delay: 0.52 },
  { layer: 3, lod: "mid", x:  0.11, y: 0.71, z:  0.20, pitch: 0.96, yaw:  0.14, roll:  0.06, scaleMul: 0.98, delay: 0.54 },
  { layer: 3, lod: "mid", x: -0.38, y: 0.50, z:  0.08, pitch: 0.58, yaw: -0.50, roll: -0.22, scaleMul: 0.88, delay: 0.56 },
  { layer: 3, lod: "mid", x:  0.38, y: 0.50, z:  0.08, pitch: 0.58, yaw:  0.50, roll:  0.22, scaleMul: 0.88, delay: 0.58 },
  { layer: 3, lod: "mid", x: -0.27, y: 0.49, z:  0.19, pitch: 0.74, yaw: -0.34, roll: -0.15, scaleMul: 0.94, delay: 0.60 },
  { layer: 3, lod: "mid", x:  0.27, y: 0.48, z:  0.19, pitch: 0.74, yaw:  0.34, roll:  0.15, scaleMul: 0.94, delay: 0.62 },
  { layer: 3, lod: "mid", x: -0.21, y: 0.38, z:  0.22, pitch: 0.64, yaw: -0.28, roll: -0.14, scaleMul: 0.92, delay: 0.66 },
  { layer: 3, lod: "mid", x:  0.22, y: 0.38, z:  0.22, pitch: 0.64, yaw:  0.28, roll:  0.14, scaleMul: 0.92, delay: 0.68 },
  { layer: 3, lod: "mid", x: -0.32, y: 0.40, z:  0.12, pitch: 0.52, yaw: -0.42, roll: -0.18, scaleMul: 0.86, delay: 0.70 },
  { layer: 3, lod: "mid", x:  0.33, y: 0.40, z:  0.12, pitch: 0.52, yaw:  0.42, roll:  0.18, scaleMul: 0.86, delay: 0.72 },
  { layer: 3, lod: "mid", x: -0.13, y: 0.63, z:  0.17, pitch: 0.88, yaw: -0.16, roll: -0.06, scaleMul: 0.96, delay: 0.74 },
  { layer: 3, lod: "mid", x:  0.14, y: 0.62, z:  0.17, pitch: 0.88, yaw:  0.16, roll:  0.06, scaleMul: 0.96, delay: 0.76 },
];

// 25 Airy Curved Baby's Breath Sprig Clusters arcing softly across gaps & halo rim
const BB_SPRIG_SPECS = Array.from({ length: 25 }, (_, i) => {
  const rowFrac = i / 24;
  const angle = -1.24 + rowFrac * 2.48 + (hash2D(i, 3, 73) - 0.5) * 0.22;
  const ring = i % 3 === 0 ? 1.00 : i % 3 === 1 ? 0.74 : 0.46;
  const radiusX = 0.41 * ring;
  const radiusY = 0.31 * ring;
  const tipX = Math.sin(angle) * radiusX + (hash2D(i, 7, 79) - 0.5) * 0.04;
  const tipY = 0.59 + Math.cos(angle) * radiusY + (hash2D(i, 11, 83) - 0.5) * 0.04;
  const tipZ = (ring > 0.85 ? 0.04 : ring > 0.60 ? 0.17 : 0.29) + (hash2D(i, 13, 89) - 0.5) * 0.05;
  const baseX = tipX * 0.52;
  const baseY = Math.max(0.34, tipY - 0.10 - hash2D(i, 17, 97) * 0.04);
  const baseZ = tipZ - 0.06;
  return {
    base: [baseX, baseY, baseZ],
    tip: [tipX, tipY, tipZ],
    seed: 19 + i * 17,
    phase: hash2D(i, 23, 101) * Math.PI * 2,
    delay: 0.85 + (i % 7) * 0.18,
    groupIdx: i % 8,
  };
});

const BB_GLYPHS = ["*", "·", "˚", "✦", "✿", "+"];

// Outer Framing Eucalyptus & Foliage Fan Leaves
const BOUQUET_FOLIAGE = [
  { p: [-0.26, 0.38, -0.05], side: -1, yaw: -0.45, len: 0.23, width: 0.052, droop: 0.16, delay: 0.60 },
  { p: [ 0.26, 0.38, -0.05], side:  1, yaw:  0.45, len: 0.23, width: 0.052, droop: 0.16, delay: 0.62 },
  { p: [-0.34, 0.50, -0.08], side: -1, yaw: -0.32, len: 0.22, width: 0.048, droop: 0.14, delay: 0.68 },
  { p: [ 0.34, 0.50, -0.08], side:  1, yaw:  0.32, len: 0.22, width: 0.048, droop: 0.14, delay: 0.70 },
  { p: [-0.30, 0.68, -0.10], side: -1, yaw: -0.25, len: 0.21, width: 0.046, droop: 0.12, delay: 0.76 },
  { p: [ 0.30, 0.68, -0.10], side:  1, yaw:  0.25, len: 0.21, width: 0.046, droop: 0.12, delay: 0.78 },
  { p: [-0.18, 0.80, -0.11], side: -1, yaw: -0.16, len: 0.20, width: 0.044, droop: 0.10, delay: 0.82 },
  { p: [ 0.18, 0.80, -0.11], side:  1, yaw:  0.16, len: 0.20, width: 0.044, droop: 0.10, delay: 0.84 },
  { p: [-0.16, 0.32,  0.16], side: -1, yaw: -0.40, len: 0.19, width: 0.042, droop: 0.18, delay: 0.86 },
  { p: [ 0.16, 0.32,  0.16], side:  1, yaw:  0.40, len: 0.19, width: 0.042, droop: 0.18, delay: 0.88 },
  { p: [ 0.00, 0.86, -0.12], side:  1, yaw:  0.04, len: 0.18, width: 0.042, droop: 0.09, delay: 0.90 },
  { p: [ 0.00, 0.86, -0.12], side: -1, yaw: -0.04, len: 0.18, width: 0.042, droop: 0.09, delay: 0.92 },
];

// Bound hand-trimmed stem bundle emerging cleanly below ribbon pinch waist (y = 0.25 -> 0.00)
const LOWER_STEM_BUNDLES = [
  { p0: [-0.072, 0.025, -0.02], c1: [-0.052, 0.11, 0.01], c2: [-0.024, 0.19, 0.03], p3: [-0.012, 0.26, 0.04], r: 0.0108 },
  { p0: [-0.032, 0.005,  0.01], c1: [-0.022, 0.09, 0.02], c2: [-0.008, 0.18, 0.03], p3: [-0.004, 0.26, 0.04], r: 0.0122 },
  { p0: [ 0.002, 0.000,  0.02], c1: [ 0.002, 0.09, 0.03], c2: [ 0.001, 0.18, 0.04], p3: [ 0.000, 0.26, 0.04], r: 0.0128 },
  { p0: [ 0.038, 0.012,  0.00], c1: [ 0.026, 0.10, 0.02], c2: [ 0.010, 0.18, 0.03], p3: [ 0.006, 0.26, 0.04], r: 0.0118 },
  { p0: [ 0.074, 0.032, -0.02], c1: [ 0.052, 0.12, 0.01], c2: [ 0.022, 0.19, 0.03], p3: [ 0.012, 0.26, 0.04], r: 0.0108 },
];

function loadCustomRecipe() {
  try {
    const raw = window.localStorage.getItem(CUSTOM_BOUQUET_STORAGE);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    const weights = {};
    for (const item of BOUQUET_CATALOG) {
      const w = Number(parsed.weights && parsed.weights[item.id]);
      if (Number.isFinite(w) && w > 0) {
        weights[item.id] = clamp(Math.round(w), 0, 8);
      }
    }
    const lastPresetId =
      parsed.lastPresetId === "custom" || PRESET_BY_ID.has(parsed.lastPresetId)
        ? parsed.lastPresetId
        : "velvet-blush";
    return {
      lastPresetId,
      weights,
      babysBreath: BABYS_BY_ID.has(parsed.babysBreath) ? parsed.babysBreath : "blush",
      wrap: WRAP_BY_ID.has(parsed.wrap) ? parsed.wrap : "ivory-crimson",
    };
  } catch {
    return null;
  }
}

function saveCustomRecipe(recipe, lastPresetId = "custom") {
  try {
    window.localStorage.setItem(CUSTOM_BOUQUET_STORAGE, JSON.stringify({
      lastPresetId,
      weights: recipe.weights,
      babysBreath: recipe.babysBreath,
      wrap: recipe.wrap,
    }));
  } catch {
    // Ignore storage quota errors
  }
}

function cloneWeights(src) {
  const out = {};
  for (const item of BOUQUET_CATALOG) {
    const v = Number(src && src[item.id]) || 0;
    if (v > 0) out[item.id] = clamp(Math.round(v), 0, 8);
  }
  return out;
}

export function createScene(eng) {
  const lilyStamp = createLilyStamp(eng);
  const carnStamp = createCarnationStamp(eng);
  const roseStamp = createRoseStamp(eng);

  const CARN_THEMES = {
    pink: PINK_CARN_THEME,
    red: RED_CARN_THEME,
    white: WHITE_CARN_THEME,
    gold: getGoldCarnTheme(),
    lavender: getLavenderCarnTheme(),
  };
  const ROSE_THEMES = {
    pink: PINK_ROSE_THEME,
    red: RED_ROSE_THEME,
    white: WHITE_ROSE_THEME,
    gold: getGoldRoseTheme(),
    lavender: getLavenderRoseTheme(),
  };

  const {
    cam,
    rotOut,
    projOut,
    nTmp,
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

  // Dynamic bouquet state
  const savedCustom = loadCustomRecipe();
  let hasSavedCustom = !!savedCustom;
  let activePresetId = savedCustom ? savedCustom.lastPresetId : "velvet-blush";
  let growthElapsed = 0;
  let localGrowthClock = false;
  let lastCallerTime = null;
  let customRecipe = savedCustom
    ? { weights: savedCustom.weights, babysBreath: savedCustom.babysBreath, wrap: savedCustom.wrap }
    : {
        weights: cloneWeights(BOUQUET_PRESETS[0].weights),
        babysBreath: BOUQUET_PRESETS[0].babysBreath,
        wrap: BOUQUET_PRESETS[0].wrap,
      };

  const bloomAssignments = new Array(DOME_SLOTS.length);
  let activeBloomCount = DOME_SLOTS.length;

  function allocateBloomSlots() {
    const weightsMap =
      activePresetId === "custom"
        ? customRecipe.weights
        : PRESET_BY_ID.get(activePresetId).weights;

    const activeItems = [];
    let totalW = 0;
    for (const item of BOUQUET_CATALOG) {
      const w = Number(weightsMap[item.id]) || 0;
      if (w > 0) {
        activeItems.push({ item, w });
        totalW += w;
      }
    }

    if (totalW <= 0 || activeItems.length === 0) {
      activeBloomCount = 0;
      return;
    }

    // Hamilton Largest Remainder Apportionment across all 36 slots
    const N = DOME_SLOTS.length;
    const rawCounts = activeItems.map((entry) => ({
      item: entry.item,
      exact: (entry.w / totalW) * N,
    }));
    const counts = rawCounts.map((rc) => Math.floor(rc.exact));
    let assigned = counts.reduce((a, b) => a + b, 0);
    const rems = rawCounts
      .map((rc, idx) => ({ idx, rem: rc.exact - counts[idx] }))
      .sort((a, b) => b.rem - a.rem);
    let ri = 0;
    while (assigned < N) {
      counts[rems[ri % rems.length].idx]++;
      assigned++;
      ri++;
    }

    // Build flat species pool, placing a few focal Lilies first toward hero/crown pockets
    const lilyPool = [];
    const cushionPool = [];
    for (let i = 0; i < activeItems.length; i++) {
      const item = activeItems[i].item;
      for (let k = 0; k < counts[i]; k++) {
        if (item.species === "lily") lilyPool.push(item);
        else cushionPool.push(item);
      }
    }

    // Golden-ratio stride shuffle within pools for organic florist dispersion
    const interleave = (arr) => {
      const len = arr.length;
      if (len <= 2) return arr;
      const out = new Array(len);
      const used = new Uint8Array(len);
      let cursor = 0;
      const step = Math.max(1, Math.round(len * 0.6180339887));
      for (let i = 0; i < len; i++) {
        while (used[cursor]) cursor = (cursor + 1) % len;
        out[i] = arr[cursor];
        used[cursor] = 1;
        cursor = (cursor + step) % len;
      }
      return out;
    };
    const liliesOrdered = interleave(lilyPool);
    const cushionOrdered = interleave(cushionPool);

    // Pair hero & crown slots evenly between lilies + roses/carnations, fill remaining cleanly
    const combined = new Array(N);
    let li = 0, ci = 0;
    for (let s = 0; s < N; s++) {
      const preferLily = s % 3 === 0 || DOME_SLOTS[s].layer === 2 && s % 2 === 0;
      if (preferLily && li < liliesOrdered.length) {
        combined[s] = liliesOrdered[li++];
      } else if (ci < cushionOrdered.length) {
        combined[s] = cushionOrdered[ci++];
      } else {
        combined[s] = liliesOrdered[li++];
      }
    }

    activeBloomCount = N;
    for (let s = 0; s < N; s++) {
      const slot = DOME_SLOTS[s];
      const item = combined[s];
      const seed = 17 + s * 29 + item.colorKey.charCodeAt(0) * 7;
      const jitterScale = 0.94 + hash2D(s, 3, 47) * 0.14;
      const isLily = item.species === "lily";
      const baseScale = isLily ? 0.166 : item.species === "rose" ? 0.122 : 0.124;
      // Lilies orient along local +Z toward camera (-0.35..0.0 rad), while Roses/Carnations tilt up along +Y
      const pitch = isLily ? (slot.pitch - 0.92) * 0.56 - 0.14 : slot.pitch;
      const heightFrac = clamp((slot.y - 0.36) / 0.56, 0, 1);
      bloomAssignments[s] = {
        id: `bq-${s}-${item.id}`,
        item,
        species: item.species,
        colorKey: item.colorKey,
        layer: slot.layer,
        lod: slot.lod,
        x: slot.x,
        y: slot.y,
        z: slot.z + (isLily && slot.layer === 5 ? 0.032 : 0.0),
        pitch,
        yaw: slot.yaw * (isLily ? 0.72 : 1.0),
        roll: slot.roll,
        scale: baseScale * slot.scaleMul * jitterScale,
        seed,
        windPhase: hash2D(s, 11, 59) * Math.PI * 2,
        growDelay: heightFrac * 0.22 + slot.delay * 0.28,
        calyxDelay: 0.55 + heightFrac * 0.44 + slot.delay * 0.38,
        calyxDuration: 0.85,
        openDelay: 1.02 + heightFrac * 0.56 + slot.delay * 0.78,
        openDuration: 1.75,
      };
    }
  }

  allocateBloomSlots();

  function getActiveWrapStyle() {
    const id = activePresetId === "custom" ? customRecipe.wrap : PRESET_BY_ID.get(activePresetId).wrap;
    return WRAP_BY_ID.get(id) || WRAP_STYLES[0];
  }

  function getActiveBabysBreathStyle() {
    const id = activePresetId === "custom" ? customRecipe.babysBreath : PRESET_BY_ID.get(activePresetId).babysBreath;
    return BABYS_BY_ID.get(id) || BABYS_BREATH_STYLES[0];
  }

  function resolveItemTheme(item) {
    if (item.species === "lily") return LILY_THEMES[item.colorKey] || LILY_THEMES.white;
    if (item.species === "carnation") return CARN_THEMES[item.colorKey] || PINK_CARN_THEME;
    return ROSE_THEMES[item.colorKey] || PINK_ROSE_THEME;
  }

  function resolveDynamicSubtitle() {
    if (activePresetId !== "custom") {
      return PRESET_BY_ID.get(activePresetId).subtitle;
    }
    const entries = Object.entries(customRecipe.weights).filter(([, w]) => w > 0);
    if (entries.length === 0) return "Custom Florist — Pick Any Flowers Below";
    return `Custom Florist — ${entries.length} ${entries.length === 1 ? "Variety" : "Varieties"}`;
  }

  // Spring-Damper Physics Arrays
  const waistSpring = createSpringArray(1);
  const wrapWingSprings = createSpringArray(2);
  const bloomSprings = createSpringArray(DOME_SLOTS.length);
  const heroDetailSprings = createSpringArray(6 * 6);
  const sprigSprings = createSpringArray(8);
  const leafSprings = createSpringArray(BOUQUET_FOLIAGE.length);
  const bloomEmitCooldown = new Float32Array(DOME_SLOTS.length);
  const stemP0 = LOWER_STEM_BUNDLES.map((s) => new Float32Array(s.p0));
  const stemP1 = LOWER_STEM_BUNDLES.map((s) => new Float32Array(s.c1));
  const stemP2 = LOWER_STEM_BUNDLES.map((s) => new Float32Array(s.c2));
  const stemP3 = LOWER_STEM_BUNDLES.map((s) => new Float32Array(s.p3));

  const effX = new Float32Array(DOME_SLOTS.length);
  const effY = new Float32Array(DOME_SLOTS.length);
  const effZ = new Float32Array(DOME_SLOTS.length);
  const effPitch = new Float32Array(DOME_SLOTS.length);
  const effYaw = new Float32Array(DOME_SLOTS.length);

  // Hoisted Wrap & Ribbon Shaders
  let _wA = 0, _wB = 0, _wC = 0, _wDirAngle = 0, _wMode = 0; // _wMode: 0=back flap, 1=front cuff, 2=inner dark liner
  let _activeWrap = WRAP_STYLES[0];
  function shadeWrapHoisted(w0, w1, w2) {
    const a = _wA, b = _wB, c = _wC;
    const u = w0 * meshU[a] + w1 * meshU[b] + w2 * meshU[c];
    const v = w0 * meshV[a] + w1 * meshV[b] + w2 * meshV[c];
    const nnx = w0 * meshNX[a] + w1 * meshNX[b] + w2 * meshNX[c];
    const nny = w0 * meshNY[a] + w1 * meshNY[b] + w2 * meshNY[c];
    const nnz = w0 * meshNZ[a] + w1 * meshNZ[b] + w2 * meshNZ[c];

    const vnx = nnx * cam.cosYaw + (nny * cam.sinPitch + nnz * cam.cosPitch) * cam.sinYaw;
    const vny = nny * cam.cosPitch - nnz * cam.sinPitch;
    const vnz = -nnx * cam.sinYaw + (nny * cam.sinPitch + nnz * cam.cosPitch) * cam.cosYaw;

    const absNZ = vnz < 0 ? -vnz : vnz;
    const keyDot = clamp((vnx * KEY_DIR[0] + vny * KEY_DIR[1] + vnz * KEY_DIR[2] + 0.55) / 1.55, 0.35, 1.0);
    const pleat = 0.5 + 0.5 * Math.cos(v * Math.PI * 5.0);

    let r, g, bCol;
    if (_wMode === 2) {
      const shade = 0.72 + 0.28 * keyDot;
      r = _activeWrap.paperLiner[0] * shade;
      g = _activeWrap.paperLiner[1] * shade;
      bCol = _activeWrap.paperLiner[2] * shade;
    } else {
      const baseTone = clamp(keyDot * 0.72 + pleat * 0.20 + (_wMode === 1 ? 0.14 : 0.04), 0.25, 1.0);
      r = lerp(_activeWrap.paperShade[0], _activeWrap.paperFront[0], baseTone);
      g = lerp(_activeWrap.paperShade[1], _activeWrap.paperFront[1], baseTone);
      bCol = lerp(_activeWrap.paperShade[2], _activeWrap.paperFront[2], baseTone);
      if (u > 0.84) {
        const rimT = smoothstep(0.84, 1.0, u);
        r = lerp(r, _activeWrap.paperRim[0], rimT * 0.78);
        g = lerp(g, _activeWrap.paperRim[1], rimT * 0.78);
        bCol = lerp(bCol, _activeWrap.paperRim[2], rimT * 0.78);
      }
      if (absNZ < 0.35) {
        const edgeFade = smoothstep(0.35, 0.05, absNZ) * 0.15;
        r *= 1 - edgeFade; g *= 1 - edgeFade; bCol *= 1 - edgeFade;
      }
    }

    if (_wMode !== 0 && u < 0.12) {
      const botFade = smoothstep(0.0, 0.12, u);
      r = lerp(5, r, botFade);
      g = lerp(5, g, botFade);
      bCol = lerp(7, bCol, botFade);
    }

    shadeOut[0] = clamp(r, 0, 255);
    shadeOut[1] = clamp(g, 0, 255);
    shadeOut[2] = clamp(bCol, 0, 255);
    shadeOut[3] = 255;
    shadeOut[4] = KIND_WRAP;
    shadeOut[5] = _wDirAngle;
    return true;
  }

  let _rbA = 0, _rbB = 0, _rbC = 0, _rbDir = 0;
  function shadeRibbonHoisted(w0, w1, w2) {
    const a = _rbA, b = _rbB, c = _rbC;
    const u = w0 * meshU[a] + w1 * meshU[b] + w2 * meshU[c];
    const v = w0 * meshV[a] + w1 * meshV[b] + w2 * meshV[c];
    const nnx = w0 * meshNX[a] + w1 * meshNX[b] + w2 * meshNX[c];
    const nny = w0 * meshNY[a] + w1 * meshNY[b] + w2 * meshNY[c];
    const nnz = w0 * meshNZ[a] + w1 * meshNZ[b] + w2 * meshNZ[c];

    const vnx = nnx * cam.cosYaw + (nny * cam.sinPitch + nnz * cam.cosPitch) * cam.sinYaw;
    const vny = nny * cam.cosPitch - nnz * cam.sinPitch;
    const vnz = -nnx * cam.sinYaw + (nny * cam.sinPitch + nnz * cam.cosPitch) * cam.cosYaw;

    const keyDot = Math.abs(vnx * KEY_DIR[0] + vny * KEY_DIR[1] + vnz * KEY_DIR[2]);
    const spec = Math.pow(keyDot, 3.2) * 0.65;
    const edgeHi = Math.abs(v) > 0.72 ? 0.25 : 0;
    const foldDark = 0.55 + 0.45 * Math.sin(u * Math.PI);
    const tone = clamp((0.35 + keyDot * 0.55) * foldDark + edgeHi, 0.15, 1.0);

    let r = lerp(_activeWrap.ribbonDeep[0], _activeWrap.ribbonMid[0], tone);
    let g = lerp(_activeWrap.ribbonDeep[1], _activeWrap.ribbonMid[1], tone);
    let bCol = lerp(_activeWrap.ribbonDeep[2], _activeWrap.ribbonMid[2], tone);
    if (spec > 0.12) {
      r = lerp(r, _activeWrap.ribbonHigh[0], clamp(spec, 0, 0.90));
      g = lerp(g, _activeWrap.ribbonHigh[1], clamp(spec, 0, 0.90));
      bCol = lerp(bCol, _activeWrap.ribbonHigh[2], clamp(spec, 0, 0.90));
    }

    shadeOut[0] = clamp(r, 0, 255);
    shadeOut[1] = clamp(g, 0, 255);
    shadeOut[2] = clamp(bCol, 0, 255);
    shadeOut[3] = 255;
    shadeOut[4] = KIND_RIBBON;
    shadeOut[5] = _rbDir;
    return true;
  }

  function renderGridSurface(uSegs, vSegs, shaderFn, isRibbon = false) {
    const stride = vSegs + 1;
    const { cellW, cellH } = eng.getCellPitch();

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
    const tipMid = uSegs * stride + midCol;
    const dirAng = Math.atan2((meshPY[tipMid] - meshPY[midCol]) * cellH, (meshPX[tipMid] - meshPX[midCol]) * cellW);
    if (isRibbon) _rbDir = dirAng;
    else _wDirAngle = dirAng;

    for (let iu = 0; iu < uSegs; iu++) {
      for (let iv = 0; iv < vSegs; iv++) {
        const iA = iu * stride + iv;
        const iB = iA + 1;
        const iC = (iu + 1) * stride + iv;
        const iD = iC + 1;

        if (isRibbon) { _rbA = iA; _rbB = iB; _rbC = iD; }
        else { _wA = iA; _wB = iB; _wC = iD; }
        eng.rasterizeTri(meshPX[iA], meshPY[iA], meshPZ[iA], meshPX[iB], meshPY[iB], meshPZ[iB], meshPX[iD], meshPY[iD], meshPZ[iD], shaderFn);

        if (isRibbon) { _rbA = iA; _rbB = iD; _rbC = iC; }
        else { _wA = iA; _wB = iD; _wC = iC; }
        eng.rasterizeTri(meshPX[iA], meshPY[iA], meshPZ[iA], meshPX[iD], meshPY[iD], meshPZ[iD], meshPX[iC], meshPY[iC], meshPZ[iC], shaderFn);
      }
    }
  }

  function drawFloristWrap(wrapGrow, growthTime, breezeTime) {
    if (wrapGrow <= 0.04) return;
    _activeWrap = getActiveWrapStyle();
    const g = easeOutCubic(clamp(wrapGrow, 0, 1));
    const wSpX = waistSpring[0] * 0.45;
    const lwX = wrapWingSprings[0];
    const lwZ = wrapWingSprings[2];
    const rwX = wrapWingSprings[S_STRIDE];
    const rwZ = wrapWingSprings[S_STRIDE + 2];

    // 1. Solid Arched Scalloped Paper Wrap Sheets behind bouquet shoulders (zero ghost rim edges)
    const sheetDefs = [
      { side: -1, yMax: 0.66, zBase: -0.08, archShift: 0.10 },
      { side: 1,  yMax: 0.65, zBase: -0.08, archShift: -0.10 },
      { side: 0,  yMax: 0.82, zBase: -0.11, archShift: 0.0 },
    ];
    _wMode = 0;
    for (let si = 0; si < sheetDefs.length; si++) {
      const sh = sheetDefs[si];
      const wingSpX = sh.side < 0 ? lwX : sh.side > 0 ? rwX : (lwX + rwX) * 0.5;
      const wingSpZ = sh.side < 0 ? lwZ : sh.side > 0 ? rwZ : (lwZ + rwZ) * 0.5;
      const uSegs = 6;
      const vSegs = 6;
      const stride = vSegs + 1;

      for (let iu = 0; iu <= uSegs; iu++) {
        const u = iu / uSegs;
        const flareU = Math.pow(u, 0.78);
        for (let iv = 0; iv <= vSegs; iv++) {
          const v = (iv / vSegs) * 2 - 1;
          const bell = Math.cos(v * 1.22);
          const rimArcY = sh.yMax * (0.66 + 0.34 * Math.max(0, bell));
          const yWorld = lerp(0.25, rimArcY, u * g);
          const xFan = sh.side === 0
            ? v * 0.24 * flareU
            : sh.side * lerp(0.03, 0.36 * (0.48 + 0.52 * (1 + v) * 0.5) + Math.abs(v) * 0.05, flareU) + sh.archShift * flareU * (1 - u * 0.4);
          const sway = eng.sampleBreeze(breezeTime, yWorld, si * 0.9) * 0.42;
          const xWorld = xFan + sway + (wingSpX * u) * 0.65 + wSpX;
          const zWorld = sh.zBase + bell * 0.05 + wingSpZ * u * 0.45;
          const idx = iu * stride + iv;
          meshWX[idx] = xWorld; meshWY[idx] = yWorld; meshWZ[idx] = zWorld;
          eng.projectToBufferInto(xWorld, yWorld, zWorld, nTmp);
          meshPX[idx] = nTmp[0]; meshPY[idx] = nTmp[1]; meshPZ[idx] = nTmp[2];
          meshU[idx] = u; meshV[idx] = v;
        }
      }
      renderGridSurface(uSegs, vSegs, shadeWrapHoisted, false);
    }

    // 2. Smooth Diagonally-Folded Front Pinch Cone & Flared Lower Skirt (pinches cleanly at y = 0.25 waist)
    _wMode = 1;
    {
      const uSegs = 6;
      const vSegs = 8;
      const stride = vSegs + 1;
      for (let iu = 0; iu <= uSegs; iu++) {
        const u = iu / uSegs;
        const skirtOrCup = u < 0.58 ? 0 : 1;
        for (let iv = 0; iv <= vSegs; iv++) {
          const v = (iv / vSegs) * 2 - 1;
          const smoothTopDip = 0.365 - 0.038 * (1 - Math.abs(v)) + v * 0.022;
          const yWorld = lerp(0.065, smoothTopDip, u * g);
          const waistPinch = Math.abs(u - 0.56) / 0.56;
          const halfSpan = lerp(0.056, 0.142, waistPinch * waistPinch) * (skirtOrCup ? 1.52 : 0.94) * g;
          const sway = eng.sampleBreeze(breezeTime, yWorld, 0.4) * 0.28 + wSpX * 0.55;
          const theta = v * 1.40;
          const softCreaseZ = Math.cos(v * Math.PI * 2.0) * 0.005 * u;
          const xWorld = Math.sin(theta) * halfSpan + sway + (v < 0 ? lwX * 0.25 : rwX * 0.25) * u;
          const zWorld = 0.048 + Math.cos(theta) * (halfSpan * 0.85) + softCreaseZ + (u > 0.56 ? 0.028 : 0);
          const idx = iu * stride + iv;
          meshWX[idx] = xWorld; meshWY[idx] = yWorld; meshWZ[idx] = zWorld;
          eng.projectToBufferInto(xWorld, yWorld, zWorld, nTmp);
          meshPX[idx] = nTmp[0]; meshPY[idx] = nTmp[1]; meshPZ[idx] = nTmp[2];
          meshU[idx] = u; meshV[idx] = v;
        }
      }
      renderGridSurface(uSegs, vSegs, shadeWrapHoisted, false);
    }

    // 3. Tied Satin Ribbon Collar, Center Knot, Bow Loops & Fluttering Tails (ties neatly after dome opens)
    const ribbonReveal = smoothstep(2.15, 3.65, growthTime);
    if (ribbonReveal > 0.04) {
      const kX = waistSpring[0] * 0.55 + eng.sampleBreeze(breezeTime, 0.25, 0.4) * 0.28;
      const kY = 0.248 + waistSpring[1] * 0.25;
      const kZ = 0.142 + waistSpring[2] * 0.35;

      // Waist Collar Band
      {
        const uSegs = 2, vSegs = 6, stride = 7;
        for (let iu = 0; iu <= uSegs; iu++) {
          const u = iu / uSegs;
          const yBand = kY + (u - 0.5) * 0.026 * ribbonReveal;
          for (let iv = 0; iv <= vSegs; iv++) {
            const v = (iv / vSegs) * 2 - 1;
            const ang = v * 1.48;
            const rx = Math.sin(ang) * 0.068;
            const rz = Math.cos(ang) * 0.072;
            const idx = iu * stride + iv;
            meshWX[idx] = kX + rx; meshWY[idx] = yBand; meshWZ[idx] = 0.068 + rz;
            eng.projectToBufferInto(meshWX[idx], meshWY[idx], meshWZ[idx], nTmp);
            meshPX[idx] = nTmp[0]; meshPY[idx] = nTmp[1]; meshPZ[idx] = nTmp[2];
            meshU[idx] = u; meshV[idx] = v;
          }
        }
        renderGridSurface(uSegs, vSegs, shadeRibbonHoisted, true);
      }

      // Left & Right Sculpted Satin Bow Loops
      for (let li = 0; li < 2; li++) {
        const sSign = li === 0 ? -1 : 1;
        const uSegs = 6, vSegs = 4, stride = 5;
        for (let iu = 0; iu <= uSegs; iu++) {
          const u = iu / uSegs;
          const loopAng = u * Math.PI * 2;
          const loopR = (0.048 + 0.026 * Math.sin(u * Math.PI)) * ribbonReveal;
          const cx = kX + sSign * (Math.sin(u * Math.PI) * 0.088) * ribbonReveal;
          const cy = kY + Math.sin(loopAng) * (0.026 + 0.014 * u) * ribbonReveal;
          const cz = kZ + Math.sin(u * Math.PI) * 0.024;
          for (let iv = 0; iv <= vSegs; iv++) {
            const v = (iv / vSegs) * 2 - 1;
            const wHalf = lerp(0.010, 0.024, Math.sin(u * Math.PI)) * ribbonReveal;
            const xW = cx + sSign * loopR * 0.12;
            const yW = cy + v * wHalf;
            const zW = cz + Math.abs(v) * 0.008;
            const idx = iu * stride + iv;
            meshWX[idx] = xW; meshWY[idx] = yW; meshWZ[idx] = zW;
            eng.projectToBufferInto(xW, yW, zW, nTmp);
            meshPX[idx] = nTmp[0]; meshPY[idx] = nTmp[1]; meshPZ[idx] = nTmp[2];
            meshU[idx] = u; meshV[idx] = v;
          }
        }
        renderGridSurface(uSegs, vSegs, shadeRibbonHoisted, true);
      }

      // Two Swaying Swallowtail Ribbon Tails
      for (let ti = 0; ti < 2; ti++) {
        const sSign = ti === 0 ? -1 : 1;
        const uSegs = 5, vSegs = 3, stride = 4;
        const flutter = Math.sin(breezeTime * 2.4 + ti * 1.9) * 0.016 + waistSpring[0] * 0.35;
        for (let iu = 0; iu <= uSegs; iu++) {
          const u = iu / uSegs;
          const xCenter = kX + sSign * (0.015 + u * 0.068) * ribbonReveal + flutter * u * u;
          const yCenter = kY - u * 0.145 * ribbonReveal;
          const zCenter = kZ + 0.012 + Math.sin(u * Math.PI) * 0.018;
          const tailW = lerp(0.011, 0.020, u) * ribbonReveal;
          for (let iv = 0; iv <= vSegs; iv++) {
            const v = (iv / vSegs) * 2 - 1;
            const notchLift = u > 0.85 ? (1 - Math.abs(v)) * 0.018 : 0;
            const xW = xCenter + v * tailW * 0.88;
            const yW = yCenter + notchLift - v * tailW * sSign * 0.25;
            const zW = zCenter + (v * v) * 0.006;
            const idx = iu * stride + iv;
            meshWX[idx] = xW; meshWY[idx] = yW; meshWZ[idx] = zW;
            eng.projectToBufferInto(xW, yW, zW, nTmp);
            meshPX[idx] = nTmp[0]; meshPY[idx] = nTmp[1]; meshPZ[idx] = nTmp[2];
            meshU[idx] = u; meshV[idx] = v;
          }
        }
        renderGridSurface(uSegs, vSegs, shadeRibbonHoisted, true);
      }

      // Plump Central Satin Knot
      {
        const uSegs = 3, vSegs = 4, stride = 5;
        for (let iu = 0; iu <= uSegs; iu++) {
          const u = iu / uSegs;
          const knotY = kY + (u - 0.5) * 0.032 * ribbonReveal;
          for (let iv = 0; iv <= vSegs; iv++) {
            const v = (iv / vSegs) * 2 - 1;
            const knotX = kX + v * 0.022 * ribbonReveal;
            const knotZ = kZ + 0.028 * Math.cos(v * 0.9) * Math.sin(u * Math.PI * 0.85 + 0.24);
            const idx = iu * stride + iv;
            meshWX[idx] = knotX; meshWY[idx] = knotY; meshWZ[idx] = knotZ;
            eng.projectToBufferInto(knotX, knotY, knotZ, nTmp);
            meshPX[idx] = nTmp[0]; meshPY[idx] = nTmp[1]; meshPZ[idx] = nTmp[2];
            meshU[idx] = u; meshV[idx] = v;
          }
        }
        renderGridSurface(uSegs, vSegs, shadeRibbonHoisted, true);
      }
    }
  }

  function drawBabysBreathCloud(growthTime, breezeTime) {
    const bb = getActiveBabysBreathStyle();
    if (!bb || bb.id === "none" || bb.colors.length === 0) return;

    const twigDeep = bb.twigDeep;
    const twigHigh = bb.twigHigh;
    const colors = bb.colors;
    const rgbs = bb.rgbs;

    for (let i = 0; i < BB_SPRIG_SPECS.length; i++) {
      const sp = BB_SPRIG_SPECS[i];
      const grow = easeOutCubic(clamp((growthTime - sp.delay) / 1.45, 0, 1));
      if (grow <= 0.05) continue;

      const sOff = sp.groupIdx * S_STRIDE;
      const gSpX = sprigSprings[sOff];
      const gSpY = sprigSprings[sOff + 1];
      const gSpZ = sprigSprings[sOff + 2];

      const swayBase = eng.sampleBreeze(breezeTime, sp.base[1], sp.phase);
      const swayTip = eng.sampleBreeze(breezeTime, sp.tip[1], sp.phase) * 1.18 + gSpX;

      const ax = sp.base[0] + swayBase + waistSpring[0] * 0.25;
      const ay = sp.base[1] + waistSpring[1] * 0.15;
      const az = sp.base[2] + waistSpring[2] * 0.20;

      const bx = sp.tip[0] + swayTip;
      const by = sp.tip[1] + gSpY;
      const bz = sp.tip[2] + gSpZ;

      const mx = lerp(ax, bx, 0.48) + Math.sin(sp.seed) * 0.022;
      const my = lerp(ay, by, 0.52);
      const mz = lerp(az, bz, 0.50);

      // Main delicate olive-green stem fork into Z-buffer
      eng.drawBranchlet3D(
        ax, ay, az, mx, my, mz,
        twigDeep[0], twigDeep[1], twigDeep[2],
        twigHigh[0], twigHigh[1], twigHigh[2],
        clamp(grow * 1.6, 0, 1), 0.010
      );

      if (grow > 0.35) {
        const subGrow = smoothstep(0.35, 1.0, grow);
        const forkOffsets = [
          [-0.034, 0.036, 0.018],
          [0.036, 0.032, 0.016],
          [0.005, 0.042, -0.014],
        ];
        for (let f = 0; f < 3; f++) {
          const fo = forkOffsets[f];
          const jX = (hash2D(sp.seed, f, 11) - 0.5) * 0.022;
          const jY = (hash2D(sp.seed, f, 17) - 0.5) * 0.018;
          const tx = bx + fo[0] + jX + Math.sin(breezeTime * 1.9 + sp.phase + f) * 0.008;
          const ty = by + fo[1] + jY;
          const tz = bz + fo[2];

          eng.drawBranchlet3D(
            mx, my, mz, tx, ty, tz,
            twigDeep[0], twigDeep[1], twigDeep[2],
            twigHigh[0], twigHigh[1], twigHigh[2],
            subGrow, 0.004
          );

          // 4 to 5 starry Baby's Breath florets clustering delicately along twig tips
          const flPop = smoothstep(0.42, 1.0, subGrow);
          if (flPop > 0.1) {
            const count = 4 + ((sp.seed + f) & 1);
            for (let k = 0; k < count; k++) {
              const rA = hash2D(sp.seed + f * 5, k, 31) * Math.PI * 2;
              const rR = 0.010 + hash2D(sp.seed + f * 7, k, 41) * 0.028;
              const fx = lerp(mx, tx, 0.52 + (k / count) * 0.48) + Math.cos(rA) * rR;
              const fy = lerp(my, ty, 0.52 + (k / count) * 0.48) + Math.sin(rA) * rR * 0.85;
              const fz = lerp(mz, tz, 0.72) + (hash2D(sp.seed + k, f, 53) - 0.5) * 0.022 + 0.018;
              const cIdx = (sp.seed + f * 3 + k) % colors.length;
              const gIdx = (sp.seed + f + k * 2) % BB_GLYPHS.length;
              const rgb = rgbs[cIdx];
              const twinkle = 0.78 + 0.22 * Math.sin(breezeTime * 2.6 + sp.phase + k);
              eng.pushDepthFloret(
                fx, fy, fz,
                BB_GLYPHS[gIdx],
                colors[cIdx],
                rgb[0], rgb[1], rgb[2],
                flPop * twinkle * 0.94,
                BB_GLYPHS[gIdx] === "✿" || BB_GLYPHS[gIdx] === "✦"
              );
            }
          }
        }
      }
    }
  }

  function update(info, interaction) {
    const {
      safeDt, time, bloomBrushR, petalBrushR, touchImpulseMul, speedRef,
      subSteps, subDt, ptrSpeed, pollenThreshSpeed,
    } = info;

    if (lastCallerTime !== null && time < lastCallerTime - 0.05) {
      growthElapsed = Math.max(0, time);
    } else if (localGrowthClock) {
      growthElapsed += safeDt;
    } else {
      growthElapsed = time;
    }
    lastCallerTime = time;
    const growthTime = localGrowthClock ? growthElapsed : time;

    // 1. Waist anchor & side wrap collar springs
    eng.projectToScreenInto(0, 0.25, 0.10, projOut);
    const bfWaist = eng.computeBrushForce(projOut[0], projOut[1], interaction, bloomBrushR * 0.9, 6.2 * touchImpulseMul, 3.8 * touchImpulseMul, speedRef);
    for (let st = 0; st < subSteps; st++) {
      stepSpring(waistSpring, 0, 46, 5.4, bfWaist[0], bfWaist[1], bfWaist[2], bfWaist[3], subDt, 0.14, 0.36);
    }

    for (let wi = 0; wi < 2; wi++) {
      const side = wi === 0 ? -1 : 1;
      eng.projectToScreenInto(side * 0.28, 0.46, -0.05, projOut);
      const bfW = eng.computeBrushForce(projOut[0], projOut[1], interaction, bloomBrushR, 8.8 * touchImpulseMul, 5.2 * touchImpulseMul, speedRef);
      for (let st = 0; st < subSteps; st++) {
        stepSpring(wrapWingSprings, wi, 40, 5.0, bfW[0], bfW[1], bfW[2], bfW[3], subDt, 0.18, 0.44);
      }
    }

    // 2. Foliage leaves around dome fringe
    for (let i = 0; i < BOUQUET_FOLIAGE.length; i++) {
      const lf = BOUQUET_FOLIAGE[i];
      const sway = eng.sampleBreeze(time, lf.p[1], lf.delay * 3.0);
      eng.projectToScreenInto(lf.p[0] + lf.side * lf.len * 0.55 + sway, lf.p[1], lf.p[2], projOut);
      const bfL = eng.computeBrushForce(projOut[0], projOut[1], interaction, petalBrushR * 1.15, 9.6 * touchImpulseMul, 6.8 * touchImpulseMul, speedRef);
      for (let st = 0; st < subSteps; st++) {
        stepSpring(leafSprings, i, 38, 4.8, bfL[0], bfL[1], bfL[2], bfL[3], subDt, 0.20, 0.65);
      }
    }

    // 3. Baby's Breath cluster springs
    const bbStyle = getActiveBabysBreathStyle();
    for (let gi = 0; gi < 8; gi++) {
      const rep = BB_SPRIG_SPECS[gi * 3] || BB_SPRIG_SPECS[gi];
      const sway = eng.sampleBreeze(time, rep.tip[1], rep.phase);
      eng.projectToScreenInto(rep.tip[0] + sway, rep.tip[1], rep.tip[2], projOut);
      const bfS = eng.computeBrushForce(projOut[0], projOut[1], interaction, bloomBrushR * 0.95, 11.4 * touchImpulseMul, 7.6 * touchImpulseMul, speedRef);
      for (let st = 0; st < subSteps; st++) {
        stepSpring(sprigSprings, gi, 38, 4.6, bfS[0], bfS[1], bfS[2], bfS[3], subDt, 0.22, 0.72);
      }
    }

    // 4. Individual Bloom Springs & Palette-Matched Petal/Floret Shedding
    for (let bIdx = 0; bIdx < activeBloomCount; bIdx++) {
      const spec = bloomAssignments[bIdx];
      if (bloomEmitCooldown[bIdx] > 0) {
        bloomEmitCooldown[bIdx] = Math.max(0, bloomEmitCooldown[bIdx] - safeDt);
      }

      const waistCoupling = clamp((spec.y - 0.24) * 1.15, 0.25, 1.0);
      const swayX = eng.sampleBreeze(time, spec.y, spec.windPhase) + waistSpring[0] * 0.35 * waistCoupling;
      const swayZ = Math.cos(time * 0.78 + spec.windPhase) * 0.012;
      const baseWx = spec.x + swayX;
      const baseWy = spec.y + waistSpring[1] * 0.22;
      const baseWz = spec.z + swayZ + waistSpring[2] * 0.25;

      eng.projectToScreenInto(baseWx, baseWy, baseWz, projOut);
      const bfHead = eng.computeBrushForce(
        projOut[0], projOut[1], interaction,
        bloomBrushR * (spec.lod === "hero" ? 1.0 : 0.82),
        11.2 * touchImpulseMul, 7.2 * touchImpulseMul, speedRef
      );
      for (let st = 0; st < subSteps; st++) {
        stepSpring(bloomSprings, bIdx, 40, 4.9, bfHead[0], bfHead[1], bfHead[2], bfHead[3], subDt, 0.22, 0.74);
      }

      const bOff = bIdx * S_STRIDE;
      const spX = bloomSprings[bOff];
      const spY = bloomSprings[bOff + 1];
      const spZ = bloomSprings[bOff + 2];
      const spBend = bloomSprings[bOff + 6];

      effX[bIdx] = baseWx + spX;
      effY[bIdx] = baseWy + spY * 0.85;
      effZ[bIdx] = baseWz + spZ;
      effPitch[bIdx] = spec.pitch + Math.sin(time * 1.05 + spec.windPhase) * 0.036 - spY * 1.9;
      effYaw[bIdx] = spec.yaw + Math.cos(time * 0.86 + spec.windPhase) * 0.045 + spBend * 0.88;

      const openP = clamp((growthTime - spec.openDelay) / spec.openDuration, 0, 1);
      if (
        openP > 0.32 &&
        interaction &&
        interaction.pointerActive &&
        ptrSpeed > pollenThreshSpeed &&
        bloomEmitCooldown[bIdx] <= 0
      ) {
        const dScreen = Math.hypot(interaction.pointerX - projOut[0], interaction.pointerY - projOut[1]);
        if (dScreen < bloomBrushR * 0.92) {
          const emitCount = 2 + Math.floor(clamp((ptrSpeed - pollenThreshSpeed) / 280, 0, 1) * 2.5);
          const theme = resolveItemTheme(spec.item);
          const pOff = theme.pollenOffset !== undefined ? theme.pollenOffset : 15;
          eng.spawnPollenBurst(effX[bIdx], effY[bIdx], effZ[bIdx], interaction.ptrVx, interaction.ptrVy, spec.scale, emitCount, pOff);
          if (bbStyle && bbStyle.id !== "none") {
            eng.spawnPollenBurst(effX[bIdx], effY[bIdx] + 0.03, effZ[bIdx] + 0.03, interaction.ptrVx * 0.8, interaction.ptrVy * 0.8, spec.scale * 0.9, 1, bbStyle.pollenOffset);
          }
          bloomEmitCooldown[bIdx] = 0.11;
        }
      }

      if (spec.layer === 5 && bIdx < 6 && openP > 0.12) {
        for (let k = 0; k < 6; k++) {
          const ang = (k / 6) * Math.PI * 2;
          const rimR = spec.scale * 0.62 * openP;
          rotateEulerInto(Math.cos(ang) * rimR, spec.scale * 0.30, Math.sin(ang) * rimR, effPitch[bIdx], effYaw[bIdx], spec.roll, rotOut);
          eng.projectToScreenInto(effX[bIdx] + rotOut[0], effY[bIdx] + rotOut[1], effZ[bIdx] + rotOut[2], projOut);
          const bfD = eng.computeBrushForce(projOut[0], projOut[1], interaction, petalBrushR * 0.95, 10.4 * touchImpulseMul, 8.2 * touchImpulseMul, speedRef);
          const dIdx = bIdx * 6 + k;
          for (let st = 0; st < subSteps; st++) {
            stepSpring(heroDetailSprings, dIdx, 54, 5.6, bfD[0], bfD[1], bfD[2], bfD[3], subDt, 0.14, 0.88);
          }
        }
      }
    }
  }

  function render(time) {
    const layoutScale = eng.getLayout().scale;
    const growthTime = localGrowthClock ? growthElapsed : time;
    const stemGrow = easeOutCubic(clamp(growthTime / 1.25, 0, 1));
    const wrapGrow = smoothstep(0.08, 1.45, growthTime);
    const wSpX = waistSpring[0];
    const wSpY = waistSpring[1];
    const wSpZ = waistSpring[2];

    // Layer 1a: Tied lower stems emerging cleanly out of #050507 background fade
    for (let i = 0; i < LOWER_STEM_BUNDLES.length; i++) {
      const s = LOWER_STEM_BUNDLES[i];
      const swayMid = eng.sampleBreeze(time, 0.15, i * 0.7) * 0.25;
      stemP1[i][0] = s.c1[0] + swayMid + wSpX * 0.25;
      stemP1[i][1] = s.c1[1] + wSpY * 0.12;
      stemP2[i][0] = s.c2[0] + swayMid * 1.4 + wSpX * 0.48;
      stemP2[i][1] = s.c2[1] + wSpY * 0.22;
      stemP3[i][0] = s.p3[0] + swayMid * 1.6 + wSpX * 0.55;
      stemP3[i][1] = s.p3[1] + wSpY * 0.25;
      stemP3[i][2] = s.p3[2] + wSpZ * 0.35;
      eng.drawTube(stemP0[i], stemP1[i], stemP2[i], stemP3[i], stemGrow, s.r, s.r * 0.86, 8, false, true, false);
    }

    // Layer 1b: Sculpted Florist Wrap Collar & Satin Bow
    drawFloristWrap(wrapGrow, growthTime, time);

    // Layer 1c: Outer Framing Eucalyptus / Sage Foliage Fan
    const activeWrap = getActiveWrapStyle();
    for (let i = 0; i < BOUQUET_FOLIAGE.length; i++) {
      const lf = BOUQUET_FOLIAGE[i];
      const leafGrow = easeOutCubic(clamp((growthTime - lf.delay * 0.80) / 1.05, 0, 1));
      if (leafGrow <= 0.04) continue;
      const swayX = eng.sampleBreeze(time, lf.p[1], lf.delay * 3.0) + wSpX * 0.4;
      const leafSpec = {
        t: lf.p[1],
        side: lf.side,
        yaw: lf.yaw,
        len: lf.len,
        width: lf.width,
        droop: lf.droop,
        glaucous: activeWrap.glaucous,
      };
      eng.drawLeaf(i, lf.p[0] + swayX, lf.p[1] + wSpY * 0.2, lf.p[2], leafSpec, leafGrow, time, leafSprings);
    }

    // Layer 2 & 3 & 5: Render 34 Z-Buffered Multi-Species Blooms (bottom-to-top stagger)
    for (let i = 0; i < activeBloomCount; i++) {
      const spec = bloomAssignments[i];
      const gFrac = easeOutCubic(clamp((growthTime - spec.growDelay) / 0.95, 0, 1));
      if (gFrac <= 0.12) continue;

      const calyxGrow = easeOutCubic(clamp((growthTime - spec.calyxDelay) / spec.calyxDuration, 0, 1)) * smoothstep(0.42, 0.95, gFrac);
      const openProgress = clamp((growthTime - spec.openDelay) / spec.openDuration, 0, 1) * smoothstep(0.55, 1.0, gFrac);
      if (calyxGrow <= 0.04) continue;

      const bx = effX[i];
      const by = effY[i];
      const bz = effZ[i];
      const wPitch = effPitch[i] - spec.pitch;
      const wYaw = effYaw[i] - spec.yaw;
      const theme = resolveItemTheme(spec.item);

      // Subtle short green pedicel stem anchored behind calyx socket (never slicing across petal faces)
      if (gFrac > 0.25) {
        const sockAx = bx * 0.48 + wSpX * 0.35;
        const sockAy = Math.max(0.24, by - 0.16);
        const sockAz = bz * 0.42 - 0.07;
        const endBy = by - (spec.species === "lily" ? 0.04 : spec.scale * 0.34);
        const endBz = bz - 0.045;
        eng.drawBranchlet3D(
          sockAx, sockAy, sockAz, bx, endBy, endBz,
          activeWrap.leafDeep[0], activeWrap.leafDeep[1], activeWrap.leafDeep[2],
          activeWrap.leafMid[0], activeWrap.leafMid[1], activeWrap.leafMid[2],
          1.0, -0.02
        );
      }

      if (spec.species === "lily") {
        const tex6 = getLilyStampTextures(spec.colorKey);
        if (openProgress <= 0.02) {
          lilyStamp.drawBud(
            bx, by, bz,
            { length: spec.scale * 0.65, radius: spec.scale * 0.14, pitch: spec.pitch, yaw: spec.yaw, roll: spec.roll },
            calyxGrow, wPitch, wYaw, 0, theme
          );
        } else {
          lilyStamp.drawBloom(
            i, bx, by, bz, spec, openProgress, wPitch, wYaw, time,
            spec.layer === 5 && i < 6 ? heroDetailSprings : null,
            i * 6, theme, tex6, spec.lod
          );
        }
      } else if (spec.species === "carnation") {
        carnStamp.drawBloom(
          bx, by, bz, spec, calyxGrow, openProgress, wPitch, wYaw,
          spec.layer === 5 && i < 6 ? heroDetailSprings : null,
          i * 5, time, theme, spec.lod
        );
      } else {
        roseStamp.drawBloom(
          bx, by, bz, spec, calyxGrow, openProgress, wPitch, wYaw,
          spec.layer === 5 && i < 6 ? heroDetailSprings : null,
          i * 4, time, theme, spec.lod
        );
      }

      eng.projectToScreenInto(bx, by, bz, projOut);
      eng.pushAnchor({
        id: spec.id,
        kind: spec.species,
        species: spec.species,
        worldPos: [bx, by, bz],
        screenX: projOut[0],
        screenY: projOut[1],
        z: projOut[2],
        scale: spec.scale * layoutScale,
        openProgress,
      });
    }

    // Layer 4: Airy Forked Baby's Breath (Gypsophila) Cloud (Z-tested against Layer-5 Hero Blooms)
    drawBabysBreathCloud(growthTime, time);

    return stemGrow;
  }

  function getRootGrow() {
    const t = localGrowthClock ? growthElapsed : eng.getElapsed();
    return easeOutCubic(clamp(t / 1.25, 0, 1));
  }

  function getBloomProgress() {
    const t = localGrowthClock ? growthElapsed : eng.getElapsed();
    return easeOutCubic(clamp((t - 1.02) / 2.75, 0, 1));
  }

  function getGrowthState() {
    const t = localGrowthClock ? growthElapsed : eng.getElapsed();
    return {
      grow: +getRootGrow().toFixed(4),
      growthElapsed: +t.toFixed(4),
      bloomProgress: +getBloomProgress().toFixed(4),
    };
  }

  function restartBouquetGrowth() {
    localGrowthClock = true;
    growthElapsed = 0;
    resetPhysics();
    eng.resetPollen();
    return getGrowthState();
  }

  function resetPhysics() {
    waistSpring.fill(0);
    wrapWingSprings.fill(0);
    bloomSprings.fill(0);
    heroDetailSprings.fill(0);
    sprigSprings.fill(0);
    leafSprings.fill(0);
    bloomEmitCooldown.fill(0);
  }

  function applyPreset(presetId) {
    if (!PRESET_BY_ID.has(presetId)) return;
    activePresetId = presetId;
    if (hasSavedCustom) saveCustomRecipe(customRecipe, activePresetId);
    allocateBloomSlots();
    restartBouquetGrowth();
  }

  function enterCustomMode() {
    if (!hasSavedCustom && activePresetId !== "custom" && PRESET_BY_ID.has(activePresetId)) {
      const p = PRESET_BY_ID.get(activePresetId);
      customRecipe = {
        weights: cloneWeights(p.weights),
        babysBreath: p.babysBreath,
        wrap: p.wrap,
      };
    }
    activePresetId = "custom";
    if (hasSavedCustom) saveCustomRecipe(customRecipe, "custom");
    allocateBloomSlots();
  }

  function setCustomWeight(itemId, weight) {
    if (!CATALOG_BY_ID.has(itemId)) return;
    const w = clamp(Math.round(Number(weight) || 0), 0, 8);
    if (w <= 0) delete customRecipe.weights[itemId];
    else customRecipe.weights[itemId] = w;
    activePresetId = "custom";
    hasSavedCustom = true;
    saveCustomRecipe(customRecipe);
    allocateBloomSlots();
  }

  function setCustomBabysBreath(bbId) {
    if (!BABYS_BY_ID.has(bbId)) return;
    customRecipe.babysBreath = bbId;
    activePresetId = "custom";
    hasSavedCustom = true;
    saveCustomRecipe(customRecipe);
  }

  function setCustomWrap(wrapId) {
    if (!WRAP_BY_ID.has(wrapId)) return;
    customRecipe.wrap = wrapId;
    activePresetId = "custom";
    hasSavedCustom = true;
    saveCustomRecipe(customRecipe);
  }

  function clearCustom() {
    customRecipe.weights = {};
    activePresetId = "custom";
    hasSavedCustom = true;
    saveCustomRecipe(customRecipe);
    allocateBloomSlots();
  }

  function surpriseCustom() {
    const harmonies = [
      {
        weights: { "lilies:white": 3, "roses:pink": 4, "carnations:pink": 3, "lilies:pink": 2 },
        babysBreath: "blush",
        wrap: "ivory-crimson",
      },
      {
        weights: { "lilies:gold": 4, "roses:gold": 3, "roses:white": 3, "carnations:gold": 2, "carnations:white": 2 },
        babysBreath: "gold",
        wrap: "kraft-gold",
      },
      {
        weights: { "lilies:lilac": 3, "roses:lavender": 4, "carnations:lavender": 3, "roses:white": 2 },
        babysBreath: "twilight",
        wrap: "twilight-lilac",
      },
      {
        weights: { "roses:red": 5, "roses:white": 2, "carnations:red": 3, "carnations:white": 2, "lilies:white": 2 },
        babysBreath: "pearl",
        wrap: "obsidian-silver",
      },
      {
        weights: { "lilies:pink": 3, "carnations:pink": 3, "roses:pink": 3, "roses:lavender": 2, "lilies:lilac": 2 },
        babysBreath: "rainbow",
        wrap: "twilight-lilac",
      },
    ];
    const pick = harmonies[Math.floor(Math.random() * harmonies.length)];
    customRecipe = {
      weights: cloneWeights(pick.weights),
      babysBreath: pick.babysBreath,
      wrap: pick.wrap,
    };
    activePresetId = "custom";
    hasSavedCustom = true;
    saveCustomRecipe(customRecipe);
    allocateBloomSlots();
    restartBouquetGrowth();
  }

  function loadCustomIntoEditorFromPreset(presetId) {
    const p = PRESET_BY_ID.get(presetId);
    if (!p) return;
    customRecipe = {
      weights: cloneWeights(p.weights),
      babysBreath: p.babysBreath,
      wrap: p.wrap,
    };
    saveCustomRecipe(customRecipe);
  }

  function getBouquetState() {
    const gs = getGrowthState();
    return {
      activePresetId,
      customRecipe: {
        weights: { ...customRecipe.weights },
        babysBreath: customRecipe.babysBreath,
        wrap: customRecipe.wrap,
      },
      activeBloomCount,
      subtitle: resolveDynamicSubtitle(),
      grow: gs.grow,
      growthElapsed: gs.growthElapsed,
      bloomProgress: gs.bloomProgress,
    };
  }

  return {
    get metadata() {
      return {
        ...METADATA,
        subtitle: resolveDynamicSubtitle(),
      };
    },
    layoutProfile: LAYOUT_PROFILE,
    hullPts: BOUQUET_HULL_PTS,
    update,
    render,
    resetPhysics,
    restartBouquetGrowth,
    getRootGrow,
    getBloomProgress,
    getGrowthState,
    applyPreset,
    enterCustomMode,
    setCustomWeight,
    setCustomBabysBreath,
    setCustomWrap,
    clearCustom,
    surpriseCustom,
    loadCustomIntoEditorFromPreset,
    getBouquetState,
  };
}
