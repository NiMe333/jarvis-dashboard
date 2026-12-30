import { builder } from "./mesh.js";
import { core } from "./levels/01-core.js";
import { innerRings } from "./levels/02-inner-rings.js";
import { outerRings } from "./levels/03-outer-rings.js";
import { panels } from "./levels/04-panels.js";
import { energy } from "./levels/05-energy.js";
import { particles } from "./levels/06-particles.js";
import { gridAndBackground } from "./levels/07-grid.js";

// Ordered from the center out. Extent is the camera half-width for inspection.
export const levels = [
  { title: "Core", layers: ["core"], extent: 72, build: core },
  { title: "Inner rings", layers: ["innerRings"], extent: 162, build: innerRings },
  { title: "Outer rings", layers: ["outerRings"], extent: 450, build: outerRings },
  { title: "Glass panels", layers: ["panels"], extent: 460, build: panels },
  { title: "Energy trails", layers: ["energy"], extent: 500, build: energy },
  { title: "Particles and links", layers: ["particles", "network", "postEffects"], extent: 500, build: particles },
  { title: "Grid and background", layers: ["grid", "background"], extent: 500, build: gridAndBackground },
];

export function selectLevels(mode, index) {
  if (mode === "solo") return [levels[index]];
  if (mode === "through") return levels.slice(0, index + 1);
  return levels;
}

export function createReactor(settings, selection = levels, pixelsPerUnit = 0) {
  const { batch, finish } = builder(settings,pixelsPerUnit);
  for (const level of selection) level.build(batch, settings);
  return finish();
}
