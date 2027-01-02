import { polar } from "../mesh.js";
import { Vector3 } from "three";
import { turn } from "../helpers.js";
import { signalCycle } from "../signals.js";
import { coreGrid } from "./core-grid.js";

const radius = 384;

// A triangular cross-section keeps each wire visible in profile.
function wire(mesh,p,q) {
  const side = new Vector3().crossVectors(p,q).normalize();
  const steps = mesh.curveSteps(radius,p.angleTo(q),1);
  mesh.strip(Array.from({length:steps+1},(_,i) => {
    const center = p.clone().lerp(q,i/steps).setLength(radius);
    const top = [center.clone().setLength(radius+1),"cyan",.13];
    const base = center.setLength(radius-.55);
    return [
      top,
      [base.clone().addScaledVector(side,.95),"cyan",.06],
      [base.clone().addScaledVector(side,-.95),"cyan",.06],
      top,
    ];
  }));
}

function junction(mesh,p,warm) {
  const color = warm ? "amber" : "cyan";
  const size = warm ? 2.4 : 1.8;
  const corners = [[1,1,1],[1,-1,-1],[-1,1,-1],[-1,-1,1]]
    .map(([x,y,z]) => p.clone().addScaledVector(new Vector3(x,y,z),size));
  for (let i=0;i<4;i++) mesh.triangle(corners[i],corners[(i+1)%4],corners[(i+2)%4],color,.21);
}

// A single camera-facing ripple shares the backdrop's draw call. Its narrow
// crest leads a soft trailing edge, then fades before the next cycle.
function backdrop(batch) {
  const background = batch("background",0,0,0,{billboard:true,animate});
  // A soft falloff prevents a visible edge when rotating the model.
  background.strip(Array.from({length:33},(_,i) => [
    [polar(0,i*turn/32,0),"base",.6],
    [polar(245,i*turn/32,0),"blue",.13],
    [polar(490,i*turn/32,0),"blue",0],
  ]));
  const steps = background.curveSteps(460,turn,90);
  const directions = Array.from({length:steps+1},(_,i) => polar(1,i*turn/steps,0));
  const profile = [[-19,"cyan",0],[-3,"cyan",.42],[0,"ice",1.7],[2,"cyan",0]];
  const start = background.strip(directions.map(() =>
    profile.map(([,role]) => [new Vector3(),role,0])));
  let idle = false;
  function animate({position,color},seconds,opacity) {
    const t = Math.min(1,(seconds%signalCycle)/3.6);
    if (idle && t===1) return;
    idle = t===1;
    const radius = 20+440*t*(1.35-.35*t);
    const fade = Math.min(1,t*10)*(1-t*t)**2;
    for (let i=0;i<directions.length;i++) {
      const {x,y} = directions[i];
      for (let j=0;j<profile.length;j++) {
        const index = start+i*profile.length+j;
        const r = radius+profile[j][0];
        position.setXY(index,r*x,r*y);
        color.setW(index,Math.min(1,opacity*fade*profile[j][2]));
      }
    }
    position.needsUpdate = color.needsUpdate = true;
  }
}

export function gridAndBackground(batch) {
  backdrop(batch);
  const grid = batch("grid",184,.39,-.27);

  // Join adjacent face centers of the geodesic sphere. Each shared edge
  // produces one wire, closing the hexagons and twelve pentagons.
  const {vertices,faces,edges} = coreGrid(2);
  const degree = new Uint8Array(vertices.length);
  for (const [a,b] of edges) {
    degree[a]++;
    degree[b]++;
  }
  const neighbors = new Map();
  for (const [a,b,c] of faces) {
    const p = vertices[a].clone().add(vertices[b]).add(vertices[c]).setLength(radius);
    // Accent the junctions where three hexagons meet.
    junction(grid,p,degree[a]===6 && degree[b]===6 && degree[c]===6);
    for (const [u,v] of [[a,b],[b,c],[c,a]]) {
      const key = Math.min(u,v)*vertices.length+Math.max(u,v);
      const q = neighbors.get(key);
      if (q) wire(grid,p,q);
      else neighbors.set(key,p);
    }
  }
}
