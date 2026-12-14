// Modular Botanical Registry & Orchestrator
// Adding a new flower species requires only adding a module in ./flowers/ and registering it here.

import { createFloraEngine } from "./flora-engine.js";
import {
  METADATA as LILY_META,
  LAYOUT_PROFILE as LILY_LAYOUT,
  createScene as createLiliesScene,
} from "./flowers/lilies.js";
import {
  METADATA as CARN_META,
  LAYOUT_PROFILE as CARN_LAYOUT,
  createScene as createCarnationsScene,
} from "./flowers/carnations.js";
import {
  METADATA as CARN_RED_META,
  LAYOUT_PROFILE as CARN_RED_LAYOUT,
  createScene as createRedCarnationsScene,
} from "./flowers/carnations-red.js";
import {
  METADATA as CARN_WHITE_META,
  LAYOUT_PROFILE as CARN_WHITE_LAYOUT,
  createScene as createWhiteCarnationsScene,
} from "./flowers/carnations-white.js";
import {
  METADATA as CARN_BOUQUET_META,
  LAYOUT_PROFILE as CARN_BOUQUET_LAYOUT,
  createScene as createMixedCarnationsScene,
} from "./flowers/carnations-bouquet.js";
import {
  METADATA as BOUQUET_META,
  LAYOUT_PROFILE as BOUQUET_LAYOUT,
  createScene as createBouquetScene,
  BOUQUET_CATALOG,
  BOUQUET_PRESETS,
  BABYS_BREATH_STYLES,
  WRAP_STYLES,
} from "./flowers/bouquet.js";
export { BOUQUET_CATALOG, BOUQUET_PRESETS, BABYS_BREATH_STYLES, WRAP_STYLES };
import {
  METADATA as ROSE_META,
  LAYOUT_PROFILE as ROSE_LAYOUT,
  createScene as createRosesScene,
} from "./flowers/roses.js";
import {
  METADATA as ROSE_RED_META,
  LAYOUT_PROFILE as ROSE_RED_LAYOUT,
  createScene as createRedRosesScene,
} from "./flowers/roses-red.js";
import {
  METADATA as ROSE_WHITE_META,
  LAYOUT_PROFILE as ROSE_WHITE_LAYOUT,
  createScene as createWhiteRosesScene,
} from "./flowers/roses-white.js";
import {
  METADATA as ROSE_BOUQUET_META,
  LAYOUT_PROFILE as ROSE_BOUQUET_LAYOUT,
  createScene as createMixedRosesScene,
} from "./flowers/roses-bouquet.js";

export const FLOWER_REGISTRY = [
  { ...LILY_META, layoutProfile: LILY_LAYOUT, createScene: createLiliesScene },
  { ...CARN_META, layoutProfile: CARN_LAYOUT, createScene: createCarnationsScene },
  { ...ROSE_META, layoutProfile: ROSE_LAYOUT, createScene: createRosesScene },
  { ...BOUQUET_META, layoutProfile: BOUQUET_LAYOUT, createScene: createBouquetScene },
];

export const LILY_VARIANTS = [
  {
    ...LILY_META,
    buttonLabel: "[ white ]",
    accent: "white",
    layoutProfile: LILY_LAYOUT,
    createScene: (eng) => createLiliesScene(eng, "white"),
  },
  {
    id: "lilies-pink",
    label: "[ pink ]",
    buttonLabel: "[ pink ]",
    accent: "pink",
    subtitle: "Lilium Orientalis — Rose Stargazer",
    title: "Garden Gift — Rose-Pink Stargazer Lilies",
    layoutProfile: LILY_LAYOUT,
    createScene: (eng) => createLiliesScene(eng, "pink"),
  },
  {
    id: "lilies-gold",
    label: "[ gold ]",
    buttonLabel: "[ gold ]",
    accent: "gold",
    subtitle: "Lilium Asiaticum — Golden Amber",
    title: "Garden Gift — Golden-Amber Lilies",
    layoutProfile: LILY_LAYOUT,
    createScene: (eng) => createLiliesScene(eng, "gold"),
  },
  {
    id: "lilies-bouquet",
    label: "[ all ]",
    buttonLabel: "[ all ]",
    accent: "all",
    subtitle: "Lilium — Mixed Bouquet",
    title: "Garden Gift — Mixed Lilies Bouquet",
    layoutProfile: LILY_LAYOUT,
    createScene: (eng) => createLiliesScene(eng, "bouquet"),
  },
];

