import * as T from "three";

/**
 * Faceted, landmark-based face surface calibrated against
 * visual-identity/v1/char.png (front, profile, neutral/doubt/alarm closeups).
 * Preserves the normal-blending shader and pupil visibility contracts.
 */

const LANDMARKS = {
  // Center strip (paired +/-x so forehead, nose bridge, philtrum & chin are clean planar bevels)
  hairlineC: [0.022, 0.090, 0.104],
  foreheadC: [0.022, 0.058, 0.121],
  glabellaC: [0.011, 0.031, 0.123],
  bridgeTop: [0.008, 0.013, 0.130],
  bridgeMid: [0.010, -0.021, 0.145],
  tipTop: [0.010, -0.039, 0.153],
  columella: [0.0065, -0.055, 0.135],
  philtrum: [0.0095, -0.064, 0.133],
  lipTopC: [0.0075, -0.075, 0.134],
  lipBotC: [0.009, -0.097, 0.130, 0.92],
  chinFoldC: [0.012, -0.113, 0.123, 0.96],
  chinPad: [0.020, -0.127, 0.118, 1.0],
  chinBotC: [0.017, -0.138, 0.104, 1.0],
  underChinC: [0.012, -0.134, 0.048, 1.0],

  // True centerline (x = 0) on top/back/neck
  topCrown: [0, 0.125, -0.024],
  neckTop: [0, -0.128, 0.008, 0.25],
  backCrown: [0, 0.108, -0.105],
  backHead: [0, 0.025, -0.126],
  nape: [0, -0.085, -0.095],

  // Inner column
  browIn: [0.018, 0.027, 0.122],
  orbitTopIn: [0.025, 0.008, 0.116],
  innerCanthus: [0.0205, 0, 0.115],
  orbitBotIn: [0.026, -0.006, 0.117],
  noseSideMid: [0.0135, -0.024, 0.128],
  nostrilWing: [0.0255, -0.046, 0.135],
  nostrilBase: [0.014, -0.051, 0.138],
  subNasal: [0.014, -0.055, 0.131],
  nasolabial: [0.033, -0.074, 0.123, 0.12],
  lipPeak: [0.014, -0.072, 0.135],
  mouthCorner: [0.041, -0.086, 0.115, 0.42],
  chinSide: [0.031, -0.127, 0.108, 0.96],
  chinSideBot: [0.025, -0.134, 0.088, 0.98],

  // Mid column
  hairlineMid: [0.053, 0.085, 0.087],
  foreheadMid: [0.059, 0.054, 0.105],
  browArch: [0.051, 0.033, 0.120],
  orbitTopMid: [0.044, 0.013, 0.115],
  orbitBotMid: [0.044, -0.010, 0.115],
  cheekFront: [0.046, -0.034, 0.121],
  cheekMid: [0.059, -0.072, 0.111, 0.3],
  jawFront: [0.060, -0.111, 0.094, 0.85],

  // Outer column
  templeTop: [0.077, 0.072, 0.048],
  templeMid: [0.080, 0.038, 0.068],
  browOuter: [0.078, 0.024, 0.104],
  orbitTopOut: [0.064, 0.009, 0.107],
  outerCanthus: [0.067, 0.003, 0.103],
  orbitBotOut: [0.062, -0.005, 0.108],
  cheekBone: [0.090, -0.029, 0.093, 0.1],
  cheekHollow: [0.080, -0.068, 0.079, 0.4],
  jawCorner: [0.073, -0.102, 0.046, 0.72],

  // Side / back skull
  sideTop: [0.082, 0.086, -0.025],
  sideMid: [0.096, 0.030, -0.012],
  earZone: [0.095, -0.026, -0.005],
  jawBack: [0.076, -0.082, -0.008, 0.45],
  backMid: [0.074, 0.025, -0.098],
  backBot: [0.055, -0.085, -0.075],
};

