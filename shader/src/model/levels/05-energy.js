import { polar } from "../mesh.js";
import { dataTraces } from "./data-traces.js";
import { turn } from "../helpers.js";

export function energy(batch, { glow }) {
  // Radius, inclination, position angle, period, start angle, length, color.
  const paths = [
    [431,1.28,.405,-116,2.96,2.52,"amber"],
    [413,1.23,.38,-119,-.24,2.32,"amber"],
    [426,1.19,1.39,186,.81,1.68,"cyan"],
    [441,.46,.88,194,1.37,1.38,"cyan"],
    [427,.52,.78,187,4.58,1.52,"amber"],
  ];
  paths.forEach(([r,tilt,roll,time,a,span,key],i) => {
    const mesh = batch("energy",time,tilt,roll);
    trail(mesh,r,a,span,key,i<2 ? 3.2 : 1.95,i%2 ? .81 : .21,glow);
  });

  dataTraces(batch);
  // Frame the sphere in profile with two opposing meridian arcs.
  const meridian = batch("energy",172,1.27,1.44);
  trail(meridian,451,1.55,1.65,"cyan",1.85,.29,glow);
  trail(meridian,451,1.55+Math.PI,1.65,"amber",1.85,.71,glow);
}

// A circular cross-section follows the tangent. The ends taper to points,
// while the moving highlight bulges slightly and fades into the tail.
function trail(mesh,r,a,span,key,radius,head,glow) {
  const steps = mesh.curveSteps(r+18,span,Math.ceil(span*8));
  const light = key==="amber" ? "gold" : "ice";
  const tube = [], radial = [], axial = [];
  for (let i=0;i<=steps;i++) {
    const u = i/steps;
    const t = a+span*(u-.5);
    const flare = Math.exp(-((u-head)**2)*420);
    const fade = Math.sin(Math.PI*u)**.38;
    const size = radius*fade*(1+.48*flare);
    const tint = flare>.62 ? "white" : radius>3 || flare>.12 ? light : key;
    const row = [];
    for (let j=0;j<6;j++) {
      const phi = turn*j/6;
      row.push([polar(r+size*Math.cos(phi),t,size*Math.sin(phi)),tint,fade*(.49+.3*flare)]);
    }
    tube.push([...row,row[0]]);
    // Cross the soft light in two planes so it also shows in profile.
    if (glow) {
      const reach = 5*radius+flare*10;
      const center = [polar(r,t,0),key,glow*fade*(.18+.32*flare)];
      radial.push([[polar(r-reach,t,0),key,0],center,[polar(r+reach,t,0),key,0]]);
      axial.push([[polar(r,t,-reach),key,0],center,[polar(r,t,reach),key,0]]);
    }
  }
  mesh.strip(tube);
  if (glow) {
    mesh.strip(radial);
    mesh.strip(axial);
  }
}
