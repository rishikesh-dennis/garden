// Self-Contained Mixed Bouquet Arrangement (Oriental Lilies + Light-Pink Carnations)

import { createScene as createLiliesScene } from "./lilies.js";
import { createScene as createCarnationsScene } from "./carnations.js";

export const METADATA = {
  id: "bouquet",
  label: "[ bouquet ]",
  subtitle: "Mixed Arrangement",
  title: "Garden Gift — Mixed Floral Bouquet",
};

export const LAYOUT_PROFILE = {
  scaleDivW: 0.84,
  scaleDivH: 1.02,
  maxScale: 720,
};

export const BOUQUET_HULL_PTS = [
  [-0.42, 0.0, -0.14],
  [0.44, 0.0, -0.14],
  [-0.42, 1.05, -0.14],
  [0.44, 1.05, -0.14],
  [-0.42, 0.0, 0.38],
  [0.44, 0.0, 0.38],
  [-0.42, 1.05, 0.38],
  [0.44, 1.05, 0.38],
];

export function createScene(eng) {
  const liliesScene = createLiliesScene(eng);
  const carnationsScene = createCarnationsScene(eng, "bouquet");

  function update(info, interaction) {
    liliesScene.update(info, interaction);
    carnationsScene.update(info, interaction);
  }

  function render(time) {
    const lilyRoot = liliesScene.render(time);
    const carnRoot = carnationsScene.render(time);
    return lilyRoot > carnRoot ? lilyRoot : carnRoot;
  }

  function resetPhysics() {
    liliesScene.resetPhysics();
    carnationsScene.resetPhysics();
  }

  return {
    metadata: METADATA,
    layoutProfile: LAYOUT_PROFILE,
    hullPts: BOUQUET_HULL_PTS,
    update,
    render,
    resetPhysics,
    getRootGrow: () => {
      const l = liliesScene.getRootGrow();
      const c = carnationsScene.getRootGrow();
      return l > c ? l : c;
    },
  };
}
