// Self-Contained Ivory White Hybrid Tea Rose (Rosa — Ivory White) Botanical Module

import { KIND_ROSE_WHITE_PETAL, KIND_ROSE_WHITE_EDGE } from "../flora-engine.js";
import {
  ROSE_HULL_PTS,
  ROSE_BLOOMS_SPEC,
  ROSE_BUDS_SPEC,
  ROSE_LEAVES_SPEC,
  buildRosePetalTextures,
  createScene as buildRoseScene,
} from "./roses.js";

export const METADATA = {
  id: "roses-white",
  label: "[ white ]",
  subtitle: "Rosa — Ivory White",
  title: "Garden Gift — Ivory White Roses",
};

export const LAYOUT_PROFILE = {
  scaleDivW: 0.78,
  scaleDivH: 0.94,
  maxScale: 750,
};

const WHITE_ROSE_PALETTE = {
  stops: [
    [176, 188, 208], // #b0bcd0 cool pearl-slate deep spiral shadow
    [216, 224, 236], // #d8e0ec soft pearl crease
    [242, 246, 252], // #f2f6fc creamy pearl-ivory body
    [250, 252, 255], // #fafcff luminous ivory petal
    [254, 255, 255], // #feffff snow-ivory outer scroll
  ],
  lipRgb: [252, 253, 255],   // #fcfdff bright creamy lip
  lipMix: 0.90,
  crestRgb: [255, 255, 255], // #ffffff crisp pure white spiral rim catchlight
  crestMix: 0.98,
  veinWeight: 0.36,
  grooveRgb: [192, 204, 222], // cool pearl groove beneath rolled lip without turning petal bodies grey
  grooveMix: 0.17,
  warmCore: {
    rgb: [255, 249, 202], // subtle warm-champagne/ivory core depth (#fef9c3 / #fefce8)
    reachU: 0.48,
    strength: 0.36,
  },
  petalKind: KIND_ROSE_WHITE_PETAL,
  edgeKind: KIND_ROSE_WHITE_EDGE,
};

export const WHITE_ROSE_TEXTURES = buildRosePetalTextures(WHITE_ROSE_PALETTE);

export const WHITE_ROSE_THEME = {
  textures: WHITE_ROSE_TEXTURES,
  petalKind: KIND_ROSE_WHITE_PETAL,
  edgeKind: KIND_ROSE_WHITE_EDGE,
  heartRgb: [238, 232, 194],
  coreBounceRgb: [255, 248, 204],
  coreBounceMix: 0.16,
  sssRgb: [242, 248, 255],
  sssMix: 0.16,
  cupAOLo: 0.84,
  cupAOHi: 1.05,
  litBase: 0.96,
  litKey: 0.20,
  litMin: 0.79,
  litMax: 1.13,
  calyxDeep: [54, 104, 62],  // fresh sage-emerald calyx & sepals
  calyxMid: [86, 145, 92],
  calyxHigh: [136, 196, 136],
  sepalTipRgb: [176, 184, 152],
  glaucousStem: true,
  pollenOffset: 9,
};

export function createScene(eng) {
  return buildRoseScene(eng, {
    metadata: METADATA,
    layoutProfile: LAYOUT_PROFILE,
    hullPts: ROSE_HULL_PTS,
    bloomSpecs: ROSE_BLOOMS_SPEC,
    budSpecs: ROSE_BUDS_SPEC,
    leafSpecs: ROSE_LEAVES_SPEC,
    theme: WHITE_ROSE_THEME,
  });
}
