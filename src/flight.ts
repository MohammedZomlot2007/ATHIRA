// All six chapters use a single clock. Values are glass-space units, radians
// are converted only at authoring boundaries. No global scroll interception.
export const stops = [0, 0.265, 0.495, 0.67, 0.825, 1];
export const ids = ["fragrance", "ocean", "rose", "emerald", "noir", "design"];
export const fov = 21,
  impact = 0.947,
  splash = 0.214;
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export function smooth(t: number, a: number, b: number) {
  const x = clamp((t - a) / (b - a));
  return x * x * (3 - 2 * x);
}
export const focusHold = (t: number) => t >= 0.287 && t <= 0.389;
export const worldTime = (t: number) =>
  Math.min(t, 0.287) + Math.max(0, t - 0.389);
export function altitude(t: number) {
  const q = clamp((t - 0.083) / 0.204),
    r = clamp((t - 0.389) / (impact - 0.389));
  return (
    25 * (1 - q * q) ** 2 +
    8 * (1 - r * r) ** 2 +
    0.046 * Math.sin(Math.PI * smooth(t, impact, impact + 0.023)) ** 2
  );
}
export function phase(t: number) {
  let i = 0;
  while (i < 4 && t > stops[i + 1]) i++;
  return i + clamp((t - stops[i]) / (stops[i + 1] - stops[i]));
}
// time, yaw, pitch, lens distance, target x & y, bank, vertical field of view
const path = [
  [0, 11, 5, 14.34, 0, -0.02, 7, 21],
  [0.014, 6, 4, 13.8, 0, -0.045, 4, 21],
  [0.039, -4, 0, 5.04, 0, -0.415, -2, 20],
  [0.046, -3, 2, 5.12, 0, -0.355, -3, 20],
  [0.064, 10, 24, 8.18, 0, 1.46, 0, 21],
  [0.085, 19, 77, 5.59, 0, 2.05, -5, 20],
  [0.097, 25, 83, 5.44, 0, 2.07, -7, 20],
  [0.127, 79, 45, 14.4, 0, 0.28, -4, 22],
  [0.144, 125, 18, 13.05, 0, 0.06, -2, 22],
  [0.174, 180, 0, 11.7, 0.28, -0.46, 0, 22],
  [0.19, 206, -18, 12.02, 0, -0.5, 2, 23],
  [0.214, 248, -69, 12.81, 0, -0.31, 6, 24],
  [0.244, 325, -18, 14.48, 0, 0.012, 3, 22],
  [0.265, 351, -6, 14.27, 0, 0, 1.7, 22],
  [0.287, 359, 3, 14.47, 0, 0.02, 0, 22],
  [0.314, 425, 18, 13.3, 0, 0.07, -4, 23],
  [0.345, 533, -20, 12.93, 0, -0.08, -3, 24],
  [0.372, 631, -31, 13.42, 0, -0.17, 5, 24],
  [0.389, 682, 6, 14.44, 0, 0.12, 7, 22],
  [0.422, 720, 1, 11.1, 0.36, -0.32, 0, 21],
  [0.452, 742, 12, 13.6, 0, -0.01, -4, 22],
  [0.483, 731, 8, 14.68, 0, 0.035, -3, 21],
  [0.495, 726, 7, 14.58, 0, 0.02, -2, 21],
  [0.518, 731, 5, 14.65, 0, 0, 0, 21],
  [0.552, 802, 27, 13.7, 0, 0.09, -7, 23],
  [0.585, 900, 0, 11.65, -0.26, -0.24, -1, 22],
  [0.613, 962, -27, 13.54, 0, -0.04, 5, 23],
  [0.65, 1059, 6, 14.9, 0, 0.09, 4, 21],
  [0.67, 1068, 8, 14.6, 0, 0, 3, 21],
  [0.69, 1079, 6, 14.81, 0, 0, 1, 21],
  [0.72, 1110, 24, 13.48, 0, 0.26, -5, 22],
  [0.75, 1080, 0, 11.6, 0.34, -0.48, 0, 21],
  [0.78, 1053, -15, 13.76, 0, -0.06, 4, 23],
  [0.81, 1069, 6, 14.53, 0, 0.01, 5, 22],
  [0.825, 1074, 5, 14.63, 0, 0.02, 4, 21],
  [0.854, 1088, 3, 14.79, 0, 0, 1, 22],
  [0.884, 1109, -4, 10.16, 0.28, -0.66, -5, 21],
  [0.906, 1102, -10, 12.65, 0.19, -0.48, -3, 21],
  [0.94, 1085, 5, 15, 0, -0.12, 0.9, 21],
  [0.947, 1083, 5, 14.76, 0, -0.13, 0.13, 21],
  [0.964, 1081, 3.8, 15.43, 0, -0.15, 0, 21],
  [1, 1080, 3, 16.4, 0, -0.14, 0, 21],
];
for (const row of path) for (const n of [1, 2, 6]) row[n] *= Math.PI / 180;
const rates = path.map((key, i) =>
  key.map((x, j) => {
    if (!i || i === path.length - 1) return 0;
    const a = path[i - 1],
      b = path[i + 1];
    const l = (x - a[j]) / (key[0] - a[0]),
      r = (b[j] - x) / (b[0] - key[0]);
    return l * r <= 0 ? 0 : (2 * l * r) / (l + r);
  }),
);
export const dives = [0.174, 0.422, 0.585, 0.75];
export function sample(t: number, out = new Float64Array(7), portrait = false) {
  t = clamp(t);
  let i = 0;
  while (i < path.length - 2 && t > path[i + 1][0]) i++;
  const a = path[i],
    b = path[i + 1],
    span = b[0] - a[0],
    u = (t - a[0]) / span;
  for (let j = 1; j < a.length; j++) {
    out[j - 1] =
      a[j] +
      (b[j] - a[j]) * u * u * (3 - 2 * u) +
      span * u * (1 - u) * ((1 - u) * rates[i][j] - u * rates[i + 1][j]);
  }
  // Portrait cameras use a slightly wider lens in the plunge. Keep the
  // seal and reading stops registered with the original product stills.
  if (portrait) {
    const dive = smooth(t, 0.034, 0.081) * (1 - smooth(t, 0.11, 0.146));
    const turn = smooth(t, 0.278, 0.303) * (1 - smooth(t, 0.377, 0.403));
    out[0] += 0.063 * dive - 0.11 * turn;
    out[1] -= 0.084 * turn;
    out[2] *= 1 + 0.097 * dive + 0.068 * turn;
    out[5] *= 0.83;
    out[6] += 0.85 * turn;
  }
  for (const center of dives) {
    const push = 1 - smooth(Math.abs(t - center), 0, 0.035);
    if (push > 0) {
      out[2] += (0.36 - out[2]) * push;
      out[4] -= 0.47 * push;
      out[6] += push * 8;
    }
  }
  return out;
}
