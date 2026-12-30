import theme from "./theme.json" with { type: "json" };
import { background, grid, network, postEffects } from "./scaffold.js";
import { outerRings, panels } from "./housing.js";
import { innerRings, core } from "./reactor.js";
import { energy, particles } from "./energy.js";

export { theme };
const layers = { background, grid, network, outerRings, panels, innerRings, energy, core, particles, postEffects };

// Discover the palette roles each drawing actually uses, including gradients.
export function layerColors(name) {
  const keys = Object.keys(theme.palette);
  const tokens = Object.fromEntries(keys.map(key => [key, `@${key}@`]));
  const markup = layers[name]({ ...tokens, glow: 1, id: name });
  return keys.filter(key => markup.includes(tokens[key]));
}

const motion = `
[id^="jarvis-layer-"]:not(#jarvis-layer-background),
#jarvis-layer-outerRings > [data-part], #jarvis-layer-panels > [data-part] { mix-blend-mode:screen }
@keyframes jv-spin { to { transform:rotate(360deg) } }
@keyframes jv-breathe { 50% { opacity:.9 } }
@keyframes jv-wave {
  0% { transform:scale(0); opacity:0 }
  19%, 79% { opacity:1 }
  100% { transform:scale(1); opacity:0 }
}
@keyframes jv-packet { to { transform:translateX(77px) } }
@keyframes jv-track { to { transform:rotate(-40deg) } }
@keyframes jv-dots { to { stroke-dashoffset:14 } }
.jv-spin { animation-name:jv-spin }
.jv-wave { animation-name:jv-wave; --period:5.27009s; opacity:0 }
.jv-packet { animation-name:jv-packet; --period:50s }
.jv-track { animation-name:jv-track; --period:76s }
.jv-dots { animation-name:jv-dots; --period:3s }
.jv-breathe { animation-name:jv-breathe; --period:4.9s }
.jv-spin,.jv-wave,.jv-breathe,.jv-packet,.jv-track,.jv-dots {
  transform-box:view-box;
  transform-origin:0 0;
  animation-duration:calc(var(--period) / var(--jv-speed));
  animation-iteration-count:infinite;
  animation-timing-function:linear;
  animation-play-state:var(--jv-state);
}
@media (prefers-reduced-motion:reduce) {
  .jv-spin,.jv-wave,.jv-breathe,.jv-packet,.jv-track,.jv-dots { animation:none !important }
}`;

export function renderCore(settings = theme) {
  const { palette, speed, glow } = settings;
  const parts = Object.entries(layers).map(([name, draw]) => {
    const { opacity, colors } = settings.layers[name];
    const paint = { ...palette, ...colors };
    if (Object.values(paint).some(value => !/^#[0-9a-f]{6}$/i.test(value))) {
      throw new Error(`Invalid color in ${name}. Use six-digit hex colors.`);
    }
    const content = draw({ ...paint, glow: Number(glow), id: "jarvis-" + name });
    return `<g id="jarvis-layer-${name}" opacity="${Number(opacity)}">\n${content}\n</g>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1000" viewBox="0 0 1000 1000" fill="none"
    style="--jv-speed:${Number(speed)||1};--jv-state:${speed ? "running" : "paused"}">
    <title>JARVIS reactor</title>
    <style>${motion}</style>
    <g transform="translate(500 500)">${parts.join("\n")}</g>
  </svg>`;
}
