import { Quaternion, Vector3 } from "three";
import defaults from "../../vector/theme.json" with { type: "json" };
import { signals } from "../signals.js";
import { polar } from "../mesh.js";
import { noise, repeat } from "../helpers.js";

const goldenAngle = Math.PI*(3-Math.sqrt(5));
const axes = [new Vector3(1,0,0),new Vector3(0,1,0),new Vector3(0,0,1)];

// Equal-area bands keep the poles as populated as the equator.
function direction(i,count) {
  const z = 1-2*(i+.5)/count;
  return polar(Math.sqrt(1-z*z),i*goldenAngle,z);
}

// Distribute tiny triangular sparks across all three planes. No camera-facing
// pass is needed and the cloud retains its density in a side view.
function spark(mesh,p,r,color,alpha,i) {
  const u = axes[i%3], v = axes[(i+1)%3];
  const c = r*Math.cos(i*goldenAngle), s = r*Math.sin(i*goldenAngle);
  const corner = (x,y) => p.clone().addScaledVector(u,x*c-y*s).addScaledVector(v,x*s+y*c);
  mesh.triangle(corner(-1.6,-1),corner(1.6,-1),corner(0,2),color,alpha);
}

function contact(mesh,p,r,color) {
  const corners = [axes[0],axes[1],axes[0].clone().negate(),axes[1].clone().negate()]
    .map(axis => p.clone().addScaledVector(axis,r));
  for (const sign of [-1,1]) {
    const tip = p.clone().addScaledVector(axes[2],sign*r);
    for (let i=0;i<4;i++) mesh.triangle(tip,corners[i],corners[(i+1)%4],color,.76);
  }
}

// A stepped bus fans out along the tangent plane of each node.
function junction(mesh,network,center,normal,rng,color,light) {
  const u = new Vector3().crossVectors(normal,axes[2]).normalize();
  u.applyAxisAngle(normal,normal.z*5);
  const v = new Vector3().crossVectors(normal,u);
  const at = (x,y,z=0) => center.clone().addScaledVector(u,x).addScaledVector(v,y).addScaledVector(normal,z);
  contact(mesh,center,6,light);
  if (normal.z*normal.x>0) {
    // Split hexagonal collar around alternating contacts.
    const pin = t => at(24*Math.cos(t),24*Math.sin(t),-4);
    repeat(6,(a,i) => {
      if (i%3!==1) network.beam(pin(a),pin(a+Math.PI/3),2,light,.8);
    });
  }
  for (const sign of [-1,1]) {
    for (let j=-1;j<=1;j++) {
      const start = at(0,j*6);
      const bend = at(sign*(21+j*5),j*6);
      const elbow = at(sign*(33+j*5),j*6+sign*12,6);
      const end = at(sign*(50+rng()*28),j*6+sign*12,6);
      network.beam(start,bend,1.8,color,.91);
      network.beam(bend,elbow,1.8,color,.91);
      network.beam(elbow,end,1.8,light,.86);
      if (!j) contact(mesh,end,3.8,light);
    }
    for (let j=0;j<4;j++) {
      const y = sign*(14+j*6);
      mesh.beam(at(-8,y,-5),at(6+j*2,y,5),1.6,color,.62);
    }
  }
}

export function particles(batch, { glow, innerScale = defaults.innerScale }) {
  const rng = noise(412);
  const mesh = batch("particles",-246);
  const signal = signals(44*innerScale,glow);
  const network = batch("network",-246,0,0,{animate:signal.transmit});
  const haze = batch("postEffects",-246,0,0,{animate:signal.receive});
  const count = 16;
  for (let i=0;i<count;i++) {
    // Near-opposite nodes balance the silhouette without exact mirroring.
    const pair = Math.floor(i/2);
    const normal = direction(pair,count);
    if (i%2) normal.negate().applyAxisAngle(axes[2],.085);
    const center = normal.clone().multiplyScalar(314+32*Math.sin(pair*2.7)+rng()*27);
    const color = pair%3 ? "amber" : "cyan";
    const light = pair%3 ? "gold" : "ice";
    signal.connect(network,center,pair,light);
    for (const axis of axes) {
      haze.rotated(center,new Quaternion().setFromAxisAngle(axis,Math.PI/2),() => {
        signal.flash(haze,center,pair,light);
        haze.dot(center,19,color,.46*glow,true,8);
        haze.dot(center,54,color,.15*glow,true,6);
      });
    }
    junction(mesh,network,center,normal,rng,color,light);
    for (let j=0;j<101;j++) {
      const p = center.clone().addScaledVector(direction(j,101),4+rng()**2*56);
      spark(mesh,p,.65+rng()**3*1.95,rng()<.78 ? color : light,.3+rng()*.68,j);
    }
  }

  // Tilt each loose cloud into a different orbit.
  repeat(6,(a,i) => {
    const rotation = new Quaternion().setFromAxisAngle(polar(1,a+.65,0),i%2 ? 1.1 : -.85);
    repeat(120,(_,j) => {
      const p = polar(308+(rng()+rng()-1)*40,a+(rng()-.5)*.64,(rng()-.5)*36);
      spark(mesh,p.applyQuaternion(rotation),.51+rng()**2*1.85,i%3 ? "cyan" : "amber",.31+rng()*.6,j);
    });
  });
  const loose = 1080;
  for (let i=0;i<loose;i++) {
    const p = direction(i,loose).multiplyScalar(165+rng()*294);
    spark(mesh,p,.6+rng()*1.28,rng()<.5?"cyan":"amber",.26+rng()*.6,i);
  }
}
