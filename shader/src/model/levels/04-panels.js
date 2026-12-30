import { polar } from "../mesh.js";
import { glassFace } from "../glass.js";
import { noise } from "../helpers.js";

// Each fragment is a curved strip of glass with its own rim and etched traces.
// The profile runs in depth so the plates remain visible from oblique views.
export function panels(batch) {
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
    const mesh = batch("panels",time,tilt,roll);
    const { arc,beam,dot } = mesh;
    for (const a of angles) {
      const r = radius + rng()*18;
      const span = .17+rng()*.39;
      const z = rng()*70-35;
      const h = Math.min(37,r*.11)*(.52+rng()*.5);
      const edge = glassFace(mesh,r,a,span,z,h,"cyan");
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
