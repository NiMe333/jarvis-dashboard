import "./style.css";
import { mountReactor } from "./model/view.js";
import { theme, renderCore, layerColors } from "./vector/index.js";

const element = id => document.getElementById(id);
const label = key => key[0].toUpperCase() + key.slice(1).replace(/[A-Z]/g, c => " " + c.toLowerCase());
const scope = element("scope");
const preview = element("preview");
let settings = structuredClone(theme);

let view;
function render() {
  if (view && element("mode").value === "3D") {
    view.update(settings);
    return;
  }
  if (element("mode").value === "3D") {
    view = mountReactor(preview, settings, true);
    if (view) return;
    element("mode").value = "SVG";
    element("hint").textContent = "WebGL 2 unavailable. Showing SVG.";
  }
  view?.dispose();
  view = null;
  preview.innerHTML = renderCore(settings);
}

for (const name of Object.keys(theme.layers)) {
  scope.add(new Option(label(name), name));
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

function slider(parent, name, target, key, max = 1) {
  const row = document.createElement("label");
  row.textContent = label(name);
  const input = document.createElement("input");
  const output = document.createElement("output");
  Object.assign(input, { type: "range", min: 0, max, step: .01, value: target[key] });
  output.value = Number(input.value).toFixed(2);
  input.oninput = () => {
    target[key] = input.valueAsNumber;
    output.value = target[key].toFixed(2);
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
  showPalette();
  element("effects").replaceChildren();
  element("layers").replaceChildren();
  slider("effects", "speed", settings, "speed", 3);
  slider("effects", "glow", settings, "glow");
  for (const [name, layer] of Object.entries(settings.layers)) {
    slider("layers", name, layer, "opacity");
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

element("mode").onchange = () => {
  element("hint").textContent = element("mode").value === "3D"
    ? "Drag the model to rotate it." : "Vector preview";
  render();
  showPalette();
};
element("front").onclick = () => view?.front();
element("glb").onclick = async () => {
  const { exportReactor } = await import("./model/export.js");
  download("jarvis-core.glb", await exportReactor(settings), "model/gltf-binary");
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
