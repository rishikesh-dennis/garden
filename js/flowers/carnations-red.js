// Self-Contained Crimson Red Carnation (Dianthus caryophyllus — Crimson Red) Botanical Module

import { KIND_CARN_RED_PETAL, KIND_CARN_RED_EDGE } from "../flora-engine.js";
import {
  CARN_HULL_PTS,
  CARN_BLOOMS_SPEC,
  CARN_BUDS_SPEC,
  CARN_LEAVES_SPEC,
  buildCarnationTextures,
  createScene as buildCarnationScene,
} from "./carnations.js";

export const METADATA = {
  id: "carnations-red",
  label: "[ red ]",
  subtitle: "Dianthus caryophyllus — Crimson Red",
  title: "Garden Gift — Crimson Red Carnations",
};

export const LAYOUT_PROFILE = {
  scaleDivW: 0.74,
  scaleDivH: 0.90,
  maxScale: 760,
};

const RED_PALETTE = {
  stops: [
    [127, 24, 24],  // #7f1818 deep velvety scarlet base shadow
    [172, 28, 28],  // #ac1c1c rich crimson fold
    [216, 36, 36],  // #d82424 vibrant crimson
    [238, 56, 56],  // #ee3838 radiant scarlet midtone
    [248, 98, 98],  // #f86262 crisp scarlet ruffle body
  ],
  rimRgb: [248, 113, 113], // #f87171 light scarlet rim
  rimMix: 0.72,
  toothRgb: [250, 148, 144], // #fa9490 crisp scarlet-coral tooth edge (keeps red saturation)
  toothMix: 0.80,
  striaWeight: 0.44,
  grooveRgb: [127, 29, 29],
  grooveMix: 0.18,
  warmCore: null,
  petalKind: KIND_CARN_RED_PETAL,
  edgeKind: KIND_CARN_RED_EDGE,
};

export const RED_CARN_TEXTURES = buildCarnationTextures(RED_PALETTE);

export const RED_CARN_THEME = {
  textures: RED_CARN_TEXTURES,
  petalKind: KIND_CARN_RED_PETAL,
  edgeKind: KIND_CARN_RED_EDGE,
  throatRgb: [127, 29, 29],
  sssRgb: [252, 115, 110],
  sssMix: 0.14,
  litMinLo: 0.76,
  litMinHi: 0.84,
  litBase: 0.94,
  litKey: 0.24,
  litMax: 1.15,
  pocketAOFloor: 0.84,
  pocketAOSpan: 0.22,
  tierAOStrength: 0.04,
  calyxDeep: [26, 86, 44],   // lush emerald-forest calyx
  calyxMid: [48, 136, 68],
  calyxHigh: [96, 186, 108],
  glaucousStem: false,
  pollenOffset: 6,
};

const RED_CARN_LEAVES_SPEC = CARN_LEAVES_SPEC.map((leaf) => ({
  ...leaf,
  glaucous: false,
}));

export function createScene(eng) {
  return buildCarnationScene(eng, "solo", {
    metadata: METADATA,
    layoutProfile: LAYOUT_PROFILE,
    hullPts: CARN_HULL_PTS,
    bloomSpecs: CARN_BLOOMS_SPEC,
    budSpecs: CARN_BUDS_SPEC,
    leafSpecs: RED_CARN_LEAVES_SPEC,
    theme: RED_CARN_THEME,
  });
}
