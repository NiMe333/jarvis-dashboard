import { Vector3 } from "three";
import { polar } from "../mesh.js";
import { noise, repeat } from "../helpers.js";

export function particles(batch, { glow }) {
  const rng = noise(412);
  const clusters = [[-307,-90,105],[288,71,-89],[-183,158,-61],[151,183,138],
    [116,119,-117],[-70,334,76],[203,-249,80],[-108,-267,-165],[-173,21,166]];
  const {dot,beam} = batch("particles",-246);
  // Two triangles per spark. Keep the projected area of the old pentagons.
  const areaScale = Math.sqrt(5 * Math.sin(2*Math.PI/5) / 4);
  const spark = (p,r,color,alpha) => dot(p,r*areaScale,color,alpha,false,4);
  const network = batch("network",-246);
  const haze = batch("postEffects",-246);
  for (const [x,y,z] of clusters) {
    const center = new Vector3(x,y,z);
    for (const size of [13,31,59]) haze.dot(center,size,"amber",glow*11/size,true);
    for (let i=0;i<175;i++) {
      const scale = 5+Math.pow(rng(),2)*54;
      const p = new Vector3(x+(rng()-.5)*scale*2,y+(rng()-.5)*scale*2,z+(rng()-.5)*scale*2);
      const key = rng()<.78?"amber":"gold";
      spark(p,.47+rng()**3*1.73,key,.22+rng()*.76);
      if (i%9===0) {
        const q = p.clone().add(new Vector3(0,3+rng()*15,0));
        beam(p,q,.85+rng(),key,.49);
        network.beam(q,q.clone().add(new Vector3(rng()*27,0,0)),.85,"gold",.46);
      }
    }
  }
  // Loose clouds follow the interrupted cyan and amber tracks.
  for (const [r,a,key] of [[288,.91,"cyan"],[293,2.31,"gold"],[257,3.8,"cyan"],[318,5.51,"amber"]]) {
    repeat(220,() => {
      const t = a+(rng()-.5)*.62;
      const p = polar(r+(rng()+rng()-1)*31,t,95*Math.sin(2*t)+rng()*28);
      spark(p,.36+rng()**2*1.56,key,.29+rng()*.6);
    });
  }
  repeat(800,a => {
    const p = polar(112+rng()*341,a,rng()*324-162);
    spark(p,.5+rng()*1.08,rng()<.5?"cyan":"amber",.23+rng()*.63);
  });
}