const CENTER_QUADS = [
  ["hairlineC", "foreheadC"],
  ["foreheadC", "glabellaC"],
  ["glabellaC", "bridgeTop"],
  ["bridgeTop", "bridgeMid"],
  ["bridgeMid", "tipTop"],
  ["tipTop", "columella"],
  ["columella", "philtrum"],
  ["philtrum", "lipTopC"],
  ["lipBotC", "chinFoldC"],
  ["chinFoldC", "chinPad"],
  ["chinPad", "chinBotC"],
  ["chinBotC", "underChinC"],
];

const HALF_TRIS = [
  ["topCrown", "hairlineC", "hairlineMid"],
  ["topCrown", "hairlineMid", "sideTop"],
  ["hairlineC", "foreheadC", "foreheadMid"],
  ["hairlineC", "foreheadMid", "hairlineMid"],
  ["hairlineMid", "foreheadMid", "templeTop"],
  ["hairlineMid", "templeTop", "sideTop"],

  ["foreheadC", "glabellaC", "browIn"],
  ["foreheadC", "browIn", "browArch"],
  ["foreheadC", "browArch", "foreheadMid"],
  ["foreheadMid", "browArch", "browOuter"],
  ["foreheadMid", "browOuter", "templeMid"],
  ["foreheadMid", "templeMid", "templeTop"],
  ["templeTop", "templeMid", "sideMid"],
  ["templeTop", "sideMid", "sideTop"],

  ["glabellaC", "bridgeTop", "orbitTopIn"],
  ["glabellaC", "orbitTopIn", "browIn"],
  ["browIn", "orbitTopIn", "orbitTopMid"],
  ["browIn", "orbitTopMid", "browArch"],
  ["browArch", "orbitTopMid", "orbitTopOut"],
  ["browArch", "orbitTopOut", "browOuter"],
  ["browOuter", "orbitTopOut", "outerCanthus"],
  ["browOuter", "outerCanthus", "cheekBone"],
  ["browOuter", "cheekBone", "templeMid"],
  ["templeMid", "cheekBone", "earZone"],
  ["templeMid", "earZone", "sideMid"],

  ["bridgeTop", "innerCanthus", "orbitTopIn"],
  ["bridgeTop", "bridgeMid", "noseSideMid"],
  ["bridgeTop", "noseSideMid", "innerCanthus"],
  ["innerCanthus", "noseSideMid", "orbitBotIn"],

  ["bridgeMid", "tipTop", "nostrilWing"],
  ["bridgeMid", "nostrilWing", "noseSideMid"],
  ["noseSideMid", "nostrilWing", "orbitBotIn"],
  ["tipTop", "columella", "nostrilBase"],
  ["tipTop", "nostrilBase", "nostrilWing"],

  ["orbitBotIn", "nostrilWing", "cheekFront"],
  ["orbitBotIn", "cheekFront", "orbitBotMid"],
  ["orbitBotMid", "cheekFront", "orbitBotOut"],
  ["orbitBotOut", "cheekFront", "cheekBone"],
  ["orbitBotOut", "cheekBone", "outerCanthus"],

  ["columella", "subNasal", "nostrilBase"],
  ["columella", "philtrum", "subNasal"],
  ["nostrilBase", "subNasal", "nostrilWing"],
  ["subNasal", "philtrum", "lipPeak"],
  ["subNasal", "lipPeak", "nasolabial"],
  ["subNasal", "nasolabial", "nostrilWing"],
  ["nostrilWing", "nasolabial", "cheekFront"],
  ["philtrum", "lipTopC", "lipPeak"],
  ["lipPeak", "mouthCorner", "nasolabial"],
  ["nasolabial", "mouthCorner", "cheekMid"],
  ["nasolabial", "cheekMid", "cheekFront"],
  ["cheekFront", "cheekMid", "cheekBone"],
  ["cheekBone", "cheekMid", "cheekHollow"],
  ["cheekBone", "cheekHollow", "earZone"],
  ["earZone", "cheekHollow", "jawBack"],

  ["lipBotC", "chinFoldC", "mouthCorner"],
  ["mouthCorner", "chinFoldC", "chinSide"],
  ["mouthCorner", "chinSide", "jawFront"],
  ["mouthCorner", "jawFront", "cheekMid"],
  ["cheekMid", "jawFront", "cheekHollow"],
  ["cheekHollow", "jawFront", "jawCorner"],
  ["cheekHollow", "jawCorner", "jawBack"],
  ["chinFoldC", "chinPad", "chinSide"],
  ["chinPad", "chinBotC", "chinSideBot"],
  ["chinPad", "chinSideBot", "chinSide"],
  ["chinSide", "chinSideBot", "jawFront"],
  ["chinSideBot", "chinBotC", "underChinC"],
  ["chinSideBot", "underChinC", "jawFront"],
  ["jawFront", "underChinC", "neckTop"],
  ["jawFront", "neckTop", "jawCorner"],
  ["jawCorner", "neckTop", "jawBack"],

  ["topCrown", "sideTop", "backCrown"],
  ["sideTop", "sideMid", "backMid"],
  ["sideTop", "backMid", "backCrown"],
  ["backCrown", "backMid", "backHead"],
  ["sideMid", "earZone", "backBot"],
  ["sideMid", "backBot", "backMid"],
  ["backMid", "backBot", "nape"],
  ["backMid", "nape", "backHead"],
  ["earZone", "jawBack", "backBot"],
  ["jawBack", "neckTop", "nape"],
  ["jawBack", "nape", "backBot"],
];

