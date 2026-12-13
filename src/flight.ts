// Frames are measured in chapters. The camera travels in world space around
// the falling centre, independently of the movement imparted by the visitor.
// chapter | azimuth, elevation, magnification | framing x,y | spin, pitch, bank
const keys = [
  [0, 0, 0.105, 0.95, 0, 0.055, 0, 0.03, -0.17],
  [0.24, -0.13, 0.36, 0.83, 0.15, 0.33, 0.12, 0.01, 0.04],
  [0.62, -0.52, 0.78, 0.7, 0.05, -0.26, 0.18, -0.08, 0.45],
  [1, -0.42, 0.38, 0.8, -0.18, 0.04, 0.27, -0.09, 0.22],
  [1.25, -0.25, 0.16, 0.75, -0.24, 0.28, 0.29, -0.05, 0.05],
  [1.63, 0.24, -0.08, 0.72, 0.02, -0.36, 0.06, 0.06, -0.46],
  [2, 0.46, -0.26, 0.79, 0.22, 0.02, 0.1, 0.12, -0.2],
  [2.39, 0.03, -0.64, 0.68, 0.28, 0.42, -0.13, 0.08, -0.32],
  [2.68, -0.45, -0.18, 0.72, -0.08, 0.1, 0.24, -0.14, 0.22],
  [2.92, -0.29, 0.17, 0.8, 0.0, -0.47, 0.22, 0.0, 0.0],
  [3, -0.23, 0.19, 0.82, 0.0, -0.4, 0.21, 0.0, 0.0],
  [3.24, 0.08, 0.38, 0.88, 0.02, -0.23, 0.19, 0.0, 0.0],
  [3.62, 0.48, 0.78, 1.27, -0.15, -1.08, 0.17, 0.03, -0.12],
  [4, 0.19, 0.3, 2.12, -0.3, -2.88, 0.11, 0.02, -0.11],
  [4.46, -0.59, 0.1, 1.3, 0.17, -0.19, 0.3, -0.02, 0.21],
  [4.72, -0.12, -0.32, 1.48, -0.59, 1.67, 0.18, -0.06, 0.11],
  [5, 0.45, -0.18, 1.92, -1.31, 2.58, 0.08, -0.07, 0.11],
  [5.42, 0.69, 0.12, 1.38, -0.45, 0.58, -0.02, 0.03, -0.13],
  [6, 0, 0.01, 1.75, 0, 0.86, 0.235, 0.015, 0],
  [6.34, -0.5, 0.39, 1.07, 0.14, 0.23, 0.39, -0.04, 0.32],
  [6.62, -0.81, 0.22, 0.67, -0.18, 0.41, 0.53, 0.03, 0.46],
  [6.91, -0.1, -0.06, 0.78, 0.09, -0.34, 0.08, 0.07, -0.09],
  [7, -0.04, 0.11, 0.81, 0.07, -0.21, 0.04, 0.01, -0.04],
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
