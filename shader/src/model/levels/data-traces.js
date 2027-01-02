import { polar } from "../mesh.js";
import { noise, repeat } from "../helpers.js";

// Short, unframed signal samples on the same four orbits as the outer details.
export function dataTraces(batch) {
  const rng = noise(917);
  const orbits = [
    [438,.18,.52,211],
    [422,1.41,.2,-176],
    [436,1.27,1.68,205],
    [364,-.91,.73,-158],
  ];
  orbits.forEach(([radius,tilt,roll,period],row) => {
    const mesh = batch("energy",period,tilt,roll,{part:"traces"+row});
    repeat(6,(a,i) => {
      const r = radius-(i%2)*18;
      const t = a+.31*row+.08*(i%2);
      const warm = (i+row*2)%4===0;
      const color = warm ? "amber" : "cyan";
      const light = warm ? "gold" : "ice";
      const span = .24+.16*rng();
      mesh.solidArc(r,t,span,1.7,0,color,.25,true);

      // Tilt each scale in depth so the ticks also read in profile.
      const tilt = .5+rng()*2;
      for (let k=0;k<6;k++) {
        const angle = t+(k-3)*7/r;
        const height = 3+14*rng()**2;
        const end = polar(r+height*Math.cos(tilt),angle,height*Math.sin(tilt));
        mesh.beam(polar(r,angle,0),end,1.4,k===0 ? light : color,.41);
      }
      for (let k=0;k<3;k++) {
        mesh.arc(r-5,t+(31+k*10)/r,(8-k*2)/r,2,-4,k ? color : light,.36);
      }
    });
  });
}
