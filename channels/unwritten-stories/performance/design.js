import * as T from "three";
import { joint } from "../shared/performance.js";
import { buildFace } from "./face-mesh.js";
import { buildLibrarianHair } from "./hair-builder.js";
import {
  bindSkinnedMesh,
  buildLoftGeometry,
  buildSolidPanel,
  evalCrossSection,
  packWeights,
} from "./geometry-builders.js";

// Keep exported `loft` helper compatible for any external caller
export function loft(parent, color, rows, n = 16, portraitMode = false) {
  const mapped = rows.map(([y, w, d, z = 0, x = 0]) => ({
    y,
    rx: w,
    rz: d,
    cz: z,
    cx: x,
    shade: portraitMode
      ? 1 - 0.18 * Math.max(0, 1 - Math.abs(y - 0.008) / 0.034)
      : 1,
  }));
  const mat =
    typeof color === "object" && color.isMaterial
      ? color
      : new T.MeshStandardMaterial({
          color,
          vertexColors: true,
          flatShading: true,
          roughness: 0.84,
        });
  const mesh = new T.Mesh(buildLoftGeometry(mapped, n), mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export function portrait(head, second, { skinColor, hairMat }) {
  const root = joint(head, 0, 0.134, 0);
  root.scale.set(0.86, 0.90, 0.85);
  const animateFace = buildFace(root, { skin: skinColor });
  buildLibrarianHair(root, hairMat, !second);
  return animateFace;
}

/**
 * Build an open-front tailored cardigan torso as a solid-thickness,
 * C-section sculpted shell (outer face + inner lining + placket rim)
 * skinned to [bodyBone, shoulderL(-X), shoulderR(+X)].
 */
function buildCardiganTorso(body, bones, mats) {
  // Each station: [y, rx, rz, cz, openHalfX, frontZ, backScale, shade]
  // openHalfX controls the V-neck / open front gap at +Z.
  const rows = [
    [-0.152, 0.175, 0.120, -0.010, 0.040, 0.118, 1.25, 0.90], // bottom hem with back drape
    [-0.120, 0.176, 0.122, -0.010, 0.038, 0.120, 1.24, 0.96], // ribbed hem top
    [-0.020, 0.168, 0.119, -0.008, 0.034, 0.120, 1.18, 0.99], // lower waist/hip
    [0.095,  0.156, 0.112, -0.005, 0.030, 0.122, 1.08, 1.00], // natural waist
    [0.205,  0.162, 0.118, -0.004, 0.032, 0.128, 1.04, 1.02], // lower bust / V apex
    [0.310,  0.168, 0.116, -0.004, 0.072, 0.122, 1.02, 1.04], // mid chest V-open
    [0.388,  0.162, 0.104, -0.006, 0.092, 0.104, 1.02, 1.04], // upper chest
    [0.428,  0.132, 0.092, -0.010, 0.084, 0.086, 1.00, 1.02], // shoulder slope
    [0.456,  0.082, 0.076, -0.012, 0.064, 0.056, 1.00, 0.96], // collar base
  ];

  // Angular sweep from right front opening (+openHalfX on +Z) around -Z back to left front opening (-openHalfX on +Z)
  // Using 16 outer samples + 16 inner samples (shell thickness ~9mm)
  const N = 16;
  const thick = 0.009;
  const pos = [];
  const uv = [];
  const col = [];
  const si = [];
  const sw = [];
  const idx = [];

  const ringStride = N * 2; // 0..N-1 outer, N..2N-1 inner (reversed)

  for (let i = 0; i < rows.length; i++) {
    const [y, rx, rz, cz, openX, frontZ, backScale, shade] = rows[i];
    // Start angle slightly right of +Z (`+openAngle`), sweep clockwise around back (-Z) to `-openAngle` (+2*PI)
    const openAngle = Math.min(Math.PI * 0.42, Math.asin(Math.min(0.95, openX / rx)));
    const aStart = openAngle;
    const aEnd = Math.PI * 2 - openAngle;

    for (let layer = 0; layer < 2; layer++) {
      const rOff = layer === 0 ? 0 : -thick;
      const sh = layer === 0 ? shade : shade * 0.68;
      for (let j = 0; j < N; j++) {
        const u = j / (N - 1);
        const a = aStart + u * (aEnd - aStart);
        const [px, pzBase] = evalCrossSection(a, {
          rx: rx + rOff,
          rz: rz + rOff,
          cz,
          p: 2.25,
          backScale,
        });
        // Gently pull front edges toward frontZ so placket sits cleanly over shirt/trousers
        const frontMix = Math.max(0, Math.cos(a));
        const pz = pzBase + frontMix * (frontZ - (cz + rz)) * 0.65 + (layer === 1 ? -0.003 * frontMix : 0);

        // Smooth shoulder-slope bone weighting near upper outer edges
        let weights = [[0, 1]];
        if (y > 0.33 && Math.abs(px) > 0.115) {
          const armFactor = T.MathUtils.clamp((Math.abs(px) - 0.115) / 0.06, 0, 1) *
            T.MathUtils.clamp((y - 0.33) / 0.09, 0, 1) * 0.35;
          const bArm = px < 0 ? 1 : 2;
          weights = [[0, 1 - armFactor], [bArm, armFactor]];
        }
        const bw = packWeights(weights);
        pos.push(px, y, pz);
        uv.push(u * 2.2, (y + 0.2) * 2.0);
        col.push(sh, sh * 0.99, sh);
        si.push(...bw.idx);
        sw.push(...bw.w);
      }
    }

    if (i > 0) {
      const prev = (i - 1) * ringStride;
      const curr = i * ringStride;
      // Outer surface
      for (let j = 0; j < N - 1; j++) {
        const p0 = prev + j, p1 = prev + j + 1;
        const c0 = curr + j, c1 = curr + j + 1;
        if ((i + j) & 1) idx.push(p0, p1, c1, p0, c1, c0);
        else idx.push(p0, p1, c0, c0, p1, c1);
      }
      // Inner lining
      for (let j = 0; j < N - 1; j++) {
        const p0 = prev + N + j, p1 = prev + N + j + 1;
        const c0 = curr + N + j, c1 = curr + N + j + 1;
        idx.push(p0, c1, p1, p0, c0, c1);
      }
      // Front right placket edge thickness (j = 0)
      idx.push(prev, curr, curr + N, prev, curr + N, prev + N);
      // Front left placket edge thickness (j = N - 1)
      const pR = prev + N - 1, cR = curr + N - 1;
      idx.push(pR, pR + N, cR + N, pR, cR + N, cR);
    }
  }

  // Cap bottom hem (i = 0) & top collar rim (i = last)
  const topBase = (rows.length - 1) * ringStride;
  for (let j = 0; j < N - 1; j++) {
    idx.push(j, j + N, j + N + 1, j, j + N + 1, j + 1);
    idx.push(topBase + j, topBase + j + 1, topBase + j + N + 1, topBase + j, topBase + j + N + 1, topBase + j + N);
  }

  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setAttribute("color", new T.Float32BufferAttribute(col, 3));
  g.setAttribute("skinIndex", new T.Uint16BufferAttribute(si, 4));
  g.setAttribute("skinWeight", new T.Float32BufferAttribute(sw, 4));
  g.setIndex(idx);
  g.computeVertexNormals();
  return bindSkinnedMesh(g, mats.cardigan, bones, body);
}

/**
 * Build sculpted 3D cardigan placket rib bands, shawl neck collar, bottom rib hem,
 * patch pockets, and 3 buttons.
 */
function buildCardiganDetails(body, mats) {
  // Ribbed bottom hem band (matching knit rib border in char.png)
  const hemStrip = buildLoftGeometry(
    [
      { y: -0.154, rx: 0.178, rz: 0.120, cz: -0.004, p: 2.25, backScale: 1.12, shade: 0.88 },
      { y: -0.118, rx: 0.179, rz: 0.122, cz: -0.004, p: 2.25, backScale: 1.12, shade: 0.96 },
    ],
    14,
    { capStart: false, capEnd: false },
  );
  // Wait: don't bridge the front opening! Instead use solid placket strips + side/back hem strips
  void hemStrip;

  for (const s of [-1, 1]) {
    // Upper V-neck ribbed placket strip (y = 0.205 -> 0.448, tucked cleanly outside shirt collar)
    buildSolidPanel(
      body,
      mats.cardiganTrim,
      [
        [s * 0.022, 0.205, 0.128],
        [s * 0.046, 0.205, 0.125],
        [s * 0.112, 0.438, 0.068],
        [s * 0.086, 0.446, 0.064],
      ],
      0.010,
      0.0015,
      1.04,
    );

    // Lower vertical front placket strip (y = -0.152 -> 0.205)
    buildSolidPanel(
      body,
      mats.cardiganTrim,
      [
        [s * 0.032, -0.152, 0.121],
        [s * 0.056, -0.152, 0.119],
        [s * 0.045, 0.205, 0.126],
        [s * 0.022, 0.205, 0.128],
      ],
      0.011,
      0.0015,
      1.02,
    );

    // Tailored 3D patch pocket on lower cardigan front
    buildSolidPanel(
      body,
      mats.cardiganTrim,
      [
        [s * 0.078, -0.072, 0.120],
        [s * 0.148, -0.072, 0.100],
        [s * 0.146, 0.036, 0.102],
        [s * 0.076, 0.036, 0.122],
      ],
      0.008,
      0.002,
      1.05,
    );
  }

  // Rear cardigan collar rib band wrapping behind neck
  const collarPts = [];
  for (let i = 0; i <= 8; i++) {
    const a = Math.PI * 0.35 + (i / 8) * Math.PI * 1.3;
    collarPts.push({ x: Math.sin(a) * 0.084, z: Math.cos(a) * 0.076 - 0.012 });
  }
  const cPos = [];
  const cCol = [];
  const cIdx = [];
  for (let i = 0; i < collarPts.length; i++) {
    const { x, z } = collarPts[i];
    cPos.push(x, 0.434, z, x, 0.466, z * 0.96);
    cCol.push(0.92, 0.92, 0.94, 1.04, 1.04, 1.06);
    if (i > 0) {
      const a = (i - 1) * 2, b = i * 2;
      cIdx.push(a, b, b + 1, a, b + 1, a + 1);
    }
  }
  const cg = new T.BufferGeometry();
  cg.setAttribute("position", new T.Float32BufferAttribute(cPos, 3));
  cg.setAttribute("color", new T.Float32BufferAttribute(cCol, 3));
  cg.setIndex(cIdx);
  cg.computeVertexNormals();
  const cMesh = new T.Mesh(cg, new T.MeshStandardMaterial({
    color: 0x242e4c,
    vertexColors: true,
    flatShading: true,
    side: T.DoubleSide,
    roughness: 0.88,
  }));
  cMesh.castShadow = true;
  body.add(cMesh);

  // 3 sculpted buttons on wearer's left (+X) placket matching char.png
  for (const y of [0.185, 0.055, -0.075]) {
    const btn = new T.Mesh(new T.CylinderGeometry(0.011, 0.012, 0.006, 10), mats.button);
    btn.position.set(0.039, y, 0.130);
    btn.rotation.x = Math.PI / 2;
    btn.castShadow = true;
    body.add(btn);
  }
}

/**
 * Build contoured button-down shirt tucked into high-waisted trousers,
 * with sculpted 3D folded collar stand and collar points.
 */
function buildShirtAndCollar(body, mats) {
  // Contoured shirt torso sitting inside the open cardigan & tucked into trouser waistband (y = 0.195..0.425)
  // Top slopes open at the front V-throat so bare neck skin shows naturally above y = 0.355!
  const shirtRows = [
    { y: 0.195, rx: 0.128, rz: 0.090, cz: 0.004, p: 2.2, shade: 0.90 },
    { y: 0.255, rx: 0.134, rz: 0.098, cz: 0.006, p: 2.2, shade: 0.98 },
    { y: 0.325, rx: 0.138, rz: 0.104, cz: 0.004, p: 2.1, shade: 1.04 },
    { y: 0.385, rx: 0.126, rz: 0.092, cz: -0.004, p: 2.0, shade: 1.04 },
    { y: 0.432, rx: 0.088, rz: 0.072, cz: -0.016, p: 2.0, shade: 0.96 },
  ];
  const shirtGeo = buildLoftGeometry(shirtRows, 14, { capStart: true, capEnd: false });
  const shirtMesh = new T.Mesh(shirtGeo, mats.shirt);
  shirtMesh.castShadow = true;
  shirtMesh.receiveShadow = true;
  body.add(shirtMesh);

  // Shirt center front button placket fold (stops at open V throat y = 0.355)
  buildSolidPanel(
    body,
    mats.shirt,
    [
      [-0.012, 0.205, 0.098],
      [0.012, 0.205, 0.098],
      [0.012, 0.355, 0.106],
      [-0.012, 0.355, 0.106],
    ],
    0.006,
    0.001,
    1.03,
  );

  // Open-front shirt collar band wrapping around back/sides of neck (leaves throat V open!)
  const standPts = [];
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.28 + (i / 10) * Math.PI * 1.44;
    standPts.push({ x: Math.sin(a) * 0.062, z: Math.cos(a) * 0.064 - 0.004 });
  }
  const stPos = [], stCol = [], stIdx = [];
  for (let i = 0; i < standPts.length; i++) {
    const { x, z } = standPts[i];
    stPos.push(x, 0.425, z, x * 0.92, 0.486, z * 0.92);
    stCol.push(0.92, 0.92, 0.92, 1.04, 1.04, 1.04);
    if (i > 0) {
      const a = (i - 1) * 2, b = i * 2;
      stIdx.push(a, b, b + 1, a, b + 1, a + 1);
    }
  }
  const stGeo = new T.BufferGeometry();
  stGeo.setAttribute("position", new T.Float32BufferAttribute(stPos, 3));
  stGeo.setAttribute("color", new T.Float32BufferAttribute(stCol, 3));
  stGeo.setIndex(stIdx);
  stGeo.computeVertexNormals();
  const standMesh = new T.Mesh(stGeo, new T.MeshStandardMaterial({
    color: 0xdccbb2,
    vertexColors: true,
    flatShading: true,
    side: T.DoubleSide,
    roughness: 0.78,
  }));
  standMesh.castShadow = true;
  body.add(standMesh);

  // Folded 3D shirt collar lapels framing the open throat V
  for (const s of [-1, 1]) {
    buildSolidPanel(
      body,
      mats.shirt,
      [
        [s * 0.044, 0.484, 0.032],
        [s * 0.082, 0.448, 0.072],
        [s * 0.070, 0.378, 0.112],
        [s * 0.022, 0.418, 0.098],
      ],
      0.008,
      0.0015,
      1.02,
    );
  }
}

/**
 * Build continuous 3D ochre lanyard cord + brass split-ring + detailed brass key.
 */
function buildLanyardAndKey(body, mats) {
  const key = joint(body);

  // Continuous 3D flat-ribbon cord draping from back of neck under collar to chest ring
  const cordPts = [
    [-0.044, 0.474, -0.020, 0.0070, 0.0028],
    [-0.052, 0.444, 0.078, 0.0075, 0.0028],
    [-0.036, 0.372, 0.128, 0.0078, 0.0028],
    [-0.019, 0.275, 0.136, 0.0075, 0.0028],
    [-0.003, 0.190, 0.135, 0.0072, 0.0028],
    [0.003,  0.190, 0.135, 0.0072, 0.0028],
    [0.019,  0.275, 0.136, 0.0075, 0.0028],
    [0.036,  0.372, 0.128, 0.0078, 0.0028],
    [0.052,  0.444, 0.078, 0.0075, 0.0028],
    [0.044,  0.474, -0.020, 0.0070, 0.0028],
  ];
  const pos = [];
  const col = [];
  const idx = [];
  const n = 4;
  for (let i = 0; i < cordPts.length; i++) {
    const [x, y, z, w, t] = cordPts[i];
    const prev = cordPts[Math.max(0, i - 1)];
    const next = cordPts[Math.min(cordPts.length - 1, i + 1)];
    const tx = next[0] - prev[0], ty = next[1] - prev[1], tz = next[2] - prev[2];
    const tan = new T.Vector3(tx, ty, tz).normalize();
    const fwd = new T.Vector3(0, 0, 1);
    const side = new T.Vector3().crossVectors(tan, fwd).normalize();
    if (side.lengthSq() < 0.01) side.set(1, 0, 0);
    const out = new T.Vector3().crossVectors(side, tan).normalize();

    const offsets = [
      [-w, -t, 0.85],
      [w, -t, 0.85],
      [w, t, 1.06],
      [-w, t, 1.06],
    ];
    for (const [uo, vo, sh] of offsets) {
      pos.push(
        x + side.x * uo + out.x * vo,
        y + side.y * uo + out.y * vo,
        z + side.z * uo + out.z * vo,
      );
      col.push(sh, sh * 0.96, sh * 0.88);
    }
    if (i > 0) {
      const a = (i - 1) * n, b = i * n;
      for (let k = 0; k < n; k++) {
        const k1 = (k + 1) % n;
        idx.push(a + k, b + k, b + k1, a + k, b + k1, a + k1);
      }
    }
  }
  const cg = new T.BufferGeometry();
  cg.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  cg.setAttribute("color", new T.Float32BufferAttribute(col, 3));
  cg.setIndex(idx);
  cg.computeVertexNormals();
  const cordMesh = new T.Mesh(cg, mats.lanyard);
  cordMesh.castShadow = true;
  body.add(cordMesh);

  // Brass split ring + key hanging naturally at trouser waistband (y = 0.105..0.185)
  const kz = 0.135;
  const ring = new T.Mesh(new T.TorusGeometry(0.015, 0.0038, 6, 12), mats.brass);
  ring.position.set(0, 0.175, kz);
  ring.castShadow = true;
  key.add(ring);

  const bow = new T.Mesh(new T.TorusGeometry(0.011, 0.0035, 6, 10), mats.brass);
  bow.position.set(0, 0.156, kz);
  bow.castShadow = true;
  key.add(bow);

  const collar = new T.Mesh(new T.CylinderGeometry(0.006, 0.006, 0.006, 8), mats.brass);
  collar.position.set(0, 0.142, kz);
  key.add(collar);

  const shaft = new T.Mesh(new T.CylinderGeometry(0.0042, 0.0042, 0.046, 8), mats.brass);
  shaft.position.set(0, 0.120, kz);
  shaft.castShadow = true;
  key.add(shaft);

  // Key bit with 2 wards facing +X (viewer's right, matching char.png)
  for (const [wy, ww] of [[0.108, 0.018], [0.119, 0.013]]) {
    const ward = new T.Mesh(new T.BoxGeometry(ww, 0.0065, 0.007), mats.brass);
    ward.position.set(ww * 0.5 + 0.002, wy, kz);
    ward.castShadow = true;
    key.add(ward);
  }
  return key;
}

export function wardrobe(body, _root, { bones, mats }) {
  // Anatomical neck rising cleanly from shirt collar into head
  const strips = 10;
  const neckGeo = buildLoftGeometry(
    [
      { y: 0.405, rx: 0.044, rz: 0.052, cz: 0.025, shade: 0.88 },
      { y: 0.455, rx: 0.049, rz: 0.056, cz: 0.012, shade: 0.94 },
      { y: 0.505, rx: 0.048, rz: 0.055, cz: 0.002, shade: 0.98 },
      { y: 0.555, rx: 0.050, rz: 0.054, cz: -0.002, shade: 0.92 },
      { y: 0.605, rx: 0.054, rz: 0.056, cz: -0.004, shade: 0.82 },
    ],
    strips,
    { capStart: true, capEnd: true },
  );
  // Vertical planar normals prevent horizontal collar banding
  const normals = neckGeo.attributes.normal;
  for (let i = 0; i < normals.count; i++) {
    const angle = ((i % strips) * 2 * Math.PI) / strips;
    normals.setXYZ(i, Math.sin(angle), 0, Math.cos(angle));
  }
  const neckMat = mats.skin.clone();
  neckMat.flatShading = false;
  const neck = new T.Mesh(neckGeo, neckMat);
  neck.castShadow = true;
  neck.receiveShadow = true;
  body.add(neck);

  buildShirtAndCollar(body, mats);
  buildCardiganTorso(body, bones, mats);
  buildCardiganDetails(body, mats);
  return buildLanyardAndKey(body, mats);
}
