import { polar } from "../mesh.js";
import { repeat } from "../helpers.js";

export function energy(batch, { glow }) {
  // Radius, inclination, position angle, period, start angle, length, color.
  const paths = [
    [443,1.33,.405,-102,2.96,2.62,"amber"],
    [373,1.27,.29,91,-.33,2.22,"amber"],
    [426,1.19,1.39,186,.81,1.98,"amber"],
    [455,.93,-.37,-163,1.07,1.75,"amber"],
    [453,1.16,.08,132,2.88,1.35,"cyan"],
    [447,.46,.88,194,1.27,.89,"cyan"],
    [418,.58,.23,-145,4.63,1.55,"amber"],
    [346,.97,-.78,94,2.5,1.48,"cyan"],
    [322,.69,.76,-63,3.92,1.68,"amber"],
    [194,1.04,.55,56,.82,2.35,"amber"],
  ];
  paths.forEach(([r,tilt,roll,time,a,span,key],i) => {
    const track = batch("energy",time,tilt,roll);
    const {arc,dot} = track;
    const hot = i<2;
    const light = key==="amber"?"gold":"ice";
    arc(r,a,span,hot?3.4:1.55,0,key,.86,hot?18:8);
    arc(r,a,span*.96,hot?1.8:.72,0,light,.87,5);
    if (hot) {
      // A narrow tube stays luminous even where the orbit is edge-on.
      const steps = 65;
      repeat(steps,(_,j) => {
        const t = a + span*(j/steps-.5);
        const gain = Math.sin(Math.PI*j/steps);
        const p = polar(r,t,0);
        const q = polar(r,t+span/steps,0);
        const width = .45+gain*2.35;
        const alpha = .23+.27*gain;
        track.beam(p,q,width,light,alpha);
        if (j%2===0) dot(p,13,"amber",.17*glow*gain,true);
      });
    }
    const head = a + span*(i%2?.31:-.29);
    arc(r,head,.12,3,0,key,1,17);
    arc(r,head,.09,1.6,0,"white",.96);
    dot(polar(r,head,0),14,key,.48*glow,true);
    dot(polar(r,head,0),2.6,"white");
  });
}
