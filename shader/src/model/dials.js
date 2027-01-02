import { Quaternion } from "three";
import { noise, repeat, turn } from "./helpers.js";
import { tileCount, tileHalfSpan } from "./circuit.js";
import { glassEdge, glassFace, openFrame } from "./glass.js";
import { polar } from "./mesh.js";

// Alternate the tilt across the orbit and stagger the ends of each panel.
const banks = [.18,-1.06,.53,-.31,1.22,-.62,.35];
function tiltedPanel(mesh,r,a,index,draw) {
  const radial = polar(1,a,0);
  const tangent = polar(1,a+Math.PI/2,0);
  const rotation = new Quaternion().setFromAxisAngle(tangent,banks[index % banks.length])
    .multiply(new Quaternion().setFromAxisAngle(radial,.34*Math.sin(index*2.4+.7)));
  mesh.rotated(polar(r,a,0),rotation,draw);
}

// Map the circuit across both facets, alternating the direction of travel.
function sector(mesh,r,a,span,h,color,light,bright,tile,instruments) {
  const reverse = tile===0;
  const v = (tile+.5)/tileCount;
  const edge = glassEdge(r,h);
  const steps = mesh.curveSteps(r,span,Math.ceil(span*6));
  const start = mesh.strip(Array.from({length:steps+1},(_,i) => {
    const t = a+span*(i/steps-.5);
    const u = reverse ? 1-i/steps : i/steps;
    return [
      [polar(edge,t,-h),color,.84,u,v-tileHalfSpan],
      [polar(r,t,0),color,1,u,v],
      [polar(edge,t,h),color,.84,u,v+tileHalfSpan],
    ];
  }));
  if (tile>=2) instruments.push({ start, end:start+3*steps, v });
  mesh.arc(edge,a,span,1.5,h,light,.72,bright ? 6 : 0);
  mesh.arc(edge,a,span,1.2,-h,color,.61);
  if (bright) {
    mesh.solidArc(edge,a+.19*span,span*.45,3,h,color,.55);
    mesh.arc(edge,a+.19*span,span*.32,1.6,h,light,.92,10,true);
  }
  mesh.dot(polar(edge,a-span/2,h),1.9,light,.86);
}

// Small unpowered glass fins share the dial motion. Offset them in depth
// and pitch the pair of tiers in opposite directions to fill lateral views.
function fins(mesh,r,row) {
  repeat(6,(a,i) => {
    const sign = (i+row)%2 ? 1 : -1;
    const t = a+.42+row*.68;
    const radius = r*.86;
    const z = sign*r*.48;
    const span = .22+.05*((i+row)%3);
    const h = 11+row*2;
    const warm = (i+row)%5===0;
    const color = warm ? "amber" : "cyan";
    const light = warm ? "gold" : "ice";
    const tilt = new Quaternion().setFromAxisAngle(polar(1,t+Math.PI/2,0),sign*.86);
    mesh.rotated(polar(radius,t,z),tilt,() => {
      const edge = glassFace(mesh,radius,t,span,z,h,color);
      mesh.solidArc(edge,t,span,2.4,z+sign*h,light,.44);
      mesh.arc(edge,t,span,1.3,z-sign*h,color,.58);
      mesh.arc(radius,t+.04,.12,2.5,z,color,.82);
      for (const offset of [-.38,-.29,.4]) {
        const angle = t+span*offset;
        mesh.strip([-1,1].map(side => [
          [polar(edge,angle+side*.7/edge,z-h),light,.35],
          [polar(radius,angle+side*.7/radius,z),light,.48],
          [polar(edge,angle+side*.7/edge,z+h),light,.35],
        ]));
      }
    });
  });
}

export function dials(batch, layer, rows, seed) {
  const rng = noise(seed);
  for (const [row,[r,tilt,roll,seconds,width,count]] of rows.entries()) {
    const instruments = [];
    const mesh = batch(layer,seconds,tilt,roll,{circuit:true,instruments});
    fins(mesh,r,row);
    // Place a pair of empty windows halfway between instrument sectors.
    for (const sign of [-1,1]) {
      const a = row*.35 + (row+.5+(sign<0 ? Math.floor(count/2) : 0))*turn/count;
      const warm = sign<0 && row%2===0;
      const color = warm ? "amber" : "cyan";
      const radius = r+sign*19;
      openFrame(mesh,radius,a,.23,width*.36,sign*12,color,warm ? "gold" : "ice");
      mesh.arc(radius+14,a+.11,.63,1.8,sign*16,color,.54,0,true);
    }
    repeat(count,(a,i) => {
      const t = a + row*.35;
      const length = (turn/count)*(.36+.35*rng());
      const warm = (i+row*2)%4===0;
      const color = warm ? "amber" : "cyan";
      const light = warm ? "gold" : "ice";
      const bright = (i+row)%3===0;
      const h = width*(.42+.26*rng());
      // Only two instruments per orbit. The remaining panels are etched glass.
      const slot = (i+count-row-1)%count;
      const tile = slot===0 ? 2+2*(row%2) : slot===4 ? 3+2*(row%2) : (i+row)%2;
      // Keep readout proportions consistent across different orbital radii.
      const span = tile>=2 ? Math.min(7.5*h/r,.8*turn/count) : length;
      tiltedPanel(mesh,r,t,i+row*2,() => {
        sector(mesh,r,t,span,h,color,light,bright,tile,instruments);
      });
    });
  }
}
