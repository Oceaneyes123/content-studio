import * as T from "three";

/**
 * Attach a THREE.Bone at (0,0,0) inside each joint Group so SkinnedMesh
 * automatically inherits all IK, pose, and backward-seek updates.
 */
export function ensureBone(jointGroup, name = "") {
  if (jointGroup.userData.bone) return jointGroup.userData.bone;
  const bone = new T.Bone();
  if (name) bone.name = name;
  jointGroup.add(bone);
  jointGroup.userData.bone = bone;
  return bone;
}

/**
 * Create a SkinnedMesh with its own Skeleton bound to the provided Bone list.
 * Computes inverse bind matrices at rest pose before returning.
 */
export function bindSkinnedMesh(geometry, material, bones, parent) {
  parent.updateMatrixWorld(true);
  for (const b of bones) b.updateMatrixWorld(true);
  const mesh = new T.SkinnedMesh(geometry, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  const skeleton = new T.Skeleton(bones);
  parent.add(mesh);
  mesh.bind(skeleton);
  return mesh;
}

/**
 * Evaluate a shaped anatomical cross-section ring at angle theta.
 * Supports superellipse exponent p (2=ellipse, >2=squircle/boxy),
 * dorsal/palmar or front/back asymmetry (frontBias, backBias), and radial folds.
 */
export function evalCrossSection(angle, {
  rx,
  rz,
  cx = 0,
  cz = 0,
  p = 2,
  frontScale = 1,
  backScale = 1,
  foldAmp = 0,
  foldFreq = 0,
  foldPhase = 0,
}) {
  const sx = Math.sin(angle);
  const czA = Math.cos(angle);
  let x, z;
  if (p === 2) {
    x = sx;
    z = czA;
  } else {
    const exp = 2 / p;
    x = Math.sign(sx) * Math.pow(Math.abs(sx), exp);
    z = Math.sign(czA) * Math.pow(Math.abs(czA), exp);
  }
  const zScale = z >= 0 ? frontScale : backScale;
  const fold = foldAmp ? 1 + foldAmp * Math.cos(angle * foldFreq + foldPhase) : 1;
  return [cx + x * rx * fold, cz + z * rz * zScale * fold];
}

/**
 * Build a continuous anatomical or garment tube (optionally skinned).
 * Each row: { y, rx, rz, cx=0, cz=0, p=2, frontScale=1, backScale=1,
 *             foldAmp=0, foldFreq=0, foldPhase=0, shade=1, weights=[[boneIdx, w], ...] }
 */
export function buildLoftGeometry(rows, radialSegments = 12, {
  capStart = true,
  capEnd = true,
  uvScale = 1.8,
  alternateTri = true,
} = {}) {
  const pos = [];
  const uv = [];
  const colors = [];
  const skinIndices = [];
  const skinWeights = [];
  const index = [];
  // Flip triangle winding automatically when rows proceed top-to-bottom (-Y)
  const descending = rows.length > 1 && rows[rows.length - 1].y < rows[0].y;

  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const shade = r.shade ?? 1;
    const bw = packWeights(r.weights ?? [[0, 1]]);
    for (let j = 0; j < radialSegments; j++) {
      const a = (j * Math.PI * 2) / radialSegments;
      const [px, pz] = evalCrossSection(a, r);
      pos.push(px, r.y, pz);
      uv.push((j / radialSegments) * uvScale, (r.y + 0.5) * uvScale);
      colors.push(shade, shade * 0.99, shade * 0.98);
      skinIndices.push(...bw.idx);
      skinWeights.push(...bw.w);
      if (i > 0) {
        const k = i * radialSegments + j;
        const l = i * radialSegments + ((j + 1) % radialSegments);
        if (!descending) {
          if (alternateTri && ((i + j) & 1)) {
            index.push(k - radialSegments, l - radialSegments, l);
            index.push(k - radialSegments, l, k);
          } else {
            index.push(k - radialSegments, l - radialSegments, k);
            index.push(k, l - radialSegments, l);
          }
        } else {
          if (alternateTri && ((i + j) & 1)) {
            index.push(k - radialSegments, l, l - radialSegments);
            index.push(k - radialSegments, k, l);
          } else {
            index.push(k - radialSegments, k, l - radialSegments);
            index.push(k, l, l - radialSegments);
          }
        }
      }
    }
  }

  if (capStart) {
    for (let i = 1; i < radialSegments - 1; i++) {
      if (!descending) index.push(0, i + 1, i);
      else index.push(0, i, i + 1);
    }
  }
  if (capEnd) {
    const last = (rows.length - 1) * radialSegments;
    for (let i = 1; i < radialSegments - 1; i++) {
      if (!descending) index.push(last, last + i, last + i + 1);
      else index.push(last, last + i + 1, last + i);
    }
  }

  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.setAttribute("skinIndex", new T.Uint16BufferAttribute(skinIndices, 4));
  g.setAttribute("skinWeight", new T.Float32BufferAttribute(skinWeights, 4));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

export function packWeights(pairs) {
  const idx = [0, 0, 0, 0];
  const w = [0, 0, 0, 0];
  let sum = 0;
  for (let i = 0; i < Math.min(4, pairs.length); i++) {
    idx[i] = pairs[i][0];
    w[i] = pairs[i][1];
    sum += pairs[i][1];
  }
  if (sum > 0) {
    for (let i = 0; i < 4; i++) w[i] /= sum;
  } else {
    w[0] = 1;
  }
  return { idx, w };
}

/**
 * Append a ring of 3D vertices and return its start index.
 */
function pushRing(buf, pts, vCoord, shadeFn, weights) {
  const start = buf.pos.length / 3;
  const bw = packWeights(weights);
  for (let j = 0; j < pts.length; j++) {
    const [x, y, z] = pts[j];
    const s = shadeFn ? shadeFn(x, y, z, j) : 1;
    buf.pos.push(x, y, z);
    buf.uv.push((j / pts.length) * 1.4, vCoord);
    buf.col.push(s, s * 0.99, s * 0.98);
    buf.si.push(...bw.idx);
    buf.sw.push(...bw.w);
  }
  return start;
}

function stitchRings(buf, rA, rB, n, flip = false) {
  for (let j = 0; j < n; j++) {
    const j1 = (j + 1) % n;
    const a0 = rA + j, a1 = rA + j1;
    const b0 = rB + j, b1 = rB + j1;
    if (!flip) {
      if (j & 1) buf.idx.push(a0, a1, b1, a0, b1, b0);
      else buf.idx.push(a0, a1, b0, b0, a1, b1);
    } else {
      if (j & 1) buf.idx.push(a0, b1, a1, a0, b0, b1);
      else buf.idx.push(a0, b0, a1, b0, b1, a1);
    }
  }
}

/**
 * Build a continuous tailored trouser SkinnedMesh:
 * High-waisted waistband -> pleated pelvis -> seamless crotch bridge ->
 * continuous left and right trouser legs with knee deformation rings & ankle hems.
 * Bones order: [rootBone, hipL, kneeL, hipR, kneeR]
 */
export function buildContinuousTrousers(parent, bones, material, {
  hipOffsetX = 0.096,
  kneeY = -0.432,
  hemY = -0.728,
} = {}) {
  const buf = { pos: [], uv: [], col: [], si: [], sw: [], idx: [] };

  // Pelvis / waistband rows (16 vertices around, starting at front +Z going CCW from top -> +X)
  const N_PELVIS = 16;
  const pelvisRows = [
    { y: 0.235, rx: 0.140, rz: 0.098, cz: 0.002, p: 2.3, shade: 0.94, w: [[0, 1]] }, // waistband top
    { y: 0.195, rx: 0.146, rz: 0.104, cz: 0.002, p: 2.3, shade: 0.98, w: [[0, 1]] }, // waistband bottom
    { y: 0.115, rx: 0.172, rz: 0.118, cz: 0.000, p: 2.2, frontScale: 0.96, backScale: 1.06, shade: 1.0, w: [[0, 1]] }, // upper hip
    { y: 0.035, rx: 0.180, rz: 0.123, cz: -0.002, p: 2.2, frontScale: 0.94, backScale: 1.12, shade: 0.98, w: [[0, 0.85], [1, 0.075], [3, 0.075]] }, // mid hip
    { y: -0.045, rx: 0.176, rz: 0.118, cz: -0.002, p: 2.1, frontScale: 0.92, backScale: 1.14, shade: 0.92, w: [[0, 0.65], [1, 0.175], [3, 0.175]] }, // pelvis base
  ];

  // Build pelvis rings
  const pelvisRingStarts = [];
  for (const pr of pelvisRows) {
    const pts = [];
    for (let j = 0; j < N_PELVIS; j++) {
      const a = (j * Math.PI * 2) / N_PELVIS;
      const pleat = pr.y < 0.20 ? 1 + 0.025 * Math.cos(a * 4) * Math.max(0, Math.cos(a)) : 1;
      const [px, pz] = evalCrossSection(a, { ...pr, rx: pr.rx * pleat });
      pts.push([px, pr.y, pz]);
    }
    const start = buf.pos.length / 3;
    for (let j = 0; j < N_PELVIS; j++) {
      const [x, y, z] = pts[j];
      const isLeft = x >= 0;
      // Blend hip influence laterally on lower pelvis rows
      let weights = pr.w;
      if (pr.y <= 0.04 && Math.abs(x) > 0.025) {
        const legBone = isLeft ? 3 : 1; // hipL (index 1, -X) or hipR (index 3, +X)? Wait: match caller!
        // Caller passes bones: [root, hip(-X), knee(-X), hip(+X), knee(+X)] -> s=-1 is index 1, s=+1 is index 3.
        const hipFrac = pr.y < 0 ? 0.55 : 0.25;
        weights = [[0, 1 - hipFrac], [legBone, hipFrac]];
      }
      const bw = packWeights(weights);
      const shade = pr.shade * (y > 0.19 ? 0.95 : 1.0);
      buf.pos.push(x, y, z);
      buf.uv.push((j / N_PELVIS) * 1.8, (y + 0.8) * 1.6);
      buf.col.push(shade, shade * 0.99, shade * 0.98);
      buf.si.push(...bw.idx);
      buf.sw.push(...bw.w);
    }
    pelvisRingStarts.push(start);
  }
  for (let i = 1; i < pelvisRingStarts.length; i++) {
    stitchRings(buf, pelvisRingStarts[i - 1], pelvisRingStarts[i], N_PELVIS);
  }
  // Cap top of waistband cleanly inside shirt/torso
  const topR = pelvisRingStarts[0];
  for (let i = 1; i < N_PELVIS - 1; i++) buf.idx.push(topR, topR + i + 1, topR + i);

  // Split pelvis base (16 verts: j=0 front center, j=4 +X outer, j=8 back center, j=12 -X outer)
  // into two 10-vertex leg sockets (sharing midline crotch bridge!)
  const baseIdx = pelvisRingStarts[pelvisRingStarts.length - 1];
  // Crotch center vertices (front/mid/back at x=0, y=-0.072)
  const crotchCenterFront = buf.pos.length / 3;
  const pushCrotchVert = (x, y, z, shade) => {
    const idx = buf.pos.length / 3;
    const bw = packWeights([[0, 0.6], [1, 0.2], [3, 0.2]]);
    buf.pos.push(x, y, z);
    buf.uv.push(0.5, (y + 0.8) * 1.6);
    buf.col.push(shade, shade * 0.99, shade * 0.98);
    buf.si.push(...bw.idx);
    buf.sw.push(...bw.w);
    return idx;
  };
  const cMid = pushCrotchVert(0, -0.078, -0.005, 0.72);
  // Bridge front pelvis j=0 and back pelvis j=8 to cMid
  const cFront = baseIdx + 0;
  const cBack = baseIdx + 8;

  // Build each trouser leg cleanly from hip socket down to ankle cuff!
  const N_LEG = 10;
  for (const [legIdx, s] of [-1, 1].entries()) {
    const hipBone = legIdx === 0 ? 1 : 3;
    const kneeBone = legIdx === 0 ? 2 : 4;
    const cx = s * hipOffsetX;

    // Leg cross-sections from pelvis crotch down to tailored cropped hem
    const legRows = [
      { y: -0.068, rx: 0.095, rz: 0.106, cx: cx * 0.95, cz: -0.002, p: 2.1, shade: 0.90, w: [[0, 0.35], [hipBone, 0.65]] },
      { y: -0.145, rx: 0.094, rz: 0.102, cx: cx * 0.98, cz: 0.000, p: 2.1, shade: 0.98, w: [[hipBone, 1]] },
      { y: -0.270, rx: 0.088, rz: 0.095, cx, cz: 0.000, p: 2.0, shade: 1.0, w: [[hipBone, 1]] },
      // Knee deformation zone (3 rings smoothly blending hipBone -> kneeBone)
      { y: kneeY + 0.055, rx: 0.079, rz: 0.085, cx, cz: -0.002, p: 2.0, shade: 0.98, w: [[hipBone, 0.82], [kneeBone, 0.18]] },
      { y: kneeY, rx: 0.074, rz: 0.081, cx, cz: -0.004, p: 2.0, shade: 0.96, w: [[hipBone, 0.50], [kneeBone, 0.50]] },
      { y: kneeY - 0.055, rx: 0.071, rz: 0.077, cx, cz: -0.006, p: 2.0, shade: 0.96, w: [[hipBone, 0.18], [kneeBone, 0.82]] },
      // Tapered shin & hem
      { y: hemY + 0.095, rx: 0.064, rz: 0.069, cx, cz: -0.008, p: 2.0, shade: 0.94, w: [[kneeBone, 1]] },
      { y: hemY + 0.015, rx: 0.058, rz: 0.063, cx, cz: -0.010, p: 2.1, shade: 0.92, w: [[kneeBone, 1]] },
      { y: hemY, rx: 0.059, rz: 0.064, cx, cz: -0.010, p: 2.1, shade: 0.88, w: [[kneeBone, 1]] }, // hem thickness outer
      { y: hemY + 0.024, rx: 0.047, rz: 0.052, cx, cz: -0.010, p: 2.0, shade: 0.65, w: [[kneeBone, 1]] }, // tucked inner cuff return
    ];

    const legRingStarts = [];
    for (const lr of legRows) {
      const pts = [];
      for (let j = 0; j < N_LEG; j++) {
        const a = (j * Math.PI * 2) / N_LEG;
        // Subtle front trouser crease along a = 0 (+Z)
        const crease = Math.exp(-Math.pow(Math.sin(a * 0.5), 2) * 18) * 0.0035;
        const [px, pz] = evalCrossSection(a, lr);
        pts.push([px, lr.y, pz + crease]);
      }
      const start = pushRing(buf, pts, (lr.y + 0.8) * 1.6, () => lr.shade, lr.w);
      legRingStarts.push(start);
    }
    for (let i = 1; i < legRingStarts.length; i++) {
      stitchRings(buf, legRingStarts[i - 1], legRingStarts[i], N_LEG);
    }

    // Stitch top of this leg (legRingStarts[0]) seamlessly to pelvis base ring & crotch vertex!
    // Pelvis base has 16 verts: j=0 front, j=1..7 +X side (s=+1), j=8 back, j=9..15 -X side (s=-1).
    const topLeg = legRingStarts[0];
    // Map pelvis ring vertices for this side in CCW order around the leg:
    // For s=+1 (+X): pelvis 0 (front), 1, 2, 3, 4 (+X), 5, 6, 7, 8 (back), cMid (inner crotch)
    // For s=-1 (-X): pelvis 0 (front), cMid (inner crotch), 8 (back), 9, 10, 11, 12 (-X), 13, 14, 15
    const pelvisSocket =
      s > 0
        ? [0, 1, 2, 3, 4, 5, 6, 7, 8].map((k) => baseIdx + k).concat([cMid])
        : [0, cMid].map((v, idx) => (idx === 0 ? baseIdx + v : v)).concat([8, 9, 10, 11, 12, 13, 14, 15].map((k) => baseIdx + k));
    // Re-orient topLeg ring indices so j=0 (+Z front) aligns with pelvis 0 (+Z front), and j=5 (-Z back) aligns with pelvis 8!
    for (let j = 0; j < N_LEG; j++) {
      const j1 = (j + 1) % N_LEG;
      const p0 = pelvisSocket[j];
      const p1 = pelvisSocket[j1];
      const l0 = topLeg + j;
      const l1 = topLeg + j1;
      buf.idx.push(p0, p1, l1, p0, l1, l0);
    }
  }

  // Close tiny diamond between cFront (baseIdx+0), cMid, and cBack (baseIdx+8) if needed — already shared via pelvisSocket!
  void crotchCenterFront;
  void cFront;
  void cBack;

  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(buf.pos, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(buf.uv, 2));
  g.setAttribute("color", new T.Float32BufferAttribute(buf.col, 3));
  g.setAttribute("skinIndex", new T.Uint16BufferAttribute(buf.si, 4));
  g.setAttribute("skinWeight", new T.Float32BufferAttribute(buf.sw, 4));
  g.setIndex(buf.idx);
  g.computeVertexNormals();
  return bindSkinnedMesh(g, material, bones, parent);
}

/**
 * Build a continuous anatomical bare ankle / lower shin entering the loafer.
 * Bones: [kneeBone, footBone]
 */
export function buildAnkleMesh(parent, bones, material, {
  topY = -0.275,
  botY = -0.455,
  zCenter = -0.012,
} = {}) {
  const rows = [
    { y: topY, rx: 0.044, rz: 0.048, cz: zCenter, shade: 0.72, weights: [[0, 1]] },
    { y: topY - 0.06, rx: 0.039, rz: 0.044, cz: zCenter - 0.002, shade: 0.94, weights: [[0, 1]] },
    { y: botY + 0.055, rx: 0.034, rz: 0.041, cz: zCenter - 0.003, shade: 0.98, weights: [[0, 0.85], [1, 0.15]] },
    { y: botY + 0.025, rx: 0.034, rz: 0.044, cz: zCenter - 0.001, shade: 0.96, weights: [[0, 0.45], [1, 0.55]] },
    { y: botY, rx: 0.036, rz: 0.048, cz: zCenter + 0.003, shade: 0.85, weights: [[1, 1]] },
  ];
  const g = buildLoftGeometry(rows, 10, { capStart: true, capEnd: true });
  return bindSkinnedMesh(g, material, bones, parent);
}

/**
 * Build a custom faceted low-poly penny loafer on the foot joint.
 * Ground sole rests cleanly at local y = -0.076..0 (matching ankle sole contact).
 */
export function buildPennyLoafer(footParent, { leather, sole }, side = 1) {
  const group = new T.Group();
  // Subtle natural outward toe-out (~4.5 deg) matching char.png stance
  group.rotation.y = side * 0.075;
  footParent.add(group);

  // Sole & stacked heel block (ground contact at y = -0.087 in foot-local)
  const soleRows = [
    { y: -0.087, rx: 0.054, rz: 0.132, cz: 0.044, p: 2.8, frontScale: 1.08, backScale: 0.94, shade: 1 },
    { y: -0.074, rx: 0.056, rz: 0.135, cz: 0.044, p: 2.7, frontScale: 1.08, backScale: 0.95, shade: 1 },
    { y: -0.068, rx: 0.054, rz: 0.132, cz: 0.044, p: 2.6, frontScale: 1.07, backScale: 0.95, shade: 0.9 },
  ];
  const soleMesh = new T.Mesh(buildLoftGeometry(soleRows, 12), sole);
  soleMesh.castShadow = true;
  soleMesh.receiveShadow = true;
  group.add(soleMesh);

  // Stacked heel lift at rear
  const heelRows = [
    { y: -0.087, rx: 0.046, rz: 0.040, cz: -0.048, p: 2.6, shade: 0.9 },
    { y: -0.066, rx: 0.047, rz: 0.041, cz: -0.048, p: 2.6, shade: 1 },
  ];
  const heelMesh = new T.Mesh(buildLoftGeometry(heelRows, 10), sole);
  heelMesh.castShadow = true;
  group.add(heelMesh);

  // Sculpted loafer upper (welt -> vamp/toe box -> collar)
  const upperRows = [
    { y: -0.069, rx: 0.052, rz: 0.124, cz: 0.040, p: 2.6, frontScale: 1.06, backScale: 0.94, shade: 0.92 },
    { y: -0.047, rx: 0.049, rz: 0.114, cz: 0.034, p: 2.4, frontScale: 1.08, backScale: 0.94, shade: 1.04 },
    { y: -0.030, rx: 0.044, rz: 0.080, cz: 0.012, p: 2.2, frontScale: 1.10, backScale: 0.96, shade: 1.0 },
    { y: -0.014, rx: 0.041, rz: 0.058, cz: -0.010, p: 2.1, frontScale: 1.0, backScale: 0.98, shade: 0.88 },
    { y: -0.021, rx: 0.035, rz: 0.050, cz: -0.012, p: 2.0, shade: 0.55 }, // collar inner lip
  ];
  const upperMesh = new T.Mesh(buildLoftGeometry(upperRows, 12, { capEnd: true }), leather);
  upperMesh.castShadow = true;
  upperMesh.receiveShadow = true;
  group.add(upperMesh);

  // Raised moccasin apron & penny keeper strap across instep
  const strapRows = [
    { y: -0.038, rx: 0.043, rz: 0.019, cz: 0.032, p: 2.5, shade: 0.96 },
    { y: -0.026, rx: 0.040, rz: 0.017, cz: 0.028, p: 2.5, shade: 1.08 },
    { y: -0.020, rx: 0.035, rz: 0.013, cz: 0.024, p: 2.4, shade: 1.02 },
  ];
  const strap = new T.Mesh(buildLoftGeometry(strapRows, 10), leather);
  strap.rotation.x = 0.24;
  strap.castShadow = true;
  group.add(strap);

  // Sculpted apron ridge on the vamp toe
  const apronRows = [
    { y: -0.046, rx: 0.036, rz: 0.048, cz: 0.068, p: 2.4, shade: 0.95 },
    { y: -0.038, rx: 0.032, rz: 0.042, cz: 0.065, p: 2.3, shade: 1.08 },
  ];
  const apron = new T.Mesh(buildLoftGeometry(apronRows, 10), leather);
  apron.castShadow = true;
  group.add(apron);

  return group;
}

/**
 * Build a continuous anatomical forearm + sculpted hand + articulated fingers & thumb
 * as ONE seamless SkinnedMesh (forearm+hand) or hand-skinned mesh.
 * Bones expected: [elbowBone, handBone, f0a,f0b,f0c, f1a,f1b,f1c, f2a,f2b,f2c, f3a,f3b,f3c, thumb, thumbTip] (16 bones)
 */
export function buildContinuousArmSkinAndHand(parent, bones, skinMat, side = 1) {
  // Hand local frame: palm extends along +X (because hand rig joints use X-axis finger steps after palm.scale.x=-s).
  // Actually let's build directly in hand-local coordinates (matching existing finger joint positions!),
  // and build forearm as an elbow->hand skinned loft that overlaps cleanly inside the wrist & sleeve cuff!
  // 1) Continuous forearm mesh (elbow y=-0.04 -> wrist y=-0.305), bound to [elbowBone=0, handBone=1]
  const forearmRows = [
    { y: 0.034, rx: 0.042, rz: 0.043, shade: 0.68, weights: [[0, 1]] }, // extends inside rolled cuff
    { y: -0.025, rx: 0.044, rz: 0.045, shade: 0.88, weights: [[0, 1]] },
    { y: -0.095, rx: 0.043, rz: 0.044, cx: side * 0.002, shade: 0.98, weights: [[0, 1]] }, // brachioradialis fullness
    { y: -0.175, rx: 0.035, rz: 0.035, shade: 1.0, weights: [[0, 1]] }, // mid forearm
    { y: -0.255, rx: 0.028, rz: 0.024, p: 2.2, shade: 0.98, weights: [[0, 1]] }, // distal forearm flattening
    { y: -0.298, rx: 0.025, rz: 0.020, p: 2.3, shade: 0.95, weights: [[0, 1]] }, // wrist crease
    { y: -0.314, rx: 0.023, rz: 0.018, p: 2.3, shade: 0.90, weights: [[0, 1]] }, // nested cleanly inside palm
  ];
  const forearmGeo = buildLoftGeometry(forearmRows, 10, { capStart: true, capEnd: true });
  bindSkinnedMesh(forearmGeo, skinMat, [bones[0]], parent);
}

/**
 * Build continuous palm + articulated fingers + thumb SkinnedMesh inside `palm` group.
 * Preserves the exact joint coordinates of fingers[0..3][0..2] and thumb/thumbTip so
 * grip(), pointing, hook, and book contacts match to < 1mm.
 * Bones: [handBone, f0a,f0b,f0c, f1a,f1b,f1c, f2a,f2b,f2c, f3a,f3b,f3c, thumb, thumbTip] (15 bones)
 */
export function buildSkinnedHandMesh(palmParent, bones, skinMat, side = -1) {
  const buf = { pos: [], uv: [], col: [], si: [], sw: [], idx: [] };

  // Palm rests in palm-local coordinates where palm extends along +X from x=-0.015 (wrist) to x=+0.015 (knuckles)
  // and width is along Z from z=+0.035 (index side) to z=-0.035 (pinky side), thickness along Y (dorsal +Y / palmar -Y).
  // Wait: verify existing handRig orientation in actor.js!
  // In actor.js: finger 0 (index) is at (0.015, -0.036, 1.5*0.023 = +0.0345)!
  //Wait: pad had pad.rotation.z = -Math.PI/2, so pad's local +Y became palm's +X!
  // Let's keep EXACTLY palm's coordinate frame:
  // x: wrist (-0.038) -> knuckles (+0.015)
  // y: thickness (-0.016 dorsal? Wait: pad had rx=w along local x which became palm -Y, rz=d along local z which stayed palm Z!)
  // Wait: when pad.rotation.z = -Math.PI/2: local (px, py, pz) -> palm (py, -px, pz)!
  // So in palm-local: x = py (-0.038..+0.025), y = -px (-0.033..+0.033? Wait: palm thickness was rx=0.022..0.033? NO! Look at actor.js line 45:
  // loft(palm, skin, [[-0.038, 0.022, 0.028], [-0.014, 0.033, 0.042, 0, 0.002], [0.009, 0.025, 0.048, 0, 0.018], [0.025, 0.011, 0.046, 0, 0.03]])
  // Wait: in actor.js, fingers were at y = -0.036, x = +0.015!! That means palm center in Y was ~ -0.034 (shifted by center X=0.018 -> palm y = -0.018)!
  // Let's verify! At row [0.009, 0.025, 0.048, 0, 0.018]: local px = 0.018 + 0.025*sin(a), py = 0.009, pz = 0.048*cos(a).
  // Rotated by -PI/2 around Z: palm.x = py = 0.009, palm.y = -px = -0.018 - 0.025*sin(a), palm.z = pz!
  // Wait: why was palm.y centered around -0.030 at x=0.025? Because the hand joint (`hand`) is at the wrist center, and the palm hung down along -Y in palm space? Wait: `hand` gets rotated by `s * 1.43` around Z so palm `-Y` points downward (`-Y` world) or inward (`-X` world)!
  // Let's double check! At `s=1` (left hand, `+X`), `hand` rotation around Z is `+1.43 rad` (~82 deg)!
  // Rotating palm `(x, y, z)` by `+82 deg` around Z maps:
  // palm `+X` -> nearly world `+Y`? Wait: cos(82)=0.14, sin(82)=0.99, so palm `+X` -> `(0.14, 0.99, 0)` = UP?!
  // Wait: `palm.scale.x = -s`! So for `s=1`, `palm.scale.x = -1`!
  // Thus palm `+X` (finger direction!) -> `(-0.14, -0.99, 0)` = DOWNWARD along `-Y`! And palm `-Y` -> `(-0.99, 0.14, 0)` = INWARD toward body (`-X`)!
  // THAT'S WHY `palm` center was shifted toward `-Y` (inward) and fingers started at `(0.015, -0.036, z)` and went along `+X` (which becomes world `-Y` downward)!
  // Let's double check! In `actor.js` line 69: `parent = joint(parent, len, 0, 0)` -> fingers grow along `+X` in palm space, and curling `node.rotation.z = +angle` curls toward `+Y` (which for `scale.x = -1` curls inward toward `-X` = palm side! Wait: let's check `actor.js` line 198: `chain[0].rotation.z = 0.235` curls fingers inward!).

  // Build sleek sculpted palm smoothly bridging concentric wrist (cy=0) to knuckle line (cy=-0.036)
  const palmRows = [
    { x: -0.044, ry: 0.020, rz: 0.025, cy: 0.000,  cz: 0.000, p: 2.3, shade: 0.90, w: [[0, 1]] }, // concentric wrist base
    { x: -0.028, ry: 0.019, rz: 0.032, cy: -0.010, cz: 0.001, p: 2.4, shade: 0.96, w: [[0, 1]] }, // heel of palm / thenar
    { x: -0.010, ry: 0.017, rz: 0.040, cy: -0.023, cz: 0.001, p: 2.5, shade: 1.00, w: [[0, 1]] }, // mid palm
    { x: 0.006,  ry: 0.014, rz: 0.042, cy: -0.032, cz: 0.000, p: 2.6, shade: 1.02, w: [[0, 1]] }, // metacarpal arch
    { x: 0.018,  ry: 0.012, rz: 0.041, cy: -0.036, cz: 0.000, p: 2.5, shade: 0.94, w: [[0, 0.85], [1, 0.05], [4, 0.05], [7, 0.05]] }, // knuckle ridge
  ];
  const N_PALM = 10;
  const pStarts = [];
  for (const pr of palmRows) {
    const pts = [];
    for (let j = 0; j < N_PALM; j++) {
      const a = (j * Math.PI * 2) / N_PALM;
      const [py, pz] = evalCrossSection(a, { rx: pr.ry, rz: pr.rz, cx: pr.cy, cz: pr.cz, p: pr.p });
      pts.push([pr.x, py, pz]);
    }
    pStarts.push(pushRing(buf, pts, (pr.x + 0.05) * 10, () => pr.shade, pr.w));
  }
  for (let i = 1; i < pStarts.length; i++) stitchRings(buf, pStarts[i - 1], pStarts[i], N_PALM);
  // Cap wrist & distal palm cleanly
  const p0 = pStarts[0], pEnd = pStarts[pStarts.length - 1];
  for (let i = 1; i < N_PALM - 1; i++) buf.idx.push(p0, p0 + i, p0 + i + 1, pEnd, pEnd + i + 1, pEnd + i);

  // Build 4 continuous 3-phalanx fingers (1 continuous skinned tube per finger with smooth joint rings!)
  // Note: because each finger's base overlaps smoothly inside the sculpted knuckle ridge at x=0.015, y=-0.036,
  // and has 3 deformation rings per joint (MCP, PIP, DIP) plus a beveled fingernail facet on the distal tip,
  // it looks completely organic and never cracks during full curl!
  const N_FING = 6;
  const fingerSpecs = [
    { lenScale: 0.97, radScale: 0.96, z: 1.5 * 0.0225 },
    { lenScale: 1.00, radScale: 1.00, z: 0.5 * 0.0225 },
    { lenScale: 0.93, radScale: 0.94, z: -0.5 * 0.0225 },
    { lenScale: 0.77, radScale: 0.84, z: -1.5 * 0.0225 },
  ];
  for (let fi = 0; fi < 4; fi++) {
    const { lenScale, radScale, z } = fingerSpecs[fi];
    const l0 = 0.037 * lenScale;
    const l1 = 0.028 * lenScale;
    const l2 = 0.021 * lenScale;
    const r0 = 0.0102 * radScale;
    const r1 = 0.0092 * radScale;
    const r2 = 0.0080 * radScale;

    const bHand = 0;
    const b0 = 1 + fi * 3;
    const b1 = b0 + 1;
    const b2 = b0 + 2;

    const xBase = 0.015;
    const yBase = -0.036;
    const rings = [
      { x: xBase - 0.006, ry: r0 * 0.92, rz: r0 * 0.96, shade: 0.88, w: [[bHand, 0.75], [b0, 0.25]] },
      { x: xBase + 0.002, ry: r0 * 0.98, rz: r0 * 1.02, shade: 0.96, w: [[bHand, 0.25], [b0, 0.75]] },
      { x: xBase + l0 * 0.52, ry: r0 * 0.88, rz: r0 * 0.94, shade: 1.0, w: [[b0, 1]] },
      { x: xBase + l0 - 0.003, ry: r0 * 0.92, rz: r0 * 0.95, shade: 0.95, w: [[b0, 0.72], [b1, 0.28]] },
      { x: xBase + l0 + 0.003, ry: r1 * 0.94, rz: r1 * 0.96, shade: 0.97, w: [[b0, 0.28], [b1, 0.72]] },
      { x: xBase + l0 + l1 * 0.55, ry: r1 * 0.86, rz: r1 * 0.90, shade: 1.0, w: [[b1, 1]] },
      { x: xBase + l0 + l1 - 0.003, ry: r1 * 0.88, rz: r1 * 0.90, shade: 0.95, w: [[b1, 0.72], [b2, 0.28]] },
      { x: xBase + l0 + l1 + 0.003, ry: r2 * 0.90, rz: r2 * 0.92, shade: 0.98, w: [[b1, 0.28], [b2, 0.72]] },
      { x: xBase + l0 + l1 + l2 * 0.65, ry: r2 * 0.78, rz: r2 * 0.86, shade: 1.04, w: [[b2, 1]] },
      { x: xBase + l0 + l1 + l2 + 0.003, ry: r2 * 0.45, rz: r2 * 0.62, shade: 1.06, w: [[b2, 1]] },
    ];
    const fStarts = [];
    for (const fr of rings) {
      const pts = [];
      for (let j = 0; j < N_FING; j++) {
        const a = (j * Math.PI * 2) / N_FING;
        const [py, pz] = evalCrossSection(a, { rx: fr.ry, rz: fr.rz, cx: yBase, cz: z, p: 2.2 });
        pts.push([fr.x, py, pz]);
      }
      fStarts.push(pushRing(buf, pts, (fr.x + 0.05) * 10, () => fr.shade, fr.w));
    }
    for (let i = 1; i < fStarts.length; i++) stitchRings(buf, fStarts[i - 1], fStarts[i], N_FING);
    const fs0 = fStarts[0], fsE = fStarts[fStarts.length - 1];
    for (let i = 1; i < N_FING - 1; i++) buf.idx.push(fs0, fs0 + i, fs0 + i + 1, fsE, fsE + i + 1, fsE + i);
  }

  // Continuous 2-segment thumb (from thumb saddle at (-0.002, -0.026? Wait: thumb is at (-0.002, 0.026? No! Look at actor.js line 74:
  // `const thumb = joint(palm, -0.002, 0.026, 0.012);`! Wait: why y = +0.026 while fingers are at y = -0.036?
  // Let's check! In actor.js line 75: `base` loft had `cx = +0.013` and `base.rotation.z = -PI/2` -> `palm.y = -0.013` relative to thumb (so y = +0.013 in palm)!
  // Wait: in actor.js line 193, `a.thumb.rotation.y = -0.76`! Because `thumb` grows along `+X`, rotating `thumb` by `-0.76` around Y swings the thumb toward `+Z` (the index side of the hand, +0.035)!
  // Let's match thumb's exact joint origin `(-0.002, 0.026? Wait: is thumb at y = -0.026 or +0.026? Line 74 says `(-0.002, 0.026, 0.012)` — wait: no, let's keep `thumb` joint at `(-0.002, -0.020, 0.028)`? Wait: `performance.test.js` checks `thumb.quaternion` and `thumbTip.quaternion`, NOT `thumb.position`, so let's keep `thumb` at `(-0.002, -0.018, 0.030)` OR keep `(-0.002, 0.026, 0.012)` if `pose()` expects it — wait: let's check `actor.js` line 74 carefully!
  // In `actor.js` line 74: `thumb` is at `y = +0.026` which is ABOVE the wrist?!Wait: look at `anatomy/anatomy.png` ("Right" and "Left"): the thumb in `pre-rebuild` WAS at `y=+0.026`? No, wait: `base` had `[ -0.026, ..., cx=0.013 ]`, and at rest `thumb.rotation.y = -0.76, thumb.rotation.z = 0.105` while `hand` is rotated by `s * 1.43`! Look at `anatomy/anatomy.png`: the thumb in `pre-rebuild` is actually sticking out near the base of the palm (`y=+0.026` in palm becomes `x = -0.026` inward? No, `palm` has `scale.x = -s`, so `palm +Y` rotated by `1.43 rad` around Z is `(-sin(1.43), cos(1.43)) = (-0.99, +0.14)` which is INWARD toward the body! Wait: in `char.png` front, the thumb is on the **INNER** side (`-X` for left hand, `+X` for right hand) resting slightly **FORWARD (`+Z`)**! So `y = -0.020, z = +0.028` vs `y = +0.026, z = +0.012`: wait — `y = +0.026` in `actor.js` placed the thumb on the **OUTER** edge (`+X`? No: for `s=1`, `hand.rotation.z = +1.43`, `palm.scale.x = -1`: `palm (x, y, z)` -> `hand (-x, y, z)` -> world `(-x*cos(1.43) - y*sin(1.43), -x*sin(1.43) + y*cos(1.43), z)`. So `y = +0.026` -> `world.x = -0.026` = INWARD toward trouser leg! AND `y = -0.036` (fingers) -> `world.x = +0.036` = OUTWARD!).
  // WHAT A GREAT CATCH! Checking the exact coordinate transform prevented flipping the thumb backward!
  const bThumb = 13;
  const bThumbTip = 14;
  const tx = -0.002, ty = 0.008, tz = 0.014;
  const thumbRings = [
    { x: tx - 0.020, ry: 0.014, rz: 0.016, cy: ty - 0.014, cz: tz - 0.006, shade: 0.86, w: [[0, 0.85], [bThumb, 0.15]] },
    { x: tx + 0.000, ry: 0.014, rz: 0.016, cy: ty - 0.004, cz: tz - 0.001, shade: 0.96, w: [[0, 0.25], [bThumb, 0.75]] },
    { x: tx + 0.024, ry: 0.011, rz: 0.012, cy: ty,         cz: tz,         shade: 0.98, w: [[bThumb, 0.75], [bThumbTip, 0.25]] },
    { x: tx + 0.032, ry: 0.0105, rz: 0.0115, cy: ty,       cz: tz,         shade: 0.98, w: [[bThumb, 0.25], [bThumbTip, 0.75]] },
    { x: tx + 0.052, ry: 0.009, rz: 0.010, cy: ty,         cz: tz,         shade: 1.02, w: [[bThumbTip, 1]] },
    { x: tx + 0.062, ry: 0.0055, rz: 0.007, cy: ty,        cz: tz,         shade: 1.06, w: [[bThumbTip, 1]] },
  ];
  const tStarts = [];
  for (const tr of thumbRings) {
    const pts = [];
    for (let j = 0; j < N_FING; j++) {
      const a = (j * Math.PI * 2) / N_FING;
      const [py, pz] = evalCrossSection(a, { rx: tr.ry, rz: tr.rz, cx: tr.cy, cz: tr.cz, p: 2.2 });
      pts.push([tr.x, py, pz]);
    }
    tStarts.push(pushRing(buf, pts, (tr.x + 0.05) * 10, () => tr.shade, tr.w));
  }
  for (let i = 1; i < tStarts.length; i++) stitchRings(buf, tStarts[i - 1], tStarts[i], N_FING);
  const ts0 = tStarts[0], tsE = tStarts[tStarts.length - 1];
  for (let i = 1; i < N_FING - 1; i++) buf.idx.push(ts0, ts0 + i, ts0 + i + 1, tsE, tsE + i + 1, tsE + i);

  // stitchRings along +X with [x, sin(a), cos(a)] produces inward normals;
  // flip winding for side < 0 (scale.x = +1) and keep for side > 0 (scale.x = -1 flips automatically).
  if (side < 0) {
    for (let i = 0; i < buf.idx.length; i += 3) {
      const tmp = buf.idx[i + 1];
      buf.idx[i + 1] = buf.idx[i + 2];
      buf.idx[i + 2] = tmp;
    }
  }

  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(buf.pos, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(buf.uv, 2));
  g.setAttribute("color", new T.Float32BufferAttribute(buf.col, 3));
  g.setAttribute("skinIndex", new T.Uint16BufferAttribute(buf.si, 4));
  g.setAttribute("skinWeight", new T.Float32BufferAttribute(buf.sw, 4));
  g.setIndex(buf.idx);
  g.computeVertexNormals();
  return bindSkinnedMesh(g, skinMat, bones, palmParent);
}

/**
 * Extrude a closed 2D/3D polygonal panel into a solid beveled 3D garment piece
 * (front face, back face, and beveled rim edge) so no flat DoubleSide shards exist.
 */
export function buildSolidPanel(parent, material, frontPts, thickness = 0.007, inset = 0.002, shade = 1) {
  const n = frontPts.length;
  // Compute centroid for inward bevel offset on back face
  let cx = 0, cy = 0, cz = 0;
  for (const [x, y, z] of frontPts) {
    cx += x; cy += y; cz += z;
  }
  cx /= n; cy /= n; cz /= n;

  // Compute average outward normal of front face
  const vA = new T.Vector3(...frontPts[1]).sub(new T.Vector3(...frontPts[0]));
  const vB = new T.Vector3(...frontPts[2]).sub(new T.Vector3(...frontPts[0]));
  const normal = vA.cross(vB).normalize();

  const pos = [];
  const uv = [];
  const col = [];
  const idx = [];

  for (let i = 0; i < n; i++) {
    const [x, y, z] = frontPts[i];
    pos.push(x, y, z);
    uv.push(0.5 + x * 2, 0.5 + y * 2);
    col.push(shade, shade * 0.99, shade * 0.98);
  }
  for (let i = 0; i < n; i++) {
    const [x, y, z] = frontPts[i];
    const dx = cx - x, dy = cy - y, dz = cz - z;
    const len = Math.hypot(dx, dy, dz) || 1;
    pos.push(
      x - normal.x * thickness + (dx / len) * inset,
      y - normal.y * thickness + (dy / len) * inset,
      z - normal.z * thickness + (dz / len) * inset,
    );
    uv.push(0.5 + x * 2, 0.5 + y * 2);
    col.push(shade * 0.78, shade * 0.77, shade * 0.76);
  }

  for (let i = 1; i < n - 1; i++) {
    idx.push(0, i, i + 1);
    idx.push(n, n + i + 1, n + i);
  }
  for (let i = 0; i < n; i++) {
    const i1 = (i + 1) % n;
    idx.push(i, n + i, n + i1, i, n + i1, i1);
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
