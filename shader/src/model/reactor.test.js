import test from "node:test";
import assert from "node:assert/strict";
import { Box3, Quaternion, Vector3 } from "three";
import { renderSize } from "./view.js";
import { coreGrid } from "./levels/core-grid.js";
import { theme } from "../vector/index.js";
import { createReactor, levels, selectLevels } from "./reactor.js";
import { disposeModel, pose } from "./mesh.js";

test("reactor uses bounded, indexed geometry with real depth", () => {
  const model = createReactor(theme);
  const bounds = new Box3().setFromObject(model);
  const size = bounds.getSize(new Vector3());
  assert.ok(size.z > 500);
  // Raised facets move the shell's bounds independently of its pivot.
  const shell = model.getObjectByName("core_shell");
  const plasma = model.getObjectByName("core_plasma");
  for (const t of [0, 7, 18]) {
    pose(model,t);
    const center = new Box3().setFromObject(plasma,true).getCenter(new Vector3());
    assert.ok(center.length() < .01);
    assert.ok(center.distanceTo(shell.getWorldPosition(new Vector3())) < .01);
  }
  assert.ok(model.children.length < 50);
  let triangles = 0;
  for (const {geometry} of model.children) {
    const {position,color} = geometry.attributes;
    assert.equal(geometry.type, "BufferGeometry");
    assert.equal(position.count,color.count);
    const vertex = new Vector3();
    for (let i=0;i<position.count;i++) {
      const radius = vertex.fromBufferAttribute(position,i).length();
      assert.ok(radius < 500);
    }
    assert.ok(position.array.every(Number.isFinite));
    assert.ok(color.array.every(v => v>=0 && v<=1));
    assert.ok(geometry.index.array.every(i => i<position.count));
    triangles += geometry.index.count / 3;
  }
  assert.ok(triangles < 40000);
  disposeModel(model);
});

test("core keeps its smaller scale throughout the glow pulse", () => {
  const model = createReactor(theme,selectLevels("solo",0));
  for (const t of [0,1,2]) {
    pose(model,t);
    for (const part of model.children) {
      const expected = .9 * theme.innerScale * (part.userData.billboard ? 1 + .013 * Math.sin(t*2.4) : 1);
      assert.deepEqual(part.scale.toArray(),[expected,expected,expected]);
    }
  }
  disposeModel(model);
});

test("rotation uses the original periods and leaves fixed layers stationary", () => {
  const model = createReactor(theme);
  pose(model,2);
  const core = model.children.find(mesh => mesh.name.startsWith("core_"));
  const basis = new Quaternion().fromArray(core.userData.basis);
  const local = basis.invert().multiply(core.quaternion);
  const expected = new Quaternion().setFromAxisAngle(new Vector3(0,0,1), -2 * theme.core.rotation);
  assert.ok(local.angleTo(expected) < 1e-6);
  for (const mesh of model.children) {
    if (!mesh.userData.seconds && !mesh.userData.billboard && !mesh.userData.sway) assert.deepEqual(mesh.quaternion.toArray(),mesh.userData.basis);
  }
  disposeModel(model);
});

test("opacity can remove an entire layer from the render", () => {
  const settings = structuredClone(theme);
  settings.layers.panels.opacity = 0;
  const model = createReactor(settings);
  assert.ok(!model.children.some(mesh => mesh.name.startsWith("panels_")));
  disposeModel(model);
});

test("every level can render in isolation or together with its predecessors", () => {
  const settings = structuredClone(theme);
  for (const layer of Object.values(settings.layers)) layer.opacity = 1;
  const all = createReactor(settings);
  assert.deepEqual(new Set(levels.flatMap(level => level.layers)), new Set(Object.keys(settings.layers)));
  for (const [index, level] of levels.entries()) {
    for (const mode of ["solo", "through"]) {
      const selection = selectLevels(mode, index);
      const model = createReactor(settings, selection);
      const expected = mode === "solo" ? level.layers : levels.slice(0,index+1).flatMap(l => l.layers);
      assert.deepEqual(new Set(model.children.map(mesh => mesh.userData.layer)), new Set(expected));
      const reference = all.children.filter(mesh => expected.includes(mesh.userData.layer));
      assert.equal(model.children.length, reference.length);
      model.children.forEach((mesh, i) => {
        assert.deepEqual(mesh.geometry.attributes.position.array, reference[i].geometry.attributes.position.array);
      });
      disposeModel(model);
    }
  }
  disposeModel(all);
});