function buildMirroredSkull(skin) {
  const names = Object.keys(LANDMARKS);
  const shade = {
    orbitTopMid: 0.34, orbitTopIn: 0.42, orbitTopOut: 0.44,
    orbitBotIn: 0.64, orbitBotMid: 0.56, orbitBotOut: 0.68,
    innerCanthus: 0.52, outerCanthus: 0.62, browIn: 0.82,
    nostrilBase: 0.42, columella: 0.76, noseSideMid: 0.80, tipTop: 1.12,
    chinFoldC: 0.72, underChinC: 0.42, lipBotC: 0.78, chinBotC: 0.86,
    cheekHollow: 0.92,
  };
  const colors = [];
  const pos = [];
  const weights = [];
  const rightIdx = {};
  const leftIdx = {};

  for (const name of names) {
    const [x, y, z, w = 0] = LANDMARKS[name];
    const light = shade[name] ?? 1;
    for (let i = 0; i < (x === 0 ? 1 : 2); i++) {
      colors.push(light, light ** 1.14, light ** 1.2);
    }
    rightIdx[name] = pos.length / 3;
    pos.push(x, y, z);
    weights.push(w);
    if (x === 0) {
      leftIdx[name] = rightIdx[name];
    } else {
      leftIdx[name] = pos.length / 3;
      pos.push(-x, y, z);
      weights.push(w);
    }
  }

  const index = [];
  index.push(rightIdx.topCrown, leftIdx.hairlineC, rightIdx.hairlineC);
  index.push(leftIdx.underChinC, rightIdx.neckTop, rightIdx.underChinC);

  for (const [a, b] of CENTER_QUADS) {
    index.push(leftIdx[a], leftIdx[b], rightIdx[b]);
    index.push(leftIdx[a], rightIdx[b], rightIdx[a]);
  }

  for (const [a, b, c] of HALF_TRIS) {
    index.push(rightIdx[a], rightIdx[b], rightIdx[c]);
    index.push(leftIdx[a], leftIdx[c], leftIdx[b]);
  }

  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();

  const mesh = new T.Mesh(
    g,
    new T.MeshStandardMaterial({
      color: skin,
      vertexColors: true,
      roughness: 0.58,
      metalness: 0.0,
    }),
  );
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  // Retain the sculpted planes while softening diagonal splits during speech.
  mesh.material.onBeforeCompile = (shader) => {
    const anchor = "#include <normal_fragment_begin>";
    shader.fragmentShader = shader.fragmentShader.replace(anchor, `${anchor}
      vec3 planeNormal = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition)));
      normal = normalize(mix(normal, planeNormal, 0.55));
    `);
  };
  return { mesh, weights, neutral: new Float32Array(pos) };
}

/**
 * Integrated sculpted nostril pocket facets seated cleanly under the nasal wings
 * instead of protruding icosahedron spheres.
 */
