import { Vector3 } from "three";
import { builder, polar } from "./mesh.js";
import { turn } from "../vector/shapes.js";

// Seeded details stay in place when the palette or opacity changes.
function noise(seed) {
  return () => {
    seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function repeat(count,draw) {
  for (let i=0;i<count;i++) draw(i*turn/count,i);
}

function nucleus(batch,glow) {
  const { beam,dot,ring } = batch("core",turn/.18);
  const latitude = (count,r,z,offset=0) => Array.from({length:count},(_,i) =>
    polar(r,Math.PI/2+turn*(i+offset)/count,z));
  const edge = latitude(14,48,0);
  const middle = latitude(14,34,34,.5);
  const inner = latitude(8,17,45);
  const link = (a,b,w,alpha) => beam(a,b,w,"gold",alpha);
  edge.forEach((p,i) => {
    const next = edge[(i+1)%14];
    link(p,next,1.9,.55);
    link(p,middle[i],1.2,.44);
    link(next,middle[i],1.3,.46);
    link(middle[i],middle[(i+1)%14],1.2,.38);
    link(p,middle[(i+2)%14],.82,.31);
    dot(p,1.7,"white",.86);
    dot(middle[i],1.35,"white",.91);
  });
  inner.forEach((p,i) => {
    link(p,inner[(i+1)%8],1.3,.46);
    link(p,middle[(2*i+13)%14],1.3,.42);
    link(p,middle[(2*i)%14],1.2,.44);
    link(p,new Vector3(0,0,48),1.25,.48);
    dot(p,1.5,"white",.82);
  });
  ring(49,3.2,0,"amber",1,21);
  ring(47,1.5,0,"gold",.88,8);
  ring(51,.9,-1,"gold",.96,6);
  dot(new Vector3(),49,"amber",.22);
  for (const [r,intensity] of [[5,1],[25,.32],[69,.36],[115,.17]]) {
    dot(new Vector3(),r,"amber",intensity*glow,true);
  }
}

function instruments(batch) {
  const dial = batch("innerRings",48);
  repeat(8,(a,i) => {
    dial.arc(78,a+.24,.25,4,0,"amber",.94,15);
    dial.arc(78,a+.24,.16,1.5,0,"white",.91);
    dial.arc(66,a,.52,1,1,"gold",.63);
    dial.arc(87,a,.71,1,1,"cyan",.28);
    dial.beam(polar(54,a,0),polar(i%2?100:119,a,4),.9,"gold",.19);
  });
  repeat(48,a => dial.arc(58,a,.045,2,0,"gold",.63));
  const rng = noise(42);
  // Sparse, broken dials at different depths keep the center visible.
  for (const [r,tilt,roll,seconds] of [[109,.18,-.3,-82],[147,.55,-.56,68],
    [231,-.64,.52,-124],[273,.2,-.25,146],[315,.61,-.58,-113],[395,.92,.28,191]]) {
    const {arc,beam} = batch(r<160?"innerRings":"outerRings",seconds,tilt,roll);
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

// Each fragment is a curved strip of glass with its own rim and etched traces.
// The profile runs in depth so the plates remain visible from oblique views.
function glass(batch) {
  const rng = noise(713);
  const belts = [
    [396,1.25,.13,182,[.3,1.22,2.44,3.37,4.24,5.63]],
    [362,.82,-.63,-159,[.16,1.15,2.6,3.95,5.22]],
    [330,-.93,.91,123,[.88,2.1,3.22,4.52,5.84]],
    [282,.44,-.36,-105,[.54,2.75,3.91,5.52]],
    [390,-1.03,1.34,195,[.01,1.8,3.25,4.35]],
    [145,.61,-.33,71,[.49,2.54,4.13,5.68]],
  ];
  for (const [radius,tilt,roll,time,angles] of belts) {
    const { sweep,arc,beam,dot } = batch("panels",time,tilt,roll);
    for (const a of angles) {
      const r = radius + rng()*18;
      const span = .17+rng()*.39;
      const z = rng()*70-35;
      const h = Math.min(37,r*.11)*(.52+rng()*.5);
      const edge = r-h*.28;
      sweep(a,span,"cyan",[[edge,z-h,.22],[r,z,.055],[edge,z+h,.19]]);
      arc(edge,a,span,1.3,z+h,"ice",.62,6);
      arc(edge,a,span,1,z-h,"cyan",.45);
      arc(r,a,span*.81,1,z,"ice",.24);
      arc(edge,a+span*.23,span*.32,2,z+h,"cyan",.84,10);
      for (const delta of [-.5,-.21,.18,.5]) {
        const t = a+delta*span;
        const alpha = Math.abs(delta)===.5 ? .32 : .11;
        beam(polar(edge,t,z-h),polar(r,t,z),1,"ice",alpha);
        beam(polar(r,t,z),polar(edge,t,z+h),1,"ice",alpha);
      }
      dot(polar(edge,a-span/2,z+h),1.9,"ice",.75);
      for (let i=0;i<9;i++) {
        arc(r,a+(rng()-.5)*span,.015+rng()*.05,1,z+(rng()-.5)*h,"cyan",.26);
      }
    }
  }
}

function trails(batch,glow) {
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

function sparks(batch,glow) {
  const rng = noise(412);
  const clusters = [[-307,-90,105],[288,71,-89],[-183,158,-61],[151,183,138],
    [116,119,-117],[-70,334,76],[203,-249,80],[-108,-267,-165],[-173,21,166]];
  const {dot,beam} = batch("particles",-246);
  const network = batch("network",-246);
  const haze = batch("postEffects",-246);
  for (const [x,y,z] of clusters) {
    const center = new Vector3(x,y,z);
    for (const size of [13,31,59]) haze.dot(center,size,"amber",glow*11/size,true);
    for (let i=0;i<175;i++) {
      const scale = 5+Math.pow(rng(),2)*54;
      const p = new Vector3(x+(rng()-.5)*scale*2,y+(rng()-.5)*scale*2,z+(rng()-.5)*scale*2);
      const key = rng()<.78?"amber":"gold";
      dot(p,.47+rng()**3*1.73,key,.22+rng()*.76);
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
      dot(p,.36+rng()**2*1.56,key,.29+rng()*.6);
    });
  }
  repeat(800,a => {
    const p = polar(112+rng()*341,a,rng()*324-162);
    dot(p,.5+rng()*1.08,rng()<.5?"cyan":"amber",.23+rng()*.63);
  });
}

export function createReactor(settings) {
  const { batch,finish } = builder(settings);
  const background = batch("background");
  background.sweep(0,turn,"base",[[0,-460,1],[490,-460,1]]);
  const grid = batch("grid",135);
  repeat(24,a => {
    grid.beam(polar(60,a,-15),polar(270,a,-56),.8,"cyan",.06);
    grid.arc(192,a,.21,.9,-50,"amber",.22);
  });
  nucleus(batch,settings.glow);
  instruments(batch);
  glass(batch);
  trails(batch,settings.glow);
  sparks(batch,settings.glow);
  return finish();
}
