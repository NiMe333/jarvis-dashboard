import { arc, dot, gradient, group, path, point, repeat, ring } from "./shapes.js";
import { outerPeriod, period } from "./geometry.js";
import * as geometry from "./geometry.js";

// Share a transform across all parts with the same angular velocity.
export function orbit(name, rows, draw, periodIndex = 5) {
  const groups = new Map();
  for (const row of rows) {
    const period = row[periodIndex];
    groups.set(period, (groups.get(period) ?? "") + draw(...row.filter((_,index) => index !== periodIndex)));
  }
  return Array.from(groups, ([period, content]) => group(name, content, period)).join("");
}

// The shader's plate body and the light around its rim follow the distance
// from the reactor center. Use that same origin even for very short arcs.
export function band(id, r, depth, angle, span, stops) {
  const end = r + depth / 2;
  const colors = stops.map(([t, color, alpha]) => [(end-depth+t*depth)/end,color,alpha]);
  return `<defs>${gradient(id,colors,end)}</defs>` +
    arc(r,angle,span,depth,`url(#${id})`);
}

function spokes(count, a, step, start, end, color, strength) {
  return repeat(count, (_, i) => {
    const angle = a + (i-(count-1)/2)*step;
    return path(`M${point(start,angle)}L${point(end,angle)}`,color,1.9,strength);
  });
}

function plate(palette, inner, outer, a, span, key, strength) {
  const { blue, cyan, ice, glow, id } = palette;
  const color = key === "ice" && inner < 275 ? palette.white : palette[key];
  const mid = (inner + outer) / 2;
  const depth = outer - inner;
  const name = `${id}-${inner}-${a}`;
  return band(name,mid,depth,a,span,[
    [0,blue,.15],[.3,blue,.32],[.65,cyan,.17],[.86,blue,.38],[1,ice,.24]
  ]) +
    band(name+"-halo",outer,52,a,span,[[0,color,0],[.5,color,.13*glow*strength],[1,color,0]]) +
    arc(inner,a,span,5,color,.48*strength) + arc(outer,a,span,6.4,color,.82*strength) +
    arc(mid,a,span*.84,2.6,color,.32*strength) +
    arc(mid,a,span,2.4,color,.18*strength,"5 24") +
    arc(inner+10.5,a,span*.72,3,color,.32*strength) +
    spokes(4,a,span*.17,inner+5,outer-5,color,.3*strength);
}

function glass(palette, inner, outer, a, span, key, phase) {
  const color = palette[key];
  const bright = key === "amber" ? palette.gold : palette.ice;
  const depth = outer-inner;
  const at = t => inner + depth*t;
  const name = `${palette.id}-${phase}`;
  const center = point(at(.62),a + Math.sin(phase*1.73)*span*15/at(.62));
  const size = Math.min(10,depth*.22)/Math.cos(Math.PI/6);
  const corners = Array.from({length:6},(_,i) => point(size,i*Math.PI/3));
  return band(name,at(.5),depth,a,span,[
    [0,color,.02],[.13,color,.11],[.28,color,.16],[.65,color,.26],[.9,bright,.24],[1,color,.08]
  ]) +
    band(name+"-halo",outer,33,a,span,[[0,color,0],[.5,color,.16*palette.glow],[1,color,0]]) +
    arc(inner,a,span,2.5,bright,.34) + arc(outer,a,span,3.4,color,.96) +
    arc(outer,a,span,2.3,bright,.42) +
    arc(at(.32),a,span*.8,2.1,color,.31) + arc(at(.66),a,span*.68,2,bright,.27) +
    spokes(3,a,span*.18,inner+5,at(.78),color,.28) +
    `<g transform="translate(${center})">${path("M"+corners.join("L")+"Z",bright,1.5,.51)}
    ${dot([0,0],2.3,color,.64)}</g>`;
}

export function panels(palette) {
  return orbit("glass", geometry.panels, (...args) => glass(palette, ...args)) +
    group("panel-ticks",ring(312.5,palette.cyan,2.4,.34,62,.405),period(.0124)) +
    group("outer-ticks",ring(372,palette.ice,2.6,.26,46,.345),period(-.0091));
}

function splitDial({cyan,amber,ice,gold,white,glow,id}) {
  return [cyan,amber].map((color,i) => {
    const a = i ? -Math.PI/2 : Math.PI/2;
    const light = i ? gold : ice;
    return band(id+"-dial"+i,392.5,50,a,2.86,[
      [0,color,0],[.35,color,.28*glow],[.62,color,.24*glow],[1,color,0]
    ]) +
      arc(385.5,a,2.86,7.2,color,.96) + arc(385.5,a,2.74,3.4,i ? gold : white,.94) +
      arc(399.5,a,2.76,4,light,.86) +
      repeat(32,(_,j) => arc(392.5,a+(j-15.5)*Math.PI/32,.0142,3,color,.83)) +
      repeat(8,(_,j) => arc(392.5,a+(j-3.5)*Math.PI/8,.10,4.4,light,.96)) +
      dot(point(392.5,i*Math.PI),4.8,light);
  }).join("");
}

export function outerRings(palette) {
  const { blue, cyan, ice, amber, gold, glow } = palette;
  const mesh = repeat(8, a => path(`M${point(157,a)}L${point(250,a+.22)}L${point(340,a-.12)}L${point(215,a-.45)}`,blue,1,.12));
  const supports = [.075,.495,.795,2.355,2.705,4.305,4.635,5.085].map((a,i) => {
    const r = i % 2 ? 148 : 143;
    const span = .28 + i%3 * .04;
    const color = i%3 ? ice : gold;
    return arc(r+11.5,a,span,23,blue,.15) +
      arc(r,a,span,5,color,.23) + arc(r+23,a,span,6.4,color,.42) +
      (i%3 ? "" : arc(r+20,a,span*.32,4,color,.46));
  }).join("");
  return group("mesh",mesh) + group("support-plates",supports,outerPeriod(-.018)) +
    ring(151,cyan,15,.13*glow) + ring(163.5,amber,17,.15*glow) +
    ring(151,ice,3.6,.46) + ring(163.5,gold,4,.55) +
    ring(222,cyan,2.1,.19) + ring(243,ice,2,.28) +
    group("clock",ring(226,cyan,2.9,.45,104,.195),outerPeriod(-.074)) +
    group("split-dial",splitDial(palette),outerPeriod(.095)) +
    orbit("housing",geometry.housing,(...args) => plate(palette,...args)) +
    orbit("transitions",geometry.transitions, (r,width,a,span,key) =>
      band(palette.id+"-transition-"+r,r,58,a,span,[
        [0,palette[key],0],[.5,palette[key],.19*glow],[1,palette[key],0]
      ]) +
      arc(r,a,span,11.2,palette[key],.7) +
      arc(r,a,span,width,key === "cyan" ? ice : palette.white,.91)) +
    orbit("rails",geometry.rails, (r,width,a,span,key) =>
      arc(r,a,span,width*3.2,palette[key],.12*glow) +
      arc(r,a,span,width/.78+1.2,palette[key],.78)) +
    orbit("nodes",geometry.nodes,(r,a,key) =>
      dot(point(r,a),13,palette[key],.045*glow) + dot(point(r,a),4.8,palette[key],.68),3) +
    group("intermediate-ticks",ring(303,cyan,2.5,.36,52,.149),outerPeriod(.09338)) +
    group("amber-ticks",ring(309,amber,2.9,.4,23,.185),outerPeriod(-.0644));
}