function buildNostrilRecesses(parent) {
  const mat = new T.MeshStandardMaterial({
    color: 0x3b1a12,
    flatShading: true,
    roughness: 0.85,
  });
  for (const s of [-1, 1]) {
    const pos = [
      s * 0.008, -0.050, 0.138,
      s * 0.018, -0.049, 0.139,
      s * 0.015, -0.053, 0.133,
      s * 0.009, -0.053, 0.134,
    ];
    const idx = s > 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3];
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    parent.add(new T.Mesh(g, mat));
  }
}

/**
 * Sculpted low-poly ear with helix rim, concha hollow, and lobe.
 */
function buildEar(parent, side, skinColor) {
  const mat = new T.MeshStandardMaterial({
    color: skinColor,
    vertexColors: true,
    flatShading: true,
    roughness: 0.60,
  });
  const pts = [
    [0.000,  0.028,  0.006, 0.96],
    [0.011,  0.034, -0.010, 1.04],
    [0.015,  0.014, -0.024, 1.00],
    [0.012, -0.014, -0.022, 0.94],
    [0.005, -0.032, -0.008, 0.90],
    [-0.002, -0.020, 0.006, 0.82],
    [0.004,  0.005, -0.004, 0.62],
    [-0.003, 0.008,  0.007, 0.88],
  ];
  const pos = [];
  const col = [];
  for (const [lx, ly, lz, sh] of pts) {
    pos.push(side * (0.092 + lx), -0.020 + ly, -0.006 + lz);
    col.push(sh, sh * 0.92, sh * 0.88);
  }
  const rawIdx = [
    0, 7, 6, 0, 6, 1, 1, 6, 2, 2, 6, 3, 3, 6, 4, 4, 6, 5, 5, 6, 7,
    0, 1, 2, 2, 3, 4,
  ];
  const idx = side > 0 ? rawIdx : rawIdx.map((_, k) => {
    const t = Math.floor(k / 3) * 3;
    const o = k % 3;
    return rawIdx[t + (o === 0 ? 0 : o === 1 ? 2 : 1)];
  });
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const ear = new T.Mesh(g, mat);
  ear.castShadow = true;
  ear.receiveShadow = true;
  parent.add(ear);
}