test("the first level is centered, spans both sides of the origin and can stop spinning", () => {
  const settings = structuredClone(theme);
  settings.core.rotation = 0;
  const model = createReactor(settings, selectLevels("solo", 0));
  assert.deepEqual(model.children.map(mesh => mesh.name), ["core_shell", "core_hub", "core_innerGlow", "core_outerGlow", "core_plasma"]);
  const shell = model.getObjectByName("core_shell");
  const bounds = new Box3().setFromObject(shell, true);
  assert.ok(bounds.min.z <= -43.2 * theme.innerScale && bounds.max.z >= 43.2 * theme.innerScale);
  assert.ok(bounds.max.x < levels[0].extent);
  const initial = shell.quaternion.clone();
  pose(model, 10);
  assert.ok(shell.quaternion.equals(initial));
  disposeModel(model);
});

test("all triangle edges are shared by two outward-facing faces at every density", () => {
  for (const frequency of [2,3,4,5]) for (const irregularity of [0,.95,1]) {
    const { vertices, faces, edges } = coreGrid(frequency, irregularity);
    assert.equal(faces.length, 20 * frequency ** 2);
    assert.equal(vertices.length - edges.length + faces.length, 2);
    const counts = new Map();
    for (const face of faces) {
      const [a,b,c] = face.map(i => vertices[i]);
      assert.ok(b.clone().sub(a).cross(c.clone().sub(a)).dot(a) > 0);
      for (let j = 0; j < 3; j++) {
        const pair = [face[j], face[(j + 1) % 3]].sort((x,y) => x-y).join(":");
        counts.set(pair, (counts.get(pair) ?? 0) + 1);
      }
    }
    assert.equal(counts.size, edges.length);
    assert.ok([...counts.values()].every(count => count === 2));
    assert.ok(vertices.every(p => Math.abs(p.length()-1) < 1e-6));
  }
});

test("every triangle has a centered peak at the same radius", () => {
  for (const density of [2,3,4,5]) {
    const { vertices, faces, tips } = coreGrid(density,.95,.8);
    assert.equal(tips.length,faces.length);
    for (const [i,face] of faces.entries()) {
      const center = new Vector3();
      for (const index of face) center.add(vertices[index]);
      assert.ok(center.setLength(1.12).distanceTo(tips[i]) < 1e-6);
    }
  }
});

test("relief keeps outward winding and leaves the wire lattice unchanged", () => {
  for (const density of [2,3,4,5]) {
    const { vertices, faces, tips } = coreGrid(density,1,1);
    const flat = coreGrid(density,1,0);
    assert.equal(flat.tips.length,0);
    assert.deepEqual(vertices,flat.vertices);
    for (const [i,face] of faces.entries()) {
      for (let j=0; j<3; j++) {
        const a = vertices[face[j]], b = vertices[face[(j+1)%3]];
        assert.ok(b.clone().sub(a).cross(tips[i].clone().sub(a)).dot(a) > 0);
      }
    }
  }
});

test("optional shell spin completes a full revolution around its tilted axis", () => {
  const settings = structuredClone(theme);
  settings.core.rotation = .28;
  const model = createReactor(settings, selectLevels("solo",0));
  const shell = model.getObjectByName("core_shell");
  const initial = shell.quaternion.clone();
  const period = 2 * Math.PI / settings.core.rotation;
  pose(model, period / 2);
  assert.ok(Math.abs(initial.angleTo(shell.quaternion) - Math.PI) < 1e-6);
  pose(model, period);
  assert.ok(initial.angleTo(shell.quaternion) < 1e-6);
  disposeModel(model);
});

