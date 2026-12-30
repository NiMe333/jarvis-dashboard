// SVG units are 1/500 of the original HUD radius. Angles start at 3 o'clock
// and increase counterclockwise, in radians, just like the original geometry.
export const turn = 2 * Math.PI;
export const round = value => Math.round(value * 100) / 100;
export const point = (r, a) => [round(r * Math.cos(a)), round(-r * Math.sin(a))];
export const repeat = (count, draw) =>
  Array.from({ length: count }, (_, i) => draw(i * turn / count, i)).join("\n");

export function path(d, stroke, width = 1, opacity = 1, dash = "") {
  const pattern = dash ? ` stroke-dasharray="${dash}"` : "";
  return `<path d="${d}" stroke="${stroke}" stroke-width="${round(width)}" opacity="${opacity}"${pattern}/>`;
}

export function arc(r, angle, span, width, stroke, ...paint) {
  const start = point(r, angle + span / 2);
  const end = point(r, angle - span / 2);
  return path(`M${start} A${r} ${r} 0 ${span > Math.PI ? 1 : 0} 1 ${end}`, stroke, width, ...paint);
}

export function ring(r, stroke, width, opacity = 1, count = 0, duty = 0.4) {
  const step = turn * r / count;
  const dash = count ? ` stroke-dasharray="${round(step * duty)} ${round(step * (1 - duty))}"` : "";
  return `<circle r="${r}" stroke="${stroke}" stroke-width="${width}" opacity="${opacity}"${dash}/>`;
}

export function dot([x, y], r, fill, opacity = 1) {
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" opacity="${opacity}"/>`;
}

// Signed seconds per turn. Negative durations run counterclockwise.
export function group(name, content, seconds = 0) {
  const motion = seconds
    ? ` class="jv-spin" style="--period:${Math.abs(seconds)}s;animation-direction:${seconds < 0 ? "reverse" : "normal"}"`
    : "";
  return `<g data-part="${name}"${motion}>\n${content}\n</g>`;
}

export function gradient(id, stops, radius) {
  const colors = stops.map(([offset, color, opacity]) =>
    `<stop offset="${offset}" stop-color="${color}" stop-opacity="${opacity}"/>`);
  const units = radius ? ` gradientUnits="userSpaceOnUse" cx="0" cy="0" r="${radius}"` : "";
  return `<radialGradient id="${id}"${units}>${colors.join("")}</radialGradient>`;
}
