// Both ring levels use the same shallow fold and translucent edge gradient.
export const glassEdge = (radius,halfHeight) => radius-halfHeight*.28;

export function glassFace(mesh,r,a,span,z,h,color) {
  const edge = glassEdge(r,h);
  mesh.sweep(a,span,color,[[edge,z-h,.22],[r,z,.055],[edge,z+h,.19]]);
  return edge;
}
