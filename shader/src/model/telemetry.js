// Simulated instruments, drawn into the green channel of the shared alpha map.
const digits = [0x3f,0x06,0x5b,0x4f,0x66,0x6d,0x7d,0x07,0x7f,0x6f];
const segments = [
  [2,30,15,4],[15,17,4,15],[15,2,4,15],[2,0,15,4],
  [0,2,4,15],[0,17,4,15],[2,15,15,4],
];

export function instrumentGrid(x,y) {
  if (x<2 || x>253 || y<2 || y>61) return .56;
  if (x===70 || (y>55 && x%12<2)) return .46;
  if (x>70 && (x%24===0 || y%12===0)) return .21;
  return .075;
}

export function telemetry(data,width,offset,time,spectrum) {
  function box(x,y,w,h,alpha) {
    for (let j=y;j<y+h;j++) {
      let p = ((offset+j)*width+x)*4+1;
      for (let i=0;i<w;i++,p+=4) data[p] = Math.max(data[p],alpha);
    }
  }
  function digit(x,n) {
    segments.forEach(([dx,dy,w,h],i) => {
      if (digits[n] & (1<<i)) box(x+dx,16+dy,w,h,246);
    });
  }

  const signal = t => .5+.26*Math.sin(t*3)+.14*Math.sin(t*8)+.08*Math.sin(t*19);
  let level = signal(time);
  if (spectrum) {
    level = 0;
    for (let i=0;i<17;i++) {
      const amplitude = signal(time*.83+i*.31)*(.65+.35*Math.sin(i*.18));
      level = Math.max(level,amplitude);
      const h = Math.round(41*amplitude);
      box(78+i*10,8,7,h,143);
      box(78+i*10,10+h,7,3,255);
    }
  } else {
    for (let x=78;x<244;x++) {
      const y = Math.round(9+42*signal(time-(243-x)/40));
      box(x,7,1,y-7,50);
      box(x,y-1,1,3,225);
      if (x===243) box(x-3,y-3,7,7,255);
    }
  }
  const value = Math.round(99*level);
  digit(10,Math.floor(value/10));
  digit(34,value%10);
  box(57,16,5,5,255);
  for (let i=0;i<9;i++) box(9+6*i,7,4,4,i<level*9 ? 235 : 60);
}
