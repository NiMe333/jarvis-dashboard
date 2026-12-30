import { period } from "./geometry.js";
import { arc, dot, gradient, group, path, point, repeat, ring, turn } from "./shapes.js";

export function core({ amber, gold, white, glow, id }) {
  // Project the three latitudes of the wireframe onto the face of the dial.
  const latitude = (count, radius, offset = 0) =>
    Array.from({ length: count }, (_, i) => point(radius, Math.PI/2 + turn*(i+offset)/count));
  const outer = latitude(14,49.35);
  const middle = latitude(14,34.125,.5);
  const inner = latitude(8,17.325);
  const polygon = row => "M" + row.join("L") + "Z";
  const facets = outer.map((p,i) => {
    const next = (i+1)%14;
    const diagonal = i%2 ? `M${p}L${middle[next]}` : `M${outer[next]}L${middle[i]}`;
    return `M${p}L${middle[i]}` + diagonal;
  }).join("");
  const cap = inner.map((p,i) =>
    `M${middle[(2*i+13)%14]}L${p}L${middle[(2*i)%14]}M${p}L${inner[(i+2)%8]}` +
    (i<4 ? `M${p}L${inner[i+4]}` : "")).join("");
  const links = outer.map((p,i) => `M${p}L${middle[(i+2)%14]}`).join("");
  const wire = polygon(outer) + polygon(middle) + polygon(inner) + facets + cap + links;
  return group("wireframe", `<g class="jv-breathe">
    <defs>${gradient(id,[[0,gold,.56],[.28,amber,.48],[.5,amber,.72],[.7,amber,1],[1,amber,0]])}</defs>
    ${dot([0,0],70,`url(#${id})`,glow)}
    ${path(wire,amber,10,.34*glow)}
    ${path(polygon(middle)+links,gold,1.08,.54)}
    ${path(polygon(inner)+facets+cap,white,1.27,.79)}
    ${path(polygon(outer),white,3.2)}
    ${[0,4,7,11].map(i => dot(outer[i],2.35,gold)).join("")}
    ${[2,6,9,13].map(i => dot(outer[i],1.6,amber)).join("")}
  </g>`,turn/.18);
}

export function innerRings({ amber, blue, cyan, gold, ice, glow }) {
  const bands = [[53,1,amber],[56,4.2,gold],[59,1,gold],[61,1,amber],[61.7,2.4,ice],[63.5,4.9,cyan],
    [73,3,blue],[76,3,blue],[87,2,amber],[95,1,blue],[100,1,blue],[108,1,cyan],
    [111,3.4,cyan],[127,1,blue],[130,2,cyan],[140,1,blue]];
  const containment = ring(56,amber,12,.46*glow) + bands.map(([r,width,color]) =>
    ring(r,color,width*4,.1*glow) + ring(r,color,width,width>1?.9:.6)).join("");
  const recess = ring(66,ice,2,.72,20,.2) + ring(69,blue,2.7,.3,16,.9) +
    ring(80,cyan,.9,.42,24,.3) + arc(69,4.18,.24,2,amber) + arc(59,1.17,.21,2,gold);
  const belt = ring(82,amber,1,.28,16,.24) + repeat(8,a =>
    [22,30,40,52,68,82].map(width =>
      arc(82.32,a+.24,.285,width,amber,.195*glow)).join("") +
    arc(82.32,a+.24,.285,6, gold,.91));
  const web = [18,16,20].map((count,i) => ring(92+i*6,blue,6,.16,count,.86)).join("") +
    repeat(6,a => path(`M${point(89,a+.15)}L${point(105,a+.09)}`,cyan,1,.58)) +
    repeat(8,(a,i) => dot(point(92+i%3*2.5,a+.16),1.6,ice)) +
    repeat(4,a => dot(point(96,a+.72),1.8,amber));
  const glass = ring(118,blue,14,.17,12,.84) + ring(118,cyan,1,.68) +
    ring(110,amber,1.5,.57,8,.14) + ring(110,ice,.8,.36,24,.15) +
    repeat(6,a => path(`M${point(112,a+.07)}L${point(124,a+.07)}`,cyan,1,.6));
  const rim = [[108,.14,.26],[108,1.1,.17],[108,2.34,.38],[108,3.48,.2],
    [108,4.68,.31],[108,5.76,.12],[134,.12,.31],[134,1.46,.2],[134,2.7,.35],
    [134,4.04,.18],[134,5.22,.28],[132,.92,.28],[132,3.24,.34],[132,5.68,.25]];
  const nodes = [[64,.04],[69,1.48],[69,3.58],[69,5.69],[79,2.18],[125,4.06],[134,5.88]];
  return group("containment",containment + recess) + group("amber-belt",belt,period(-.035*2.3184)) +
    group("web",web) + group("glass",glass) +
    group("sections",repeat(4,a => arc(125,a+.3,1.3,6.1,ice,.7)),period(.035*2.576)) +
    group("sweeps",repeat(3,(a,i) => arc(125-i*5,a+.62,.2,2,ice)),period(1.0143)) +
    group("rim",rim.map(([r,a,d]) => arc(r,a,d,2,r===132?amber:cyan)).join("") +
      nodes.map(([r,a]) => dot(point(r,a),1.8,ice)).join(""));
}