export function isLilyMode(modeId) {
  return LILY_VARIANTS.some((v) => v.id === modeId);
}

export const CARNATION_VARIANTS = [
  { ...CARN_META, buttonLabel: "[ pink ]", accent: "pink", layoutProfile: CARN_LAYOUT, createScene: createCarnationsScene },
  { ...CARN_RED_META, buttonLabel: "[ red ]", accent: "red", layoutProfile: CARN_RED_LAYOUT, createScene: createRedCarnationsScene },
  { ...CARN_WHITE_META, buttonLabel: "[ white ]", accent: "white", layoutProfile: CARN_WHITE_LAYOUT, createScene: createWhiteCarnationsScene },
  { ...CARN_BOUQUET_META, buttonLabel: "[ all ]", accent: "all", layoutProfile: CARN_BOUQUET_LAYOUT, createScene: createMixedCarnationsScene },
];

export function isCarnationMode(modeId) {
  return CARNATION_VARIANTS.some((v) => v.id === modeId);
}

export const ROSE_VARIANTS = [
  { ...ROSE_META, buttonLabel: "[ pink ]", accent: "pink", layoutProfile: ROSE_LAYOUT, createScene: createRosesScene },
  { ...ROSE_RED_META, buttonLabel: "[ red ]", accent: "red", layoutProfile: ROSE_RED_LAYOUT, createScene: createRedRosesScene },
  { ...ROSE_WHITE_META, buttonLabel: "[ white ]", accent: "white", layoutProfile: ROSE_WHITE_LAYOUT, createScene: createWhiteRosesScene },
  { ...ROSE_BOUQUET_META, buttonLabel: "[ all ]", accent: "all", layoutProfile: ROSE_BOUQUET_LAYOUT, createScene: createMixedRosesScene },
];

export function isRoseMode(modeId) {
  return ROSE_VARIANTS.some((v) => v.id === modeId);
}

export function isBouquetMode(modeId) {
  return modeId === BOUQUET_META.id;
}

export const FLOWER_MODES = FLOWER_REGISTRY.map(({ id, label, subtitle, title }) => ({
  id,
  label,
  subtitle,
  title,
}));

export const ALL_FLOWER_MODES = [
  ...FLOWER_REGISTRY,
  ...LILY_VARIANTS.filter((v) => v.id !== LILY_META.id),
  ...CARNATION_VARIANTS.filter((v) => v.id !== CARN_META.id),
  ...ROSE_VARIANTS.filter((v) => v.id !== ROSE_META.id),
];

let activeFloraInstance = null;

export function getBouquetBounds() {
  return activeFloraInstance ? activeFloraInstance.getBouquetBounds() : null;
}

export function getBloomAnchors() {
  return activeFloraInstance ? activeFloraInstance.getBloomAnchors() : [];
}

export function getActivePollenCount() {
  return activeFloraInstance ? activeFloraInstance.getActivePollenCount() : 0;
}

export function getOrbit() {
  return activeFloraInstance
    ? activeFloraInstance.getOrbit()
    : { orbitYaw: 0, orbitPitch: 0, orbitYawVel: 0, orbitPitchVel: 0 };
}

export function restartBouquetGrowth(options = null) {
  return activeFloraInstance && activeFloraInstance.restartBouquetGrowth
    ? activeFloraInstance.restartBouquetGrowth(options)
    : null;
}

export function getGrowthProgress() {
  return activeFloraInstance && activeFloraInstance.getGrowthProgress
    ? activeFloraInstance.getGrowthProgress()
    : 1;
}

