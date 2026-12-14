import * as T from "three";

/**
 * Build a faceted sculpted hair lock ribbon along a 3D spine with
 * diamond/beveled cross-sections (sharp outer ridge crest + tucked inner base).
 * Stations: [x, y, z, halfWidth, halfThick, ridgeBias=0.25, tiltRad=0, shade=1]
 */
export function buildHairLock(parent, material, stations, {
  radialSegments = 6,
  capEnds = true,
} = {}) {
  const pos = [];
  const uv = [];
  const col = [];
  const idx = [];
  const n = radialSegments;

  const up = new T.Vector3(0, 1, 0);
  const tangents = stations.map((_, i) => {
    const prev = stations[Math.max(0, i - 1)];
    const next = stations[Math.min(stations.length - 1, i + 1)];
    return new T.Vector3(next[0] - prev[0], next[1] - prev[1], next[2] - prev[2]).normalize();
  });

  for (let i = 0; i < stations.length; i++) {
    const [x, y, z, hw, ht, ridge = 0.25, tilt = 0, shade = 1] = stations[i];
    const tan = tangents[i];
    // Outward normal points roughly radially away from head center (0, 0.02, -0.02)
    const radial = new T.Vector3(x, y - 0.02, z + 0.02);
    if (radial.lengthSq() < 1e-5) radial.copy(up);
    radial.normalize();
    const binorm = new T.Vector3().crossVectors(tan, radial).normalize();
    const norm = new T.Vector3().crossVectors(binorm, tan).normalize();

    if (tilt) {
      const q = new T.Quaternion().setFromAxisAngle(tan, tilt);
      binorm.applyQuaternion(q);
      norm.applyQuaternion(q);
    }

    for (let j = 0; j < n; j++) {
      const a = (j * Math.PI * 2) / n;
      // Beveled diamond/hex profile: wider across binorm, crested along +norm
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const u = ca * hw;
      const v = sa * ht + (sa > 0 ? ridge * ht * (1 - Math.abs(ca)) : 0);
      const vx = x + binorm.x * u + norm.x * v;
      const vy = y + binorm.y * u + norm.y * v;
      const vz = z + binorm.z * u + norm.z * v;
      pos.push(vx, vy, vz);
      uv.push(j / n, i / Math.max(1, stations.length - 1));
      const s = shade * (sa > 0 ? 1.06 : 0.84);
      col.push(s, s, s * 1.04);
      if (i > 0) {
        const k = i * n + j;
        const l = i * n + ((j + 1) % n);
        if ((i + j) & 1) idx.push(k - n, l - n, l, k - n, l, k);
        else idx.push(k - n, l - n, k, k, l - n, l);
      }
    }
  }

  if (capEnds) {
    const last = (stations.length - 1) * n;
    for (let i = 1; i < n - 1; i++) {
      idx.push(0, i + 1, i, last, last + i, last + i + 1);
    }
  }

  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setAttribute("color", new T.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const mesh = new T.Mesh(g, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

/**
 * Build a cranial hair cap loft hugging the upper/back skull.
 */
function buildHairCap(parent, material, rows, n = 14) {
  const pos = [];
  const uv = [];
  const col = [];
  const idx = [];
  rows.forEach(([y, rx, rz, cz = 0, cx = 0, shade = 1], i) => {
    for (let j = 0; j < n; j++) {
      const a = (j * Math.PI * 2) / n;
      const px = cx + rx * Math.sin(a);
      const pz = cz + rz * Math.cos(a);
      pos.push(px, y, pz);
      uv.push(j / n, i / Math.max(1, rows.length - 1));
      col.push(shade, shade, shade * 1.04);
      if (i > 0) {
        const k = i * n + j;
        const l = i * n + ((j + 1) % n);
        if ((i + j) & 1) idx.push(k - n, l - n, l, k - n, l, k);
        else idx.push(k - n, l - n, k, k, l - n, l);
      }
    }
  });
  const last = pos.length / 3 - n;
  for (let i = 1; i < n - 1; i++) idx.push(0, i + 1, i, last, last + i, last + i + 1);

  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setAttribute("color", new T.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const mesh = new T.Mesh(g, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

/**
 * Build a sculpted multi-lobed twisted chignon bun at the nape.
 */
function buildChignonBun(parent, material, cx, cy, cz) {
  const bun = new T.Group();
  bun.position.set(cx, cy, cz);
  parent.add(bun);

  // Inner core mass
  buildHairCap(bun, material, [
    [-0.056, 0.036, 0.036, 0.005, 0, 0.85],
    [-0.025, 0.058, 0.058, 0, 0, 0.96],
    [0.015, 0.062, 0.060, 0, 0, 1.04],
    [0.048, 0.045, 0.044, 0.005, 0, 1.08],
    [0.066, 0.018, 0.018, 0.008, 0, 1.05],
  ], 10);

  // Three intertwined twisted chignon coils for faceted silhouette in side/back/front views
  const coils = [
    [
      [-0.042, -0.028, 0.028, 0.022, 0.016, 0.25, 0.2, 0.92],
      [-0.054, 0.012, -0.024, 0.027, 0.020, 0.3, 0.3, 1.02],
      [-0.018, 0.052, -0.042, 0.028, 0.021, 0.35, 0.2, 1.12],
      [0.034, 0.046, -0.026, 0.025, 0.018, 0.25, -0.2, 1.06],
      [0.054, 0.005, 0.014, 0.018, 0.014, 0.2, 0, 0.94],
    ],
    [
      [0.036, -0.046, 0.018, 0.021, 0.015, 0.25, -0.2, 0.88],
      [0.056, -0.018, -0.030, 0.026, 0.020, 0.3, 0.1, 0.98],
      [0.022, 0.022, -0.054, 0.028, 0.021, 0.35, 0.2, 1.08],
      [-0.028, 0.018, -0.046, 0.025, 0.019, 0.3, -0.1, 1.0],
      [-0.048, -0.024, -0.010, 0.019, 0.015, 0.2, 0, 0.9],
    ],
    [
      [-0.012, -0.054, -0.018, 0.022, 0.017, 0.25, 0, 0.86],
      [0.026, -0.044, -0.044, 0.025, 0.019, 0.3, 0.2, 0.95],
      [0.042, -0.008, -0.042, 0.024, 0.018, 0.3, 0.1, 1.02],
      [0.016, 0.036, -0.018, 0.020, 0.015, 0.2, 0, 1.05],
    ],
  ];
  for (const c of coils) buildHairLock(bun, material, c, { radialSegments: 6 });
  return bun;
}

/**
 * Reconstruct the librarian's sculpted low-poly hairstyle:
 * cranial cap + layered sweeping left S-wave + temple sweep + nape layers + twisted chignon bun.
 */
export function buildLibrarianHair(root, hairMat, includeBun = true) {
  // 1. Cranial volume & upper back crown (tucked cleanly under front locks, height matched to char.png)
  buildHairCap(root, hairMat, [
    [-0.095, 0.072, 0.086, -0.056, 0.004, 0.84],
    [-0.025, 0.096, 0.110, -0.048, 0.002, 0.92],
    [0.045,  0.104, 0.116, -0.040, 0.000, 0.96],
    [0.095,  0.098, 0.114, -0.034, -0.004, 1.00],
    [0.128,  0.078, 0.096, -0.028, -0.004, 1.02],
    [0.144,  0.042, 0.058, -0.022, -0.002, 1.00],
  ], 14);

  // 1b. Front hairline parting & crown fill lock (eliminates any skull gap at hairline)
  buildHairLock(root, hairMat, [
    [0.064, 0.112, 0.074, 0.024, 0.018, 0.25, -0.1, 1.04],
    [0.026, 0.130, 0.088, 0.030, 0.022, 0.30, 0.0, 1.06],
    [-0.022, 0.130, 0.094, 0.032, 0.024, 0.30, 0.15, 1.06],
    [-0.072, 0.108, 0.092, 0.030, 0.022, 0.25, 0.2, 1.02],
  ], { radialSegments: 6 });

  // 2. Signature hero sweeping front-left wave (-X, viewer's left)
  buildHairLock(root, hairMat, [
    [0.024, 0.138, 0.048, 0.028, 0.022, 0.25, 0.1, 1.06],
    [-0.022, 0.144, 0.084, 0.044, 0.030, 0.35, 0.22, 1.08],
    [-0.080, 0.122, 0.098, 0.048, 0.032, 0.38, 0.30, 1.06],
    [-0.126, 0.068, 0.088, 0.048, 0.032, 0.35, 0.25, 1.02],
    [-0.136, 0.006, 0.070, 0.044, 0.030, 0.30, 0.15, 0.96],
    [-0.122, -0.048, 0.052, 0.034, 0.024, 0.25, -0.1, 0.90],
    [-0.098, -0.090, 0.036, 0.020, 0.016, 0.20, -0.2, 0.84],
    [-0.078, -0.116, 0.028, 0.007, 0.006, 0.10, -0.2, 0.78],
  ], { radialSegments: 7 });

  // 3. Upper-left outer crown crest wave (sculpted stepped S-silhouette matching char.png crown height)
  buildHairLock(root, hairMat, [
    [-0.006, 0.148, 0.022, 0.032, 0.022, 0.3, 0.1, 1.06],
    [-0.068, 0.140, 0.046, 0.042, 0.028, 0.35, 0.18, 1.06],
    [-0.122, 0.100, 0.050, 0.044, 0.030, 0.38, 0.18, 1.02],
    [-0.142, 0.040, 0.040, 0.042, 0.028, 0.32, 0.1, 0.96],
    [-0.128, -0.016, 0.022, 0.034, 0.024, 0.28, 0, 0.88],
    [-0.102, -0.066, 0.004, 0.022, 0.017, 0.20, 0, 0.82],
  ], { radialSegments: 6 });

  // 4. Inner framing strand tucking slightly closer to left cheek/jaw
  buildHairLock(root, hairMat, [
    [-0.028, 0.116, 0.102, 0.020, 0.014, 0.25, 0.2, 1.08],
    [-0.068, 0.076, 0.106, 0.024, 0.017, 0.3, 0.25, 1.04],
    [-0.096, 0.016, 0.092, 0.023, 0.016, 0.3, 0.2, 0.98],
    [-0.098, -0.042, 0.072, 0.018, 0.013, 0.25, 0.1, 0.92],
    [-0.088, -0.088, 0.054, 0.009, 0.008, 0.15, 0, 0.85],
  ], { radialSegments: 6 });

  // 5. Right-side swept crown & temple lock (+X, viewer's right, tucking behind ear)
  buildHairLock(root, hairMat, [
    [0.016, 0.148, 0.032, 0.024, 0.018, 0.25, -0.1, 1.08],
    [0.052, 0.136, 0.058, 0.034, 0.024, 0.3, -0.2, 1.06],
    [0.084, 0.096, 0.060, 0.036, 0.026, 0.35, -0.3, 1.02],
    [0.096, 0.038, 0.038, 0.030, 0.022, 0.3, -0.3, 0.96],
    [0.090, -0.024, 0.004, 0.022, 0.018, 0.25, -0.2, 0.88],
    [0.072, -0.078, -0.044, 0.016, 0.014, 0.2, 0, 0.82],
  ], { radialSegments: 6 });

  // 6. Right-side upper crown layer filling silhouette in front & 3/4 views
  buildHairLock(root, hairMat, [
    [0.028, 0.144, -0.010, 0.032, 0.022, 0.3, -0.1, 1.06],
    [0.076, 0.118, 0.008, 0.036, 0.026, 0.35, -0.15, 1.02],
    [0.102, 0.062, -0.006, 0.036, 0.026, 0.3, -0.1, 0.96],
    [0.098, -0.004, -0.032, 0.028, 0.022, 0.25, 0, 0.90],
    [0.074, -0.064, -0.072, 0.020, 0.016, 0.2, 0, 0.84],
  ], { radialSegments: 6 });

  // 7. Back-left sweep converging toward nape bun
  buildHairLock(root, hairMat, [
    [-0.085, 0.082, -0.068, 0.036, 0.026, 0.25, 0, 0.94],
    [-0.072, 0.012, -0.104, 0.038, 0.028, 0.3, 0, 0.90],
    [-0.032, -0.056, -0.114, 0.032, 0.024, 0.25, 0, 0.84],
    [0.026, -0.084, -0.118, 0.022, 0.018, 0.2, 0, 0.80],
  ], { radialSegments: 6 });

  // 8. Fine nape wisp behind left (-X) jaw/neck as seen in char.png front & portraits
  buildHairLock(root, hairMat, [
    [-0.088, -0.048, -0.038, 0.010, 0.008, 0.2, 0, 0.82],
    [-0.084, -0.098, -0.026, 0.008, 0.007, 0.2, 0, 0.78],
    [-0.076, -0.144, -0.010, 0.003, 0.003, 0.1, 0, 0.72],
  ], { radialSegments: 5 });

  // 9. Twisted sculpted chignon bun
  if (includeBun) {
    const bun = buildChignonBun(root, hairMat, 0.056, -0.092, -0.160);
    bun.scale.setScalar(1.12);
  }
}
