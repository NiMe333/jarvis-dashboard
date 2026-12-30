import test from "node:test";
import assert from "node:assert/strict";
import { Box3, Vector3 } from "three";
import { theme } from "../vector/index.js";
import { createReactor } from "./reactor.js";
import { disposeModel, pose } from "./mesh.js";

test("reactor uses bounded, indexed geometry with real depth", () => {
  const model = createReactor(theme);
  const bounds = new Box3().setFromObject(model);
  const size = bounds.getSize(new Vector3());
  assert.ok(size.z > 500);
  const core = model.children.find(mesh => mesh.name.startsWith("core_"));
  const center = new Box3().setFromObject(core).getCenter(new Vector3());
  assert.ok(Math.hypot(center.x,center.y) < 1);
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

test("rotation uses the original periods and leaves fixed layers stationary", () => {
  const model = createReactor(theme);
  pose(model,2);
  const core = model.children.find(mesh => mesh.name.startsWith("core_"));
  assert.ok(Math.abs(core.rotation.z + .36) < 1e-6);
  for (const mesh of model.children) {
    if (!mesh.userData.seconds) assert.deepEqual(mesh.quaternion.toArray(),mesh.userData.basis);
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
