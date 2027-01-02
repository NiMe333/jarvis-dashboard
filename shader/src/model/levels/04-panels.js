import { polar } from "../mesh.js";
import { glassEdge, glassFace } from "../glass.js";
import { noise, repeat } from "../helpers.js";

// Each fragment is a curved strip of glass with its own rim and etched traces.
// The profile runs in depth so the plates remain visible from oblique views.
export function panels(batch) {
  const rng = noise(713);
  const belts = [
    [396,1.25,.13,182,[.26,1.32,2.4,3.46,4.41,5.46]],
    [362,.82,-.63,-159,[.16,1.19,3.25,4.32,5.46],2.2],
    [330,-.93,.91,123,[.86,2.05,3.36,4.59,5.91]],
    [282,.44,-.36,-105,[.63,2.22,3.83,5.31],undefined,"amber"],
    [390,-1.03,1.34,195,[.15,1.31,3.9,5.12],2.61],
    [145,.61,-.33,71,[.68,2.18,3.89,5.4]],
  ];
  for (const [radius,tilt,roll,time,angles,accent,pairColor = "cyan"] of belts) {
    const scans = [];
    const mesh = batch("panels",time,tilt,roll,{animate({color},seconds,opacity) {
      // A soft scan travels along one etched ridge at a time on each belt.
      const sweep = seconds*.49+roll;
      for (const {start,angles} of scans) {
        for (let i=0;i<angles.length;i++) {
          const gain = Math.exp(78*(Math.cos(angles[i]-sweep)-1));
          const alpha = opacity*(.22+.78*gain);
          color.setW(start+2*i,alpha);
          color.setW(start+2*i+1,alpha);
        }
      }
      color.needsUpdate = true;
    }});
    const { arc,dot } = mesh;
    for (const a of angles) {
      const r = radius + rng()*18;
      const span = .25+rng()*.24;
      const z = rng()*50-25;
      const h = Math.min(37,r*.11)*(.52+rng()*.5);
      const edge = glassFace(mesh,r,a,span,z,h,"cyan");
      arc(edge,a,span,1.3,z+h,"ice",.62,6);
      arc(edge,a,span,1,z-h,"cyan",.45);
      const steps = mesh.curveSteps(r,span,4);
      const angles = Array.from({length:steps+1},(_,i) => a+span*.85*(i/steps-.5));
      const start = mesh.strip(angles.map(t => [
        [polar(r,t,z-1.2),"cyan",.22],
        [polar(r,t,z+1.2),"ice",.22],
      ]));
      scans.push({start,angles});
      arc(edge,a+span*.23,span*.32,2,z+h,"cyan",.84,10);
      etch(mesh,r,a,span,z,h,"ice",.42,[-.5,.5]);
      etch(mesh,r,a,span,z,h,"ice",.22);
      dot(polar(edge,a-span/2,z+h),1.9,"ice",.75);
      for (let i=0;i<9;i++) {
        arc(r,a+(rng()-.5)*span,.015+rng()*.05,1,z+(rng()-.5)*h,"cyan",.26);
      }
    }
    if (accent !== undefined) compactPanel(mesh,radius,accent,.32,26);
    // Stagger a smaller pair between the original panels on each orbit.
    const middle = angles.length >> 1;
    for (const i of [0,middle]) {
      const a = (angles[i]+angles[i+1])/2;
      compactPanel(mesh,radius*.91,a,.29,Math.min(24,radius*.1),pairColor);
    }
  }

  // Cross two staggered orbits near the outer shell to cover the side views.
  const equator = batch("panels",214,.24,.31);
  const meridian = batch("panels",-187,1.39,1.37);
  repeat(4,(a,i) => {
    compactPanel(equator,406,a+.36,.39,i%2 ? 31 : 25);
    compactPanel(meridian,399,a+.88,.36,i%2 ? 26 : 34);
  });
  compactPanel(equator,375,1.14,.33,27);
  compactPanel(meridian,370,4.81,.33,27);
}

// Etched lines follow the glass fold and share vertices at the crease.
function etch(mesh,r,a,span,z,h,color,alpha,offsets = [-.21,.18]) {
  const edge = glassEdge(r,h);
  for (const delta of offsets) {
    const t = a+delta*span;
    mesh.strip([-1,1].map(side => [
      [polar(edge,t+side*.5/edge,z-h),color,alpha],
      [polar(r,t+side*.5/r,z),color,alpha],
      [polar(edge,t+side*.5/edge,z+h),color,alpha],
    ]));
  }
}

// Keep the accents independent of the seeded cyan panel layout.
function compactPanel(mesh,r,a,span,h,color = "amber") {
  const light = color === "cyan" ? "ice" : "gold";
  const edge = glassEdge(r,h);
  const steps = mesh.curveSteps(r,span,2);
  mesh.strip(Array.from({length:steps+1},(_,i) => {
    const t = a+span*(i/steps-.5);
    return [
      [polar(edge,t,-h),color,.78],
      [polar(edge,t,2-h),color,.22],
      [polar(r,t,0),color,.055],
      [polar(edge,t,h-2),color,.19],
      [polar(edge,t,h),light,.88],
    ];
  }));
  etch(mesh,r,a,span,0,h,light,.32);
  mesh.arc(edge,a+span*.19,span*.37,2,h,light,.88,10,true);
  mesh.arc(edge,a-span*.23,span*.28,1.8,-h,color,.94);
  for (const offset of [-.08,0,.08]) mesh.arc(r,a+offset,.045,1.5,0,light,.44);
}
