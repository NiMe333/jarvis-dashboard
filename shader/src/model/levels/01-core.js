import defaults from "../../vector/theme.json" with { type: "json" };
import { Vector3 } from "three";
import { turn } from "../helpers.js";
import { polar } from "../mesh.js";
import { coreGrid } from "./core-grid.js";

const radius = 49;
const tilt = 1.07;

function shell(batch, grid, period, options) {
  const { wire, nodes } = options;
  const { strip, triangle } = batch("core", period, tilt, 0,
    { part: "shell", frontOnly: true });
  const { vertices, faces, edges, tips } = grid;
  const surface = vertices.map(p => p.clone().multiplyScalar(radius));
  function stroke(a,b,half,strength,soft = true) {
    const across = new Vector3().crossVectors(a,b).normalize();
    strip([a,b].map(p => {
      const at = k => p.clone().addScaledVector(across,k*half);
      if (!soft) return [[at(-1),"gold",strength],[at(1),"white",strength]];
      return [
        [at(-1.25),"amber",0], [at(-.86),"gold",strength],
        [at(.86),"white",strength], [at(1.25),"amber",0],
      ];
    }));
  }

  for (const [i,face] of faces.entries()) {
    const [a,b,c] = face.map(index => surface[index]);
    if (!tips.length) {
      triangle(a,b,c,"amber",.21);
      continue;
    }
    const tip = tips[i].clone().multiplyScalar(radius);
    triangle(a,b,tip,"amber",.21);
    triangle(b,c,tip,"amber",.21);
    triangle(c,a,tip,"amber",.21);
    if (wire) for (const corner of [a,b,c]) stroke(corner,tip,wire*.46,.53,false);
  }

  // Flat chords keep the facets angular even near the silhouette.
  if (wire) {
    for (const [i,j] of edges) stroke(surface[i],surface[j],wire*.43,.49);
  }

  if (nodes) for (const [i,p] of vertices.entries()) {
    const tangent = new Vector3().crossVectors(p, Math.abs(p.y) < .9
      ? new Vector3(0,1,0) : new Vector3(1,0,0)).normalize();
    const bitangent = new Vector3().crossVectors(p,tangent).normalize();
    const size = nodes * .86;
    const corner = angle => surface[i].clone()
      .addScaledVector(tangent,Math.cos(angle)*size)
      .addScaledVector(bitangent,Math.sin(angle)*size);
    const first = corner(0);
    for (let j=1; j<5; j++) triangle(first,corner(j*turn/6),corner((j+1)*turn/6),"white",.93);
  }
}

function innerStar(batch, grid, period, options) {
  const { wire, weave } = options;
  if (!wire || !weave) return;
  const hub = batch("core", period, tilt, 0, { part: "hub" });
  // Each original icosahedron face anchors one inner node. Its three
  // corners are also vertices on the subdivided outer sphere.
  const base = coreGrid(1);
  const anchors = base.vertices.map(p => {
    const nearest = grid.vertices.reduce((a,b) => p.angleTo(a) < p.angleTo(b) ? a : b);
    return nearest.clone().multiplyScalar(radius);
  });
  const centers = base.faces.map(face => {
    const center = new Vector3();
    for (const i of face) center.add(anchors[i]);
    return center.setLength(options.orbSize + 6);
  });
  // Raise each pentagon toward its shell anchor to form twelve star points.
  const tips = anchors.map(p => p.clone().setLength(options.orbSize + 17));
  // Fine edges between neighboring tips stay inside the star.
  for (const [a,b] of base.edges) {
    hub.beam(tips[a],tips[b],wire*.52,"gold",weave*.095);
  }
  // Join neighboring face centers into a closed dodecahedron.
  const neighbors = new Map();
  base.faces.forEach((face,i) => {
    face.forEach((a,j) => {
      const b = face[(j+1)%3];
      hub.beam(centers[i],tips[a],wire*.66,"gold",weave*.145);
      const key = Math.min(a,b) + ":" + Math.max(a,b);
      if (neighbors.has(key)) {
        hub.beam(centers[i],centers[neighbors.get(key)],wire*.78,"white",weave*.17);
      }
      neighbors.set(key,i);
    });
  });
}

// Each radial gradient is a single mesh with color stops baked into its vertices.
function glowLayer(batch, part, power, stops) {
  if (!power) return;
  const { strip, curveSteps } = batch("core", 0, 0, 0, { part, billboard: true });
  const steps = curveSteps(stops.at(-1)[0],turn,42);
  strip(Array.from({length: steps+1}, (_,i) =>
    stops.map(([r,role,alpha]) => [polar(r,-turn*i/steps,0),role,alpha*power])
  ));
}

function energy(batch, options, glow) {
  const { energy, orbSize, halo, innerGlow, outerGlow } = options;
  if (!energy) return;
  const power = energy * glow * halo;
  // The inner falloff follows the orb. The outer light follows the shell,
  // leaving a darker gap between them even at the largest orb radius.
  glowLayer(batch,"innerGlow",power*innerGlow,[
    [0,"white",.78], [orbSize*.35,"white",.52], [orbSize*.72,"gold",.45],
    [orbSize,"amber",.43], [orbSize+5,"amber",.42], [orbSize+9,"amber",.17], [orbSize+14,"amber",0],
  ]);
  glowLayer(batch,"outerGlow",power*outerGlow,[
    [radius*.35,"amber",0], [radius*.6,"amber",.17],
    [radius*.85,"amber",.43], [radius*.96,"gold",.49],
    [radius,"amber",.4], [radius*1.1,"amber",.09], [radius*1.4,"amber",0],
  ]);

  // Keep the soft profile facing the camera as the wire cage turns.
  const plasma = batch("core", 0, 0, 0, { part: "plasma", frontOnly: true, billboard: true });
  const profile = Array.from({length: 13}, (_,i) => {
    const angle = Math.PI * (i / 12 - .5);
    const depth = Math.sin(angle);
    // Fade to zero with a flat slope at the silhouette, even with no halo.
    return [orbSize*Math.cos(angle),orbSize*depth,.49*energy*depth**4];
  });
  plasma.sweep(0,turn,"amber",profile);
}

export function core(batch, { glow, core: overrides }) {
  const options = { ...defaults.core, ...overrides };
  const { rotation, density, irregularity, relief } = options;
  const period = rotation ? turn / rotation : 0;
  const grid = coreGrid(Math.max(2,Math.min(5,Math.round(density))), irregularity, relief);
  shell(batch,grid,period,options);
  innerStar(batch,grid,period,options);
  energy(batch,options,glow);
}