test("energy can be disabled independently from the shell", () => {
  const settings = structuredClone(theme);
  settings.core.energy = 0;
  const model = createReactor(settings, selectLevels("solo",0));
  assert.ok(model.getObjectByName("core_shell"));
  assert.equal(model.getObjectByName("core_plasma"), undefined);
  disposeModel(model);
});

test("the inner star rotates with the shell without cross links", () => {
  const settings = structuredClone(theme);
  const selection = selectLevels("solo",0);
  const reactor = createReactor(settings,selection);
  assert.equal(reactor.getObjectByName("core_links"),undefined);
  const [shell,hub] = ["shell","hub"].map(name =>
    reactor.getObjectByName("core_" + name));
  for (const t of [0, 3, 11, 25]) {
    pose(reactor,t);
    assert.ok(shell.quaternion.angleTo(hub.quaternion) < 1e-6);
  }
  // Each beam end is a square section. Average opposite corners to
  // locate the twelve star tips.
  function endpoint(mesh,i) {
    const {position} = mesh.geometry.attributes;
    return new Vector3().fromBufferAttribute(position,i)
      .lerp(new Vector3().fromBufferAttribute(position,i+2),.5);
  }
  const inner = Array.from({length:hub.geometry.attributes.position.count/4},(_,i) => endpoint(hub,4*i));
  const tips = inner.filter(p => p.length() > settings.core.orbSize + 10);
  const uniqueTips = new Set(tips.map(p => p.toArray().map(x => x.toFixed(3)).join(",")));
  assert.equal(uniqueTips.size,12);
  // Five spokes and five thin edges to adjacent tips meet at each point.
  assert.equal(tips.length,12*10);
  assert.equal(inner.length,2*(60+30+30));
  settings.core.weave = 0;
  const simple = createReactor(settings,selection);
  assert.ok(!simple.getObjectByName("core_links") && !simple.getObjectByName("core_hub"));
  assert.deepEqual(simple.getObjectByName("core_shell").geometry.attributes.position.array,
    reactor.getObjectByName("core_shell").geometry.attributes.position.array);
  disposeModel(simple);
  disposeModel(reactor);
});

test("the centered energy sphere follows the radius control without changing the shell", () => {
  for (const orbSize of [4,10,15]) {
    const settings = structuredClone(theme);
    settings.core.orbSize = orbSize;
    const model = createReactor(settings, selectLevels("solo",0));
    const {position} = model.getObjectByName("core_plasma").geometry.attributes;
    const p = new Vector3();
    for (let i=0; i<position.count; i++) {
      assert.ok(Math.abs(p.fromBufferAttribute(position,i).length()-orbSize) < 1e-5);
    }
    assert.ok(model.getObjectByName("core_shell"));
    disposeModel(model);
  }
});

test("inner and outer glow can be adjusted independently without changing the shell", () => {
  const selection = selectLevels("solo",0);
  const reference = createReactor(theme, selection);
  for (const key of ["innerGlow","outerGlow"]) {
    const settings = structuredClone(theme);
    settings.core[key] = 0;
    const model = createReactor(settings,selection);
    assert.equal(model.getObjectByName("core_" + key),undefined);
    assert.equal(model.children.length,reference.children.length-1);
    for (const part of model.children) {
      const expected = reference.getObjectByName(part.name).geometry.attributes;
      for (const attr of ["color","position"]) {
        assert.deepEqual(part.geometry.attributes[attr].array,expected[attr].array);
      }
    }
    disposeModel(model);
  }
  disposeModel(reference);
});

