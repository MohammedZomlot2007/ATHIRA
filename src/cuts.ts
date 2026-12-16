import * as T from "three";

// Loft cross-sections from the polished foot to the neck. A flat central
// pane seats the foil, while the sides and shoulders follow each profile.
// [height, half-width, half-depth, bevel]. Blender's Gold is the master cut.
const profiles = [
  [],
  // Ocean · a wave with a wide foot and soft shoulder.
  [
    [-2.1, 1.24, 0.58, 0.24],
    [-2.075, 1.32, 0.64, 0.24],
    [-2, 1.39, 0.7, 0.24],
    [-1.89, 1.41, 0.72, 0.25],
    [-1.7, 1.4, 0.72, 0.25],
    [-0.6, 1.27, 0.72, 0.24],
    [0.12, 1.19, 0.72, 0.2],
    [0.32, 1.14, 0.7, 0.19],
    [0.48, 1.04, 0.66, 0.17],
    [0.625, 0.91, 0.59, 0.15],
    [0.74, 0.74, 0.55, 0.12],
    [0.86, 0.6, 0.51, 0.1],
    [0.907, 0.563, 0.51, 0.08],
  ],
  // Rose · oval medallion with a glass foot.
  [
    [-2.1, 0.81, 0.53, 0.15],
    [-2.075, 0.88, 0.596, 0.15],
    [-2, 0.9, 0.61, 0.15],
    [-1.95, 0.9, 0.61, 0.15],
    [-1.89, 1, 0.65, 0.17],
    [-1.71, 1.18, 0.705, 0.2],
    [-1.49, 1.34, 0.72, 0.225],
    [-1.24, 1.46, 0.72, 0.26],
    [-0.94, 1.52, 0.72, 0.28],
    [-0.63, 1.54, 0.72, 0.29],
    [-0.29, 1.5, 0.72, 0.29],
    [0, 1.4, 0.72, 0.26],
    [0.24, 1.26, 0.72, 0.22],
    [0.44, 1.09, 0.677, 0.19],
    [0.62, 0.9, 0.615, 0.17],
    [0.76, 0.69, 0.545, 0.14],
    [0.827, 0.58, 0.514, 0.12],
    [0.907, 0.555, 0.51, 0.09],
  ],
  // Emerald · elongated step cut.
  [
    [-2.1, 0.787, 0.54, 0.17],
    [-2.06, 0.84, 0.596, 0.19],
    [-1.83, 1.02, 0.72, 0.23],
    [-1.76, 1.037, 0.72, 0.24],
    [0.31, 1.115, 0.72, 0.28],
    [0.393, 1.11, 0.72, 0.28],
    [0.73, 0.836, 0.617, 0.21],
    [0.772, 0.77, 0.574, 0.15],
    [0.82, 0.748, 0.561, 0.15],
    [0.876, 0.678, 0.55, 0.13],
    [0.906, 0.573, 0.519, 0.106],
  ],
  // Noir · concave sides between two broad polished planes.
  [
    [-2.1, 1.37, 0.652, 0.31],
    [-2.078, 1.44, 0.706, 0.325],
    [-2.025, 1.465, 0.72, 0.33],
    [-1.922, 1.465, 0.72, 0.33],
    [-1.84, 1.41, 0.72, 0.31],
    [-1.55, 1.282, 0.72, 0.275],
    [-1.24, 1.188, 0.72, 0.232],
    [-0.895, 1.145, 0.72, 0.224],
    [-0.65, 1.13, 0.72, 0.207],
    [-0.41, 1.146, 0.72, 0.225],
    [-0.12, 1.19, 0.72, 0.227],
    [0.189, 1.29, 0.72, 0.253],
    [0.53, 1.436, 0.72, 0.3],
    [0.64, 1.458, 0.72, 0.308],
    [0.711, 1.43, 0.69, 0.28],
    [0.839, 1.18, 0.561, 0.261],
    [0.905, 0.823, 0.509, 0.16],
  ],
];

function shell(id: number) {
  const layers = profiles[id],
    points: number[] = [],
    faces: number[] = [],
    optical: number[] = [];
  // Rounded corners on the marine and floral cuts, crisp bevels on the jewels.
  const arc = id < 3 ? 8 : 1,
    count = 4 * (arc + 1);
  layers.forEach(([y, w, d, b], row) => {
    for (let corner = 0; corner < 4; corner++) {
      const sx = corner === 1 || corner === 2 ? -1 : 1,
        sz = corner > 1 ? -1 : 1;
      for (let k = 0; k <= arc; k++) {
        const a = (corner + k / arc) * Math.PI * 0.5;
        const x = (w - b) * sx + b * Math.cos(a),
          z = (d - b) * sz + b * Math.sin(a);
        points.push(x, y, z);
        // The shader traces the mapped reservoir in canonical glass units.
        optical.push((x * 1.34) / w, y, (z * 0.72) / d);
        if (row) {
          const j = points.length / 3 - 1,
            before = row * count + ((j + 1) % count);
          faces.push(j - count, j, before, before, before - count, j - count);
        }
      }
    }
  });
  const top = points.length / 3 - count;
  for (let j = 1; j < count - 1; j++)
    faces.push(0, j, j + 1, top, top + j + 1, top + j);
  const geom = new T.BufferGeometry();
  geom.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  geom.setAttribute("reservoir", new T.Float32BufferAttribute(optical, 3));
  geom.setIndex(faces);
  // Flat central panels must not pick up the edge normals.
  const g = geom.toNonIndexed();
  geom.dispose();
  g.computeVertexNormals();
  return g;
}

export function atelier(model: T.Object3D) {
  const crystal = model.getObjectByName("Crystal") as T.Mesh;
  const master = crystal.geometry.clone();
  master.setAttribute("reservoir", master.getAttribute("position"));
  const glasses = [master, ...[1, 2, 3, 4].map(shell)];
  const nodes: {
    mesh: T.Mesh;
    scale: T.Vector3;
    pos: T.Vector3;
    cap: boolean;
  }[] = [];
  model.traverse((m) => {
    if (!(m instanceof T.Mesh) || m === crystal) return;
    const cap =
      /^(Belt|Crown|Guard|Flutes|Lip|Rim|Wind|Lacquer|Fine.(inner|outer|wire))/.test(
        m.name,
      );
    if (
      cap ||
      /Signature|Origin|Edition|Fillet|Monogram|Inscription/.test(m.name)
    )
      nodes.push({
        mesh: m,
        scale: m.scale.clone(),
        pos: m.position.clone(),
        cap,
      });
  });
  return {
    apply(id: number) {
      crystal.geometry = glasses[id];
      const radius = [1, 0.91, 0.83, 0.78, 1.22][id],
        height = [1, 0.8, 0.89, 1.23, 0.74][id];
      const label = [1, 0.955, 1, 0.83, 0.89][id];
      for (const { mesh, scale, pos, cap } of nodes) {
        mesh.scale.copy(scale);
        if (cap) {
          mesh.scale.multiply(new T.Vector3(radius, height, radius));
          mesh.position.y = pos.y + 1.16 * (1 - height);
          mesh.userData.restY = mesh.position.y;
        } else mesh.scale.x *= label;
      }
    },
    dispose() {
      glasses.forEach((g) => g.dispose());
    },
  };
}
