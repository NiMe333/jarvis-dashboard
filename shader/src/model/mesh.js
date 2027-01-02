import defaults from "../vector/theme.json" with { type: "json" };
import {
  AdditiveBlending, NormalBlending, BufferGeometry, Color, DoubleSide, Float32BufferAttribute, FrontSide,
  Group, Mesh, MeshBasicMaterial, Quaternion, Vector3,
} from "three";
import { circuitMask, tileHalfSpan, updateCircuit } from "./circuit.js";
import { turn } from "./helpers.js";

export const polar = (r,a,z) => new Vector3(r*Math.cos(a),r*Math.sin(a),z);

const xAxis = new Vector3(1,0,0);
const zAxis = new Vector3(0,0,1);
const spin = new Quaternion();
const inverseView = new Quaternion();

// One indexed mesh per independently rotating assembly, not per stroke.
// Lighting is baked into the vertex colors. No shadow or bloom passes.
export function builder(settings, pixelsPerUnit = 0) {
  const batches = new Map();
  const colors = new Map();
  const roles = {};
  function batch(layer, seconds = 0, tilt = 0, roll = 0, options = {}) {
    const { opacity, colors: overrides } = settings.layers[layer];
    const used = roles[layer] ??= new Set();
    const palette = { ...settings.palette, ...overrides };
    const key = [layer,seconds,tilt,roll,options.part].join(":");
    if (!batches.has(key)) batches.set(key, { layer, seconds, tilt, roll, options, uv: options.circuit ? [] : null, positions: [], rgba: [], indices: [] });
    const { positions, rgba, indices, uv } = batches.get(key);

    function vertex(p, role, strength, u = .5, v = .0125) {
      if (uv) uv.push(u,v);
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
    // Limit the gap between each chord and the ideal curve to 0.35 pixels.
    function curveSteps(radius, span, minimum) {
      return Math.max(minimum, Math.ceil(Math.abs(span) * Math.sqrt(radius * pixelsPerUnit / 2.8)));
    }
    // Sweep a radial profile along an arc. Each sample is [radius,z,alpha].
    function sweep(a, span, role, profile, close = false, fade = false) {
      const radius = Math.max(...profile.map(p => p[0]));
      const tolerance = layer === "core" ? .24 : layer === "postEffects" ? 6 : 1.8;
      const stepsPerRadian = layer === "outerRings" ? 6 : Math.sqrt(radius / tolerance);
      const segments = curveSteps(radius,span,Math.max(1,Math.ceil(span * stepsPerRadian)));
      let prev;
      for (let i=0; i<=segments; i++) {
        const angle = a + span*(i/segments - .5);
        const gain = fade ? .12 + .88 * Math.sin(Math.PI * i / segments) : 1;
        const row = profile.map(([r,z,alpha]) => vertex(polar(r,angle,z),role,alpha*gain));
        if (prev) {
          for (let j=1; j<row.length; j++) quad(prev[j-1],prev[j],row[j],row[j-1]);
        }
        if (close && (i === 0 || i === segments)) quad(...row);
        prev = row;
      }
    }
    function arc(r,a,span,width,z,role,alpha = 1,halo = 0,fade = false) {
      const half = width/2;
      if (halo && settings.glow) {
        const light = alpha * settings.glow * .25;
        sweep(a,span,role,[[r-halo,z,0],[r,z,light],[r+halo,z,0]],false,fade);
      }
      sweep(a,span,role,[[r-half,z,alpha],[r+half,z,alpha]],false,fade);
    }
    // A closed triangular section keeps the arc visible edge-on.
    function solidArc(r,a,span,width,z,role,alpha,fade = false) {
      const half = width/2;
      const depth = Math.min(half,2.4);
      const section = [[r-half,z-depth,alpha],[r,z+depth,alpha],[r+half,z-depth,alpha]];
      sweep(a,span,role,[...section,section[0]],false,fade);
      for (const sign of [-1,1]) {
        const [p,q,t] = section.map(([radius,h]) => polar(radius,a+sign*span/2,h));
        const end = fade ? alpha*.12 : alpha;
        if (sign < 0) triangle(p,t,q,role,end);
        else triangle(p,q,t,role,end);
      }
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
      // The fine signal traces only need a triangular cross-section.
      const section = layer === "network"
        ? [u,u.clone().multiplyScalar(-.5).addScaledVector(v,.866),u.clone().multiplyScalar(-.5).addScaledVector(v,-.866)]
        : [u,v,u.clone().negate(),v.clone().negate()];
      for (const center of [p,q]) {
        for (const d of section) {
          vertex(center.clone().add(d),role,alpha);
        }
      }
      const n = section.length;
      for (let i=0;i<n;i++) {
        const j=(i+1)%n;
        quad(base+i,base+j,base+j+n,base+i+n);
      }
    }
    function dot(center,r,role,alpha = 1,fade = false,count = fade ? 12 : 5) {
      // Solid polygons need no center vertex. Reserve a fan for fading halos.
      const first = positions.length / 3;
      if (fade) vertex(center,role,alpha);
      for (let j=0;j<count;j++) {
        vertex(polar(r,j*turn/count,0).add(center),role,fade ? 0 : alpha);
        if (fade) indices.push(first,first+1+j,first+1+(j+1)%count);
        else if (j >= 2) indices.push(first,first+j-1,first+j);
      }
    }
    function strip(rows) {
      const start = positions.length/3;
      let previous;
      for (const row of rows) {
        const current = row.map(args => vertex(...args));
        if (previous) {
          for (let i = 1; i < row.length; i++) {
            quad(previous[i-1], current[i-1], current[i], previous[i]);
          }
        }
        previous = current;
      }
      return start;
    }
    function triangle(a, b, c, role, alpha) {
      indices.push(vertex(a, role, alpha), vertex(b, role, alpha), vertex(c, role, alpha));
    }
    // Bake a local rotation into just this part, keeping a single draw call.
    function rotated(pivot,rotation,draw) {
      const start = positions.length;
      draw();
      const p = new Vector3();
      for (let i=start;i<positions.length;i+=3) {
        p.fromArray(positions,i).sub(pivot).applyQuaternion(rotation).add(pivot).toArray(positions,i);
      }
    }
    return { vertexCount:() => positions.length/3, sweep,arc,solidArc,ring,beam,dot,strip,triangle,curveSteps,rotated };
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
    let frontMaterial, wallMaterial, capMaterial, circuitMaterial;
    const innerScale = settings.innerScale ?? defaults.innerScale;
    for (const { layer, seconds, tilt, roll, options, positions, rgba, indices, uv } of batches.values()) {
      if (!settings.layers[layer].opacity || !indices.length) continue;
      // Rotate the local XY plane into the orbit, then spin about its own normal.
      const basis = new Quaternion().setFromAxisAngle(zAxis,roll)
        .multiply(new Quaternion().setFromAxisAngle(xAxis,tilt));
      const geometry = new BufferGeometry();
      geometry.setAttribute("position",new Float32BufferAttribute(positions,3));
      geometry.setAttribute("color",new Float32BufferAttribute(rgba,4));
      geometry.setIndex(indices);
      if (options.frontOnly && !frontMaterial) {
        frontMaterial = material.clone();
        frontMaterial.side = FrontSide;
      }
      let surface = options.frontOnly ? frontMaterial : material;
      if (uv) {
        geometry.setAttribute("uv",new Float32BufferAttribute(uv,2));
        if (!circuitMaterial) {
          circuitMaterial = material.clone();
          circuitMaterial.alphaMap = circuitMask();
          model.userData.circuit = circuitMaterial.alphaMap;
        }
        surface = circuitMaterial;
      }
      if (layer === "innerRings" && options.depth) {
        // Translucent side walls filter the light behind them rather than
        // adding the radiance of every overlapping surface at grazing angles.
        if (options.mirror) {
          capMaterial ??= surface.clone();
          surface = capMaterial;
        } else {
          wallMaterial ??= surface.clone();
          wallMaterial.blending = NormalBlending;
          surface = wallMaterial;
        }
      }
      const mesh = new Mesh(geometry, surface);
      if (layer === "background") mesh.renderOrder = -2;
      if (layer === "grid") mesh.renderOrder = -1;
      if (options.animate) {
        const opacity = settings.layers[layer].opacity;
        mesh.userData.animate = seconds => options.animate(geometry.attributes,seconds,opacity);
        mesh.userData.animate(0);
      }
      if (options.instruments) mesh.userData.instruments = options.instruments;
      mesh.name = layer + "_" + (options.part ?? model.children.length);
      if (options.sway) mesh.userData.sway = options.sway;
      if (options.dragSpin) mesh.userData.dragSpin = options.dragSpin;
      if (options.billboard) mesh.userData.billboard = true;
      if (layer === "core") {
        mesh.userData.baseScale = .9 * innerScale;
        mesh.scale.setScalar(mesh.userData.baseScale);
      }
      mesh.userData.layer = layer;
      mesh.userData.seconds = seconds;
      mesh.quaternion.copy(basis);
      mesh.userData.basis = basis.toArray();
      if (layer === "innerRings") mesh.scale.setScalar(innerScale);
      if (options.depth) {
        mesh.scale.z *= options.depth;
        if (options.mirror) mesh.userData.pulse = settings.rings?.pulse ?? 0;
        mesh.renderOrder = options.mirror ? 1 : options.part === "edge" ? 3 : 2;
      }
      model.add(mesh);
      if (options.mirror) {
        const back = mesh.clone();
        back.name += "_back";
        back.scale.z *= -1;
        model.add(back);
      }
    }
    return model;
  }
  return { batch,finish };
}

// Keep readouts legible through either side of the rotating glass.
const along = new Vector3(), across = new Vector3(), origin = new Vector3();
function orientReadouts(mesh,rotation) {
  const {position,uv} = mesh.geometry.attributes;
  for (const {start,end,v} of mesh.userData.instruments) {
    origin.fromBufferAttribute(position,start);
    along.fromBufferAttribute(position,end).sub(origin).applyQuaternion(mesh.quaternion).applyQuaternion(rotation);
    across.fromBufferAttribute(position,start+2).sub(origin).applyQuaternion(mesh.quaternion).applyQuaternion(rotation);
    const reverse = along.x<0;
    const invert = (along.x*across.y-along.y*across.x<0)!==reverse;
    if ((uv.getX(start)===1)===reverse && (uv.getY(start)>v)===invert) continue;
    for (let i=start;i<=end;i+=3) {
      const u = (i-start)/(end-start);
      for (let j=0;j<3;j++) uv.setXY(i+j,reverse ? 1-u : u,v+(j-1)*(invert ? -tileHalfSpan : tileHalfSpan));
    }
    uv.needsUpdate = true;
  }
}

export function pose(model, seconds, dragAngle = 0) {
  if (model.userData.circuit) updateCircuit(model.userData.circuit,seconds);
  // Glows and the soft backdrop face the camera.
  const facing = 1 - 2 * (model.quaternion.x**2 + model.quaternion.y**2);
  const capLight = .14 + .86 * facing**2;
  inverseView.copy(model.quaternion).invert();
  for (const mesh of model.children) {
    const { basis, seconds: duration, dragSpin, pulse, billboard, baseScale } = mesh.userData;
    mesh.userData.animate?.(seconds);
    if (pulse !== undefined) mesh.material.opacity = capLight * (1 - pulse * Math.sin(seconds * 1.2)**2);
    if (billboard) {
      mesh.quaternion.copy(inverseView);
      if (baseScale) mesh.scale.setScalar(baseScale * (1 + .013 * Math.sin(seconds * 2.4)));
      continue;
    }
    mesh.quaternion.fromArray(basis);
    const angle = (duration ? -turn * seconds / duration : 0) + dragAngle * (dragSpin ?? 0);
    if (angle) mesh.quaternion.multiply(spin.setFromAxisAngle(zAxis,angle));
    if (mesh.userData.instruments) orientReadouts(mesh,model.quaternion);
    if (mesh.userData.sway) {
      const tilt = Math.PI / 120 * Math.sin(seconds * mesh.userData.sway);
      mesh.quaternion.premultiply(spin.setFromAxisAngle(xAxis,tilt));
    }
  }
}

export function disposeModel(model) {
  model.userData.circuit?.dispose();
  for (const geometry of new Set(model.children.map(mesh => mesh.geometry))) geometry.dispose();
  for (const material of new Set(model.children.map(mesh => mesh.material))) material.dispose();
}
