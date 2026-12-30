import test from "node:test";
import assert from "node:assert/strict";
import { renderCore, theme, layerColors } from "./index.js";

test("each layer renders editable geometry with valid strokes", () => {
  const svg = renderCore();
  assert.doesNotMatch(svg, /NaN|undefined|Infinity|<image|<canvas/);
  for (const [, stroke] of svg.matchAll(/stroke="([^"]+)"/g)) {
    const gradient = /^url\(#([\w.-]+)\)$/.exec(stroke);
    if (gradient) assert.ok(svg.includes(`<radialGradient id="${gradient[1]}"`));
    else assert.match(stroke, /^#[0-9a-f]{6}$/i);
  }
  for (const key of Object.keys(theme.layers)) {
    assert.ok(svg.includes(`id="jarvis-layer-${key}"`));
    assert.ok(layerColors(key).length);
  }
});

test("layer colors apply only to their own geometry", () => {
  const settings = structuredClone(theme);
  settings.layers.core.colors = { amber: "#af42ee", gold: "#ffaaff" };
  settings.speed = 0;
  const svg = renderCore(settings);
  const [before, rest] = svg.split('id="jarvis-layer-core"');
  const [core, after] = rest.split('id="jarvis-layer-particles"');
  assert.match(core, /#af42ee/);
  assert.match(core, /#ffaaff/);
  assert.doesNotMatch(before + after, /#af42ee|#ffaaff/);
  assert.match(svg, /--jv-state:paused/);
});

test("every vector paint, clip and mask resolves to one definition", () => {
  const svg = renderCore();
  const ids = [...svg.matchAll(/ id="([^"]+)"/g)].map(match => match[1]);
  const unique = new Set(ids);
  assert.equal(unique.size, ids.length);
  for (const [, ref] of svg.matchAll(/url\(#([^)]+)\)/g)) {
    assert.ok(unique.has(ref), ref);
  }
});
