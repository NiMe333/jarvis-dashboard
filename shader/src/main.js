import "./style.css";
import { levels, selectLevels } from "./model/reactor.js";
import { mountReactor } from "./model/view.js";
import { theme, renderCore, layerColors } from "./vector/index.js";

const element = id => document.getElementById(id);
const label = key => key[0].toUpperCase() + key.slice(1).replace(/[A-Z]/g, c => " " + c.toLowerCase());
const scope = element("scope");
const preview = element("preview");
const level = element("level");
const selection = element("selection");
const mode = element("mode");
levels.forEach(({title}, i) => level.add(new Option(
  String(i+1).padStart(2, "0") + " / " + title, i
)));
level.value = "1";
selection.value = "through";
const selected = () => selectLevels(selection.value, Number(level.value));
let settings = structuredClone(theme);

let view;
function render() {
  if (view && mode.value === "3D") {
    view.update(settings, selected());
    return;
  }
  if (mode.value === "3D") {
    view = mountReactor(preview, settings, true, selected());
    if (view) return;
    mode.value = "SVG";
    element("hint").textContent = "WebGL 2 unavailable. Showing the full SVG.";
  }
  view?.dispose();
  view = null;
  preview.innerHTML = renderCore(settings);
}

function showPalette() {
  const layer = settings.layers[scope.value];
  element("inherit").hidden = !layer;
  const colors = { ...settings.palette, ...layer?.colors };
  const swatches = [];
  const roles = layer ? (view?.colors(scope.value) ?? layerColors(scope.value)) : Object.keys(colors);
  for (const name of roles) {
    const value = colors[name];
    const swatch = document.createElement("label");
    swatch.textContent = label(name);
    const input = document.createElement("input");
    input.type = "color";
    input.value = value;
    input.oninput = () => {
      const target = layer ? (layer.colors ??= {}) : settings.palette;
      target[name] = input.value;
      render();
    };
    swatch.append(input);
    swatches.push(swatch);
  }
  element("palette").replaceChildren(...swatches);
}

function slider(parent, name, target, key, max = 1, min = 0, step = .01) {
  const row = document.createElement("label");
  row.textContent = label(name);
  const input = document.createElement("input");
  const output = document.createElement("output");
  Object.assign(input, { type: "range", min, max, step, value: target[key] });
  output.value = Number(input.value).toFixed(step === 1 ? 0 : 2);
  input.oninput = () => {
    target[key] = input.valueAsNumber;
    output.value = target[key].toFixed(step === 1 ? 0 : 2);
    if (view && key === "speed") {
      view.sync();
    } else if (!view && parent === "layers") {
      element("jarvis-layer-" + name).setAttribute("opacity", input.value);
    } else {
      render();
    }
  };
  row.append(input, output);
  element(parent).append(row);
}

function load() {
  render();
  const active = view ? selected().flatMap(item => item.layers) : Object.keys(settings.layers);
  element("inspection").hidden = !view;
  element("front").disabled = !view;
  element("resolution").value = settings.resolution;
  element("png").hidden = !view;
  element("glb").hidden = !view;
  element("level").disabled = selection.value === "all";
  if (view) element("hint").textContent = active.includes("innerRings")
    ? "Drag to rotate the outer layers. Shift + drag turns only the arcs."
    : active.length === 1 && active[0] === "core" ? "The core stays facing you." : "Drag the model to rotate it.";
  element("ring-controls").hidden = !view || !active.includes("innerRings");
  element("rings").replaceChildren();
  slider("rings", "core + rings", settings, "innerScale", 1.1, .5);
  slider("rings", "depth", settings.rings, "depth", 1.5, .5);
  slider("rings", "coil light", settings.rings, "copper", 2);
  slider("rings", "glass light", settings.rings, "glass", 2);
  slider("rings", "rim light", settings.rings, "rim", 2);
  slider("rings", "spin (rad/s)", settings.rings, "rotation", .5);
  slider("rings", "light pulse", settings.rings, "pulse", .5);
  element("core-controls").hidden = !view || !active.includes("core");
  const previous = scope.value;
  scope.replaceChildren(new Option("Global palette", ""));
  for (const name of active) scope.add(new Option(label(name), name));
  scope.value = view && selection.value !== "all"
    ? levels[Number(level.value)].layers[0]
    : active.includes(previous) ? previous : "";
  showPalette();
  element("core").replaceChildren();
  slider("core", "density", settings.core, "density", 5, 2, 1);
  slider("core", "irregularity", settings.core, "irregularity");
  slider("core", "relief", settings.core, "relief");
  slider("core", "inner star", settings.core, "weave", 1.5);
  slider("core", "energy", settings.core, "energy", 2);
  slider("core", "wire width", settings.core, "wire", 2);
  slider("core", "node size", settings.core, "nodes", 2);
  slider("core", "orb radius", settings.core, "orbSize", 15, 4, .5);
  slider("core", "halo", settings.core, "halo", 2);
  slider("core", "inner glow", settings.core, "innerGlow", 2);
  slider("core", "outer glow", settings.core, "outerGlow", 2);
  slider("core", "spin (rad/s)", settings.core, "rotation", 1);
  element("effects").replaceChildren();
  element("layers").replaceChildren();
  slider("effects", "speed", settings, "speed", 3);
  slider("effects", "glow", settings, "glow");
  for (const name of active) {
    slider("layers", name, settings.layers[name], "opacity");
  }
}

function download(name, content, type) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement("a");
  link.download = name;
  link.href = url;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

level.onchange = selection.onchange = load;
mode.onchange = () => {
  element("hint").textContent = mode.value === "3D"
    ? "Drag the model to rotate it." : "Vector preview";
  load();
};
element("front").onclick = () => view?.front();
element("resolution").onchange = e => {
  settings.resolution = Number(e.target.value);
  render();
};
element("png").onclick = async () => {
  const blob = await view.snapshot();
  if (blob) download("jarvis-reactor.png",blob,"image/png");
};
element("glb").onclick = async () => {
  const { exportReactor } = await import("./model/export.js");
  const parts = selected();
  const name = parts.length === 1 ? parts[0].layers[0] : "reactor";
  download("jarvis-" + name + ".glb", await exportReactor(settings, parts), "model/gltf-binary");
};
if (import.meta.hot) import.meta.hot.dispose(() => view?.dispose());
scope.onchange = showPalette;
element("inherit").onclick = () => {
  delete settings.layers[scope.value].colors;
  showPalette();
  render();
};
element("reset").onclick = () => {
  settings = structuredClone(theme);
  scope.value = "";
  load();
};
element("theme").onclick = () => download("theme.json", JSON.stringify(settings, null, 2), "application/json");
element("svg").onclick = () => download("jarvis-core.svg", renderCore(settings), "image/svg+xml");
load();
