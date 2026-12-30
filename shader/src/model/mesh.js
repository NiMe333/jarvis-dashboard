import {
  AdditiveBlending, BufferGeometry, Color, DoubleSide, Float32BufferAttribute,
  Group, Mesh, MeshBasicMaterial, Quaternion, Vector3,
} from "three";
import { turn } from "../vector/shapes.js";

export const polar = (r,a,z) => new Vector3(r*Math.cos(a),r*Math.sin(a),z);

const xAxis = new Vector3(1,0,0);
const zAxis = new Vector3(0,0,1);
const spin = new Quaternion();

// One indexed mesh per independently rotating assembly, not per stroke.
// Lighting is baked into the vertex colors. No shadow or bloom passes.
export function builder(settings) {
  const batches = new Map();
  const colors = new Map();
  const roles = {};
  function batch(layer, seconds = 0, tilt = 0, roll = 0) {
    const { opacity, colors: overrides } = settings.layers[layer];
    const used = roles[layer] ??= new Set();
    const palette = { ...settings.palette, ...overrides };
    const key = [layer,seconds,tilt,roll].join(":");
    if (!batches.has(key)) batches.set(key, { layer, seconds, tilt, roll, positions: [], rgba: [], indices: [] });
    const { positions, rgba, indices } = batches.get(key);

    function vertex(p, role, strength) {
      used.add(role);
      const hex = palette[role];
      if (!hex) throw new Error(`Missing color ${role} in ${layer}`);
      if (!colors.has(hex)) colors.set(hex, new Color(hex));
      const color = colors.get(hex);
      rgba.push(color.r, color.g, color.b, Math.min(1, strength * opacity));
      positions.push(p.x,p.y,p.z);
      return positions.length/3 - 1;
    }
    function quad(a,b,c,d) {
      indices.push(a,b,c,a,c,d);
    }
    // Sweep a radial profile along an arc. Each sample is [radius,z,alpha].
    function sweep(a, span, role, profile, close = false) {
      const radius = Math.max(...profile.map(p => p[0]));
      const tolerance = layer === "postEffects" ? 6 : 1.8;
      const segments = Math.max(1,Math.ceil(span * Math.sqrt(radius / tolerance)));
      let prev;
      for (let i=0; i<=segments; i++) {
        const angle = a + span*(i/segments - .5);
        const row = profile.map(([r,z,alpha]) => vertex(polar(r,angle,z),role,alpha));
        if (prev) {
          for (let j=1; j<row.length; j++) quad(prev[j-1],prev[j],row[j],row[j-1]);
        }
        if (close && (i === 0 || i === segments)) quad(...row);
        prev = row;
      }
    }
    function arc(r,a,span,width,z,role,alpha = 1,halo = 0) {
      const half = width/2;
      if (halo && settings.glow) {
        const light = alpha * settings.glow * .25;
        sweep(a,span,role,[[r-halo,z,0],[r,z,light],[r+halo,z,0]]);
      }
      sweep(a,span,role,[[r-half,z,alpha],[r+half,z,alpha]]);
    }
    function ring(r,width,z,role,alpha,halo) {
      arc(r,0,turn,width,z,role,alpha,halo);
    }
    function beam(p,q,width,role,alpha) {
      const axis = q.clone().sub(p).normalize();
      const u = new Vector3(-axis.y,axis.x,0);
      if (u.lengthSq() < .00001) u.set(1,0,0);
      u.normalize().multiplyScalar(width/2);
      const v = new Vector3().crossVectors(axis,u);
      const base = positions.length/3;
      for (const center of [p,q]) {
        for (const d of [u,v,u.clone().negate(),v.clone().negate()]) {
          vertex(center.clone().add(d),role,alpha);
        }
      }
      for (let i=0;i<4;i++) {
        const j=(i+1)%4;
        quad(base+i,base+j,base+j+4,base+i+4);
      }
    }
    function dot(center,r,role,alpha = 1,fade = false) {
      const mid = vertex(center,role,alpha);
      const count = fade ? 12 : 5;
      for (let j=0;j<count;j++) {
        vertex(polar(r,j*turn/count,0).add(center),role,fade ? 0 : alpha);
        indices.push(mid,mid+1+j,mid+1+(j+1)%count);
      }
    }
    return { sweep,arc,ring,beam,dot };
  }

  function finish() {
    const model = new Group();
    model.name = "JARVIS";
    model.userData.palette = Object.fromEntries(Object.entries(roles).map(([name,set]) => [name,[...set]]));
    const material = new MeshBasicMaterial({
      vertexColors:true, transparent:true, depthWrite:false, side:DoubleSide,
      blending:AdditiveBlending, toneMapped:false,
    });
    material.forceSinglePass = true;
    for (const { layer, seconds, tilt, roll, positions, rgba, indices } of batches.values()) {
      if (!settings.layers[layer].opacity || !indices.length) continue;
      // Rotate the local XY plane into the orbit, then spin about its own normal.
      const basis = new Quaternion().setFromAxisAngle(zAxis,roll)
        .multiply(new Quaternion().setFromAxisAngle(xAxis,tilt));
      const geometry = new BufferGeometry();
      geometry.setAttribute("position",new Float32BufferAttribute(positions,3));
      geometry.setAttribute("color",new Float32BufferAttribute(rgba,4));
      geometry.setIndex(indices);
      const mesh = new Mesh(geometry,material);
      mesh.name = layer + "_" + model.children.length;
      mesh.userData.seconds = seconds;
      mesh.quaternion.copy(basis);
      mesh.userData.basis = basis.toArray();
      model.add(mesh);
    }
    return model;
  }
  return { batch,finish };
}

export function pose(model, seconds) {
  for (const mesh of model.children) {
    const duration = mesh.userData.seconds;
    if (!duration) continue;
    mesh.quaternion.fromArray(mesh.userData.basis)
      .multiply(spin.setFromAxisAngle(zAxis,-turn * seconds/duration));
  }
}

export function disposeModel(model) {
  for (const mesh of model.children) mesh.geometry.dispose();
  for (const material of new Set(model.children.map(mesh => mesh.material))) material.dispose();
}
