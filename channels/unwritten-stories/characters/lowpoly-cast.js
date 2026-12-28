import * as T from "three";
import { CCDIKSolver } from "three/addons/animation/CCDIKSolver.js";
import { presets } from "./presets.js";
import { expressionAt, actorSeed, gripSocket } from "../shared/performance.js";
export { gripSocket };

const V = (...a) => new T.Vector3(...a);

function makeMat(color, roughness = 0.80, metalness = 0.0, extra = {}) {
  return new T.MeshStandardMaterial({
    color,
    flatShading: true,
    roughness,
    metalness,
    vertexColors: !!extra.vertexColors,
    side: extra.side ?? T.FrontSide,
  });
}

function packWeights(pairs) {
  const idx = [0, 0, 0, 0];
  const w = [0, 0, 0, 0];
  let sum = 0;
  for (let i = 0; i < Math.min(4, pairs.length); i++) {
    idx[i] = pairs[i][0];
    w[i] = pairs[i][1];
    sum += pairs[i][1];
  }
  if (sum > 0) for (let i = 0; i < 4; i++) w[i] /= sum;
  else w[0] = 1;
  return { idx, w };
}

function evalRingPoint(angle, { rx, rz, cx = 0, cz = 0, p = 2.2, frontScale = 1, backScale = 1 }) {
  const sx = Math.sin(angle);
  const czA = Math.cos(angle);
  let x = sx;
  let z = czA;
  if (p !== 2) {
    const exp = 2 / p;
    x = Math.sign(sx) * Math.pow(Math.abs(sx), exp);
    z = Math.sign(czA) * Math.pow(Math.abs(czA), exp);
  }
  return [cx + x * rx, cz + z * rz * (z >= 0 ? frontScale : backScale)];
}

// Append a lofted tube into a shared multi-material skinned mesh buffer.
function appendSkinnedLoft(
  buf,
  rows,
  radialSegments,
  matIndex,
  { axis = "y", capStart = true, capEnd = true } = {},
) {
  const base = buf.pos.length / 3;
  const descending =
    rows.length > 1 &&
    (axis === "y" ? rows[rows.length - 1].pos < rows[0].pos : rows[rows.length - 1].pos < rows[0].pos);
  const indexStart = buf.idx.length;

  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const sh = r.shade ?? 1;
    const bw = packWeights(r.weights ?? [[0, 1]]);
    for (let j = 0; j < radialSegments; j++) {
      const a = (j * Math.PI * 2) / radialSegments + (r.phase ?? 0);
      const [u, v] = evalRingPoint(a, r);
      if (axis === "y") buf.pos.push(u, r.pos, v);
      else buf.pos.push(r.pos, u, v);
      buf.col.push(sh, sh * 0.99, sh * 0.98);
      buf.si.push(...bw.idx);
      buf.sw.push(...bw.w);
      if (i > 0) {
        const k = base + i * radialSegments + j;
        const l = base + i * radialSegments + ((j + 1) % radialSegments);
        if (!descending) {
          buf.idx.push(k - radialSegments, l - radialSegments, l);
          buf.idx.push(k - radialSegments, l, k);
        } else {
          buf.idx.push(k - radialSegments, l, l - radialSegments);
          buf.idx.push(k - radialSegments, k, l);
        }
      }
    }
  }

  if (capStart) {
    for (let i = 1; i < radialSegments - 1; i++) {
      if (!descending) buf.idx.push(base, base + i + 1, base + i);
      else buf.idx.push(base, base + i, base + i + 1);
    }
  }
  if (capEnd) {
    const last = base + (rows.length - 1) * radialSegments;
    for (let i = 1; i < radialSegments - 1; i++) {
      if (!descending) buf.idx.push(last, last + i, last + i + 1);
      else buf.idx.push(last, last + i + 1, last + i);
    }
  }

  buf.groups.push({ start: indexStart, count: buf.idx.length - indexStart, materialIndex: matIndex });
}

function finalizeSkinnedGeometry(buf) {
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(buf.pos, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(buf.col, 3));
  g.setAttribute("skinIndex", new T.Uint16BufferAttribute(buf.si, 4));
  g.setAttribute("skinWeight", new T.Float32BufferAttribute(buf.sw, 4));
  g.setIndex(buf.idx);
  for (const grp of buf.groups) g.addGroup(grp.start, grp.count, grp.materialIndex);
  g.computeVertexNormals();
  return g;
}

