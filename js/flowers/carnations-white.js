// Self-Contained Ivory White Carnation (Dianthus caryophyllus — Ivory White) Botanical Module

import { KIND_CARN_WHITE_PETAL, KIND_CARN_WHITE_EDGE } from "../flora-engine.js";
import {
  CARN_HULL_PTS,
  CARN_BLOOMS_SPEC,
  CARN_BUDS_SPEC,
  CARN_LEAVES_SPEC,
  buildCarnationTextures,
  createScene as buildCarnationScene,
} from "./carnations.js";

export const METADATA = {
  id: "carnations-white",
  label: "[ white ]",
  subtitle: "Dianthus caryophyllus — Ivory White",
  title: "Garden Gift — Ivory White Carnations",
};

export const LAYOUT_PROFILE = {
  scaleDivW: 0.74,
  scaleDivH: 0.90,
  maxScale: 760,
};

const WHITE_PALETTE = {
  stops: [
    [172, 184, 202], // #acb8ca cool pearl-slate base fold
    [212, 222, 234], // #d4deea soft pearl shadow
    [236, 242, 248], // #ecf2f8 luminous creamy pearl
    [248, 250, 252], // #f8fafc bright creamy white
    [253, 254, 255], // #fdfeff crisp snow white outer blade
  ],
  rimRgb: [252, 253, 255],
  rimMix: 0.88,
  toothRgb: [255, 255, 255], // #ffffff crisp pure white tooth tips
  toothMix: 0.98,
  striaWeight: 0.46,
  grooveRgb: [184, 198, 216], // cool pearl groove behind teeth so tiers pop distinctly
  grooveMix: 0.24,
  warmCore: {
    rgb: [254, 252, 226], // subtle warm-cream inner heart depth (#fefce8)
    reachU: 0.42,
    strength: 0.26,
  },
  petalKind: KIND_CARN_WHITE_PETAL,
  edgeKind: KIND_CARN_WHITE_EDGE,
};

export const WHITE_CARN_TEXTURES = buildCarnationTextures(WHITE_PALETTE);

export const WHITE_CARN_THEME = {
  textures: WHITE_CARN_TEXTURES,
  petalKind: KIND_CARN_WHITE_PETAL,
  edgeKind: KIND_CARN_WHITE_EDGE,
  throatRgb: [240, 238, 214],
  sssRgb: [242, 248, 255],
  sssMix: 0.14,
  litMinLo: 0.74,
  litMinHi: 0.82,
  litBase: 0.92,
  litKey: 0.22,
  litMax: 1.12,
  pocketAOFloor: 0.82,
  pocketAOSpan: 0.22,
  tierAOStrength: 0.08,
  calyxDeep: [56, 108, 66],  // fresh sage-emerald calyx
  calyxMid: [88, 146, 94],
  calyxHigh: [136, 194, 138],
  glaucousStem: true,
  pollenOffset: 9,
};

export function createScene(eng) {
  return buildCarnationScene(eng, "solo", {
    metadata: METADATA,
    layoutProfile: LAYOUT_PROFILE,
    hullPts: CARN_HULL_PTS,
    bloomSpecs: CARN_BLOOMS_SPEC,
    budSpecs: CARN_BUDS_SPEC,
    leafSpecs: CARN_LEAVES_SPEC,
    theme: WHITE_CARN_THEME,
  });
}