export function createFlora(initialWidth = 1440, initialHeight = 900) {
  const eng = createFloraEngine(initialWidth, initialHeight);
  const registryById = new Map(ALL_FLOWER_MODES.map((entry) => [entry.id, entry]));
  const sceneCache = new Map();

  let activeMode = FLOWER_REGISTRY[0].id;

  function getScene(modeId = activeMode) {
    let scene = sceneCache.get(modeId);
    if (!scene) {
      const entry = registryById.get(modeId) || FLOWER_REGISTRY[0];
      scene = entry.createScene(eng);
      sceneCache.set(entry.id, scene);
    }
    return scene;
  }

  function resetPhysics(options = null) {
    sceneCache.forEach((scene) => scene.resetPhysics());
    eng.resetPollen();
    if (!options || options.resetOrbit !== false) {
      eng.triggerOrbitReset();
    }
  }

  function setMode(modeId, options = null) {
    if (!registryById.has(modeId)) return activeMode;
    activeMode = modeId;
    resetPhysics();
    const shouldReplay = !options || options.replay !== false;
    if (shouldReplay) {
      eng.resetElapsed(0);
    }
    const scene = getScene(activeMode);
    if (shouldReplay && modeId === BOUQUET_META.id && scene && typeof scene.restartBouquetGrowth === "function") {
      scene.restartBouquetGrowth();
    }
    eng.setLayoutProfile(scene.layoutProfile);
    return activeMode;
  }

  function getMode() {
    return activeMode;
  }

  function getActiveMetadata(modeId = activeMode) {
    const entry = registryById.get(modeId) || FLOWER_REGISTRY[0];
    const scene = getScene(entry.id);
    const meta = (scene && scene.metadata) || entry;
    return { id: meta.id, label: meta.label, subtitle: meta.subtitle, title: meta.title };
  }

  function getBouquetController() {
    return getScene(BOUQUET_META.id);
  }

  function restartBouquetGrowth(options = null) {
    eng.resetPollen();
    eng.resetElapsed(0);
    if (!options || options.resetOrbit !== false) {
      eng.triggerOrbitReset();
    }
    const bCtrl = getBouquetController();
    if (bCtrl && typeof bCtrl.restartBouquetGrowth === "function") {
      return bCtrl.restartBouquetGrowth();
    }
    return null;
  }

  function getGrowthProgress() {
    const scene = getScene(activeMode);
    if (scene && typeof scene.getRootGrow === "function") {
      return scene.getRootGrow();
    }
    return 1;
  }

  function resize(width, height) {
    const scene = getScene(activeMode);
    eng.resize(width, height, scene.layoutProfile);
  }

  function update(dt, time, width, height, interaction) {
    const scene = getScene(activeMode);
    const info = eng.beginUpdate(dt, time, width, height, interaction, scene.layoutProfile);
    scene.update(info, interaction);
    eng.updatePollen(info.safeDt, time, interaction);
  }

  function render(ctx, time = eng.getElapsed()) {
    if (!eng.beginRender()) return;
    const scene = getScene(activeMode);
    const rootGrow = scene.render(time);
    eng.finishRender(ctx, time, rootGrow);
  }

  function getBouquetBoundsLocal() {
    const scene = getScene(activeMode);
    return eng.computeHullBounds(activeMode, scene.hullPts);
  }

  // Initialize first active scene layout immediately
  eng.setLayoutProfile(getScene(activeMode).layoutProfile);

  const instance = {
    resize,
    update,
    render,
    setMode,
    getMode,
    getActiveMetadata,
    getBouquetController,
    restartBouquetGrowth,
    getGrowthProgress,
    resetPhysics,
    triggerOrbitReset: eng.triggerOrbitReset,
    getOrbit: eng.getOrbit,
    getBouquetBounds: getBouquetBoundsLocal,
    getBloomAnchors: eng.getBloomAnchors,
    getActivePollenCount: eng.getActivePollenCount,
  };
  activeFloraInstance = instance;
  return instance;
}
