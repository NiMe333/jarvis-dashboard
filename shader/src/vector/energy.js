import { arc, dot, gradient, path, point, repeat } from "./shapes.js";
import { streaks } from "./geometry.js";
import { orbit, band } from "./housing.js";

const repeatStops = [-2,-1.5,-1,-.5,0,.5,1,1.5,2];

export function energy(palette) {
  const { id, glow, amber, gold, cyan, ice } = palette;
  const halo = (name, light, color) => gradient(id + name,
    [[0,light,1],[.18,color,1],[.5,color,.3],[1,color,0]]);
  return `<defs>${halo("warm",gold,amber)}${halo("cool",ice,cyan)}</defs>` +
    orbit("streaks",streaks,(r,a,span,width,key,highlight,nodeRadius) => {
      const color = palette[key];
      const warm = key === "amber" || key === "gold";
      const light = palette[highlight];
      // Sample the Gaussian halo at half-sigma intervals along the radius.
      const stops = repeatStops.map(x => [(x+2)/4,color,.28*glow*Math.exp(-x*x)]);
      return band(id+"-"+a,r,26.5*width,a,span,stops) +
        arc(r,a,span,width+1.2,color,.83) +
        arc(r,a,span,width+.8,light,highlight === "white" ? .85 : .54) +
        (nodeRadius ? dot(point(r,a),16,`url(#${id}${warm ? "warm" : "cool"})`,glow) +
          dot(point(r,a),nodeRadius,light,.8) : "");
    });
}

export function particles({ cyan, ice, amber, gold }) {
  const sparks = [[312.5,.62,8.5,ice],[367.5,3.72,10,gold],[282.5,5.28,7.5,amber]];
  return repeat(5,(a,i) => dot(point(255+i*28,a+.47),1.6,i===2?amber:ice)) +
    [[-350,110],[-315,50],[324,-110],[337,-50]].map(p => dot(p,2,cyan)).join("") +
    sparks.map(([r,a,s,color],i) => {
      const cross = `M-${s},0H${s}M0,-${s}V${s}`;
      return `<g transform="translate(${point(r,a)})" class="jv-breathe">
        ${path(cross,color,1.8)}${dot([0,0],2.4,color)}
        ${i===2 ? `<g transform="rotate(45) scale(.7)">${path(cross,color,2)}</g>` : ""}
      </g>`;
    }).join("");
}
