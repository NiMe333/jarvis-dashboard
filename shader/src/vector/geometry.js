import { turn } from "./shapes.js";

// Convert angular velocity to SVG animation duration. The original housing
// advances at twice the speed of the rest of the reactor.
export const period = velocity => turn / (1.65 * velocity);
export const outerPeriod = velocity => period(2 * velocity);
const driftA = outerPeriod(.01932);
const driftB = outerPeriod(-.0161);
const clockwise = outerPeriod(.0644);
const counter = outerPeriod(-.09338);
const panelSpin = period(-.0124);
const counterSpin = period(.0091);

// Angles and spans in radians. Negative periods rotate counterclockwise.
// inner radius, outer radius, angle, span, palette key, seconds per turn, intensity
export const housing = [
  [172, 212.5, 0.58, 0.74, "ice", driftA / 1.38, 0.98],
  [175, 212, 1.28, 0.54, "ice", driftA / 1.38, 0.9],
  [176, 209, 2.16, 0.68, "gold", driftB / 1.42, 0.92],
  [173, 213, 2.93, 0.6, "gold", driftB / 1.42, 0.88],
  [170, 216, 3.7, 0.8, "ice", driftA / 1.38, 0.94],
  [174, 214, 4.52, 0.58, "gold", driftB / 1.42, 0.88],
  [177, 210, 5.28, 0.64, "gold", driftB / 1.42, 0.9],
  [171, 215, 6.06, 0.62, "ice", driftA / 1.38, 0.9],
  [219, 234, 1.08, 0.25, "gold", driftB, 0.72],
  [216, 231, 2.76, 0.22, "gold", driftA, 0.68],
  [221, 237, 4.38, 0.28, "gold", driftB, 0.74],
  [217.5, 232.5, 5.92, 0.21, "gold", driftA, 0.66],
  [223, 267.5, 0.18, 0.76, "ice", driftB, 0.92],
  [226, 274, 1.78, 0.68, "ice", driftA, 0.86],
  [221, 266, 3.42, 0.82, "ice", driftB, 0.9],
  [229, 271, 5.04, 0.62, "ice", driftA, 0.84],
  [234, 267, 2.54, 0.34, "gold", driftB, 0.7],
  [230, 265, 4.16, 0.4, "ice", driftA, 0.74],
  [281, 323, 0.72, 0.98, "ice", driftA, 0.84],
  [281, 323, 3.86, 1.14, "ice", driftA, 0.74],
  [287.5, 312, 2.26, 0.7, "blue", driftB, 0.56],
  [287.5, 312, 5.4, 0.62, "blue", driftB, 0.54],
  [318, 354, 1.98, 0.86, "cyan", driftB, 0.3],
  [327, 365, 4.7, 0.48, "ice", driftA, 0.38],
  [313, 358, 5.7, 1.34, "ice", driftA, 0.84],
  [321, 345, 2.98, 0.44, "gold", driftB, 0.66],
  [354, 421, 0.38, 0.46, "ice", driftA, 0.94],
  [361, 407, 1.48, 0.3, "ice", driftB, 0.72],
  [359, 413, 2.28, 0.64, "gold", driftB, 0.92],
  [348, 418, 3.62, 0.38, "ice", driftA, 0.88],
  [364, 425, 5.18, 0.54, "gold", driftB, 0.9],
];

// inner radius, outer radius, angle, span, palette key, seconds per turn, filament phase
export const panels = [
  [234, 263, 0.92, 0.42, "cyan", panelSpin, 7],
  [245, 274, 3.58, 0.36, "amber", counterSpin, 7.8],
  [285, 337.5, 0.25, 0.54, "cyan", panelSpin, 0.8],
  [285, 337.5, 2.18, 0.38, "amber", counterSpin, 1.7],
  [285, 337.5, 3.82, 0.46, "cyan", panelSpin, 2.5],
  [285, 337.5, 5.38, 0.34, "amber", counterSpin, 3.2],
  [347.5, 442.5, 0.22, 0.56, "cyan", panelSpin, 4.2],
  [355, 424, 1.52, 0.34, "amber", counterSpin, 5.1],
  [350, 452.5, 2.72, 0.44, "cyan", panelSpin, 6],
  [346, 434, 4.02, 0.62, "amber", counterSpin, 6.9],
  [359, 457.5, 5.42, 0.3, "cyan", panelSpin, 8.1],
];

