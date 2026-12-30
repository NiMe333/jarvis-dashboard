import { dials } from "../dials.js";

// Independent seed preserves the original pattern when inner rings change.
export function outerRings(batch) {
  dials(batch, "outerRings", [
    [231, -.64, .52, -124],
    [273, .2, -.25, 146],
    [315, .61, -.58, -113],
    [395, .92, .28, 191],
  ], 1457106662);
}
