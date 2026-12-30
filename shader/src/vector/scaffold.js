import { arc, dot, gradient, group, path, point, repeat, ring, turn } from "./shapes.js";

export function background({ base, blue, cyan }) {
  const lines = (count, vertical) => repeat(count, (_, i) => {
    const pos = 1000 * i / count - 500;
    return path(vertical ? `M${pos},-500v1000` : `M-500,${pos}h1000`, blue, 1, i % 4 ? .08 : .19);
  });
  const traces = repeat(4, (_, i) => `<g transform="rotate(${i * 90})">
    ${path("M-500,-321h93l51,-51h88M-500,-333h82l55,-55h38M-458,-242v-41l28,-28h54", cyan, 1, .32)}
    ${dot([-268,-372], 3, cyan, .6)}
    ${path("M-396,-405h92", blue, 6, .45, "2 6")}
  </g>`);
  return `<rect x="-500" y="-500" width="1000" height="1000" fill="${base}"/>` +
    group("blueprint", lines(72, true) + lines(40, false)) + group("circuits", traces);
}

export function grid({ blue, cyan, ice, id }) {
  // Reveal the wave only at grid intersections and along the grid lines.
  const spokes = count => repeat(count, a =>
    path(`M${point(105,a)}L${point(395,a)}`, "#ffffff", count === 12 ? 2 : 1.4));
  const gridLines = repeat(9, (_, i) => ring((i+3)*500/14, "#ffffff", 1.6)) +
    [100,200,300].map(r => ring(r,"#ffffff",3)).join("") + spokes(32) + spokes(12);
  return `<defs><mask id="${id}" maskUnits="userSpaceOnUse" x="-400" y="-400" width="800" height="800">
    ${gridLines}</mask></defs>
    <g mask="url(#${id})">
      ${dot([0,0],400,blue,.075)}
      <g class="jv-wave">
        ${ring(480,cyan,200,.16)}${ring(480,cyan,95,.32)}${ring(480,ice,28,.95)}
      </g>
      <g class="jv-wave" style="animation-delay:calc(-2.74045s / var(--jv-speed))">
        ${ring(480,cyan,90,.16)}
      </g>
    </g>`;
}

export function network({ blue, cyan, amber, id }) {
  const nodes = [12,34,57,82,108,136,161,188,214,239,266,294,318,342];
  const guides = [[392,.7,.76],[392,-2.35,.88],[432,2.33,.92],[432,-.72,.82],
    [472,2.96,.68],[472,-.04,.76],[472,3.91,.7],[480,1.98,.64]];
  const connections = nodes.map((deg, i) => {
    const a = deg * turn / 360;
    const r = [392,432,472,427][i % 4];
    const p = point(r,a);
    const color = [3,8,12].includes(i) ? amber : cyan;
    let branch = path(`M${point(352,a)}L${p}`, blue, 1.5, .82) + dot(p, 2.5, color);
    if ([0,2,4,7,9,11,13].includes(i)) {
      const dx = Math.sign(p[0]) * 17;
      const dy = Math.sign(p[1]) * ([2,7,11].includes(i) ? -17 : 17);
      branch += path(`M${p}l${dx},${dy}h${dx * 1.4}`, blue, 1, .7);
    }
    if ([0,4,6,10,12].includes(i)) {
      branch += `<g transform="translate(${p})">${ring(5, color, 1)}</g>`;
    }
    if (i % 4 === 1) branch += arc(r, a, .04, 1.5, cyan) + arc(r,a-.15,.21,4,blue,.8,"1 5");
    return branch;
  });
  // Keep the title and telemetry clear, as in coreNetworkSafeMask.
  return `<defs><clipPath id="${id}"><rect x="-470" y="-378" width="940" height="756" rx="72"/></clipPath></defs>
    <g clip-path="url(#${id})">` + guides.map(([r,a,d]) => arc(r,a,d,1,blue,.65)).join("") + connections.join("") +
    `<g transform="rotate(-34)"><g class="jv-packet">${dot([355,0],3,cyan)}</g></g>
    <g class="jv-track">${dot(point(472,204 * turn/360),3,amber)}</g>` +
    group("guide", arc(480,-1.02,.7,1,blue,.55), -635) +
    `<g class="jv-dots">${arc(432,2.78,.44,3,cyan,.6,"2 12")}</g></g>`;
}

export function postEffects({ amber, cyan, blue, glow, id }) {
  const stops = [[0,amber,.22],[.13,amber,.15],[.18,cyan,.04],[.38,blue,.08],[.78,blue,.06],[1,blue,0]];
  return `<defs>${gradient(id, stops)}</defs><g class="jv-breathe">${dot([0,0],490,`url(#${id})`,glow)}</g>`;
}
