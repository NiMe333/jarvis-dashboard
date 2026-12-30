export const turn = 2 * Math.PI;

// Seeded details stay in place when the palette or opacity changes.
export function noise(seed) {
  return () => {
    seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export function repeat(count,draw) {
  for (let i=0;i<count;i++) draw(i*turn/count,i);
}
