// Scroll is the only clock. The stop positions belong to the editorial layout,
// independent of the distances travelled by the lens or its subject.
export const stops = [0, 0.292, 0.535, 0.666, 0.759, 0.81, 0.862, 1];
export const phaseOf = (p: number) => {
  const t = p / 7;
  let i = 0;
  while (i < 6 && t > stops[i + 1]) i++;
  return i + (t - stops[i]) / (stops[i + 1] - stops[i]);
};
export function smooth(t: number, a: number, b: number) {
  const x = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return x * x * (3 - 2 * x);
}
export const focusHold = (t: number) => t >= 0.642 && t <= 0.736;
export const impact = 0.945;
export const sceneTime = (t: number) =>
  t < 0.642 ? t : 0.642 + Math.max(0, t - 0.736);
export const fov = 21;
export const stageFov =
  (2 * Math.atan((Math.tan((fov * Math.PI) / 360) * 4) / 3) * 180) / Math.PI;
export const distance = 2.55 / Math.tan((fov * Math.PI) / 360);
// The bottle falls in two stages. Time stops in the suspended garden,
// including the suspended liquid, flowers, light and dust.
export function altitude(p: number) {
  const t = p / 7;
  const f = Math.max(0, Math.min(1, (t - 0.245) / 0.397));
  const g = Math.max(0, Math.min(1, (t - 0.736) / (impact - 0.736)));
  return (
    32 * (1 - f * f * (2 - f * f)) +
    8 * (1 - g * g * (2 - g * g)) +
    0.046 * Math.sin(Math.PI * smooth(t, impact, impact + 0.018)) ** 2
  );
}
// t, bearing and pitch in degrees, lens magnification, target x/y, bank.
// The target refers to a point on the actual bottle, in world units.
const keys = [
  [0, 12, 6, 1.015, 0, -0.01, -4],
  [0.048, 3, 4, 1.06, 0, 0.035, -1],
  [0.101, 20, 55, 0.98, 0, -0.1, 5],
  [0.133, 89, 34, 0.915, 0, -0.07, 7],
  [0.178, 180, 11, 0.965, 0, 0.04, 1],
  [0.214, 270, -7, 0.91, 0, 0.07, -7],
  [0.26, 347, -13, 0.88, 0, 0.09, -4],
  [0.292, 380, 6, 0.925, 0, 0.035, 2],
  [0.348, 405, 50, 0.815, 0, 0.61, 8],
  [0.381, 415, 84, 1.08, 0, 0.43, 5],
  [0.423, 444, 10, 0.895, 0, -0.06, -5],
  [0.467, 474, -83, 1.07, 0, -0.28, -9],
  [0.498, 523, -45, 0.92, 0, -0.13, -4],
  [0.535, 572, -9, 0.9, 0, 0.015, 3],
  [0.586, 632, 21, 1.05, 0, 0.055, 7],
  [0.627, 687, 8, 0.935, 0, -0.07, -2],
  [0.644, 704, 6, 0.895, 0, 0, -3],
  [0.666, 738, 11, 0.9, 0, 0, 2],
  [0.687, 819, 19, 0.87, 0, -0.06, 5],
  [0.704, 900, 7, 0.91, 0, 0, 0],
  [0.721, 989, -13, 0.91, 0, 0, -4],
  [0.744, 1062, 31, 1.24, 0, 0.63, -2],
  [0.759, 1094, 25, 2.27, 0, 1.52, 0],
  [0.778, 1107, 14, 2.02, 0.19, 1.35, 3],
  [0.81, 1115, -10, 1.91, 0.97, -1.39, 6],
  [0.828, 1105, -13, 1.75, 0.86, -1.38, 2],
  [0.862, 1080, 0, 1.82, 0, -0.48, 0],
  [0.877, 1075, 1, 1.73, 0, -0.46, -2],
  [0.909, 1042, 24, 0.85, 0, 0.21, -7],
  [0.935, 1063, 10, 0.94, 0, -0.17, 1],
  [impact, 1073, 6, 0.985, 0, -0.132, 0],
  [0.963, 1088, 4, 0.955, 0, -0.125, 0],
  [1, 1080, 5, 0.856, 0, -0.14, 0],
];
for (const k of keys) for (const j of [1, 2, 6]) k[j] *= Math.PI / 180;
const tangents = keys.map((key, i) =>
  key.map((v, j) => {
    if (!i || i === keys.length - 1) return 0;
    const a = keys[i - 1],
      b = keys[i + 1];
    const left = (v - a[j]) / (key[0] - a[0]),
      right = (b[j] - v) / (b[0] - key[0]);
    return left * right <= 0 ? 0 : (2 * left * right) / (left + right);
  }),
);
export function sampleFlight(p: number, out: Float64Array) {
  const time = Math.max(0, Math.min(1, p / 7));
  let i = 0;
  while (i < keys.length - 2 && keys[i + 1][0] < time) i++;
  const a = keys[i],
    b = keys[i + 1],
    span = b[0] - a[0],
    t = (time - a[0]) / span;
  const mix = t * t * (3 - 2 * t),
    u = t * (1 - t);
  for (let j = 1; j < a.length; j++) {
    out[j - 1] =
      a[j] +
      (b[j] - a[j]) * mix +
      span * u * ((1 - t) * tangents[i][j] - t * tangents[i + 1][j]);
  }
  return out;
}
