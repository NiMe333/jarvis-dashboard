import { polar } from "../mesh.js";
import { glassEdge, glassFace } from "../glass.js";
import { noise, repeat } from "../helpers.js";

// Each fragment is a curved strip of glass with its own rim and etched traces.
// The profile runs in depth so the plates remain visible from oblique views.
export function panels(batch) {
  const rng = noise(713);
  const belts = [
    [396,1.25,.13,182,[.3,1.22,2.44,3.37,4.24,5.63]],
    [362,.82,-.63,-159,[.16,1.15,2.6,3.95,5.22],1.86],
    [330,-.93,.91,123,[.88,2.1,3.22,4.52,5.84]],
    [282,.44,-.36,-105,[.54,2.75,3.91,5.52]],
    [390,-1.03,1.34,195,[.01,1.8,3.25,4.35],2.53],
    [145,.61,-.33,71,[.49,2.54,4.13,5.68]],
  ];
  for (const [radius,tilt,roll,time,angles,accent] of belts) {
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
      for (const delta of [-.5,.5]) {
        const t = a+delta*span;
        beam(polar(edge,t,z-h),polar(r,t,z),1,"ice",.32);
        beam(polar(r,t,z),polar(edge,t,z+h),1,"ice",.32);
      }
      etch(mesh,r,a,span,z,h,"ice",.22);
      dot(polar(edge,a-span/2,z+h),1.9,"ice",.75);
      for (let i=0;i<9;i++) {
        arc(r,a+(rng()-.5)*span,.015+rng()*.05,1,z+(rng()-.5)*h,"cyan",.26);
      }
    }
    if (accent !== undefined) amberPanel(mesh,radius,accent,.32,26);
  }

  // Cross two staggered orbits near the outer shell to cover the side views.
  const equator = batch("panels",214,.24,.31);
  const meridian = batch("panels",-187,1.39,1.37);
  repeat(4,(a,i) => {
    amberPanel(equator,406,a+.36,.39,i%2 ? 31 : 25);
    amberPanel(meridian,399,a+.88,.36,i%2 ? 26 : 34);
  });
}

// Etched lines follow the glass fold and share vertices at the crease.
function etch(mesh,r,a,span,z,h,color,alpha) {
  const edge = glassEdge(r,h);
  for (const delta of [-.21,.18]) {
    const t = a+delta*span;
    mesh.strip([-1,1].map(side => [
      [polar(edge,t+side*.5/edge,z-h),color,alpha],
      [polar(r,t+side*.5/r,z),color,alpha],
      [polar(edge,t+side*.5/edge,z+h),color,alpha],
    ]));
  }
}

// Keep the accents independent of the seeded cyan panel layout.
function amberPanel(mesh,r,a,span,h) {
  const edge = glassEdge(r,h);
  const steps = mesh.curveSteps(r,span,2);
  mesh.strip(Array.from({length:steps+1},(_,i) => {
    const t = a+span*(i/steps-.5);
    return [
      [polar(edge,t,-h),"amber",.78],
      [polar(edge,t,2-h),"amber",.22],
      [polar(r,t,0),"amber",.055],
      [polar(edge,t,h-2),"amber",.19],
      [polar(edge,t,h),"gold",.88],
    ];
  }));
  etch(mesh,r,a,span,0,h,"gold",.32);
  mesh.arc(edge,a+span*.19,span*.37,2,h,"gold",.88,10,true);
  mesh.arc(edge,a-span*.23,span*.28,1.8,-h,"amber",.94);
  for (const offset of [-.08,0,.08]) mesh.arc(r,a+offset,.045,1.5,0,"gold",.44);
}
