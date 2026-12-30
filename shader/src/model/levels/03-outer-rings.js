import { dials } from "../dials.js";
import { repeat } from "../helpers.js";
import { polar } from "../mesh.js";

export function outerRings(batch) {
  // Radius, tilt, roll, rotation period, glass width, sector count.
  dials(batch, "outerRings", [
    [202, -.38, .52, -124, 22, 9],
    [249, .52, -.25, 146, 24, 8],
    [293, .77, -.78, -113, 25, 8],
    [334, -.68, .18, 191, 26, 9],
  ], 1457106662);

  function rail(r,tilt,roll,seconds,phase) {
    const mesh = batch("outerRings",seconds,tilt,roll);
    repeat(2,(a,i) => {
      const t = a+phase;
      const color = i ? "amber" : "cyan";
      const light = i ? "gold" : "ice";
      const z = i ? -9 : 9;
      mesh.solidArc(r,t,2.52,4,0,color,.52,true);
      mesh.solidArc(r+8,t+.14,1.45,2.4,z,light,.28,true);
      mesh.arc(r,t+.32,.53,3,0,light,1,18,true);
      for (let k=0;k<3;k++) {
        const s = t-.53+k*.035;
        mesh.beam(polar(r,s,0),polar(r+8,s,z),2,color,.4);
      }
    });
  }
  rail(148,.25,.65,98,-.65);
  rail(352,-.45,-.32,-158,.45);
}
