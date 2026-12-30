import { IcosahedronGeometry, Vector3 } from "three";
import { noise } from "../helpers.js";

export function coreGrid(density, irregularity = 0, relief = 0) {
  const geometry = new IcosahedronGeometry(1, density - 1);
  const positions = geometry.attributes.position;
  const vertices = [], faces = [], edges = [];
  const indices = new Map(), seen = new Set();
  const random = noise(752);
  const vary = () => (random() - .5) * .55 * irregularity / density;

  // Three emits separate corners for every triangle. Weld them before
  // displacing a node so all incident edges keep the same endpoint.
  function index(i) {
    const p = new Vector3().fromBufferAttribute(positions,i);
    const key = p.toArray().map(x => Math.round(x*1e5)).join(",");
    if (!indices.has(key)) {
      indices.set(key,vertices.length);
      vertices.push(p.normalize());
    }
    return indices.get(key);
  }

  for (let i=0; i<positions.count; i+=3) {
    const face = [index(i),index(i+1),index(i+2)];
    faces.push(face);
    for (let j=0; j<3; j++) {
      const a = face[j], b = face[(j+1)%3];
      const key = Math.min(a,b) + ":" + Math.max(a,b);
      if (seen.has(key)) continue;
      seen.add(key);
      edges.push([a,b]);
    }
  }
  geometry.dispose();
  // Mirror the angular offsets while keeping vertices on symmetry planes.
  const offsets = new Map();
  for (const p of vertices) {
    const key = p.toArray().map(x => Math.round(Math.abs(x)*1e5)).join(",");
    if (!offsets.has(key)) offsets.set(key,new Vector3(vary(),vary(),vary()));
    const delta = offsets.get(key);
    p.x += Math.sign(p.x) * delta.x;
    p.y += Math.sign(p.y) * delta.y;
    p.z += Math.sign(p.z) * delta.z;
    p.normalize();
  }

  // Keep the wire lattice intact beneath a uniform peak on every face.
  const tips = relief ? faces.map(([a,b,c]) =>
    vertices[a].clone().add(vertices[b]).add(vertices[c]).setLength(1 + .15 * relief)
  ) : [];
  return { vertices, faces, edges, tips };
}