test("plasma fades to transparent at the silhouette even without a halo", () => {
  const settings = structuredClone(theme);
  settings.core.halo = 0;
  const model = createReactor(settings, selectLevels("solo",0));
  const plasma = model.getObjectByName("core_plasma");
  const { position, color } = plasma.geometry.attributes;
  const samples = [];
  for (let i=0; i<position.count; i++) {
    if (Math.abs(position.getZ(i)) < 1e-5) assert.equal(color.getW(i),0);
    samples.push(color.getW(i));
  }
  assert.ok(Math.max(...samples) > 0);
  assert.ok(Math.min(...samples) === 0);
  model.rotation.set(.4,Math.PI/2,0);
  pose(model,3);
  assert.ok(model.quaternion.clone().multiply(plasma.quaternion).angleTo(new Quaternion()) < 1e-6);
  disposeModel(model);
});

test("inner rings surround the core with mirrored faces and windings", () => {
  const selection = selectLevels("solo",1);
  const model = createReactor(theme,selection);
  const [collar,rotor,rim] = ["collar","rotor","rim"].map(part =>
    model.getObjectByName("innerRings_" + part));
  assert.equal(collar.userData.seconds,0);
  assert.ok(rotor.userData.seconds * rim.userData.seconds < 0);
  const rotorBounds = group => new Box3().setFromObject(group.getObjectByName("innerRings_rotor"),true)
    .expandByObject(group.getObjectByName("innerRings_rotor_back"),true);
  const bounds = rotorBounds(model);
  assert.ok(Math.abs(bounds.max.z - 28 * theme.innerScale * theme.rings.depth) < 1e-6);
  assert.equal(bounds.min.z,-bounds.max.z);
  for (const front of [collar,rotor,rim]) {
    const back = model.getObjectByName(front.name + "_back");
    assert.equal(back.geometry,front.geometry);
    assert.equal(back.scale.z,-front.scale.z);
    assert.equal(back.userData.seconds,front.userData.seconds);
  }
  for (const part of model.children) {
    const {position} = part.geometry.attributes;
    for (let i=0;i<position.count;i++) {
      const r = Math.hypot(position.getX(i),position.getY(i));
      assert.ok(r > 45 && r * part.scale.x < levels[1].extent);
    }
  }
  disposeModel(model);
  const settings = structuredClone(theme);
  settings.innerScale = 1;
  settings.rings.rotation = 0;
  settings.rings.depth = 1.5;
  const stationary = createReactor(settings,selection);
  pose(stationary,10);
  const expanded = rotorBounds(stationary);
  assert.equal(expanded.min.z,-42);
  assert.equal(expanded.max.z,42);
  assert.ok(stationary.children.every(part => part.quaternion.equals(new Quaternion().fromArray(part.userData.basis))));
  disposeModel(stationary);
});

test("inner scale and light pulse leave the outer levels unchanged", () => {
  const model = createReactor(theme,selectLevels("through",2));
  const core = model.getObjectByName("core_shell");
  const cap = model.getObjectByName("innerRings_rotor");
  const outer = model.children.find(part => part.userData.layer === "outerRings");
  assert.equal(cap.scale.x,theme.innerScale);
  assert.equal(core.scale.x,.9 * theme.innerScale);
  assert.equal(outer.scale.x,1);
  for (const angle of [0,Math.PI/2,Math.PI]) {
    model.rotation.y = angle;
    pose(model,1);
    assert.equal(core.material.opacity,1);
    assert.equal(outer.material.opacity,1);
    const pulse = 1 - theme.rings.pulse * Math.sin(1.2)**2;
    assert.equal(cap.material.opacity,angle === Math.PI/2 ? .14 * pulse : pulse);
  }
  disposeModel(model);
});