// radius, width, angle, span, palette key, seconds per turn
export const rails = [
  [239, 3.51, 0.12, 0.72, "cyan", clockwise],
  [239, 1.716, 2.76, 0.34, "ice", clockwise],
  [253, 2.34, 1.44, 0.5, "amber", counter],
  [253, 2.964, 4.48, 0.86, "blue", counter],
  [271, 4.29, 3.12, 0.62, "cyan", clockwise],
  [271, 1.56, 5.74, 0.3, "gold", clockwise],
  [151, 3.744, 1.1, 0.34, "ice", outerPeriod(.22)],
  [163.5, 4.056, 4.2, 0.38, "gold", outerPeriod(-.18)],
  [186, 1.638, 1.3, 0.26, "ice", clockwise],
  [193, 1.404, 2.94, 0.22, "cyan", counter],
  [199, 1.56, 4.52, 0.24, "gold", clockwise],
  [205, 1.326, 6.02, 0.2, "ice", counter],
  [237, 6.24, 0.88, 0.3, "gold", counter],
  [253, 5.46, 2.6, 0.26, "amber", clockwise],
  [261, 5.07, 4.18, 0.34, "gold", counter],
  [327, 3.12, 2.26, 0.7, "amber", driftB],
  [327, 2.34, 5.4, 0.62, "gold", driftB],
  [335, 7.8, 0.3, 0.46, "ice", counter],
  [335, 5.46, 2.72, 0.25, "cyan", counter],
  [335, 7.02, 3.88, 0.58, "ice", counter],
  [335, 3.9, 5.88, 0.18, "amber", counter],
  [311, 3.12, 0.28, 0.18, "gold", outerPeriod(.156)],
  [349, 3.9, 4.46, 0.26, "ice", outerPeriod(-.120)],
  [369, 2.73, 2.34, 0.22, "ice", outerPeriod(.092)],
  [283, 1.404, 0.96, 0.34, "ice", clockwise],
  [289.5, 1.716, 3.76, 0.46, "cyan", counter],
  [296, 1.56, 5.64, 0.3, "gold", clockwise],
  [417, 5.46, 2.46, 0.18, "gold", driftB],
  [423, 5.07, 5.02, 0.16, "amber", driftB],
];

// radius, highlight width, angle, span, palette key, seconds per turn
export const transitions = [
  [274, 5, .44, .38, "amber", counter],
  [279, 5, 3.42, .30, "amber", clockwise],
  [419, 4, .38, .34, "cyan", driftA],
  [412, 4, 2.28, .44, "amber", driftB],
  [423, 4, 5.18, .36, "amber", driftB],
];

// radius, angle, palette key, seconds per turn
export const nodes = [
  [153, 0.18, "ice", 0],
  [156, 2.28, "cyan", 0],
  [154, 4.06, "gold", 0],
  [166, 5.46, "ice", 0],
  [253, 2.62, "gold", clockwise],
  [274, 0.44, "amber", counter],
  [253, 2.1, "gold", 0],
  [308, 0.1, "ice", counter],
  [314, 0.22, "cyan", counter],
  [353, 3.52, "amber", clockwise],
  [360, 3.66, "ice", clockwise],
  [343, 0.72, "ice", counter],
  [357, 1.44, "cyan", clockwise],
  [371, 2.66, "amber", counter],
  [349, 4.38, "ice", clockwise],
  [376, 5.82, "cyan", counter],
];

// radius, angle, span, width, palette key, seconds per turn, highlight, node radius
const drift = period(.05635);
export const streaks = [
  [352.5, .12, .34, 7, "ice", -drift, "ice", 5.45],
  [352.5, 3.48, .27, 5.5, "cyan", drift, "ice"],
  [337.5, 1.94, .44, 10, "gold", drift, "white", 5.95],
  [317.5, 4.12, .34, 8.5, "amber", -drift/.82, "gold"],
  [292.5, 4.8, .29, 6.5, "ice", -drift, "ice"],
  [267.5, 3.62, .35, 8.5, "gold", -drift, "white", 5.2],
  [246, .86, .28, 7, "amber", drift/.74, "gold"],
  [223.5, 5.45, .28, 6.5, "gold", drift, "white", 4.95],
  [186, .4, .19, 2.4, "ice", period(.094), "ice"],
  [208, 2.82, .23, 2.3, "gold", -drift/.42, "white"],
  [234, 4.68, .21, 2.7, "gold", drift/.55, "white"],
  [268, 1.36, .25, 2.5, "ice", -drift/.36, "ice"],
  [308, 5.36, .25, 2.8, "amber", drift/.70, "gold"],
];