function buildUpperLash(parent, side) {
  const stations = [
    [-0.0235 * side, -0.0025, 0.0155, 0.0024],
    [-0.013 * side, 0.0008, 0.0200, 0.0042],
    [-0.002 * side, 0.0020, 0.0242, 0.0056],
    [0.009 * side, 0.0022, 0.0230, 0.0056],
    [0.019 * side, 0.0020, 0.0198, 0.0048],
    [0.030 * side, 0.0055, 0.0138, 0.0024],
  ];
  const pos = [];
  const idx = [];
  const depth = 0.0045;
  for (let i = 0; i < stations.length; i++) {
    const [x, y, z, h] = stations[i];
    pos.push(x, y, z - depth);
    pos.push(x, y + h, z - depth);
    pos.push(x, y + h * 0.9, z);
    pos.push(x, y, z);
    if (i > 0) {
      const a = (i - 1) * 4;
      const b = i * 4;
      for (let k = 0; k < 4; k++) {
        const k1 = (k + 1) % 4;
        if (side > 0) idx.push(a + k, b + k, b + k1, a + k, b + k1, a + k1);
        else idx.push(a + k, b + k1, b + k, a + k, a + k1, b + k1);
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  parent.add(
    new T.Mesh(
      g,
      new T.MeshStandardMaterial({
        color: 0x160f12,
        roughness: 0.72,
        side: T.DoubleSide,
      }),
    ),
  );
}

function buildEyeball(parent, side) {
  const pivot = new T.Group();
  pivot.position.set(0.045 * side, 0.0045 + side * 0.001, 0.099);
  parent.add(pivot);

  const liner = new T.Mesh(
    new T.SphereGeometry(0.024, 10, 6),
    new T.MeshStandardMaterial({
      color: 0xa66540,
      emissive: 0x1a0d07,
      roughness: 0.62,
    }),
  );
  liner.scale.set(1.18, 0.88, 0.72);
  liner.position.z = -0.006;
  pivot.add(liner);

  const scleraMat = new T.MeshStandardMaterial({
    color: 0xa48972,
    roughness: 0.44,
  });
  const sclera = new T.Mesh(new T.IcosahedronGeometry(0.021, 2), scleraMat);
  sclera.scale.set(1.24, 0.78, 0.91);
  const surface = sclera.geometry.attributes.position;
  const tones = [];
  for (let i = 0; i < surface.count; i++) {
    const upper = T.MathUtils.smoothstep(surface.getY(i), -0.006, 0.011);
    const corner = T.MathUtils.smoothstep(Math.abs(surface.getX(i)), 0.012, 0.021);
    const light = 1 - 0.52 * upper - 0.20 * corner;
    tones.push(light, light ** 1.10, light ** 1.18);
  }
  sclera.geometry.setAttribute("color", new T.Float32BufferAttribute(tones, 3));
  scleraMat.vertexColors = true;
  pivot.add(sclera);

  const eyeDir = new T.Group();
  pivot.add(eyeDir);

  const iris = new T.Mesh(
    new T.CylinderGeometry(0.0125, 0.0125, 0.0016, 14),
    new T.MeshStandardMaterial({
      color: 0x2a1811,
      roughness: 0.34,
    }),
  );
  iris.rotation.x = Math.PI / 2;
  iris.scale.z = 0.78;
  iris.position.z = 0.0184;
  eyeDir.add(iris);

  const pupil = new T.Mesh(
    new T.CylinderGeometry(0.0068, 0.0068, 0.0018, 12),
    new T.MeshBasicMaterial({ color: 0x0d0708 }),
  );
  pupil.name = "pupil";
  pupil.rotation.x = Math.PI / 2;
  pupil.position.z = 0.0188;
  eyeDir.add(pupil);

  const glint = new T.Mesh(
    new T.SphereGeometry(0.0012, 6, 6),
    new T.MeshBasicMaterial({ color: 0xfae4c8 }),
  );
  glint.position.set(0.0032, 0.0022, 0.0205);
  eyeDir.add(glint);

  const lidMat = new T.MeshStandardMaterial({
    color: 0x895031,
    flatShading: true,
    roughness: 0.60,
  });
  const creaseMat = new T.MeshStandardMaterial({
    color: 0x6b3b23,
    flatShading: true,
    roughness: 0.64,
  });

  const upperLid = new T.Group();
  upperLid.position.copy(pivot.position);
  parent.add(upperLid);
  const uCap = new T.Mesh(
    new T.SphereGeometry(0.022, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.47),
    lidMat,
  );
  uCap.scale.set(1.10, 0.94, 1.04);
  upperLid.add(uCap);

  const uCrease = new T.Mesh(
    new T.TorusGeometry(0.0222, 0.0022, 5, 14, Math.PI * 0.85),
    creaseMat,
  );
  uCrease.position.set(0, 0.005, 0.004);
  uCrease.rotation.set(0.55, 0, 0.22);
  upperLid.add(uCrease);
  buildUpperLash(upperLid, side);

  const lowerLid = new T.Group();
  lowerLid.position.copy(pivot.position);
  parent.add(lowerLid);
  const lCap = new T.Mesh(
    new T.SphereGeometry(0.0218, 18, 10, 0, Math.PI * 2, Math.PI * 0.56, Math.PI * 0.44),
    lidMat,
  );
  lCap.scale.set(1.09, 0.90, 1.02);
  lowerLid.add(lCap);

  return { eyeDir, upperLid, lowerLid, sclera };
}

function buildBrow(parent, side) {
  const brow = new T.Group();
  brow.position.set(0.048 * side, 0.026, 0.119);
  parent.add(brow);

  const stations = [
    [-0.029 * side, -0.0035, 0.0055, 0.014],
    [-0.014 * side, 0.0015, 0.0055, 0.012],
    [0.009 * side, 0.0068, 0.001, 0.0125],
    [0.021 * side, 0.0015, -0.006, 0.009],
    [0.031 * side, -0.006, -0.015, 0.004],
  ];
  const pos = [];
  const idx = [];
  const depth = 0.0075;
  for (let i = 0; i < stations.length; i++) {
    const [x, y, z, h] = stations[i];
    pos.push(x, y - h * 0.36, z - depth);
    pos.push(x, y + h * 0.64, z - depth);
    pos.push(x, y + h * 0.64, z);
    pos.push(x, y - h * 0.36, z);
    if (i > 0) {
      const a = (i - 1) * 4;
      const b = i * 4;
      for (let k = 0; k < 4; k++) {
        const k1 = (k + 1) % 4;
        if (side > 0) idx.push(a + k, b + k, b + k1, a + k, b + k1, a + k1);
        else idx.push(a + k, b + k1, b + k, a + k, a + k1, b + k1);
      }
    }
  }
  idx.push(0, 1, 2, 0, 2, 3);
  const last = (stations.length - 1) * 4;
  idx.push(last, last + 2, last + 1, last, last + 3, last + 2);

  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();

  brow.add(
    new T.Mesh(
      g,
      new T.MeshStandardMaterial({
        color: 0x1a1316,
        flatShading: true,
        roughness: 0.78,
        side: T.DoubleSide,
      }),
    ),
  );
  return brow;
}

function buildLips(parent) {
  const upperMat = new T.MeshStandardMaterial({
    color: 0x693025,
    flatShading: true,
    roughness: 0.58,
  });
  const lowerMat = new T.MeshStandardMaterial({
    color: 0x9c523d,
    flatShading: true,
    roughness: 0.54,
  });
  const cavityMat = new T.MeshBasicMaterial({ color: 0x1e0b0e, side: T.DoubleSide });

  const lipGroup = new T.Group();
  lipGroup.position.y = 0.005;
  parent.add(lipGroup);

  const upperLip = new T.Group();
  lipGroup.add(upperLip);

  const uPos = [
    -0.041, -0.091, 0.116,
    -0.014, -0.075, 0.136,
    0, -0.078, 0.136,
    0.014, -0.075, 0.136,
    0.041, -0.091, 0.116,
    0, -0.091, 0.134,
    -0.016, -0.090, 0.132,
    0.016, -0.090, 0.132,
  ];
  const uIdx = [
    0, 6, 1, 1, 6, 2, 2, 6, 5, 2, 5, 7, 2, 7, 3, 3, 7, 4,
  ];
  const uGeo = new T.BufferGeometry();
  uGeo.setAttribute("position", new T.Float32BufferAttribute(uPos, 3));
  uGeo.setIndex(uIdx);
  uGeo.computeVertexNormals();
  upperLip.add(new T.Mesh(uGeo, upperMat));

  const seam = new T.BufferGeometry();
  const edge = [];
  for (const i of [0, 6, 5, 7, 4]) {
    const [x, y, z] = uPos.slice(i * 3, i * 3 + 3);
    const width = Math.abs(x) > 0.03 ? 0.0003 : 0.0009;
    edge.push(x, y - width, z + 0.0014, x, y + width, z + 0.0014);
  }
  seam.setAttribute("position", new T.Float32BufferAttribute(edge, 3));
  seam.setIndex([0, 2, 1, 1, 2, 3, 2, 4, 3, 3, 4, 5, 4, 6, 5, 5, 6, 7, 6, 8, 7, 7, 8, 9]);
  upperLip.add(new T.Mesh(seam, cavityMat));

  const lowerLip = new T.Group();
  lowerLip.position.set(0, -0.065, 0.02);
  lipGroup.add(lowerLip);

  const lPos = [
    -0.041, -0.026, 0.096,
    -0.016, -0.025, 0.113,
    0, -0.026, 0.115,
    0.016, -0.025, 0.113,
    0.041, -0.026, 0.096,
    0, -0.040, 0.111,
    -0.018, -0.037, 0.108,
    0.018, -0.037, 0.108,
  ];
  const lIdx = [
    0, 6, 1, 1, 6, 5, 1, 5, 2, 2, 5, 7, 2, 7, 3, 3, 7, 4,
  ];
  const lGeo = new T.BufferGeometry();
  lGeo.setAttribute("position", new T.Float32BufferAttribute(lPos, 3));
  lGeo.setIndex(lIdx);
  lGeo.computeVertexNormals();
  lowerLip.add(new T.Mesh(lGeo, lowerMat));

  const cavity = new T.Mesh(
    new T.SphereGeometry(0.028, 14, 8),
    cavityMat,
  );
  cavity.scale.set(1.0, 0.34, 0.65);
  cavity.position.set(0, -0.091, 0.114);
  lipGroup.add(cavity);

  return { lipGroup, upperLip, lowerLip, cavity };
}

export function buildFace(root, { skin }) {
  const { mesh: skull, weights, neutral } = buildMirroredSkull(skin);
  root.add(skull);
  buildNostrilRecesses(root);
  for (const s of [-1, 1]) buildEar(root, s, skin);

  const eyes = [-1, 1].map((s) => buildEyeball(root, s));
  const brows = [-1, 1].map((s) => buildBrow(root, s));
  const { lipGroup, upperLip, lowerLip, cavity } = buildLips(root);

  const posAttr = skull.geometry.attributes.position;
  const jawPivotY = -0.065;
  const jawPivotZ = 0.02;

  return ({
    blink = 0,
    squint = 0,
    gaze = 0,
    up = 0,
    brow = 0,
    asym = 0,
    jaw = 0,
    round = 0,
  }) => {
    for (let i = 0; i < 2; i++) {
      const s = i === 0 ? -1 : 1;
      const { eyeDir, upperLid, lowerLid, sclera } = eyes[i];
      const coverage = T.MathUtils.smoothstep(blink, 0.35, 0.96);
      eyeDir.position.z = -0.014 * coverage;
      sclera.position.z = -0.012 * coverage;
      eyeDir.visible = sclera.visible = blink < 0.96;
      eyeDir.rotation.set(-up * 0.24, gaze * 0.34, 0);

      const openFactor = Math.min(1.26, Math.max(0, 1 - blink) * (1 - 0.65 * squint));
      upperLid.rotation.x =
        0.43 - openFactor * 0.59 - Math.max(0, openFactor - 1) * 0.45;

      const lowerPitch = 0.145 - squint * 0.22 - blink * 0.24;
      lowerLid.rotation.x = lowerPitch;

      const b = brows[i];
      b.position.y = 0.034 + s * 0.0015 - 0.018 * brow + 0.004 * asym * s;
      b.rotation.z = (brow * 0.22 + asym * 0.22 * s) * s;
    }

    const jawAngle = jaw * 0.16;
    const cosJ = Math.cos(jawAngle);
    const sinJ = Math.sin(jawAngle);
    const mouthScaleX = 1 - 0.28 * round;

    for (let i = 0; i < weights.length; i++) {
      const w = weights[i];
      const nx = neutral[i * 3];
      const ny = neutral[i * 3 + 1];
      const nz = neutral[i * 3 + 2];
      if (w > 0 && jawAngle > 0.0001) {
        const dy = ny - jawPivotY;
        const dz = nz - jawPivotZ;
        const ry = jawPivotY + dy * cosJ - dz * sinJ;
        const rz = jawPivotZ + dy * sinJ + dz * cosJ;
        posAttr.setXYZ(
          i,
          nx,
          ny + (ry - ny) * w,
          nz + (rz - nz) * w,
        );
      } else {
        posAttr.setXYZ(i, nx, ny, nz);
      }
    }
    posAttr.needsUpdate = true;
    skull.geometry.computeVertexNormals();

    lipGroup.scale.x = mouthScaleX;
    upperLip.position.y = jaw * 0.002;
    lowerLip.rotation.x = jawAngle;
    cavity.position.y = -0.091 - jaw * 0.007;
    cavity.scale.y = 0.04 + jaw * 0.36;
    cavity.visible = jaw > 0.03;
  };
}
