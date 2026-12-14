// Camera track in chapter units. The bottle keeps a fixed orientation.
// time | azimuth, elevation, magnification | lens shift x,y | camera bank
const keys = [
  [0, 0.24, 0.12, 1, 0, 0.035, -0.072],
  [0.26, 0.62, 0.48, 0.89, 0, 0.2, 0.04],
  [0.54, 1.22, 0.76, 0.84, 0, -0.1, 0.115],
  [0.76, 1.5707963267948966, 0.34, 0.94, 0, -0.14, 0.053],
  [1, 2.2, 0.205, 0.87, 0, 0.035, 0.02],
  [1.5, 3.141592653589793, 0.055, 0.94, 0, -0.08, 0],
  [2, 4.08, -0.21, 0.88, 0, 0.07, -0.06],
  [2.28, 4.71238898038469, -0.45, 0.86, 0, 0.22, -0.08],
  [2.56, 5.34, -0.83, 0.77, 0, 0.1, -0.09],
  [2.91, 6.0631853071795865, 0.14, 0.89, 0, -0.315, 0],
  [3, 6.283185307179586, 0.19, 0.9, 0, -0.22, 0],
  [3.24, 6.6031853071795865, 0.55, 0.91, 0, -0.12, 0],
  [3.58, 6.283185307179586, 1.555, 1.31, 0, 0, 0],
  [4, 6.623185307179586, 0.42, 2.08, -0.04, -2.77, 0],
  [4.38, 5.663185307179586, -0.06, 1.12, 0, 0.12, 0.04],
  [4.72, 6.283185307179586, -1.55, 1.24, 0, 0, 0],
  [5, 6.923185307179586, -0.35, 1.91, -1.22, 2.65, 0.055],
  [5.42, 7.233185307179586, 0.16, 1.28, -0.36, 0.57, -0.04],
  [6, 6.283185307179586, 0.01, 1.75, 0, 0.86, 0],
  [6.34, 5.5231853071795864, 0.39, 1.06, 0, 0.17, 0.085],
  [6.62, 5.083185307179586, 0.22, 0.82, 0, 0.3, 0.12],
  [6.91, 6.1031853071795865, -0.06, 0.84, 0, -0.22, -0.055],
  [7, 6.443185307179586, 0.11, 0.89, 0, -0.14, -0.012],
];

// Shape-preserving cubic interpolation. A continuing pan keeps its momentum
// through an anchor, while direction reversals ease to zero without overshoot.
const tangents = keys.map((key, i) =>
  key.map((v, j) => {
    if (i === 0 || i === keys.length - 1) return 0;
    const a = keys[i - 1],
      b = keys[i + 1];
    const left = (v - a[j]) / (key[0] - a[0]);
    const right = (b[j] - v) / (b[0] - key[0]);
    return left * right <= 0 ? 0 : (2 * left * right) / (left + right);
  }),
);

export function sampleFlight(p: number, output: Float64Array) {
  let i = 0;
  while (i < keys.length - 2 && keys[i + 1][0] < p) i++;
  const a = keys[i],
    b = keys[i + 1],
    span = b[0] - a[0],
    t = (p - a[0]) / span;
  const mix = t * t * (3 - 2 * t),
    u = t * (1 - t);
  for (let j = 1; j < a.length; j++) {
    output[j - 1] =
      a[j] +
      (b[j] - a[j]) * mix +
      span * u * ((1 - t) * tangents[i][j] - t * tangents[i + 1][j]);
  }
  return output;
}

// Accelerate under gravity, then brake with a continuous tangent. Keep the
// landing point fixed in the scene while the lens moves to the close-ups.
export function altitude(p: number) {
  const t = Math.min(1, p / 2.92);
  const fall = 1 - t * t * (2 - t * t);
  const settle = Math.min(1, Math.max(0, (p - 2.92) / 0.14));
  const lift = Math.max(0, Math.min(1, (p - 3.24) / 0.64));
  return (
    17 * fall +
    0.058 * Math.sin(Math.PI * settle) ** 2 +
    2.8 * lift * lift * (3 - 2 * lift)
  );
}

export const fov = 21;
export const distance = 2.55 / Math.tan((fov * Math.PI) / 360);
