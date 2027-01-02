import { Vector3 } from "three";

// Eight staggered pairs. Each transmission and its echo share the same clock
// as the orbital motion, including when playback is paused or scrubbed.
export const signalCycle = 6.4;
const steps = 12;
const phase = (seconds,slot) => (seconds/signalCycle + slot/8) % 1;

export function signals(startRadius,glow) {
  const links = [];
  const flares = [];

  function connect(mesh,center,slot,color) {
    const normal = center.clone().normalize();
    const u = new Vector3(-normal.y,normal.x,0).normalize();
    const v = new Vector3().crossVectors(normal,u);
    const start = normal.multiplyScalar(startRadius);
    const first = mesh.strip(Array.from({length:steps+1},(_,i) => {
      const p = start.clone().lerp(center,i/steps);
      const point = axis => [p.clone().addScaledVector(axis,1.65),color,1];
      const top = point(u);
      return [top,point(v),point(u.clone().negate()),point(v.clone().negate()),top];
    }));
    links.push({first,slot});
  }

  function flash(mesh,center,slot,color) {
    const first = mesh.vertexCount();
    mesh.dot(center,31,color,.62,true,6);
    flares.push({first,slot});
  }

  function transmit({color},seconds,opacity) {
    for (const {first,slot} of links) {
      const t = phase(seconds,slot);
      const head = t*3.6-.15;
      for (let i=0;i<=steps;i++) {
        const d = head-i/steps;
        const gain = Math.exp(-Math.abs(d)*(d<0 ? 26 : 8));
        const alpha = Math.min(1,opacity*(.085 + 2.25*gain + .3*Math.exp(-5*Math.abs(head-.25))));
        for (let j=0;j<5;j++) color.setW(first+5*i+j,alpha);
      }
    }
    color.needsUpdate = true;
  }

  function receive({color},seconds,opacity) {
    for (const {first,slot} of flares) {
      const d = phase(seconds,slot)*3.6-1.15;
      color.setW(first,opacity*glow*.76*Math.exp(-Math.abs(d)*(d<0 ? 22 : 6)));
    }
    color.needsUpdate = true;
  }
  return {connect,flash,transmit,receive};
}