// Solid static low-poly block helper for head hair, props, boots, and facial bars.
function addBlock(parent, geo, mat, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) {
  const m = new T.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  m.rotation.set(rx, ry, rz);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

const BOX_GEO = new T.BoxGeometry(1, 1, 1);
const OCTA_GEO = new T.IcosahedronGeometry(1, 0);
const CYL6_GEO = new T.CylinderGeometry(0.86, 1, 1, 6);

// Build faceted low-poly head (clean planes, non-feminine male jaw when configured).
function buildLowPolyPortrait(headBone, kind, spec) {
  const faceRoot = new T.Group();
  faceRoot.scale.set(...spec.headScale);
  headBone.add(faceRoot);

  const skinMat = makeMat(spec.skin, 0.78, 0, { vertexColors: true });
  const solidSkinMat = makeMat(spec.skin, 0.78, 0);
  const hairMat = makeMat(spec.hair, 0.76, 0);
  const hairVertMat = makeMat(spec.hair, 0.76, 0, { vertexColors: true });
  const darkMat = makeMat(0x1b1617, 0.58, 0);
  const browMat = makeMat(spec.hair, 0.72, 0);
  const mouthMat = makeMat(kind === "mom" ? 0x7c3e36 : 0x5c3027, 0.76, 0);
  const cavityMat = makeMat(0x281012, 0.85, 0);

  // Faceted skull loft from chin/jaw up to crown (8-sided superellipse with sculpted jawWidth).
  const jw = spec.jawW;
  const cw = spec.chinW;
  const skullBuf = { pos: [], col: [], si: [], sw: [], idx: [], groups: [] };
  appendSkinnedLoft(
    skullBuf,
    [
      { pos: -0.118, rx: cw * 0.78, rz: 0.056, cz: 0.012, p: 2.5, shade: 0.88 },
      { pos: -0.095, rx: jw * 0.88, rz: 0.088, cz: 0.016, p: 2.5, frontScale: 1.06, shade: 0.96 },
      { pos: -0.052, rx: jw * 1.06, rz: 0.102, cz: 0.008, p: 2.3, frontScale: 1.05, shade: 1.0 },
      { pos: 0.002, rx: 0.084, rz: 0.106, cz: 0.002, p: 2.2, frontScale: 1.02, shade: 1.0 },
      { pos: 0.052, rx: 0.086, rz: 0.106, cz: -0.002, p: 2.1, shade: 1.0 },
      { pos: 0.096, rx: 0.072, rz: 0.092, cz: -0.008, p: 2.0, shade: 0.98 },
      { pos: 0.122, rx: 0.040, rz: 0.054, cz: -0.012, p: 2.0, shade: 0.96 },
    ],
    8,
    0,
    { capStart: true, capEnd: true },
  );
  const skullGeo = finalizeSkinnedGeometry(skullBuf);
  const skullMesh = new T.Mesh(skullGeo, skinMat);
  skullMesh.castShadow = true;
  skullMesh.receiveShadow = true;
  faceRoot.add(skullMesh);

  // Faceted tapered nose wedge (4-sided prism angled smoothly from bridge to tip).
  const noseGeo = new T.CylinderGeometry(0.45, 1.0, 1, 4);
  noseGeo.rotateY(Math.PI / 4);
  addBlock(faceRoot, noseGeo, solidSkinMat, 0, -0.024, 0.110, spec.noseW * 1.35, 0.046, spec.noseW * 1.45, -0.28, 0, 0);

  // Ears (clean low-poly angled wedges).
  for (const s of [-1, 1]) {
    addBlock(faceRoot, CYL6_GEO, solidSkinMat, s * 0.086, -0.014, -0.004, 0.012, 0.042, 0.018, 0, 0, s * -0.14);
  }

  // Eyes: recessed socket, pale sclera, dark iris/pupil, and persistent upper lid grazing iris.
  const socketMat = makeMat(new T.Color(spec.skin).multiplyScalar(0.62).getHex(), 0.88, 0);
  const scleraMat = makeMat(0xebe7df, 0.45, 0);
  const eyes = [-1, 1].map((s) => {
    const g = new T.Group();
    g.position.set(s * 0.033, 0.004, 0.098);
    faceRoot.add(g);
    const socket = addBlock(
      g,
      BOX_GEO,
      socketMat,
      0,
      0.001,
      -0.003,
      0.028 * spec.eyeScale,
      0.022 * spec.eyeScale,
      0.005,
    );
    socket.castShadow = false;
    const sclera = addBlock(
      g,
      OCTA_GEO,
      scleraMat,
      0,
      0,
      -0.0005,
      0.0135 * spec.eyeScale,
      0.0105 * spec.eyeScale,
      0.004,
    );
    sclera.castShadow = false;
    const pupil = addBlock(g, OCTA_GEO, darkMat, 0, 0, 0.0025, 0.0085 * spec.eyeScale, 0.0095 * spec.eyeScale, 0.004);
    const lid = addBlock(
      g,
      BOX_GEO,
      solidSkinMat,
      0,
      0.009,
      0.004,
      0.026 * spec.eyeScale,
      0.006,
      0.012,
      0,
      0,
      0,
    );
    lid.visible = true;
    return { g, socket, sclera, pupil, lid };
  });

  // Brows: clean faceted bars positioned above eyes.
  const brows = [-1, 1].map((s) =>
    addBlock(
      faceRoot,
      BOX_GEO,
      browMat,
      s * 0.034,
      0.028,
      0.104,
      0.034,
      spec.browThick,
      0.012,
      0,
      s * -0.14,
      0,
    ),
  );

  // Mouth: clean low-poly mouth strip + dark inner recess when speaking/shocked.
  const mouthGroup = new T.Group();
  mouthGroup.position.set(0, -0.072, 0.108);
  faceRoot.add(mouthGroup);
  const mouthCavity = addBlock(mouthGroup, BOX_GEO, cavityMat, 0, 0, -0.002, 0.028, 0.006, 0.010);
  const upperLip = addBlock(mouthGroup, BOX_GEO, mouthMat, 0, 0.0035, 0.002, 0.030, 0.005, 0.008);
  const lowerLip = addBlock(mouthGroup, BOX_GEO, mouthMat, 0, -0.0035, 0.002, 0.026, 0.005, 0.008);
  if (kind === "dad") {
    // Low-poly faceted beard + mustache wrapping lower jaw cleanly.
    addBlock(faceRoot, CYL6_GEO, hairMat, 0, -0.088, 0.040, 0.080, 0.068, 0.074, 0.12, 0, 0);
    addBlock(faceRoot, BOX_GEO, hairMat, 0, -0.114, 0.076, 0.088, 0.034, 0.056, 0.16, 0, 0);
    for (const s of [-1, 1]) {
      addBlock(faceRoot, BOX_GEO, hairMat, s * 0.068, -0.052, 0.028, 0.024, 0.082, 0.088, 0, 0, s * -0.06);
      addBlock(faceRoot, BOX_GEO, hairMat, s * 0.018, -0.057, 0.105, 0.032, 0.012, 0.016, 0, 0, s * -0.14);
    }
    mouthGroup.position.z = 0.115;
  }

  // Contoured faceted hair cap following the skull down to the nape.
  const hairBuf = { pos: [], col: [], si: [], sw: [], idx: [], groups: [] };
  appendSkinnedLoft(
    hairBuf,
    [
      { pos: -0.028, rx: 0.074, rz: 0.088, cz: -0.036, p: 2.0, frontScale: 0.35, backScale: 1.05, shade: 0.86 },
      { pos: 0.020, rx: 0.086, rz: 0.098, cz: -0.028, p: 2.0, frontScale: 0.56, backScale: 1.12, shade: 0.90 },
      { pos: 0.055, rx: 0.089, rz: 0.104, cz: -0.020, p: 2.0, frontScale: 0.78, backScale: 1.12, shade: 0.94 },
      { pos: 0.086, rx: 0.088, rz: 0.106, cz: -0.014, p: 2.0, frontScale: 0.92, backScale: 1.08, shade: 0.98 },
      { pos: 0.114, rx: 0.075, rz: 0.095, cz: -0.010, p: 2.0, shade: 1.00 },
      { pos: 0.132, rx: 0.044, rz: 0.058, cz: -0.012, p: 2.0, shade: 1.02 },
    ],
    8,
    0,
    { capStart: true, capEnd: true },
  );
  const capMesh = new T.Mesh(finalizeSkinnedGeometry(hairBuf), hairVertMat);
  capMesh.castShadow = true;
  capMesh.receiveShadow = true;
  faceRoot.add(capMesh);

  // Archetype hair silhouettes: angled faceted locks & swept planes.
  if (spec.bobHair) {
    // Mom: contoured bob back shell + angled side sweeps framing face.
    const backBob = { pos: [], col: [], si: [], sw: [], idx: [], groups: [] };
    appendSkinnedLoft(
      backBob,
      [
        { pos: -0.095, rx: 0.092, rz: 0.088, cz: -0.034, p: 2.1, frontScale: 0.65, backScale: 1.18, shade: 0.86 },
        { pos: -0.015, rx: 0.102, rz: 0.098, cz: -0.026, p: 2.1, frontScale: 0.68, backScale: 1.15, shade: 0.96 },
        { pos: 0.058, rx: 0.096, rz: 0.102, cz: -0.018, p: 2.0, frontScale: 0.76, backScale: 1.10, shade: 1.00 },
      ],
      8,
      0,
      { capStart: true, capEnd: true },
    );
    const bobMesh = new T.Mesh(finalizeSkinnedGeometry(backBob), hairVertMat);
    bobMesh.castShadow = true;
    faceRoot.add(bobMesh);
    for (const s of [-1, 1]) {
      addBlock(faceRoot, CYL6_GEO, hairMat, s * 0.086, -0.002, 0.010, 0.022, 0.145, 0.042, 0.12, s * 0.22, s * 0.06);
      addBlock(faceRoot, CYL6_GEO, hairMat, s * 0.042, 0.082, 0.068, 0.046, 0.026, 0.048, 0.35, s * -0.18, s * -0.28);
    }
  } else if (kind === "guard" || kind === "staff") {
    const sideMat = spec.hairAccent ? makeMat(spec.hairAccent, 0.78, 0) : hairMat;
    // Swept top crest + tapered back & temple sideburns.
    addBlock(faceRoot, CYL6_GEO, hairMat, 0.012, 0.106, 0.022, 0.068, 0.042, 0.095, 0.18, -0.16, 0.12);
    for (const s of [-1, 1]) {
      addBlock(faceRoot, CYL6_GEO, sideMat, s * 0.082, 0.028, 0.002, 0.013, 0.072, 0.046, 0.08, 0, 0);
    }
  } else {
    // Dad & Ben: clustered faceted curly tufts over the contoured hair cap.
    for (let i = 0; i < 16; i++) {
      const a = i * 2.35;
      const r = i < 10 ? 0.066 : 0.034;
      addBlock(
        faceRoot,
        OCTA_GEO,
        hairMat,
        r * Math.cos(a),
        0.102 + 0.014 * Math.sin(i * 2.7) + (i >= 10 ? 0.022 : 0),
        r * Math.sin(a) - 0.005,
        0.040,
        0.034,
        0.040,
        a * 0.4,
        0.2,
        a * 0.5,
      );
    }
  }

  return (t, e, gaze, nod, cues, stillness = 0) => {
    const {shock = 0, alarm = 0, relief = 0, extraBlink = 0, turn = 0, lookUp = 0} = cues;
    const live = 1 - T.MathUtils.clamp(stillness, 0, 1);
    const blink = T.MathUtils.clamp(Math.max(e.blink, extraBlink), 0, 1);
    const gx = T.MathUtils.clamp(0.35 * live * Math.sin(t * 1.51) + gaze + (kind === "guard" ? turn * 0.65 : 0), -1, 1);
    const up = kind === "ben" ? lookUp : -0.08 - nod * 0.2 + shock * 0.30;
    const brow = kind === "dad" ? 0.34 - relief * 0.58 : kind === "mom" ? -0.40 : 0.16 - 0.65 * shock - 0.42 * alarm;
    const asym = 0.16 * live * Math.sin(t * 1.2) + 0.22 * turn;
    const jaw = Math.min(1, e.jaw * 1.25 + 0.22 * shock + 0.12 * alarm);
    const smile = 0.50 * relief - (kind === "mom" ? 0.28 : kind === "dad" ? 0.20 : 0.04);

    for (let i = 0; i < 2; i++) {
      const s = i === 0 ? -1 : 1;
      const { sclera, pupil, lid } = eyes[i];
      const open = 1 - blink;
      sclera.visible = blink < 0.92;
      sclera.scale.y = 0.0105 * spec.eyeScale * Math.max(0.12, open);
      pupil.visible = blink < 0.85;
      pupil.scale.y = 0.0095 * spec.eyeScale * Math.max(0.15, open);
      pupil.position.x = gx * 0.0045;
      pupil.position.y = up * 0.003;
      // Persistent upper eyelid grazes top of iris at rest and closes smoothly on blink.
      lid.visible = true;
      lid.position.y = 0.009 - blink * 0.009 - 0.0015 * (1 - shock);
      lid.scale.y = 0.006 + blink * 0.017;

      const b = brows[i];
      b.position.y = 0.028 - 0.010 * brow + 0.005 * asym * s;
      b.rotation.z = (brow * 0.24 + asym * 0.18 * s) * s;
    }

    const openH = jaw * 0.016;
    const narrow = 1 - 0.30 * (e.round * 0.65);
    mouthGroup.scale.x = narrow;
    upperLip.position.y = 0.0035 + openH * 0.22 + smile * 0.002;
    lowerLip.position.y = -0.0035 - openH * 0.78 + smile * 0.002;
    mouthCavity.visible = openH > 0.002;
    mouthCavity.position.y = -openH * 0.28;
    mouthCavity.scale.y = Math.max(0.002, openH * 0.95);
  };
}

// Build faceted low-poly shoe/boot or socked sole attached directly to footBone.
function buildFootwear(footBone, kind, spec, side) {
  const shoeGroup = new T.Group();
  footBone.add(shoeGroup);
  const shoeMat = makeMat(spec.shoe, spec.rainBoots ? 0.42 : 0.68, 0);
  const soleMat = makeMat(spec.rainBoots ? 0x613928 : 0x16171c, 0.84, 0);

  if (spec.rainBoots) {
    // Ben's iconic chunky low-poly yellow rainboots (matching world foot ground y = -0.056).
    addBlock(shoeGroup, CYL6_GEO, shoeMat, 0, 0.076, 0, 0.095, 0.196, 0.100);
    addBlock(shoeGroup, CYL6_GEO, makeMat(0xe3930d, 0.50), 0, 0.172, 0, 0.101, 0.018, 0.106);
    addBlock(shoeGroup, BOX_GEO, shoeMat, 0, 0.018, 0.064, 0.132, 0.068, 0.158);
    addBlock(shoeGroup, BOX_GEO, soleMat, 0, -0.036, 0.042, 0.144, 0.028, 0.236);
  } else {
    // Grounded adult low-poly boot / dress shoe / sneaker (sole bottom at y = -0.056).
    addBlock(shoeGroup, BOX_GEO, soleMat, 0, -0.042, 0.044, 0.114 * spec.legScale, 0.026, 0.242);
    addBlock(shoeGroup, BOX_GEO, shoeMat, 0, -0.010, 0.042, 0.108 * spec.legScale, 0.052, 0.228);
    addBlock(shoeGroup, BOX_GEO, shoeMat, 0, 0.022, -0.004, 0.098 * spec.legScale, 0.048, 0.112);
  }

  // Socked/bare foot fallback (visible on Ben's missing-boot foot in rescue scene).
  const soleGroup = new T.Group();
  soleGroup.visible = false;
  footBone.add(soleGroup);
  const sockMat = makeMat(kind === "ben" ? 0xd4cdc1 : spec.skin, 0.82, 0);
  addBlock(soleGroup, BOX_GEO, sockMat, 0, -0.024, 0.034, 0.090, 0.052, 0.172);
  void side;
  return { shoe: shoeGroup, sole: soleGroup };
}

// Add continuous shoulder -> upper arm -> elbow -> forearm -> palm -> 5-finger SkinnedMesh into upperBuf.
function appendArmAndHand(upperBuf, spec, s, indices, matMap) {
  const { chestIdx, shoulderIdx, elbowIdx, handIdx, fingerIdx, thumbIdx, thumbTipIdx } = indices;
  const sx = s * spec.shoulderX;
  const as = spec.armScale;
  const hs = spec.handScale;
  const sleeveMat = spec.shortSleeves ? matMap.shirt : matMap.jacket;
  const foreMat = spec.shortSleeves ? matMap.skin : matMap.jacket;

  // Shoulder -> Elbow -> Wrist loft (in skeleton root space; rest shoulder at (sx, 1.394, 0)).
  const sy = 1.394;
  const ey = sy - 0.307;
  const wy = ey - 0.318;

  // Upper arm sleeve/arm (8-sided faceted tube with 3-ring shoulder & elbow blends).
  appendSkinnedLoft(
    upperBuf,
    [
      { pos: sy + 0.038, rx: 0.052 * as, rz: 0.058 * as, cx: sx - s * 0.026, shade: 0.94, weights: [[chestIdx, 0.65], [shoulderIdx, 0.35]] },
      { pos: sy + 0.004, rx: 0.068 * as, rz: 0.072 * as, cx: sx, shade: 1.00, weights: [[chestIdx, 0.22], [shoulderIdx, 0.78]] },
      { pos: sy - 0.085, rx: 0.063 * as, rz: 0.066 * as, cx: sx, shade: 1.00, weights: [[shoulderIdx, 1]] },
      { pos: ey + 0.055, rx: 0.057 * as, rz: 0.060 * as, cx: sx, shade: 0.98, weights: [[shoulderIdx, 0.85], [elbowIdx, 0.15]] },
      ...(spec.shortSleeves
        ? [
            { pos: ey + 0.044, rx: 0.063 * as, rz: 0.065 * as, cx: sx, shade: 0.94, weights: [[shoulderIdx, 0.80], [elbowIdx, 0.20]] },
            { pos: ey + 0.046, rx: 0.048 * as, rz: 0.050 * as, cx: sx, shade: 0.72, weights: [[shoulderIdx, 0.78], [elbowIdx, 0.22]] },
          ]
        : [
            { pos: ey, rx: 0.054 * as, rz: 0.056 * as, cx: sx, shade: 0.95, weights: [[shoulderIdx, 0.50], [elbowIdx, 0.50]] },
            { pos: ey - 0.055, rx: 0.052 * as, rz: 0.054 * as, cx: sx, shade: 0.98, weights: [[shoulderIdx, 0.15], [elbowIdx, 0.85]] },
          ]),
    ],
    8,
    sleeveMat,
    { capStart: true, capEnd: false },
  );

  // Forearm (either bare skin for short sleeves or jacket sleeve + cuff lip).
  if (spec.shortSleeves) {
    appendSkinnedLoft(
      upperBuf,
      [
        { pos: ey + 0.050, rx: 0.048 * as, rz: 0.050 * as, cx: sx, shade: 0.86, weights: [[shoulderIdx, 0.82], [elbowIdx, 0.18]] },
        { pos: ey, rx: 0.048 * as, rz: 0.050 * as, cx: sx, shade: 0.96, weights: [[shoulderIdx, 0.50], [elbowIdx, 0.50]] },
        { pos: ey - 0.055, rx: 0.049 * as, rz: 0.052 * as, cx: sx, shade: 1.00, weights: [[shoulderIdx, 0.15], [elbowIdx, 0.85]] },
        { pos: ey - 0.160, rx: 0.042 * as, rz: 0.045 * as, cx: sx, shade: 1.00, weights: [[elbowIdx, 1]] },
        { pos: wy + 0.025, rx: 0.030 * as, rz: 0.036 * as, cx: sx, shade: 0.98, weights: [[elbowIdx, 0.85], [handIdx, 0.15]] },
        { pos: wy, rx: 0.024 * hs, rz: 0.034 * hs, cx: sx, shade: 0.98, weights: [[elbowIdx, 0.45], [handIdx, 0.55]] },
      ],
      8,
      matMap.skin,
      { capStart: false, capEnd: false },
    );
  } else {
    appendSkinnedLoft(
      upperBuf,
      [
        { pos: ey - 0.055, rx: 0.052 * as, rz: 0.054 * as, cx: sx, shade: 0.98, weights: [[shoulderIdx, 0.15], [elbowIdx, 0.85]] },
        { pos: wy + 0.060, rx: 0.046 * as, rz: 0.048 * as, cx: sx, shade: 0.96, weights: [[elbowIdx, 1]] },
        { pos: wy + 0.048, rx: 0.049 * as, rz: 0.051 * as, cx: sx, shade: 0.90, weights: [[elbowIdx, 0.90], [handIdx, 0.10]] },
        { pos: wy + 0.052, rx: 0.032 * as, rz: 0.036 * as, cx: sx, shade: 0.68, weights: [[elbowIdx, 0.90], [handIdx, 0.10]] },
      ],
      8,
      foreMat,
      { capStart: false, capEnd: false },
    );
    // Bare wrist entering palm.
    appendSkinnedLoft(
      upperBuf,
      [
        { pos: wy + 0.060, rx: 0.028 * hs, rz: 0.034 * hs, cx: sx, shade: 0.84, weights: [[elbowIdx, 0.95], [handIdx, 0.05]] },
        { pos: wy + 0.024, rx: 0.024 * hs, rz: 0.033 * hs, cx: sx, shade: 0.96, weights: [[elbowIdx, 0.80], [handIdx, 0.20]] },
        { pos: wy, rx: 0.022 * hs, rz: 0.034 * hs, cx: sx, shade: 0.98, weights: [[elbowIdx, 0.45], [handIdx, 0.55]] },
      ],
      8,
      matMap.skin,
      { capStart: true, capEnd: false },
    );
  }

  // Faceted low-poly palm extending from wrist (wy) down to knuckles (wy - 0.068 * hs).
  const palmOffset = -s * 0.008 * hs;
  appendSkinnedLoft(
    upperBuf,
    [
      { pos: wy, rx: 0.022 * hs, rz: 0.034 * hs, cx: sx, shade: 0.98, weights: [[elbowIdx, 0.45], [handIdx, 0.55]] },
      { pos: wy - 0.026 * hs, rx: 0.019 * hs, rz: 0.042 * hs, cx: sx + palmOffset * 0.5, p: 2.5, shade: 1.0, weights: [[handIdx, 1]] },
      { pos: wy - 0.068 * hs, rx: 0.015 * hs, rz: 0.041 * hs, cx: sx + palmOffset, p: 2.6, shade: 0.96, weights: [[handIdx, 1]] },
    ],
    8,
    matMap.skin,
    { capStart: false, capEnd: true },
  );

  // 4 faceted fingers along -Y, spaced along Z (+Z index -> -Z pinky).
  const fLens = [0.062, 0.068, 0.062, 0.050].map((v) => v * hs);
  const fZ = [1.5, 0.5, -0.5, -1.5].map((k) => k * 0.0215 * hs);
  for (let fi = 0; fi < 4; fi++) {
    const b0 = fingerIdx[fi * 3];
    const b1 = fingerIdx[fi * 3 + 1];
    const b2 = fingerIdx[fi * 3 + 2];
    const l = fLens[fi];
    const r = (fi === 3 ? 0.0082 : 0.0095) * hs;
    const fx = sx + palmOffset;
    const fy = wy - 0.066 * hs;
    appendSkinnedLoft(
      upperBuf,
      [
        { pos: fy + 0.004, rx: r * 0.95, rz: r * 0.95, cx: fx, cz: fZ[fi], p: 2.4, shade: 0.92, weights: [[handIdx, 0.7], [b0, 0.3]] },
        { pos: fy - l * 0.38, rx: r * 0.92, rz: r * 0.92, cx: fx, cz: fZ[fi], p: 2.4, shade: 1.0, weights: [[b0, 0.65], [b1, 0.35]] },
        { pos: fy - l * 0.72, rx: r * 0.84, rz: r * 0.84, cx: fx, cz: fZ[fi], p: 2.4, shade: 0.98, weights: [[b1, 0.65], [b2, 0.35]] },
        { pos: fy - l, rx: r * 0.55, rz: r * 0.62, cx: fx, cz: fZ[fi], p: 2.2, shade: 1.02, weights: [[b2, 1]] },
      ],
      6,
      matMap.skin,
      { capStart: true, capEnd: true },
    );
  }

  // Faceted thumb extending from front-inner wrist (+Z, -s*X).
  const tx = sx - s * 0.010 * hs;
  const tz = 0.036 * hs;
  appendSkinnedLoft(
    upperBuf,
    [
      { pos: wy - 0.012 * hs, rx: 0.013 * hs, rz: 0.014 * hs, cx: tx, cz: tz * 0.65, p: 2.3, shade: 0.92, weights: [[handIdx, 0.8], [thumbIdx, 0.2]] },
      { pos: wy - 0.036 * hs, rx: 0.011 * hs, rz: 0.012 * hs, cx: tx - s * 0.005 * hs, cz: tz, p: 2.3, shade: 0.98, weights: [[thumbIdx, 0.7], [thumbTipIdx, 0.3]] },
      { pos: wy - 0.062 * hs, rx: 0.008 * hs, rz: 0.009 * hs, cx: tx - s * 0.007 * hs, cz: tz * 1.08, p: 2.2, shade: 1.02, weights: [[thumbTipIdx, 1]] },
    ],
    6,
    matMap.skin,
    { capStart: true, capEnd: true },
  );
}

// Build continuous trouser SkinnedMesh bound to [hipsBone, thighL, shinL, thighR, shinR].
function buildTrouserMesh(parent, bones, pantsMat, spec) {
  const buf = { pos: [], col: [], si: [], sw: [], idx: [], groups: [] };
  const ls = spec.legScale;
  const hy = 0.88;
  const ky = hy - 0.411;
  const ay = ky - 0.416;

  // Pelvis block (hipsBone = 0, thighL = 1, shinL = 2, thighR = 3, shinR = 4).
  appendSkinnedLoft(
    buf,
    [
      { pos: hy + 0.10, rx: spec.waistRx * 0.98, rz: spec.waistRz * 0.98, p: 2.4, shade: 0.94, weights: [[0, 1]] },
      { pos: hy + 0.02, rx: spec.hipRx, rz: spec.hipRz, p: 2.3, shade: 1.0, weights: [[0, 0.9], [1, 0.05], [3, 0.05]] },
      { pos: hy - 0.075, rx: spec.hipRx * 1.02, rz: spec.hipRz * 0.98, p: 2.3, shade: 0.88, weights: [[0, 0.7], [1, 0.15], [3, 0.15]] },
    ],
    10,
    0,
    { capStart: true, capEnd: true },
  );

  // Two continuous trouser legs from hip socket down to ankle cuff.
  for (let i = 0; i < 2; i++) {
    const s = i === 0 ? -1 : 1;
    const thighIdx = i === 0 ? 1 : 3;
    const shinIdx = i === 0 ? 2 : 4;
    const lx = s * spec.hipX;
    appendSkinnedLoft(
      buf,
      [
        { pos: hy - 0.015, rx: 0.088 * ls, rz: 0.096 * ls, cx: lx * 0.94, p: 2.3, shade: 0.94, weights: [[0, 0.45], [thighIdx, 0.55]] },
        { pos: hy - 0.12, rx: 0.086 * ls, rz: 0.094 * ls, cx: lx, p: 2.3, shade: 1.0, weights: [[thighIdx, 1]] },
        { pos: ky + 0.06, rx: 0.075 * ls, rz: 0.080 * ls, cx: lx, p: 2.2, shade: 0.98, weights: [[thighIdx, 0.82], [shinIdx, 0.18]] },
        { pos: ky, rx: 0.068 * ls, rz: 0.073 * ls, cx: lx, p: 2.2, shade: 0.95, weights: [[thighIdx, 0.50], [shinIdx, 0.50]] },
        { pos: ky - 0.06, rx: 0.067 * ls, rz: 0.072 * ls, cx: lx, p: 2.2, shade: 0.96, weights: [[thighIdx, 0.18], [shinIdx, 0.82]] },
        { pos: ay + 0.04, rx: 0.058 * ls, rz: 0.062 * ls, cx: lx, p: 2.2, shade: 0.92, weights: [[shinIdx, 1]] },
        { pos: ay - 0.008, rx: 0.056 * ls, rz: 0.060 * ls, cx: lx, p: 2.3, shade: 0.84, weights: [[shinIdx, 1]] },
      ],
      8,
      0,
      { capStart: true, capEnd: true },
    );
  }

  const geo = finalizeSkinnedGeometry(buf);
  const mesh = new T.SkinnedMesh(geo, pantsMat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  parent.add(mesh);
  parent.updateMatrixWorld(true);
  mesh.bind(new T.Skeleton(bones));
  return mesh;
}

// Add low-poly wardrobe details onto chestBone (collars, lapels, belt, radio, pockets).
function addWardrobeDetails(chestBone, kind, spec, mats) {
  const { solidShirtMat, solidJacketMat, accentMat, metalMat } = mats;
  if (kind === "guard") {
    // Belt + brass buckle + utility pouches.
    addBlock(chestBone, BOX_GEO, makeMat(0x111822, 0.55), 0, 0.065, 0, spec.waistRx * 1.98, 0.042, spec.waistRz * 2.02);
    addBlock(chestBone, BOX_GEO, metalMat, 0, 0.065, spec.waistRz * 1.03, 0.054, 0.036, 0.012);
    // Epaulettes, collar, chest pockets, radio mic, badge.
    for (const s of [-1, 1]) {
      addBlock(chestBone, BOX_GEO, accentMat, s * 0.165, 0.542, 0.006, 0.128, 0.020, 0.106, 0, 0, -s * 0.14);
      addBlock(chestBone, BOX_GEO, accentMat, s * 0.068, 0.534, 0.088, 0.058, 0.068, 0.020, -0.45, s * 0.34, s * 0.50);
      addBlock(chestBone, BOX_GEO, accentMat, s * 0.105, 0.338, 0.125, 0.092, 0.105, 0.020);
    }
    addBlock(chestBone, BOX_GEO, makeMat(0x101824, 0.65), 0.112, 0.425, 0.144, 0.080, 0.112, 0.040);
    addBlock(chestBone, BOX_GEO, metalMat, -0.104, 0.432, 0.140, 0.058, 0.038, 0.014);
    for (let i = 0; i < 4; i++) {
      addBlock(chestBone, BOX_GEO, metalMat, 0, 0.17 + i * 0.08, spec.chestRz * 1.01, 0.012, 0.012, 0.010);
    }
  } else if (spec.openJacket) {
    // Lapel accents blended into the C-section jacket placket.
    for (const s of [-1, 1]) {
      addBlock(chestBone, BOX_GEO, solidJacketMat, s * (spec.chestRx * 0.44), 0.506, spec.chestRz * 0.78, 0.048, 0.088, 0.022, -0.35, s * 0.34, s * 0.48);
    }
  } else if (spec.hoodie) {
    // Ben's hoodie: back hood fold, kangaroo pocket, drawstrings.
    addBlock(chestBone, CYL6_GEO, solidJacketMat, 0, 0.535, -0.072, 0.115, 0.11, 0.085, -0.25, 0, 0);
    addBlock(chestBone, BOX_GEO, solidJacketMat, 0, 0.165, spec.chestRz * 0.98, 0.22, 0.12, 0.030);
    for (const s of [-1, 1]) {
      addBlock(chestBone, BOX_GEO, makeMat(0xcbd3df, 0.8), s * 0.046, 0.42, spec.chestRz * 1.06, 0.011, 0.14, 0.009);
    }
  } else {
    // Staff collar trim.
    addBlock(chestBone, CYL6_GEO, solidShirtMat, 0, 0.548, 0, spec.neckR * 1.25, 0.034, spec.neckR * 1.18);
  }
}

// Compute pole-aligned 2-bone seed quaternion + hinge bend so CCDIKSolver starts in the exact pole plane.
function seedLimbChain(upperBone, lowerBone, upperLen, lowerLen, worldTarget, poleDir, isKnee) {
  const sPos = upperBone.getWorldPosition(V());
  const toTarget = worldTarget.clone().sub(sPos);
  const dist = toTarget.length();
  const d = Math.min(upperLen + lowerLen - 1e-5, Math.max(Math.abs(upperLen - lowerLen) + 1e-4, dist));
  const dir = dist > 1e-6 ? toTarget.divideScalar(dist) : V(0, -1, 0);

  const side = poleDir.clone().addScaledVector(dir, -poleDir.dot(dir));
  if (side.lengthSq() < 1e-8) {
    side.crossVectors(dir, Math.abs(dir.x) < 0.9 ? V(1, 0, 0) : V(0, 1, 0));
  }
  side.normalize();

  const cosAlpha = T.MathUtils.clamp((upperLen * upperLen + d * d - lowerLen * lowerLen) / (2 * upperLen * d), -1, 1);
  const alpha = Math.acos(cosAlpha);

  // For knee (isKnee=true): knee points toward +side, lower leg bends backward (rotX > 0).
  // For elbow (isKnee=false): elbow points toward +side, forearm bends forward (rotX < 0).
  const bendDir = isKnee ? side : side;
  const upperWorldDir = dir.clone().multiplyScalar(Math.cos(alpha)).addScaledVector(bendDir, Math.sin(alpha)).normalize();

  const yAxis = upperWorldDir.clone().negate();
  const zAxis = isKnee ? side.clone() : side.clone().negate();
  const xAxis = new T.Vector3().crossVectors(yAxis, zAxis).normalize();
  zAxis.crossVectors(xAxis, yAxis).normalize();

  const worldBasis = new T.Matrix4().makeBasis(xAxis, yAxis, zAxis);
  const worldQ = new T.Quaternion().setFromRotationMatrix(worldBasis);
  const parentWorldQ = upperBone.parent.getWorldQuaternion(new T.Quaternion());
  upperBone.quaternion.copy(parentWorldQ.invert().multiply(worldQ));

  const cosGamma = T.MathUtils.clamp((upperLen * upperLen + lowerLen * lowerLen - d * d) / (2 * upperLen * lowerLen), -1, 1);
  const bendAngle = Math.PI - Math.acos(cosGamma);
  lowerBone.rotation.set(isKnee ? bendAngle : -bendAngle, 0, 0);
}

export function createLowPolyActor(p, kind = "staff", x = 0, z = 0, angle = 0, { id, performanceAt, appearance, showIKHelper = false } = {}) {
  if (!Object.hasOwn(presets, kind)) throw new RangeError("Unknown character preset: " + kind);
  const spec = { ...presets[kind], ...appearance };
  const seed = actorSeed(id ?? kind, x, z);
  const blinkInterval = 3.1 + seed * 1.5;
  const blinkPhase = (seed * 7.31 % 1) * blinkInterval;
  const root = new T.Group();
  p.add(root);

  const skinMat = makeMat(spec.skin, 0.78, 0, { vertexColors: true });
  const shirtMat = makeMat(spec.shirt, 0.85, 0, { vertexColors: true });
  const jacketMat = makeMat(spec.jacket, 0.84, 0, { vertexColors: true });
  const pantsMat = makeMat(spec.pants, 0.86, 0, { vertexColors: true });
  const solidShirtMat = makeMat(spec.shirt, 0.85, 0);
  const solidJacketMat = makeMat(spec.jacket, 0.84, 0);
  const accentMat = makeMat(kind === "guard" ? 0x354b66 : spec.jacket, 0.82, 0);
  const metalMat = makeMat(0xb58c54, 0.36, 0.55);

  // Master Skeleton hierarchy with standard joint heights and limb lengths.
  const rootBone = new T.Bone();
  rootBone.name = "root";
  root.add(rootBone);

  const hipsBone = new T.Bone();
  hipsBone.name = "hips";
  hipsBone.position.set(0, 0.88, 0);
  rootBone.add(hipsBone);

  const chestBone = new T.Bone();
  chestBone.name = "chest";
  hipsBone.add(chestBone);

  const neckBone = new T.Bone();
  neckBone.name = "neck";
  neckBone.position.set(0, 0.593, 0);
  chestBone.add(neckBone);

  const headBone = new T.Bone();
  headBone.name = "head";
  headBone.position.set(0, 0.12, 0);
  neckBone.add(headBone);

  const bones = [rootBone, hipsBone, chestBone, neckBone, headBone];
  const boneIndex = (b) => bones.indexOf(b);

  const arms = [];
  const legs = [];
  const ikConfigs = [];

  for (const side of [-1, 1]) {
    const tag = side < 0 ? "L" : "R";
    const shoulder = new T.Bone();
    shoulder.name = `shoulder${tag}`;
    shoulder.position.set(side * spec.shoulderX, 0.514, 0);
    chestBone.add(shoulder);

    const elbow = new T.Bone();
    elbow.name = `elbow${tag}`;
    elbow.position.set(0, -0.307, 0);
    shoulder.add(elbow);

    const hand = new T.Bone();
    hand.name = `hand${tag}`;
    hand.position.set(0, -0.318, 0);
    elbow.add(hand);

    const fingerBones = [];
    for (let fi = 0; fi < 4; fi++) {
      let parentBone = hand;
      for (let j = 0; j < 3; j++) {
        const fb = new T.Bone();
        fb.name = `f${tag}_${fi}_${j}`;
        if (j === 0) fb.position.set(0, -0.066 * spec.handScale, (1.5 - fi) * 0.0215 * spec.handScale);
        else fb.position.set(0, -0.020 * spec.handScale, 0);
        parentBone.add(fb);
        fingerBones.push(fb);
        bones.push(fb);
        parentBone = fb;
      }
    }
    const thumb = new T.Bone();
    thumb.name = `thumb${tag}`;
    thumb.position.set(-side * 0.010 * spec.handScale, -0.016 * spec.handScale, 0.030 * spec.handScale);
    hand.add(thumb);

    const thumbTip = new T.Bone();
    thumbTip.name = `thumbTip${tag}`;
    thumbTip.position.set(0, -0.024 * spec.handScale, 0.004 * spec.handScale);
    thumb.add(thumbTip);

    const armTarget = new T.Bone();
    armTarget.name = `targetArm${tag}`;
    rootBone.add(armTarget);

    bones.push(shoulder, elbow, hand, thumb, thumbTip, armTarget);

    ikConfigs.push({
      target: boneIndex(armTarget),
      effector: boneIndex(hand),
      links: [
        { index: boneIndex(elbow), rotationMin: V(-2.65, 0, 0), rotationMax: V(0, 0, 0) },
        { index: boneIndex(shoulder) },
      ],
      iteration: 16,
    });

    arms.push({
      shoulder,
      elbow,
      hand,
      side,
      targetBone: armTarget,
      fingerBones,
      thumb,
      thumbTip,
      error: 0,
    });

    const thigh = new T.Bone();
    thigh.name = `thigh${tag}`;
    thigh.position.set(side * spec.hipX, 0, 0);
    hipsBone.add(thigh);

    const shin = new T.Bone();
    shin.name = `shin${tag}`;
    shin.position.set(0, -0.411, 0);
    thigh.add(shin);

    const foot = new T.Bone();
    foot.name = `foot${tag}`;
    foot.position.set(0, -0.416, 0);
    shin.add(foot);

    const legTarget = new T.Bone();
    legTarget.name = `targetLeg${tag}`;
    rootBone.add(legTarget);

    bones.push(thigh, shin, foot, legTarget);

    ikConfigs.push({
      target: boneIndex(legTarget),
      effector: boneIndex(foot),
      links: [
        { index: boneIndex(shin), rotationMin: V(0, 0, 0), rotationMax: V(2.65, 0, 0) },
        { index: boneIndex(thigh) },
      ],
      iteration: 16,
    });

    const footwear = buildFootwear(foot, kind, spec, side);
    legs.push({
      shoulder: thigh,
      elbow: shin,
      hand: foot,
      side,
      targetBone: legTarget,
      ...footwear,
    });
  }

  // Build continuous upper body + sleeves + forearms + hands SkinnedMesh in bind pose.
  root.updateMatrixWorld(true);
  const upperBuf = { pos: [], col: [], si: [], sw: [], idx: [], groups: [] };
  const hy = 0.88;
  const chestIdx = boneIndex(chestBone);
  const hipsIdx = boneIndex(hipsBone);
  const neckIdx = boneIndex(neckBone);

  // Torso loft (hips -> waist -> chest -> shoulders -> neck).
  const torsoMatIdx = spec.openJacket ? 1 : 2; // shirt inside open jacket, or jacket/sweater directly
  appendSkinnedLoft(
    upperBuf,
    [
      { pos: hy - 0.02, rx: spec.hipRx * 0.92, rz: spec.hipRz * 0.90, p: 2.3, shade: 0.88, weights: [[hipsIdx, 0.75], [chestIdx, 0.25]] },
      { pos: hy + 0.09, rx: spec.waistRx * 0.96, rz: spec.waistRz * 0.96, p: 2.3, shade: 0.96, weights: [[chestIdx, 1]] },
      { pos: hy + 0.24, rx: spec.chestRx * 0.92, rz: spec.chestRz * 0.94, p: 2.4, shade: 1.0, weights: [[chestIdx, 1]] },
      { pos: hy + 0.42, rx: spec.chestRx, rz: spec.chestRz, p: 2.5, shade: 1.0, weights: [[chestIdx, 1]] },
      { pos: hy + 0.525, rx: spec.shoulderX * 0.92, rz: spec.chestRz * 0.82, p: 2.5, shade: 0.98, weights: [[chestIdx, 1]] },
      { pos: hy + 0.585, rx: spec.neckR * 1.45, rz: spec.neckR * 1.35, p: 2.2, shade: 0.90, weights: [[chestIdx, 0.7], [neckIdx, 0.3]] },
    ],
    10,
    torsoMatIdx,
    { capStart: true, capEnd: true },
  );

  // Continuous C-section open-front jacket/cardigan shell wrapping around back & shoulders cleanly.
  if (spec.openJacket) {
    const jRows = [
      { y: hy - 0.02, rx: spec.hipRx * 1.01, rz: spec.hipRz * 1.03, p: 2.3, open: 0.36, shade: 0.86, w: [[hipsIdx, 0.6], [chestIdx, 0.4]] },
      { y: hy + 0.09, rx: spec.waistRx * 1.05, rz: spec.waistRz * 1.06, p: 2.3, open: 0.36, shade: 0.95, w: [[chestIdx, 1]] },
      { y: hy + 0.25, rx: spec.chestRx * 1.03, rz: spec.chestRz * 1.05, p: 2.4, open: 0.40, shade: 1.0, w: [[chestIdx, 1]] },
      { y: hy + 0.42, rx: spec.chestRx * 1.07, rz: spec.chestRz * 1.07, p: 2.5, open: 0.48, shade: 1.0, w: [[chestIdx, 1]] },
      { y: hy + 0.530, rx: spec.shoulderX * 1.02, rz: spec.chestRz * 0.94, p: 2.5, open: 0.60, shade: 0.98, w: [[chestIdx, 1]] },
      { y: hy + 0.588, rx: spec.neckR * 1.62, rz: spec.neckR * 1.54, p: 2.2, open: 0.68, shade: 0.92, w: [[chestIdx, 0.85], [neckIdx, 0.15]] },
    ];
    const N = 12;
    const thick = 0.011;
    const jStart = upperBuf.idx.length;
    const ringVerts = [];
    for (const r of jRows) {
      const a0 = r.open;
      const a1 = Math.PI * 2 - r.open;
      const bw = packWeights(r.w);
      const rowIds = [];
      for (const layer of [0, 1]) {
        const off = layer === 0 ? 0 : -thick;
        const sh = layer === 0 ? r.shade : r.shade * 0.72;
        for (let j = 0; j <= N; j++) {
          const t = layer === 0 ? j / N : 1 - j / N;
          const a = a0 + (a1 - a0) * t;
          const [px, pz] = evalRingPoint(a, { rx: r.rx + off, rz: r.rz + off, p: r.p });
          const idx = upperBuf.pos.length / 3;
          upperBuf.pos.push(px, r.y, pz);
          upperBuf.col.push(sh, sh * 0.99, sh * 0.98);
          upperBuf.si.push(...bw.idx);
          upperBuf.sw.push(...bw.w);
          rowIds.push(idx);
        }
      }
      ringVerts.push(rowIds);
    }
    const stride = (N + 1) * 2;
    for (let i = 1; i < ringVerts.length; i++) {
      const r0 = ringVerts[i - 1];
      const r1 = ringVerts[i];
      for (let j = 0; j < stride; j++) {
        const j1 = (j + 1) % stride;
        upperBuf.idx.push(r0[j], r0[j1], r1[j1], r0[j], r1[j1], r1[j]);
      }
    }
    upperBuf.groups.push({ start: jStart, count: upperBuf.idx.length - jStart, materialIndex: 2 });
  }

  // Continuous bare neck skinned to [chestBone, neckBone, headBone].
  const headIdx = boneIndex(headBone);
  appendSkinnedLoft(
    upperBuf,
    [
      { pos: hy + 0.56, rx: spec.neckR * 1.06, rz: spec.neckR * 1.06, p: 2.1, shade: 0.92, weights: [[chestIdx, 0.55], [neckIdx, 0.45]] },
      { pos: hy + 0.64, rx: spec.neckR, rz: spec.neckR, p: 2.1, shade: 0.98, weights: [[neckIdx, 0.8], [headIdx, 0.2]] },
      { pos: hy + 0.71, rx: spec.neckR * 0.96, rz: spec.neckR * 0.98, p: 2.1, shade: 0.88, weights: [[headIdx, 1]] },
    ],
    8,
    0, // skinMat
    { capStart: true, capEnd: true },
  );

  // Append left & right continuous arms + hands.
  for (const arm of arms) {
    appendArmAndHand(
      upperBuf,
      spec,
      arm.side,
      {
        chestIdx,
        shoulderIdx: boneIndex(arm.shoulder),
        elbowIdx: boneIndex(arm.elbow),
        handIdx: boneIndex(arm.hand),
        fingerIdx: arm.fingerBones.map(boneIndex),
        thumbIdx: boneIndex(arm.thumb),
        thumbTipIdx: boneIndex(arm.thumbTip),
      },
      { skin: 0, shirt: 1, jacket: 2 },
    );
  }

  const upperGeo = finalizeSkinnedGeometry(upperBuf);
  const masterMesh = new T.SkinnedMesh(upperGeo, [skinMat, shirtMat, jacketMat]);
  masterMesh.castShadow = true;
  masterMesh.receiveShadow = true;
  masterMesh.frustumCulled = false;
  root.add(masterMesh);
  root.updateMatrixWorld(true);
  const skeleton = new T.Skeleton(bones);
  masterMesh.bind(skeleton);

  // Continuous trouser SkinnedMesh sharing the exact same skeleton.
  const trouserBones = [hipsBone, legs[0].shoulder, legs[0].elbow, legs[1].shoulder, legs[1].elbow];
  const trouserMesh = buildTrouserMesh(root, trouserBones, pantsMat, spec);

  // Apply spawn transform only after SkinnedMeshes are bound at identity root.
  root.position.set(x, 0, z);
  root.rotation.y = angle;
  root.scale.setScalar(spec.scale);
  root.updateMatrixWorld(true);

  addWardrobeDetails(chestBone, kind, spec, { solidShirtMat, solidJacketMat, accentMat, metalMat });
  const performFace = buildLowPolyPortrait(headBone, kind, spec);

  const ikSolver = new CCDIKSolver(masterMesh, ikConfigs);
  if (showIKHelper) {
    const helper = ikSolver.createHelper(0.025);
    root.add(helper);
  }

  function solveLimb(chain, targetWorld, poleDir, isKnee) {
    const scale = root.scale.x;
    const lenA = chain.elbow.position.length() * scale;
    const lenB = chain.hand.position.length() * scale;
    seedLimbChain(chain.shoulder, chain.elbow, lenA, lenB, targetWorld, poleDir, isKnee);
    chain.targetBone.position.copy(rootBone.worldToLocal(targetWorld.clone()));
    return targetWorld;
  }

  function pose(
    t,
    {
      gaze = 0,
      nod = 0,
      words = [],
      walk = 0,
      footTargets = null,
      bend = 0,
      height = 0.88,
      targets = [],
      sit = false,
      kneel = false,
      stillness,
    } = {},
  ) {
    const cues = performanceAt?.(t, kind) ?? {};
    const still = T.MathUtils.clamp(stillness ?? cues.stillness ?? cues.still ?? 0, 0, 1);
    const live = 1 - still;
    const e = expressionAt(t, {
      words,
      blinks: [t - ((t + blinkPhase) % blinkInterval) + blinkInterval * 0.5],
      still,
    });
    performFace(t, e, gaze, nod, cues, still);
    const turn = cues.headTurn ?? 0;
    neckBone.rotation.set(
      nod * 0.57 + 0.017 * live * Math.sin(t * 2),
      gaze * 0.67 + turn * 0.44,
      0.035 * live * Math.sin(t * 1.55),
    );
    const walkBlend = T.MathUtils.smoothstep(Math.abs(walk), 0, 0.25);
    hipsBone.position.y = footTargets
      ? height
      : T.MathUtils.lerp(height, 0.837 - 0.017 * Math.cos(walk * 13.66), walkBlend);
    chestBone.rotation.z = walk ? 0.031 * walkBlend * Math.sin(walk * 6.83) : 0;
    chestBone.rotation.x = bend + 0.009 * live * Math.sin(t * 2.7);

    // Sync trouser visibility if choreography hides legs (e.g., sleeper under duvet).
    trouserMesh.visible = legs[0].shoulder.visible && legs[1].shoulder.visible;

    const rootWorldQ = root.getWorldQuaternion(new T.Quaternion());
    const legPole = V(0, 0, 1).applyQuaternion(rootWorldQ);

    root.updateMatrixWorld(true);

    const legDests = [];
    for (let i = 0; i < 2; i++) {
      const l = legs[i];
      const phase = (walk / 0.46 + (l.side > 0 ? 1 : 0)) % 2;
      const stride = phase < 1 ? 0.23 - phase * 0.46 : -0.23 + 0.46 * (phase - 1);
      const lift = phase < 1 ? 0 : 0.12 * Math.sin(Math.PI * (phase - 1));
      const ankle = root.localToWorld(
        V(
          l.side * spec.hipX,
          0.056 + lift,
          sit
            ? 0.46
            : kneel
              ? -Math.min(0.53, Math.sqrt(Math.max(0, 0.822 ** 2 - (height - 0.056) ** 2)))
              : walk
                ? stride
                : 0,
        ),
      );
      if (footTargets) ankle.copy(footTargets[i]);
      legDests.push(solveLimb(l, ankle, legPole, true));
    }

    const armTargetsWorld = [];
    for (let i = 0; i < 2; i++) {
      const arm = arms[i];
      const target =
        targets[i] ||
        chestBone.localToWorld(
          V(arm.side * (spec.shoulderX + 0.05), -0.041, 0.12 + (walk ? 0.125 * arm.side * Math.sin(walk * 6.83) : 0)),
        );
      armTargetsWorld.push(target);
      const armPole = V(arm.side, -1, -0.7).applyQuaternion(rootWorldQ);
      solveLimb(arm, target, armPole, false);
    }

    root.updateMatrixWorld(true);
    ikSolver.update();
    root.updateMatrixWorld(true);

    // Keep feet level with root floor orientation and curl fingers gently in natural pose.
    for (let i = 0; i < 2; i++) {
      const l = legs[i];
      const footParentQ = l.hand.parent.getWorldQuaternion(new T.Quaternion());
      l.hand.quaternion.copy(footParentQ.invert().multiply(rootWorldQ));

      const arm = arms[i];
      const target = armTargetsWorld[i];
      arm.error = arm.hand.getWorldPosition(V()).distanceTo(target);
      // Natural relaxed or gripping finger curl.
      const gripping = !!targets[i];
      const curl = gripping ? 0.42 : 0.18;
      for (let fi = 0; fi < 4; fi++) {
        for (let j = 0; j < 3; j++) {
          arm.fingerBones[fi * 3 + j].rotation.z = -arm.side * curl * [0.55, 0.85, 0.65][j];
        }
      }
      arm.thumb.rotation.z = arm.side * (gripping ? 0.35 : 0.15);
      arm.thumbTip.rotation.z = arm.side * 0.25;
      void legDests;
    }
  }

  return {
    root,
    chest: chestBone,
    face: headBone,
    arms,
    legs,
    pose,
    ikSolver,
    blinkSchedule: { interval: blinkInterval, phase: blinkPhase },
  };
}
