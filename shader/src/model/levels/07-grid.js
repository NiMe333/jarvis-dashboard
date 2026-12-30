import { polar } from "../mesh.js";
import { repeat, turn } from "../helpers.js";

export function gridAndBackground(batch) {
  const background = batch("background");
  background.sweep(0,turn,"base",[[0,-460,1],[490,-460,1]]);
  const grid = batch("grid",135);
  repeat(24,a => {
    grid.beam(polar(60,a,-15),polar(270,a,-56),.8,"cyan",.06);
    grid.arc(192,a,.21,.9,-50,"amber",.22);
  });
}