test("inclined tracks keep spinning with a persistent drag offset", () => {
  const model = createReactor(theme,selectLevels("solo",1));
  const track = model.getObjectByName("innerRings_track");
  const guide = model.getObjectByName("innerRings_guide");
  const accent = model.getObjectByName("innerRings_accent");
  assert.ok(track.userData.dragSpin * guide.userData.dragSpin < 0);
  const axis = part => new Vector3(0,0,1).applyQuaternion(part.quaternion);
  assert.ok(axis(track).angleTo(axis(guide)) > .5);
  const marks = model.getObjectByName("innerRings_marks");
  pose(model,1);
  assert.ok(Math.abs(marks.quaternion.angleTo(model.getObjectByName("innerRings_collar").quaternion) - theme.rings.rotation / 8) < 1e-6);
  for (const part of [track,guide,accent]) {
    const normal = axis(part);
    assert.ok(Math.abs(normal.z) < .99);
    // Each arc must have a visible cross-section even in its own edge-on view.
    part.geometry.computeBoundingBox();
    const box = part.geometry.boundingBox;
    assert.ok(box.min.z < -1 && box.max.z > 1, part.name);
    pose(model,8);
    const initial = part.quaternion.clone();
    pose(model,8,.8);
    const dragged = part.quaternion.clone();
    assert.ok(dragged.angleTo(initial) > .3);
    pose(model,20,.8);
    assert.ok(part.quaternion.angleTo(dragged) > .3);
    const later = part.quaternion.clone();
    pose(model,20);
    assert.ok(Math.abs(later.angleTo(part.quaternion) - Math.abs(.8 * part.userData.dragSpin)) < 1e-6);
    assert.ok(normal.distanceTo(axis(part)) < 1e-6);
    const {position} = part.geometry.attributes;
    for (let i=0;i<position.count;i++) {
      const r = new Vector3().fromBufferAttribute(position,i).length();
      assert.ok(r > 128 && r < 210);
    }
  }
  disposeModel(model);
});

test("the entire animated assembly follows a full turn around either axis", () => {
  const model = createReactor(theme);
  pose(model,2);
  const parts = model.children.filter(mesh => !mesh.userData.billboard);
  const initial = parts.map(mesh => mesh.getWorldQuaternion(new Quaternion()));
  for (const axis of ["x","y"]) {
    for (let step=0; step<=8; step++) {
      model.rotation.set(0,0,0);
      model.rotation[axis] = step * Math.PI / 4;
      pose(model,2);
      model.updateMatrixWorld();
      parts.forEach((mesh,i) => {
        const expected = model.quaternion.clone().multiply(initial[i]);
        const actual = mesh.getWorldQuaternion(new Quaternion());
        assert.ok(actual.angleTo(expected) < 1e-6, mesh.name);
      });
    }
  }
  disposeModel(model);
});

test("4K uses a square buffer independent of CSS size and respects GPU limits", () => {
  assert.equal(renderSize(theme.resolution,800,2,8192),3840);
  assert.equal(renderSize(3840,800,1,2048),2048);
  assert.equal(renderSize(0,800,2,8192),1600);
});

test("outer rings have luminous side faces above and below each orbit", () => {
  const model = createReactor(theme,selectLevels("solo",2));
  assert.equal(model.children.length,6);
  for (const {geometry} of model.children) {
    const {position,color} = geometry.attributes;
    const sides = new Set();
    for (let i=0;i<position.count;i++) {
      const z = position.getZ(i);
      if (Math.abs(z)>=5 && color.getW(i)>.08) sides.add(Math.sign(z));
    }
    assert.equal(sides.size,2);
  }
  disposeModel(model);
});

test("4K refines curved edges without adding draw calls", () => {
  const selection = selectLevels("through",1);
  const base = createReactor(theme,selection);
  const high = createReactor(theme,selection,3840/(2*levels[1].extent));
  assert.equal(high.children.length,base.children.length);
  for (const name of ["innerRings_collar","innerRings_track"]) {
    assert.ok(high.getObjectByName(name).geometry.index.count > base.getObjectByName(name).geometry.index.count);
  }
  disposeModel(high);
  disposeModel(base);
});

test("inner collar tilts at most 1.5 degrees and its ticks move slowly", () => {
  const model = createReactor(theme,selectLevels("solo",1));
  const get = name => model.getObjectByName("innerRings_" + name);
  const collar = get("collar");
  const marks = get("marks");
  assert.equal(marks.userData.seconds,-8*get("rotor").userData.seconds);
  pose(model,Math.PI/(2*collar.userData.sway));
  assert.ok(Math.abs(collar.quaternion.angleTo(new Quaternion()) - Math.PI/120) < 1e-6);
  const axis = part => new Vector3(0,0,1).applyQuaternion(part.quaternion);
  for (const part of [get("collar_back"),get("bore"),marks]) {
    assert.ok(axis(part).distanceTo(axis(collar)) < 1e-6);
  }
  disposeModel(model);
});

