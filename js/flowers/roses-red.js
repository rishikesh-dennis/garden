// Self-Contained Crimson Red Hybrid Tea Rose (Rosa — Crimson Red) Botanical Module

import { KIND_ROSE_RED_PETAL, KIND_ROSE_RED_EDGE } from "../flora-engine.js";
import {
  ROSE_HULL_PTS,
  ROSE_BLOOMS_SPEC,
  ROSE_BUDS_SPEC,
  ROSE_LEAVES_SPEC,
  buildRosePetalTextures,
  createScene as buildRoseScene,
} from "./roses.js";

export const METADATA = {
  id: "roses-red",
  label: "[ red ]",
  subtitle: "Rosa — Crimson Red",
  title: "Garden Gift — Crimson Red Roses",
};

export const LAYOUT_PROFILE = {
  scaleDivW: 0.78,
  scaleDivH: 0.94,
  maxScale: 750,
};

const RED_ROSE_PALETTE = {
  stops: [
    [98, 14, 24],   // #620e18 deep velvety crimson inner spiral core
    [148, 20, 32],  // #941420 dark burgundy-scarlet pocket
    [198, 28, 38],  // #c61c26 rich velvet crimson body
    [234, 48, 56],  // #ea3038 vibrant scarlet upper blade
    [248, 90, 94],  // #f85a5e luminous scarlet rim approach
  ],
  lipRgb: [252, 134, 134],   // #fc8686 crisp light-scarlet rolled lip
  lipMix: 0.80,
  crestRgb: [254, 184, 184], // #feb8b8 coral-scarlet catchlight crest
  crestMix: 0.88,
  veinWeight: 0.34,
  grooveRgb: [120, 18, 28],
  grooveMix: 0.16,
  warmCore: null,
  petalKind: KIND_ROSE_RED_PETAL,
  edgeKind: KIND_ROSE_RED_EDGE,
};

export const RED_ROSE_TEXTURES = buildRosePetalTextures(RED_ROSE_PALETTE);

export const RED_ROSE_THEME = {
  textures: RED_ROSE_TEXTURES,
  petalKind: KIND_ROSE_RED_PETAL,
  edgeKind: KIND_ROSE_RED_EDGE,
  heartRgb: [118, 16, 26],
  coreBounceRgb: [192, 26, 38],
  coreBounceMix: 0.12,
  sssRgb: [252, 128, 124],
  sssMix: 0.16,
  cupAOLo: 0.83,
  cupAOHi: 1.06,
  litBase: 0.94,
  litKey: 0.23,
  litMin: 0.74,
  litMax: 1.18,
  calyxDeep: [26, 82, 42],  // deep emerald-forest calyx & sepals
  calyxMid: [50, 134, 68],
  calyxHigh: [94, 186, 108],
  sepalTipRgb: [158, 78, 86],
  glaucousStem: false,
  pollenOffset: 6,
};

export function createScene(eng) {
  return buildRoseScene(eng, {
    metadata: METADATA,
    layoutProfile: LAYOUT_PROFILE,
    hullPts: ROSE_HULL_PTS,
    bloomSpecs: ROSE_BLOOMS_SPEC,
    budSpecs: ROSE_BUDS_SPEC,
    leafSpecs: ROSE_LEAVES_SPEC,
    theme: RED_ROSE_THEME,
  });
}
