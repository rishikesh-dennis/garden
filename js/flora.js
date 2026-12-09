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
  METADATA as BOUQUET_META,
  LAYOUT_PROFILE as BOUQUET_LAYOUT,
  createScene as createBouquetScene,
} from "./flowers/bouquet.js";
import {
  METADATA as ROSE_META,
  LAYOUT_PROFILE as ROSE_LAYOUT,
  createScene as createRosesScene,
} from "./flowers/roses.js";

export const FLOWER_REGISTRY = [
  { ...LILY_META, layoutProfile: LILY_LAYOUT, createScene: createLiliesScene },
  { ...CARN_META, layoutProfile: CARN_LAYOUT, createScene: createCarnationsScene },
  { ...ROSE_META, layoutProfile: ROSE_LAYOUT, createScene: createRosesScene },
  { ...BOUQUET_META, layoutProfile: BOUQUET_LAYOUT, createScene: createBouquetScene },
];

export const FLOWER_MODES = FLOWER_REGISTRY.map(({ id, label, subtitle, title }) => ({
  id,
  label,
  subtitle,
  title,
}));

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

export function createFlora(initialWidth = 1440, initialHeight = 900) {
  const eng = createFloraEngine(initialWidth, initialHeight);
  const registryById = new Map(FLOWER_REGISTRY.map((entry) => [entry.id, entry]));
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

  function setMode(modeId) {
    if (!registryById.has(modeId)) return activeMode;
    activeMode = modeId;
    resetPhysics();
    const scene = getScene(activeMode);
    eng.setLayoutProfile(scene.layoutProfile);
    return activeMode;
  }

  function getMode() {
    return activeMode;
  }

  function getActiveMetadata() {
    const entry = registryById.get(activeMode) || FLOWER_REGISTRY[0];
    return { id: entry.id, label: entry.label, subtitle: entry.subtitle, title: entry.title };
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