test("side fins extend past both rotor faces and turn with the assembly", () => {
  const model = createReactor(theme,selectLevels("solo",1));
  const fins = model.getObjectByName("innerRings_fins");
  const bounds = new Box3().setFromObject(fins,true);
  assert.ok(bounds.max.z > 80 * theme.innerScale);
  assert.equal(bounds.min.z,-bounds.max.z);
  pose(model,3);
  const local = fins.quaternion.clone();
  assert.ok(local.angleTo(new Quaternion()) > .1);
  model.rotation.y = Math.PI/2;
  pose(model,3);
  assert.ok(fins.getWorldQuaternion(new Quaternion()).angleTo(model.quaternion.clone().multiply(local)) < 1e-6);
  disposeModel(model);
});

test("outer glass shares one animated circuit mask and releases it on disposal", () => {
  const model = createReactor(theme,selectLevels("solo",2));
  const mask = model.userData.circuit;
  const panels = model.children.filter(m => m.material.alphaMap);
  assert.equal(panels.length,4);
  for (const {geometry,material} of panels) {
    assert.equal(material.alphaMap,mask);
    assert.equal(geometry.attributes.uv.count,geometry.attributes.position.count);
  }
  pose(model,0);
  const initial = mask.image.data.slice();
  pose(model,1);
  assert.ok(mask.image.data.some((value,i) => value!==initial[i]));
  pose(model,0);
  assert.deepEqual(mask.image.data,initial);
  let disposed = false;
  mask.addEventListener("dispose",() => { disposed = true; });
  disposeModel(model);
  assert.ok(disposed);
});

test("outer glass instruments animate independently and remain readable from behind", () => {
  const model = createReactor(theme,selectLevels("solo",2));
  const mask = model.userData.circuit;
  pose(model,0);
  const initial = mask.image.data.slice();
  pose(model,1);
  const stride = mask.image.width*80*4;
  assert.deepEqual(initial.subarray(stride,2*stride),mask.image.data.subarray(stride,2*stride));
  for (let i=2;i<6;i++) {
    const start = stride*i;
    assert.ok(initial.subarray(start,start+stride).some((n,j) => n!==mask.image.data[start+j]));
  }
  for (const yaw of [0,Math.PI]) {
    model.rotation.y = yaw;
    pose(model,1);
    let count = 0;
    for (const part of model.children) {
      const {uv,position} = part.geometry.attributes;
      for (const {start,end} of part.userData.instruments ?? []) {
        const projected = i => new Vector3().fromBufferAttribute(position,i)
          .applyQuaternion(part.quaternion).applyQuaternion(model.quaternion);
        const along = projected(end).sub(projected(start));
        const up = projected(start+2).sub(projected(start));
        const du = uv.getX(end)-uv.getX(start);
        const dv = uv.getY(start+2)-uv.getY(start);
        assert.ok(along.x*du>=0);
        assert.ok(along.cross(up).z*du*dv>=0);
        count++;
      }
    }
    assert.equal(count,8);
  }
  disposeModel(model);
});

test("energy trails and signal traces wrap the sphere even without their glow", () => {
  const model = createReactor({...theme,glow:0},selectLevels("solo",4));
  for (const {geometry} of model.children) {
    geometry.computeBoundingBox();
    assert.ok(geometry.boundingBox.getSize(new Vector3()).z > 2);
  }
  for (const time of [0,8,25,60]) {
    pose(model,time);
    const {min,max} = new Box3().setFromObject(model,true);
    for (const axis of ["x","y","z"]) {
      assert.ok(min[axis]<-375 && max[axis]>375);
    }
  }
  disposeModel(model);
});

