import { polar } from "./mesh.js";
import { noise, repeat } from "./helpers.js";

export function dials(batch, layer, rows, seed) {
  const rng = noise(seed);
  // Sparse, broken dials at different depths keep the center visible.
  for (const [r,tilt,roll,seconds] of rows) {
    const {arc,beam} = batch(layer,seconds,tilt,roll);
    repeat(14,(a,i) => {
      const t = a+rng()*.16;
      const span = .08+rng()*.35;
      const key = i%3 ? "cyan" : "amber";
      arc(r,t,span,1.4,0,key,.49);
      arc(r-5,t+.07,span*.74,.82,0,"gold",.32);
      for (let k=0;k<6;k++) {
        const angle = t + (rng()-.5)*span;
        arc(r+rng()*28-14,angle,rng()*.07,1+rng(),0,key,.28);
      }
      arc(r+6,t,span*.78,7,0,key,.055);
      if (i%3===0) {
        arc(r,t,span*.7,3.6,0,key,.95,17);
        arc(r,t,span*.56,1,0,"white",.78);
      }
      beam(polar(r-6,t,0),polar(r+12,t,0),1,key,.22);
      arc(r-13,t+.14,.02,3,0,"gold",.68);
    });
  }
}
