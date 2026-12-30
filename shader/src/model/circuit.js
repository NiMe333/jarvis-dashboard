import { DataTexture, LinearFilter, RGBAFormat } from "three";

import { instrumentGrid, telemetry } from "./telemetry.js";

// Grayscale alpha mask. The lower margin stays white for untextured edges.
export const tileCount = 6;
export const tileHalfSpan = .39/tileCount;
const width = 256, height = tileCount*80;
const clamp = x => Math.min(1,Math.max(0,x));
const route = x => 29 + Math.min(14,Math.max(0,(x-78)*.65)) - Math.min(14,Math.max(0,(x-181)*.65));

function engraving(x,y,variant) {
  let value = .065 + .095*Math.abs(y-32)/32;
  // Staggered honeycomb, confined to the darker end of the substrate.
  if (!variant && x<73 && y>5 && y<59) {
    const dx = Math.abs(x%18-9);
    const dy = Math.abs(y%10.4-5.2);
    if (Math.min(Math.max(dy,.866*dx+.5*dy),Math.max(5.2-dy,.866*(9-dx)+.5*(5.2-dy)))>4.35) value+=.19;
  }
  if (y<2 || y>61 || x<2 || x>253) value+=.54;
  if (x%32<1 || y===32) value+=.12;
  if (y>53 && y<59 && x%9<4 && x>95 && x<171) value+=.52;
  if (variant && x>14 && x<89 && y>9 && y<48) {
    const radius = Math.hypot((x-52)*.62,y-29);
    if (Math.abs(radius-17)<1.5 || Math.abs(radius-12)<1) value+=.52;
    if (radius<9 && x%6<3) value+=.38;
  }
  if (variant && x>127 && x<212 && y>10 && y<32) {
    const bar = Math.floor((x-127)/8);
    if (x%8<5 && y>28-(bar*7)%19) value+=.32;
  }
  if (!variant && x>115 && x<204 && y>8 && y<20 && (x+Math.abs(y-14))%17<5) value+=.48;
  const d = y-route(x);
  if (x>19 && x<237) {
    value+=.63*clamp(2.2-Math.abs(d));
    if (Math.abs(Math.abs(d)-7)<1) value+=.38;
  }
  for (const cx of [20,236]) {
    const radius = Math.hypot((x-cx)*.65,d);
    if (radius<3 || Math.abs(radius-7)<1) value+=.81;
  }
  return clamp(value);
}

// Stack two circuit patterns and four instruments in one texture, with white margins for the rails.
const base = new Uint8Array(width*height*4).fill(255);
for (let variant=0;variant<tileCount;variant++) {
  for (let y=0;y<64;y++) {
    for (let x=0;x<width;x++) {
      const index = 4*((variant*80+y+8)*width+x)+1;
      const alpha = variant<2 ? engraving(x,y,variant) : instrumentGrid(x,y);
      base[index] = Math.round(255*alpha);
    }
  }
}

export function circuitMask() {
  const map = new DataTexture(base.slice(),width,height,RGBAFormat);
  map.minFilter = map.magFilter = LinearFilter;
  map.needsUpdate = true;
  return map;
}

export function updateCircuit(map,seconds) {
  const frame = Math.floor(seconds*30);
  if (map.userData.frame===frame) return;
  map.userData.frame = frame;
  const time = frame/30;
  const head = Math.floor((time*48+92)%310);
  const data = map.image.data;
  data.set(base);
  // The second circuit pattern stays unlit.
  pulse(data,head-24);
  for (let tile=2;tile<tileCount;tile++) {
    telemetry(data,width,tile*80+8,time*.46+(tile-2)*.87,tile%2===1);
  }
  map.needsUpdate = true;
}

function pulse(data,head) {
  for (let x=Math.max(20,head-52);x<=Math.min(236,head+12);x++) {
    const center = route(x);
    const gain = Math.exp(-Math.abs(x-head)/(x<head ? 19 : 4));
    for (let y=Math.floor(center)-12;y<=center+12;y++) {
      const index = 4*((y+8)*width+x)+1;
      data[index] = Math.min(255,base[index]+430*gain*clamp(1-Math.abs(y-center)/12));
    }
  }
}