test("particles, links and glow cover the sphere in each principal view", () => {
  const model = createReactor(theme,selectLevels("solo",5));
  for (const {geometry} of model.children) {
    const {position} = geometry.attributes;
    const octants = new Set();
    const area = new Vector3();
    const a = new Vector3(), b = new Vector3(), c = new Vector3();
    const indices = geometry.index.array;
    for (let i=0;i<indices.length;i+=3) {
      a.fromBufferAttribute(position,indices[i]);
      b.fromBufferAttribute(position,indices[i+1]);
      c.fromBufferAttribute(position,indices[i+2]);
      octants.add([a.x>=0,a.y>=0,a.z>=0].join());
      const normal = b.sub(a).cross(c.sub(a));
      area.x += Math.abs(normal.x);
      area.y += Math.abs(normal.y);
      area.z += Math.abs(normal.z);
    }
    assert.equal(octants.size,8);
    const projected = area.toArray();
    assert.ok(Math.min(...projected) > .5*Math.max(...projected));
  }
  disposeModel(model);
});

test("signals travel outwards and light the receiving node on arrival", () => {
  const model = createReactor(theme,selectLevels("solo",5));
  const attributes = layer => model.children.find(part => part.userData.layer===layer).geometry.attributes;
  const {color,position} = attributes("network");
  const flare = attributes("postEffects").color;
  const radius = i => new Vector3().fromBufferAttribute(position,i).length();
  const sample = progress => {
    pose(model,(progress+.15)*6.4/3.6);
    return [color.getW(0),color.getW(30),color.getW(60),flare.getW(0)];
  };
  const start = sample(0), mid = sample(.5), end = sample(1);
  assert.ok(radius(0)<50 && radius(30)>150 && radius(60)>300);
  assert.ok(start[0]>mid[0] && mid[1]>start[1] && end[2]>mid[2]);
  assert.ok(end[3]>mid[3] && end[3]>sample(1.3)[3]);
  assert.deepEqual(sample(.5),mid);
  disposeModel(model);
});

test("glass scans change the light without moving the etched geometry", () => {
  const model = createReactor(theme,selectLevels("solo",3));
  const {color,position} = model.children[0].geometry.attributes;
  const light = color.array.slice(), shape = position.array.slice();
  pose(model,1);
  assert.ok(light.some((value,i) => Math.abs(value-color.array[i])>.1));
  assert.deepEqual(position.array,shape);
  disposeModel(model);
});

test("one circular wave expands, fades and repeats even in side view", () => {
  const model = createReactor(theme,selectLevels("solo",6));
  const backdrop = model.children.find(part => part.userData.layer==="background");
  model.rotation.y = Math.PI/2;
  const {position,color} = backdrop.geometry.attributes;
  pose(model,0);
  const base = color.array.slice();
  function crest(time) {
    pose(model,time);
    let alpha = 0, radius = 0;
    for (let i=0;i<color.count;i++) {
      const gain = color.getW(i)-base[4*i+3];
      if (gain<=alpha) continue;
      alpha = gain;
      radius = new Vector3().fromBufferAttribute(position,i).length();
    }
    return {alpha,radius};
  }
  const early = crest(.5), late = crest(2.5);
  assert.ok(early.radius>0 && late.radius>early.radius);
  assert.ok(early.alpha>late.alpha && late.alpha>0);
  assert.equal(crest(4).alpha,0);
  assert.deepEqual(crest(6.9),early);
  assert.ok(backdrop.getWorldQuaternion(new Quaternion()).angleTo(new Quaternion())<1e-6);
  disposeModel(model);
});

test("grid stays spherical inside the outer trails in every principal view", () => {
  const model = createReactor(theme,selectLevels("solo",6));
  const grid = model.children.find(part => part.userData.layer==="grid");
  for (const t of [0,35,75]) {
    pose(model,t);
    const {min,max} = new Box3().setFromObject(grid,true);
    for (const axis of ["x","y","z"]) {
      assert.ok(min[axis]<-355 && min[axis]>-390 && max[axis]>355 && max[axis]<390);
    }
  }
  disposeModel(model);
});
