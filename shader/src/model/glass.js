import { polar } from "./mesh.js";

// Both ring levels use the same shallow fold and translucent edge gradient.
export const glassEdge = (radius,halfHeight) => radius-halfHeight*.28;

// Two curved lips and two end posts leave the middle completely open.
// The signed rise banks the frame in depth with respect to the orbit.
export function openFrame(mesh,r,a,span,halfWidth,rise,color,light,gain = 1) {
  const steps = mesh.curveSteps(r+halfWidth,span,2);
  for (const sign of [-1,1]) {
    const edge = r+sign*halfWidth;
    mesh.strip(Array.from({length:steps+1},(_,i) => {
      const t = a+span*(i/steps-.5);
      return [-1,1].map(s => [polar(edge+s*.85,t,sign*rise),color,.56*gain]);
    }));
    const end = a+sign*span/2;
    mesh.strip([-1,1].map(s => [-1,1].map(k => [
      polar(r+s*halfWidth,end+k*.85/r,s*rise),light,.5*gain,
    ])));
  }
  mesh.arc(r+halfWidth,a-span*.29,span*.36,3,rise,light,.8*gain);
}

export function glassFace(mesh,r,a,span,z,h,color) {
  const edge = glassEdge(r,h);
  mesh.sweep(a,span,color,[[edge,z-h,.22],[r,z,.055],[edge,z+h,.19]]);
  return edge;
}
