/**
 * Urban Clay Diorama — 4 Full 3D Environment Presets matching us1.mp4 & us2.mp4.
 *   1. barangay-court-street
 *   2. diorama-cutaway
 *   3. filipino-home-interior
 *   4. creator-desk-night
 */

import { createUrbanClayMaterialLibrary, mulberry32 } from './materials.js';
import { createMiniJeepney, createMiniBus, createMiniCar } from './graphics.js';

export const ENVIRONMENT_PRESETS = [
  'barangay-court-street',
  'diorama-cutaway',
  'filipino-home-interior',
  'creator-desk-night',
];

function makeSignTexture(THREE, text, { bg = '#1C4B82', fg = '#F4D35E', border = '#E6EEF5', w = 1024, h = 192, fontSize = 62 } = {}) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = border;
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, w - 20, h - 20);
  ctx.fillStyle = fg;
  ctx.font = `bold ${fontSize}px "Segoe UI", Arial, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, w / 2, h / 2 + 2);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeBackboardTexture(THREE) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 384;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#F2F3EE';
  ctx.fillRect(0, 0, 512, 384);
  ctx.strokeStyle = '#C9382E';
  ctx.lineWidth = 14;
  ctx.strokeRect(14, 14, 484, 356);
  ctx.strokeRect(190, 178, 132, 118);
  ctx.fillStyle = '#2B3A4A';
  ctx.font = 'bold 34px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('BRGY. BASKETBALL', 256, 62);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeClockTexture(THREE) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#F5F2EA';
  ctx.beginPath();
  ctx.arc(128, 128, 120, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#B8392E';
  ctx.lineWidth = 16;
  ctx.stroke();

  ctx.fillStyle = '#222428';
  ctx.font = 'bold 24px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 1; i <= 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    ctx.fillText(String(i), 128 + Math.cos(a) * 86, 128 + Math.sin(a) * 86);
  }
  // Hour & minute hands (~7:02 like us1 frame_015)
  ctx.strokeStyle = '#1D1D20';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(128, 128);
  ctx.lineTo(128 - 40, 128 + 38);
  ctx.stroke();
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(128, 128);
  ctx.lineTo(128 + 12, 128 - 72);
  ctx.stroke();
  ctx.fillStyle = '#B8392E';
  ctx.beginPath();
  ctx.arc(128, 128, 8, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makePortraitTexture(THREE) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 192;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#E6DFC5';
  ctx.fillRect(0, 0, 256, 192);
  // Minimalist 3-person Filipino family silhouette (us1 frame_015)
  const chars = [
    { x: 74, y: 112, r: 24, shirt: '#7BB8DC' },
    { x: 128, y: 124, r: 19, shirt: '#F2D25B' },
    { x: 182, y: 114, r: 23, shirt: '#E88284' },
  ];
  for (const ch of chars) {
    ctx.fillStyle = ch.shirt;
    ctx.beginPath();
    ctx.arc(ch.x, ch.y + 72, ch.r * 1.45, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#D89A68';
    ctx.beginPath();
    ctx.arc(ch.x, ch.y, ch.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2B1E17';
    ctx.beginPath();
    ctx.arc(ch.x, ch.y - ch.r * 0.2, ch.r * 1.02, Math.PI, 0);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeCalendarTexture(THREE) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#F7F4EC';
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = '#253445';
  ctx.fillRect(0, 0, 256, 56);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 28px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('DISYEMBRE', 128, 30);
  ctx.fillStyle = '#24262A';
  ctx.font = 'bold 124px "Segoe UI", Arial, sans-serif';
  ctx.fillText('22', 128, 146);
  ctx.fillStyle = '#7C8590';
  ctx.font = 'bold 24px "Segoe UI", Arial, sans-serif';
  ctx.fillText('MARTES', 128, 222);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeBranchingTree(THREE, matLib, { height = 4.2, seed = 41 } = {}) {
  const rng = mulberry32(seed);
  const g = new THREE.Group();

  const trunkH = height * 0.52;
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(height * 0.032, height * 0.055, trunkH, 10),
    matLib.barkMat
  );
  trunk.position.y = trunkH * 0.5;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);

  const branches = 5;
  for (let i = 0; i < branches; i++) {
    const a = (i / branches) * Math.PI * 2 + rng() * 0.5;
    const tilt = 0.42 + rng() * 0.3;
    const bLen = height * (0.28 + rng() * 0.14);
    const br = new THREE.Mesh(
      new THREE.CylinderGeometry(height * 0.015, height * 0.028, bLen, 8),
      matLib.barkMat
    );
    br.position.set(
      Math.cos(a) * bLen * 0.28,
      trunkH + bLen * 0.3,
      Math.sin(a) * bLen * 0.28
    );
    br.rotation.set(Math.sin(a) * tilt, 0, -Math.cos(a) * tilt);
    br.castShadow = true;
    g.add(br);

    // Leaf cluster cards around branch tips
    const tipX = Math.cos(a) * bLen * 0.62;
    const tipY = trunkH + bLen * 0.62;
    const tipZ = Math.sin(a) * bLen * 0.62;
    for (let k = 0; k < 5; k++) {
      const cardSize = height * (0.34 + rng() * 0.16);
      const card = new THREE.Mesh(new THREE.PlaneGeometry(cardSize, cardSize), matLib.leafCardMat);
      card.position.set(
        tipX + (rng() - 0.5) * height * 0.24,
        tipY + (rng() - 0.5) * height * 0.18,
        tipZ + (rng() - 0.5) * height * 0.24
      );
      card.rotation.set((rng() - 0.5) * 1.1, rng() * Math.PI * 2, (rng() - 0.5) * 1.1);
      card.castShadow = true;
      g.add(card);
    }
  }
  // Crown cards
  for (let k = 0; k < 6; k++) {
    const s = height * (0.38 + rng() * 0.14);
    const card = new THREE.Mesh(new THREE.PlaneGeometry(s, s), matLib.leafCardMat);
    card.position.set((rng() - 0.5) * height * 0.22, height * 0.86 + rng() * 0.18, (rng() - 0.5) * height * 0.22);
    card.rotation.set((rng() - 0.5) * 0.9, rng() * Math.PI * 2, (rng() - 0.5) * 0.9);
    card.castShadow = true;
    g.add(card);
  }
  return g;
}

function makeCoconutPalm(THREE, matLib, { height = 5.4, seed = 88 } = {}) {
  const rng = mulberry32(seed);
  const g = new THREE.Group();
  const segs = 7;
  let cx = 0;
  let cy = 0;
  const trunkMat = matLib.makeClay(0x7c6148, 0.92);
  for (let i = 0; i < segs; i++) {
    const h = height / segs;
    const rBot = 0.12 - i * 0.008;
    const rTop = 0.11 - i * 0.008;
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h * 1.08, 10), trunkMat);
    const lean = i * 0.04;
    seg.position.set(cx + lean * 0.4, cy + h * 0.5, 0);
    seg.rotation.z = -lean;
    seg.castShadow = true;
    g.add(seg);
    cx += lean * 0.8;
    cy += h;
  }

  const frondMat = matLib.makeClay(0x4b7e34, 0.78);
  const fronds = 9;
  for (let i = 0; i < fronds; i++) {
    const a = (i / fronds) * Math.PI * 2 + rng() * 0.25;
    const fg = new THREE.Group();
    fg.position.set(cx, cy, 0);
    fg.rotation.y = a;
    for (let s = 0; s < 4; s++) {
      const blade = new THREE.Mesh(
        new THREE.BoxGeometry(0.18 - s * 0.032, 0.025, 0.52),
        frondMat
      );
      blade.position.set(0, 0.14 - s * 0.12, 0.26 + s * 0.42);
      blade.rotation.x = 0.18 + s * 0.22;
      blade.castShadow = true;
      fg.add(blade);
    }
    g.add(fg);
  }
  return g;
}

function makePhilippineHouse(THREE, matLib, { w = 1.15, d = 1.0, h = 0.85, wallColor = 0xe8d9bd, roofColor = '#A85438', waterTank = true } = {}) {
  const g = new THREE.Group();
  const wallMat = matLib.makeClay(wallColor, 0.86);
  const roofMat = matLib.makeRoofMat(roofColor);
  const winMat = matLib.makeClay(0x28323e, 0.35);

  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
  body.position.y = h / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Gable roof (2 angled planes)
  const overhang = 0.12;
  const slopeW = w * 0.58 + overhang;
  for (const dir of [-1, 1]) {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(slopeW, 0.05, d + overhang * 2), roofMat);
    panel.position.set(dir * (w * 0.26), h + 0.14, 0);
    panel.rotation.z = dir * -0.45;
    panel.castShadow = true;
    g.add(panel);
  }

  // Crisp windows on ALL 4 sides + front door
  for (const dir of [-1, 1]) {
    const winF = new THREE.Mesh(new THREE.BoxGeometry(w * 0.19, h * 0.24, 0.04), winMat);
    winF.position.set(dir * w * 0.22, h * 0.6, d / 2 + 0.01);
    g.add(winF);
    const winB = new THREE.Mesh(new THREE.BoxGeometry(w * 0.19, h * 0.24, 0.04), winMat);
    winB.position.set(dir * w * 0.22, h * 0.6, -d / 2 - 0.01);
    g.add(winB);
    const winS = new THREE.Mesh(new THREE.BoxGeometry(0.04, h * 0.24, d * 0.22), winMat);
    winS.position.set(dir * (w / 2 + 0.01), h * 0.56, 0.08);
    g.add(winS);
    const winS2 = new THREE.Mesh(new THREE.BoxGeometry(0.04, h * 0.24, d * 0.2), winMat);
    winS2.position.set(dir * (w / 2 + 0.01), h * 0.56, -0.2);
    g.add(winS2);
  }
  const door = new THREE.Mesh(new THREE.BoxGeometry(w * 0.22, h * 0.42, 0.045), matLib.makeClay(0x7c482e, 0.8));
  door.position.set(-w * 0.18, h * 0.21, d / 2 + 0.01);
  g.add(door);
  // Subtle front window trim sills
  for (const dir of [-1, 1]) {
    const sill = new THREE.Mesh(new THREE.BoxGeometry(w * 0.23, 0.03, 0.06), matLib.makeClay(0xf2efe6, 0.78));
    sill.position.set(dir * w * 0.22, h * 0.46, d / 2 + 0.02);
    g.add(sill);
  }

  if (waterTank) {
    const tank = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, 0.18, 10),
      matLib.makeClay(0x2867b2, 0.45)
    );
    tank.position.set(w * 0.25, h + 0.25, -d * 0.22);
    g.add(tank);
  }
  return g;
}

function buildBarangayCourtStreet(THREE, matLib) {
  const g = new THREE.Group();
  const rng = mulberry32(314);

  // Soft wide backdrop plane far ground so no void leaks at horizon
  const baseFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(60, 60),
    matLib.makeClay(0xb9b09f, 0.94)
  );
  baseFloor.rotation.x = -Math.PI / 2;
  baseFloor.position.y = -0.02;
  baseFloor.receiveShadow = true;
  g.add(baseFloor);

  // Basketball court (left/center-back at y = 0.0)
  const court = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.04, 15.5), matLib.courtMat);
  court.position.set(-3.2, -0.01, -2.5);
  court.receiveShadow = true;
  g.add(court);

  // Standing basketball hoop (at far edge of court)
  const hoop = new THREE.Group();
  hoop.position.set(-3.6, 0.0, -7.8);
  const poleMat = matLib.blueSteelMat;
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.095, 3.35, 12), poleMat);
  post.position.set(0, 1.675, -0.35);
  post.castShadow = true;
  hoop.add(post);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.95), poleMat);
  arm.position.set(0, 2.95, 0.12);
  hoop.add(arm);

  const board = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, 1.25, 0.06),
    new THREE.MeshStandardMaterial({ map: makeBackboardTexture(THREE), roughness: 0.45 })
  );
  board.position.set(0, 3.05, 0.58);
  board.castShadow = true;
  hoop.add(board);

  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(0.24, 0.024, 10, 24),
    matLib.makeClay(0xd94b2e, 0.42, 0.3)
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.set(0, 2.66, 0.85);
  hoop.add(rim);

  const net = new THREE.Mesh(
    new THREE.CylinderGeometry(0.23, 0.13, 0.36, 12, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xf0f2ee, wireframe: true, transparent: true, opacity: 0.78 })
  );
  net.position.set(0, 2.48, 0.85);
  hoop.add(net);
  g.add(hoop);

  // Covered-court blue steel columns + signboard (us1 frame_009 & frame_013)
  for (const z of [-10.0, -5.8, -1.6]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.22, 4.3, 0.22), matLib.blueSteelMat);
    col.position.set(-8.0, 2.15, z);
    col.castShadow = true;
    g.add(col);
  }
  const backHeader = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.48, 0.26), matLib.blueSteelMat);
  backHeader.position.set(-3.2, 4.15, -9.8);
  g.add(backHeader);

  const signBoard = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 0.95),
    new THREE.MeshStandardMaterial({
      map: makeSignTexture(THREE, 'BRGY. MULTI-PURPOSE COURT'),
      roughness: 0.55,
    })
  );
  signBoard.position.set(-2.6, 3.2, -9.6);
  g.add(signBoard);

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(11.4, 2.8, 0.28), matLib.makeClay(0xd9ceb8, 0.88));
  backWall.position.set(-3.4, 1.4, -9.85);
  backWall.receiveShadow = true;
  g.add(backWall);

  // Chain-link fence separating court from sidewalk
  const fenceZ = -1.2;
  const fenceW = 10.6;
  const curbWall = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.42, fenceW), matLib.concreteMat);
  curbWall.position.set(1.95, 0.21, fenceZ);
  curbWall.receiveShadow = true;
  g.add(curbWall);

  const meshPanel = new THREE.Mesh(new THREE.PlaneGeometry(fenceW, 2.1), matLib.chainLinkMat);
  meshPanel.rotation.y = Math.PI / 2;
  meshPanel.position.set(1.95, 1.45, fenceZ);
  g.add(meshPanel);

  for (let z = -6.2; z <= 3.8; z += 2.5) {
    const fPost = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.55, 8), matLib.silverMetal);
    fPost.position.set(1.95, 1.28, z);
    fPost.castShadow = true;
    g.add(fPost);
  }

  // Herringbone brick sidewalk (y = 0.0 .. 0.14 top surface)
  const sidewalk = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.14, 18.0), matLib.brickPaverMat);
  sidewalk.position.set(3.05, 0.07, -1.5);
  sidewalk.receiveShadow = true;
  g.add(sidewalk);

  // Curb + storm-drain grate inlet
  const curb = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 18.0), matLib.curbMat);
  curb.position.set(4.18, 0.08, -1.5);
  curb.receiveShadow = true;
  g.add(curb);

  const drainGrate = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.025, 0.95), matLib.drainGrateMat);
  drainGrate.position.set(4.52, 0.008, 0.6);
  g.add(drainGrate);

  // Matte asphalt street (right side)
  const street = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.04, 24.0), matLib.asphaltMat);
  street.position.set(8.4, -0.015, -1.5);
  street.receiveShadow = true;
  g.add(street);

  // Organic pointed-oval fallen leaf piles near storm drain (zero rectangular confetti!)
  const leafShape = new THREE.Shape();
  leafShape.moveTo(-0.055, 0);
  leafShape.quadraticCurveTo(0, 0.042, 0.055, 0);
  leafShape.quadraticCurveTo(0, -0.042, -0.055, 0);
  const leafGeo = new THREE.ShapeGeometry(leafShape, 8);
  const leafColors = [0x9c4628, 0xc9922c, 0x5d7a31, 0xb55d2e, 0x806a2e];
  const leafMats = leafColors.map((col) =>
    new THREE.MeshStandardMaterial({ color: col, roughness: 0.88, side: THREE.DoubleSide, envMapIntensity: 0.2 })
  );
  for (const cluster of [
    { x: 5.02, z: 0.72, n: 34 },
    { x: 5.52, z: 1.48, n: 42 },
  ]) {
    for (let i = 0; i < cluster.n; i++) {
      const a = rng() * Math.PI * 2;
      const r = Math.pow(rng(), 0.7) * 0.44;
      const leaf = new THREE.Mesh(leafGeo, leafMats[Math.floor(rng() * leafMats.length)]);
      const sc = 0.75 + rng() * 0.65;
      leaf.scale.set(sc, sc * (0.85 + rng() * 0.35), 1);
      leaf.position.set(cluster.x + Math.cos(a) * r, 0.01 + rng() * 0.018, cluster.z + Math.sin(a) * r);
      leaf.rotation.set(-Math.PI / 2 + (rng() - 0.5) * 0.38, rng() * Math.PI * 2, (rng() - 0.5) * 0.28);
      leaf.receiveShadow = true;
      g.add(leaf);
    }
  }

  // Concrete utility pole + transformer + overhead catenary power lines
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 8.2, 12), matLib.concreteMat);
  pole.position.set(3.85, 4.1, -5.8);
  pole.castShadow = true;
  g.add(pole);

  const crossArm = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.12, 0.12), matLib.barkMat);
  crossArm.position.set(3.85, 7.1, -5.8);
  g.add(crossArm);

  const transformer = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.72, 14), matLib.makeClay(0xc2c6ca, 0.55, 0.25));
  transformer.position.set(4.15, 5.75, -5.6);
  transformer.castShadow = true;
  g.add(transformer);

  const wireMat = new THREE.MeshBasicMaterial({ color: 0x1c1e22 });
  for (let i = -1; i <= 1; i++) {
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(3.85 + i * 0.65, 7.1, -5.8),
      new THREE.Vector3(4.1 + i * 0.65, 6.1, -0.5),
      new THREE.Vector3(4.3 + i * 0.65, 6.9, 6.5)
    );
    const wire = new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.018, 5, false), wireMat);
    g.add(wire);
  }

  // Tropical trees & coconut palm framing court & background
  const tree1 = makeBranchingTree(THREE, matLib, { height: 4.9, seed: 41 });
  tree1.position.set(-5.8, 0, -6.5);
  g.add(tree1);

  const tree2 = makeBranchingTree(THREE, matLib, { height: 4.3, seed: 73 });
  tree2.position.set(3.55, 0.14, -7.8);
  g.add(tree2);

  const palm = makeCoconutPalm(THREE, matLib, { height: 5.8, seed: 91 });
  palm.position.set(1.2, 0, -9.2);
  g.add(palm);

  // Pastel neighbor houses across the street / behind court
  const h1 = makePhilippineHouse(THREE, matLib, { w: 3.4, d: 2.8, h: 2.7, wallColor: 0xe9e1cf, roofColor: '#586F8A', waterTank: false });
  h1.position.set(-6.5, 0, -12.6);
  g.add(h1);
  const h2 = makePhilippineHouse(THREE, matLib, { w: 3.1, d: 2.6, h: 2.4, wallColor: 0xe8cfb4, roofColor: '#A85438', waterTank: false });
  h2.position.set(7.4, 0, -11.5);
  g.add(h2);

  // Lighting setup — rich Cycles-like golden-hour Philippine afternoon contrast
  const hemi = new THREE.HemisphereLight(0xcde2f7, 0x8a6d4b, 0.56);
  const key = new THREE.DirectionalLight(0xffe3b8, 2.85);
  key.position.set(7.5, 11.5, 7.0);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 38;
  key.shadow.camera.left = -12;
  key.shadow.camera.right = 12;
  key.shadow.camera.top = 12;
  key.shadow.camera.bottom = -12;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.035;
  const fill = new THREE.DirectionalLight(0xa3c2e6, 0.38);
  fill.position.set(-8, 4, 4);
  const rimLight = new THREE.DirectionalLight(0xffdba1, 0.72);
  rimLight.position.set(-3, 6, -9);

  g.add(hemi, key, fill, rimLight);

  return {
    group: g,
    lighting: { bg: 0xcfe0ec, fog: { color: 0xd8e4ee, near: 18, far: 48 } },
    update: () => {},
    meta: { sidewalkY: 0.14, courtY: 0.0, streetY: 0.0 },
  };
}

function buildDioramaCutaway(THREE, matLib) {
  const g = new THREE.Group();
  const rng = mulberry32(552);

  const blockGroup = new THREE.Group();
  g.add(blockGroup);

  const bw = 5.4;
  const bd = 4.8;
  const bh = 1.95;

  // Main porous golden sponge-city block (built with hollow front cistern opening via surrounding walls)
  const backBlock = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd * 0.62), matLib.spongeMat);
  backBlock.position.set(0, -bh / 2, -bd * 0.19);
  backBlock.castShadow = true;
  backBlock.receiveShadow = true;
  blockGroup.add(backBlock);

  // Left & right side piers flanking front recessed cistern
  const leftPier = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.24, bh, bd * 0.38), matLib.spongeMat);
  leftPier.position.set(-bw * 0.38, -bh / 2, bd * 0.31);
  leftPier.castShadow = true;
  blockGroup.add(leftPier);

  const rightPier = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.24, bh, bd * 0.38), matLib.spongeMat);
  rightPier.position.set(bw * 0.38, -bh / 2, bd * 0.31);
  rightPier.castShadow = true;
  blockGroup.add(rightPier);

  const bottomSlab = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.52, bh * 0.26, bd * 0.38), matLib.spongeMat);
  bottomSlab.position.set(0, -bh + bh * 0.13, bd * 0.31);
  blockGroup.add(bottomSlab);

  const topLid = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.52, bh * 0.22, bd * 0.38), matLib.spongeMat);
  topLid.position.set(0, -bh * 0.11, bd * 0.31);
  blockGroup.add(topLid);

  // Concrete cistern lining inside cutaway
  const cisternBack = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.52, bh * 0.52, 0.08), matLib.concreteMat);
  cisternBack.position.set(0, -bh * 0.48, bd * 0.14);
  blockGroup.add(cisternBack);

  const cisternFloor = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.52, 0.08, bd * 0.36), matLib.concreteMat);
  cisternFloor.position.set(0, -bh * 0.72, bd * 0.32);
  blockGroup.add(cisternFloor);

  // Support pillars inside cistern
  for (const px of [-0.65, 0.65]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.16, bh * 0.5, 0.16), matLib.concreteMat);
    p.position.set(px, -bh * 0.48, bd * 0.32);
    blockGroup.add(p);
  }

  // Animated translucent cyan water volume inside cistern (#4BA3E3)
  const waterMesh = new THREE.Mesh(
    new THREE.BoxGeometry(bw * 0.5, bh * 0.32, bd * 0.34),
    matLib.waterMat
  );
  waterMesh.position.set(0, -bh * 0.56, bd * 0.32);
  blockGroup.add(waterMesh);

  // Crisp concrete bevel frame surrounding underground cistern cutout window
  const frameMat = matLib.makeClay(0xc6c4bc, 0.84);
  const frameZ = bd / 2 + 0.025;
  const openW = bw * 0.52;
  const openH = bh * 0.52;
  const openY = -bh * 0.48;
  const fThick = 0.09;
  const fTop = new THREE.Mesh(new THREE.BoxGeometry(openW + fThick * 2, fThick, 0.08), frameMat);
  fTop.position.set(0, openY + openH / 2 + fThick * 0.3, frameZ);
  const fBot = new THREE.Mesh(new THREE.BoxGeometry(openW + fThick * 2, fThick, 0.08), frameMat);
  fBot.position.set(0, openY - openH / 2 - fThick * 0.3, frameZ);
  const fL = new THREE.Mesh(new THREE.BoxGeometry(fThick, openH + fThick, 0.08), frameMat);
  fL.position.set(-openW / 2 - fThick * 0.35, openY, frameZ);
  const fR = new THREE.Mesh(new THREE.BoxGeometry(fThick, openH + fThick, 0.08), frameMat);
  fR.position.set(openW / 2 + fThick * 0.35, openY, frameZ);
  blockGroup.add(fTop, fBot, fL, fR);

  // Side drainage pipe protruding from right sponge face
  const pipe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.12, 0.68, 16),
    matLib.makeClay(0x9aa6b2, 0.5, 0.35)
  );
  pipe.rotation.z = Math.PI / 2;
  pipe.position.set(bw / 2 + 0.18, -bh * 0.52, 0.45);
  pipe.castShadow = true;
  blockGroup.add(pipe);

  // Top grass/park + sponge edge pad
  const grass = new THREE.Mesh(new THREE.BoxGeometry(bw - 0.16, 0.06, bd - 0.16), matLib.makeClay(0x71a858, 0.9));
  grass.position.set(0, 0.03, 0);
  grass.receiveShadow = true;
  blockGroup.add(grass);

  // Miniature dashed asphalt road
  const road = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.08, bd), matLib.asphaltDashedMat);
  road.position.set(-0.95, 0.035, 0);
  road.receiveShadow = true;
  blockGroup.add(road);

  // Miniature basketball court on top surface
  const miniCourt = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.08, 1.35), matLib.courtMat);
  miniCourt.position.set(0.85, 0.038, 1.05);
  miniCourt.receiveShadow = true;
  blockGroup.add(miniCourt);

  // Ribbon-window mid-rise towers with clean flat matte concrete roofs + parapet rim (ZERO striped roofs!)
  function addOfficeTower(x, z, w, h, d, bodyHex) {
    const sideMat = matLib.makeRibbonTowerMat(bodyHex);
    const roofMat = matLib.towerRoofMat;
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      [sideMat, sideMat, roofMat, roofMat, sideMat, sideMat]
    );
    mesh.position.set(x, h / 2 + 0.04, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    blockGroup.add(mesh);

    // Subtle concrete roof parapet rim + rooftop mechanical box
    const rimH = 0.075;
    const rimT = 0.055;
    const p1 = new THREE.Mesh(new THREE.BoxGeometry(w + 0.02, rimH, rimT), roofMat);
    p1.position.set(x, h + 0.04 + rimH / 2, z + d / 2 - rimT / 2);
    const p2 = new THREE.Mesh(new THREE.BoxGeometry(w + 0.02, rimH, rimT), roofMat);
    p2.position.set(x, h + 0.04 + rimH / 2, z - d / 2 + rimT / 2);
    const p3 = new THREE.Mesh(new THREE.BoxGeometry(rimT, rimH, d), roofMat);
    p3.position.set(x + w / 2 - rimT / 2, h + 0.04 + rimH / 2, z);
    const p4 = new THREE.Mesh(new THREE.BoxGeometry(rimT, rimH, d), roofMat);
    p4.position.set(x - w / 2 + rimT / 2, h + 0.04 + rimH / 2, z);
    const ac = new THREE.Mesh(new THREE.BoxGeometry(w * 0.28, 0.14, d * 0.28), matLib.makeClay(0x9ca2a8, 0.8));
    ac.position.set(x - w * 0.14, h + 0.11, z - d * 0.12);
    blockGroup.add(p1, p2, p3, p4, ac);
  }
  addOfficeTower(0.45, -0.55, 0.95, 2.05, 0.85, '#C9CED6');
  addOfficeTower(1.75, -0.65, 1.05, 2.55, 0.9, '#BFC7D1');

  // Pastel Philippine gable-roof houses
  const houseSpecs = [
    { x: -1.95, z: -1.45, roof: '#A85438', wall: 0xebd7b8, w: 0.9, h: 0.72 },
    { x: -1.95, z: -0.25, roof: '#586F8A', wall: 0xe6e2d5, w: 0.85, h: 0.68 },
    { x: -0.05, z: -1.65, roof: '#B86432', wall: 0xf0d68e, w: 0.82, h: 0.76 },
    { x: 1.45, z: -1.78, roof: '#567565', wall: 0xe3dfd4, w: 0.86, h: 0.66 },
    { x: -1.9, z: 1.15, roof: '#9E4638', wall: 0xe9d9bd, w: 0.82, h: 0.62 },
  ];
  for (const hs of houseSpecs) {
    const house = makePhilippineHouse(THREE, matLib, { w: hs.w, d: 0.75, h: hs.h, wallColor: hs.wall, roofColor: hs.roof });
    house.position.set(hs.x, 0.06, hs.z);
    blockGroup.add(house);
  }

  // Tiny trees
  for (const [tx, tz] of [[-0.25, 1.25], [2.15, 1.25], [2.25, 0.2], [-1.6, 0.48], [-0.4, 0.25]]) {
    const tr = makeBranchingTree(THREE, matLib, { height: 0.92 + rng() * 0.25, seed: Math.floor(rng() * 999) });
    tr.position.set(tx, 0.06, tz);
    blockGroup.add(tr);
  }

  // Deterministic falling rain streaks
  const rainGroup = new THREE.Group();
  const rainMat = new THREE.MeshBasicMaterial({ color: 0xcce8ff, transparent: true, opacity: 0.55 });
  const rainDrops = [];
  for (let i = 0; i < 64; i++) {
    const drop = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.42 + rng() * 0.35, 0.022), rainMat);
    const base = {
      x: (rng() - 0.5) * 6.8,
      y0: rng() * 8.0,
      z: (rng() - 0.5) * 5.6,
      speed: 3.4 + rng() * 2.2,
    };
    drop.position.set(base.x, base.y0 - 2.0, base.z);
    rainGroup.add(drop);
    rainDrops.push({ mesh: drop, ...base });
  }
  g.add(rainGroup);

  const hemi = new THREE.HemisphereLight(0x88b4e6, 0x3b3528, 0.95);
  const key = new THREE.DirectionalLight(0xfff4df, 2.35);
  key.position.set(6, 11, 7);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  const rim = new THREE.DirectionalLight(0x6fb7ff, 0.85);
  rim.position.set(-7, 5, -6);
  g.add(hemi, key, rim);

  return {
    group: g,
    lighting: { bg: 0x132844, fog: null },
    update: (t = 0) => {
      // Water level gentle swell
      const fill = 0.78 + 0.16 * Math.sin(t * 1.4);
      waterMesh.scale.y = fill;
      waterMesh.position.y = -bh * 0.72 + (bh * 0.32 * fill) / 2;

      for (const rd of rainDrops) {
        const y = 4.6 - ((rd.y0 + t * rd.speed) % 8.4);
        rd.mesh.position.y = y;
      }
      blockGroup.position.y = Math.sin(t * 0.9) * 0.06;
    },
    meta: { surfaceY: 0.06, waterMesh, cisternBaseY: -bh * 0.72, cisternMaxH: bh * 0.44 },
  };
}

function buildFilipinoHomeInterior(THREE, matLib) {
  const g = new THREE.Group();

  // Checkered tile floor (y = 0)
  const floor = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.06, 8.2), matLib.checkerFloorMat);
  floor.position.y = -0.03;
  floor.receiveShadow = true;
  g.add(floor);

  const upperWallMat = matLib.makeClay(0xdcd3bd, 0.92);
  const wainscotMat = matLib.makeClay(0x628c7d, 0.86);
  const trimMat = matLib.makeClay(0xf2efe6, 0.7);
  const curtainMat = matLib.makeFabric(0xc9782e);

  // Back wall + left wall + right wall
  for (const cfg of [
    { w: 8.2, h: 4.0, pos: [0, 2.0, -3.1], rotY: 0 },
    { w: 8.2, h: 4.0, pos: [-3.3, 2.0, 0.6], rotY: Math.PI / 2 },
    { w: 8.2, h: 4.0, pos: [3.3, 2.0, 0.6], rotY: -Math.PI / 2 },
  ]) {
    const wg = new THREE.Group();
    wg.position.set(...cfg.pos);
    wg.rotation.y = cfg.rotY;
    const upper = new THREE.Mesh(new THREE.BoxGeometry(cfg.w, 2.75, 0.14), upperWallMat);
    upper.position.y = 0.65;
    upper.receiveShadow = true;
    wg.add(upper);
    const lower = new THREE.Mesh(new THREE.BoxGeometry(cfg.w, 1.32, 0.16), wainscotMat);
    lower.position.y = -1.34;
    lower.receiveShadow = true;
    wg.add(lower);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(cfg.w, 0.08, 0.2), trimMat);
    rail.position.y = -0.68;
    wg.add(rail);
    g.add(wg);
  }

  // Ceiling
  const ceiling = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.12, 8.2), matLib.makeClay(0xe5dfd0, 0.95));
  ceiling.position.y = 4.02;
  g.add(ceiling);

  // Wooden door on left-back
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.35, 0.08), matLib.makeClay(0x7c4424, 0.72));
  door.position.set(-2.35, 1.18, -3.0);
  g.add(door);

  // Grilled window with sunlit green tree silhouette outside & orange-ochre curtains
  const winBackdrop = new THREE.Mesh(
    new THREE.PlaneGeometry(1.55, 1.48),
    new THREE.MeshBasicMaterial({ color: 0xcbe3f5 })
  );
  winBackdrop.position.set(-0.35, 2.05, -3.02);
  g.add(winBackdrop);

  // Sunlit green tree outside window
  const outTree = makeBranchingTree(THREE, matLib, { height: 2.2, seed: 309 });
  outTree.scale.set(0.65, 0.65, 0.15);
  outTree.position.set(-0.22, 1.25, -3.01);
  g.add(outTree);

  // Window frame + security grills
  const frameMat = matLib.makeClay(0x52463a, 0.7);
  for (let gx = -0.9; gx <= 0.2; gx += 0.275) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1.46, 0.04), frameMat);
    bar.position.set(gx, 2.05, -2.97);
    g.add(bar);
  }
  for (let gy = 1.55; gy <= 2.55; gy += 0.34) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.03, 0.04), frameMat);
    bar.position.set(-0.35, gy, -2.97);
    g.add(bar);
  }
  // Curtain rod + finial balls + multi-fold pleated wavy orange-ochre curtains (us1/frame_015)
  const rodMat = matLib.makeClay(0x523722, 0.65);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.18, 12), rodMat);
  rod.rotation.z = Math.PI / 2;
  rod.position.set(-0.35, 2.94, -2.86);
  g.add(rod);
  for (const dx of [-1.1, 1.1]) {
    const fin = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 10), rodMat);
    fin.position.set(-0.35 + dx, 2.94, -2.86);
    g.add(fin);
  }
  const pleatMat = matLib.makeFabric(0xc9782e);
  for (const side of [-1, 1]) {
    const baseCenter = -0.35 + side * 0.72;
    for (let f = 0; f < 5; f++) {
      const fx = baseCenter + (f - 2) * 0.088;
      const fz = -2.88 + (f % 2 === 0 ? 0.032 : -0.022);
      const fold = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.068, 1.88, 14), pleatMat);
      fold.scale.set(0.95, 1.0, 0.78);
      fold.position.set(fx, 1.98, fz);
      fold.castShadow = true;
      fold.receiveShadow = true;
      g.add(fold);
    }
  }

  // Red-rimmed wall clock cleanly positioned above left curtain rod (zero curtain overlap!)
  const clock = new THREE.Mesh(
    new THREE.CircleGeometry(0.24, 32),
    new THREE.MeshStandardMaterial({ map: makeClockTexture(THREE), roughness: 0.45 })
  );
  clock.position.set(-1.05, 3.24, -2.98);
  g.add(clock);

  const pFrame = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.58, 0.06), matLib.diningWoodMat);
  pFrame.position.set(1.16, 2.18, -2.98);
  g.add(pFrame);
  const pArt = new THREE.Mesh(
    new THREE.PlaneGeometry(0.64, 0.46),
    new THREE.MeshStandardMaterial({ map: makePortraitTexture(THREE), roughness: 0.75 })
  );
  pArt.position.set(1.16, 2.18, -2.94);
  g.add(pArt);

  // Navy-blue sofa on back right
  const sofaMat = matLib.makeFabric(0x37557a);
  const sofaBase = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.42, 0.85), sofaMat);
  sofaBase.position.set(1.75, 0.25, -2.35);
  sofaBase.castShadow = true;
  g.add(sofaBase);
  const sofaBack = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.58, 0.24), sofaMat);
  sofaBack.position.set(1.75, 0.65, -2.65);
  g.add(sofaBack);

  // Warm overhead cone pendant lamp
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.35, 8), matLib.makeClay(0x2a2420, 0.6));
  cord.position.set(0.0, 3.35, -0.3);
  g.add(cord);
  const shade = new THREE.Mesh(
    new THREE.ConeGeometry(0.56, 0.48, 28, 1, true),
    new THREE.MeshStandardMaterial({
      color: 0xd99438,
      emissive: 0xffb84d,
      emissiveIntensity: 0.95,
      side: THREE.DoubleSide,
      roughness: 0.48,
    })
  );
  shade.position.set(0.0, 2.75, -0.3);
  g.add(shade);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), new THREE.MeshBasicMaterial({ color: 0xfff8dc }));
  bulb.position.set(0.0, 2.55, -0.3);
  g.add(bulb);

  // Wooden dining table with sage-cream checkered tablecloth (top at y = 0.74)
  const tableTopY = 0.74;
  const table = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.08, 1.18), matLib.diningWoodMat);
  table.position.set(0, tableTopY - 0.04, -0.2);
  table.castShadow = true;
  table.receiveShadow = true;
  g.add(table);

  const cloth = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.016, 1.2), matLib.tableclothMat);
  cloth.position.set(0, tableTopY + 0.008, -0.2);
  cloth.receiveShadow = true;
  g.add(cloth);

  for (const lx of [-0.82, 0.82]) {
    for (const lz of [-0.68, 0.28]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, tableTopY, 0.08), matLib.diningWoodMat);
      leg.position.set(lx, tableTopY / 2, lz);
      leg.castShadow = true;
      g.add(leg);
      const lSh = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.28), matLib.contactShadowMat);
      lSh.rotation.x = -Math.PI / 2;
      lSh.position.set(lx, 0.004, lz);
      g.add(lSh);
    }
  }

  // Ceramic bowls, stews, rice dome, plates, translucent glasses
  const ceramicMat = matLib.makeClay(0xf3f1eb, 0.32);
  const stew1 = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.14, 0.11, 20), ceramicMat);
  stew1.position.set(-0.08, tableTopY + 0.065, 0.05);
  g.add(stew1);
  const broth1 = new THREE.Mesh(new THREE.CircleGeometry(0.19, 18), matLib.makeClay(0x4b2b1a, 0.25));
  broth1.rotation.x = -Math.PI / 2;
  broth1.position.set(-0.08, tableTopY + 0.122, 0.05);
  g.add(broth1);

  const stew2 = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.11, 0.09, 18), ceramicMat);
  stew2.position.set(0.45, tableTopY + 0.055, 0.06);
  g.add(stew2);
  const gulay = new THREE.Mesh(new THREE.CircleGeometry(0.135, 16), matLib.makeClay(0x2d6832, 0.45));
  gulay.rotation.x = -Math.PI / 2;
  gulay.position.set(0.45, tableTopY + 0.102, 0.06);
  g.add(gulay);

  // Rice platter + dome
  const ricePlate = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.16, 0.025, 20), ceramicMat);
  ricePlate.position.set(-0.08, tableTopY + 0.025, -0.32);
  g.add(ricePlate);
  const riceDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    matLib.makeClay(0xfafaf6, 0.85)
  );
  riceDome.position.set(-0.08, tableTopY + 0.036, -0.32);
  g.add(riceDome);

  // 3 dinner plates + translucent glasses
  const glassMat = new THREE.MeshStandardMaterial({ color: 0xe6f2fa, transparent: true, opacity: 0.42, roughness: 0.12 });
  for (const [px, pz, gx, gz] of [
    [-0.58, -0.3, -0.62, 0.1],
    [0.05, -0.58, -0.25, -0.6],
    [0.58, -0.28, 0.68, 0.12],
  ]) {
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.1, 0.022, 18), ceramicMat);
    plate.position.set(px, tableTopY + 0.022, pz);
    g.add(plate);
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.038, 0.13, 14), glassMat);
    glass.position.set(gx, tableTopY + 0.075, gz);
    g.add(glass);
  }

  // Red & green plastic stools (classic Filipino monoblock stools)
  const makeStool = (x, z, color) => {
    const sg = new THREE.Group();
    const sm = matLib.makeClay(color, 0.46);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.04, 0.38), sm);
    seat.position.y = 0.45;
    seat.castShadow = true;
    sg.add(seat);
    for (const lx of [-0.14, 0.14]) {
      for (const lz of [-0.14, 0.14]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.45, 0.04), sm);
        leg.position.set(lx, 0.225, lz);
        sg.add(leg);
      }
    }
    sg.position.set(x, 0, z);
    g.add(sg);
  };
  makeStool(-1.05, -0.32, 0xd44942);
  makeStool(1.05, -0.32, 0x3b9c6e);

  // Dramatic warm golden pendant light pool vs cozy dimmer room corners (us1/frame_015)
  const hemi = new THREE.HemisphereLight(0xf5cfa0, 0x2e251e, 0.34);
  const pendant = new THREE.PointLight(0xffcb78, 10.5, 8.2, 1.5);
  pendant.position.set(0, 2.38, -0.2);
  pendant.castShadow = true;
  pendant.shadow.normalBias = 0.03;
  const spot = new THREE.SpotLight(0xffc970, 13.0, 7.2, Math.PI * 0.36, 0.62, 1.3);
  spot.position.set(0, 2.52, -0.25);
  spot.target.position.set(0, 0.68, -0.25);
  const winFill = new THREE.DirectionalLight(0xd2e8ff, 0.38);
  winFill.position.set(-1.5, 2.5, 4.0);
  g.add(hemi, pendant, spot, spot.target, winFill);

  return {
    group: g,
    lighting: { bg: 0x3b332b, fog: null },
    update: () => {},
    meta: { tableTopY },
  };
}

function buildCreatorDeskNight(THREE, matLib) {
  const g = new THREE.Group();
  const rng = mulberry32(902);

  // Petrol-slate room walls (#22343D) & warm wood floor
  const wallMat = matLib.makeClay(0x22343d, 0.92);
  const floor = new THREE.Mesh(new THREE.BoxGeometry(10, 0.08, 10), matLib.diningWoodMat);
  floor.position.y = -0.04;
  floor.receiveShadow = true;
  g.add(floor);

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(10, 5.2, 0.14), wallMat);
  backWall.position.set(0, 2.6, -2.15);
  backWall.receiveShadow = true;
  g.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.14, 5.2, 8.2), wallMat);
  leftWall.position.set(-2.95, 2.6, 1.0);
  leftWall.receiveShadow = true;
  g.add(leftWall);

  // Baseboard trim
  const baseboard = new THREE.Mesh(new THREE.BoxGeometry(10, 0.18, 0.18), matLib.makeClay(0xdad8d0, 0.7));
  baseboard.position.set(0, 0.09, -2.12);
  g.add(baseboard);

  // Sticky-note idea cards pinned on left/back wall (us2 frame_011)
  const noteColors = [0xf5efd2, 0xe8f0e4, 0xf7e6a8, 0xdfe9f2];
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 5; col++) {
      const note = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.22, 0.015),
        matLib.makeClay(noteColors[Math.floor(rng() * noteColors.length)], 0.9)
      );
      note.position.set(-2.25 + col * 0.29, 2.15 - row * 0.34 + (rng() - 0.5) * 0.04, -2.06);
      note.rotation.z = (rng() - 0.5) * 0.1;
      g.add(note);
    }
  }

  // Warm catenary string fairy lights across back wall
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffdf99 });
  const wireCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-2.6, 2.95, -1.95),
    new THREE.Vector3(0.0, 2.52, -1.95),
    new THREE.Vector3(2.4, 3.0, -1.95)
  );
  g.add(new THREE.Mesh(new THREE.TubeGeometry(wireCurve, 24, 0.008, 5, false), matLib.makeClay(0x181c20, 0.7)));
  for (let i = 1; i <= 11; i++) {
    const pt = wireCurve.getPoint(i / 12);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), bulbMat);
    bulb.position.copy(pt);
    g.add(bulb);
  }

  // Curtained window with glowing Christmas parol star (us2 frame_013)
  const winGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.15, 1.45),
    new THREE.MeshBasicMaterial({ color: 0x1e2c3a })
  );
  winGlow.position.set(1.35, 2.08, -2.06);
  g.add(winGlow);
  for (const dx of [-0.62, 0.62]) {
    const cur = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.68, 0.08), matLib.makeFabric(0xd9922b));
    cur.position.set(1.35 + dx, 2.08, -2.0);
    g.add(cur);
  }
  // 5-point Parol star
  const starShape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 0.28 : 0.12;
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    const sx = Math.cos(a) * r;
    const sy = Math.sin(a) * r;
    if (i === 0) starShape.moveTo(sx, sy);
    else starShape.lineTo(sx, sy);
  }
  starShape.closePath();
  // Glowing Christmas Parol star with layered inner glow halo (us2/frame_013)
  const parol = new THREE.Mesh(
    new THREE.ShapeGeometry(starShape),
    new THREE.MeshBasicMaterial({ color: 0xffd066 })
  );
  parol.position.set(1.35, 2.15, -1.98);
  g.add(parol);
  const parolCore = new THREE.Mesh(
    new THREE.ShapeGeometry(starShape),
    new THREE.MeshBasicMaterial({ color: 0xfff8d6 })
  );
  parolCore.scale.set(0.55, 0.55, 1);
  parolCore.position.set(1.35, 2.15, -1.97);
  g.add(parolCore);
  const parolLight = new THREE.PointLight(0xffd066, 3.2, 4.5, 1.6);
  parolLight.position.set(1.35, 2.15, -1.55);
  g.add(parolLight);

  // Desk marquee monitor / chart display with tiny glowing border bulbs (us2/frame_011)
  const monitor = new THREE.Group();
  monitor.position.set(-0.22, 1.52, -1.85);
  const mFrame = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.72, 0.05), matLib.makeClay(0x2d2420, 0.55));
  monitor.add(mFrame);
  const chartTex = makeSignTexture(THREE, 'SANA GANITO • EPISODE PLAN', {
    bg: '#162838',
    fg: '#F2C94C',
    border: '#3C5B78',
    w: 768,
    h: 448,
    fontSize: 42,
  });
  const mScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(1.06, 0.6),
    new THREE.MeshBasicMaterial({ map: chartTex })
  );
  mScreen.position.z = 0.03;
  monitor.add(mScreen);
  const mBulbMat = new THREE.MeshBasicMaterial({ color: 0xffe49c });
  for (let i = 0; i <= 8; i++) {
    const x = -0.54 + (i / 8) * 1.08;
    for (const y of [-0.33, 0.33]) {
      const mb = new THREE.Mesh(new THREE.SphereGeometry(0.015, 6, 6), mBulbMat);
      mb.position.set(x, y, 0.032);
      monitor.add(mb);
    }
  }
  for (let j = 1; j < 4; j++) {
    const y = -0.33 + (j / 4) * 0.66;
    for (const x of [-0.54, 0.54]) {
      const mb = new THREE.Mesh(new THREE.SphereGeometry(0.015, 6, 6), mBulbMat);
      mb.position.set(x, y, 0.032);
      monitor.add(mb);
    }
  }
  g.add(monitor);

  // Standing electric fan with blue blades & protective wire cage (us2 frame_008)
  const fan = new THREE.Group();
  fan.position.set(-1.55, 0, -1.15);
  fan.rotation.y = 0.42;
  const fanBase = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.05, 20), matLib.makeClay(0xdbe0e4, 0.55));
  fanBase.position.y = 0.025;
  fan.add(fanBase);
  const fanPole = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.032, 1.18, 10), matLib.makeClay(0xd5dade, 0.5));
  fanPole.position.y = 0.62;
  fan.add(fanPole);
  const cage = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.28, 0.12, 16, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xd0d8de, wireframe: true, transparent: true, opacity: 0.68 })
  );
  cage.rotation.x = Math.PI / 2;
  cage.position.set(0, 1.24, 0.06);
  fan.add(cage);
  const bladeHub = new THREE.Group();
  bladeHub.position.set(0, 1.24, 0.06);
  const bladeMat = matLib.makeClay(0x4b8ec4, 0.42);
  for (let i = 0; i < 3; i++) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.22, 0.02), bladeMat);
    const a = (i / 3) * Math.PI * 2;
    b.position.set(Math.cos(a) * 0.12, Math.sin(a) * 0.12, 0);
    b.rotation.z = a + 0.3;
    bladeHub.add(b);
  }
  fan.add(bladeHub);
  g.add(fan);

  // Wooden creator desk (top surface at y = 0.76)
  const deskY = 0.76;
  const desk = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.08, 1.65), matLib.deskWoodMat);
  desk.position.set(0, deskY - 0.04, 0.25);
  desk.castShadow = true;
  desk.receiveShadow = true;
  g.add(desk);
  for (const lx of [-1.28, 1.28]) {
    for (const lz of [-0.46, 0.96]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, deskY, 0.08), matLib.makeClay(0x282c34, 0.7));
      leg.position.set(lx, deskY / 2, lz);
      g.add(leg);
    }
  }

  // Dark desk mat
  const mat = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.012, 0.65), matLib.makeClay(0x232d3b, 0.9));
  mat.position.set(0.32, deskY + 0.006, 0.42);
  mat.receiveShadow = true;
  g.add(mat);

  // Sculpted mechanical keyboard (off-white/grey keycaps + orange Esc & Enter!)
  const kb = new THREE.Group();
  kb.position.set(0.28, deskY + 0.026, 0.46);
  const kbCase = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.028, 0.18), matLib.makeClay(0x2e343c, 0.62));
  kbCase.castShadow = true;
  kb.add(kbCase);
  const whiteCap = matLib.makeClay(0xe8e6de, 0.55);
  const greyCap = matLib.makeClay(0xaeb3b8, 0.55);
  const orangeCap = matLib.makeClay(0xe67e22, 0.48);
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 11; c++) {
      let cm = c === 0 || c === 10 ? greyCap : whiteCap;
      if (r === 0 && c === 0) cm = orangeCap; // Esc
      if (r === 2 && c === 10) cm = orangeCap; // Enter
      const key = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.018, 0.032), cm);
      key.position.set(-0.195 + c * 0.039, 0.022, -0.056 + r * 0.038);
      kb.add(key);
    }
  }
  g.add(kb);

  // White mouse + ceramic mug + spiral calendar (DISYEMBRE 22)
  const mouse = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 10), matLib.makeClay(0xeeeee9, 0.35));
  mouse.scale.set(0.85, 0.5, 1.32);
  mouse.position.set(0.68, deskY + 0.028, 0.48);
  g.add(mouse);

  const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.048, 0.12, 14), matLib.makeClay(0x2d7b99, 0.38));
  mug.position.set(0.88, deskY + 0.06, 0.15);
  mug.castShadow = true;
  g.add(mug);

  const cal = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.24, 0.02),
    new THREE.MeshStandardMaterial({ map: makeCalendarTexture(THREE), roughness: 0.7 })
  );
  cal.position.set(0.95, deskY + 0.12, -0.18);
  cal.rotation.set(-0.18, -0.35, 0);
  g.add(cal);

  // Miniature illuminated Manila city diorama on left side of desk (us2 frame_011)
  const city = new THREE.Group();
  city.position.set(-0.78, deskY, 0.25);
  g.add(city);

  const cityBase = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.02, 1.55), matLib.makeClay(0x3a4a3f, 0.92));
  cityBase.position.y = 0.01;
  city.add(cityBase);

  const miniRoad = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.025, 1.54), matLib.asphaltYellowMat);
  miniRoad.position.set(0.06, 0.014, 0);
  city.add(miniRoad);

  // Curved elevated overpass / skyway: SOLID closed-manifold outward-normal concrete box deck + guardrails
  const skywayCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.08, 0.26, -0.78),
    new THREE.Vector3(0.08, 0.26, -0.15),
    new THREE.Vector3(0.24, 0.24, 0.45),
    new THREE.Vector3(0.06, 0.22, 0.78),
  ]);
  const skywayPts = skywayCurve.getPoints(36);
  const deckHalfW = 0.145;
  const deckThick = 0.048;
  const railH = 0.036;
  const railW = 0.022;
  const roadMat = matLib.makeClay(0x4b5158, 0.9);
  const stripeMat = new THREE.MeshBasicMaterial({ color: 0xeaece6 });
  const concMat = matLib.makeClay(0xc7c6c0, 0.78);

  // Guaranteed outward-facing closed manifold swept rectangular beam + end-caps!
  function buildClosedSweptBeam(offsetX, offsetY, width, height, mat) {
    const pos = [];
    const idx = [];
    const hw = width / 2;
    const hh = height / 2;
    const n = skywayPts.length;
    for (let i = 0; i < n; i++) {
      const p = skywayPts[i];
      const tng = skywayCurve.getTangent(i / (n - 1)).normalize();
      // Right vector = cross(tng, up) -> consistent with forward (+tng)
      const right = new THREE.Vector3().crossVectors(tng, new THREE.Vector3(0, 1, 0)).normalize();
      const c = p.clone().addScaledVector(right, offsetX);
      c.y += offsetY;
      // 4 corners in CCW order looking along +tng: TR(0), TL(1), BL(2), BR(3)
      const tr = c.clone().addScaledVector(right, hw); tr.y += hh;
      const tl = c.clone().addScaledVector(right, -hw); tl.y += hh;
      const bl = c.clone().addScaledVector(right, -hw); bl.y -= hh;
      const br = c.clone().addScaledVector(right, hw); br.y -= hh;
      pos.push(tr.x, tr.y, tr.z, tl.x, tl.y, tl.z, bl.x, bl.y, bl.z, br.x, br.y, br.z);
      if (i < n - 1) {
        const a = i * 4;
        const b = (i + 1) * 4;
        // Outward-facing quads (verified right-hand rule around +tng)
        idx.push(a + 0, b + 0, b + 1, a + 0, b + 1, a + 1); // top (+Y)
        idx.push(a + 1, b + 1, b + 2, a + 1, b + 2, a + 2); // left (-right)
        idx.push(a + 2, b + 2, b + 3, a + 2, b + 3, a + 3); // bottom (-Y)
        idx.push(a + 3, b + 3, b + 0, a + 3, b + 0, a + 0); // right (+right)
      }
    }
    // Start end-cap (-tng) and end end-cap (+tng)
    idx.push(0, 1, 2, 0, 2, 3);
    const e = (n - 1) * 4;
    idx.push(e + 0, e + 3, e + 2, e + 0, e + 2, e + 1);

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  // Thick solid concrete deck, clean dark asphalt lane surface, raised smooth side guardrails
  city.add(buildClosedSweptBeam(0, -deckThick / 2, deckHalfW * 2 + railW * 2, deckThick, concMat));
  city.add(buildClosedSweptBeam(0, 0.005, deckHalfW * 2 - 0.004, 0.01, roadMat));
  city.add(buildClosedSweptBeam(-(deckHalfW + railW * 0.45), railH / 2, railW, railH, concMat));
  city.add(buildClosedSweptBeam(deckHalfW + railW * 0.45, railH / 2, railW, railH, concMat));

  // Crisp center lane dashes
  for (let i = 0; i < skywayPts.length - 1; i += 2) {
    const a = skywayPts[i];
    const b = skywayPts[i + 1];
    const dash = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.008, a.distanceTo(b) * 0.72), stripeMat);
    dash.position.copy(a).lerp(b, 0.5);
    dash.position.y += 0.012;
    dash.lookAt(b.x, b.y + 0.012, b.z);
    city.add(dash);
  }
  for (const pt of [skywayPts[4], skywayPts[18], skywayPts[31]]) {
    const pier = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.048, pt.y - deckThick, 12), concMat);
    pier.position.set(pt.x, (pt.y - deckThick) / 2, pt.z);
    city.add(pier);
  }

  // Night-lit towers flanking road with clean FLAT matte dark roofs + parapet rims (ZERO lit roofs!)
  const towerSpecs = [
    { x: -0.38, z: -0.45, w: 0.34, h: 0.85, d: 0.32, col: '#5F5650', seed: 12 },
    { x: -0.38, z: 0.12, w: 0.32, h: 0.68, d: 0.34, col: '#695C52', seed: 25 },
    { x: -0.36, z: 0.56, w: 0.36, h: 0.54, d: 0.28, col: '#525861', seed: 37 },
    { x: 0.44, z: -0.35, w: 0.26, h: 0.58, d: 0.26, col: '#5C524B', seed: 44 },
  ];
  for (const ts of towerSpecs) {
    const sideMat = matLib.makeNightTowerMat(ts.col, ts.seed);
    const roofMat = matLib.nightRoofMat;
    const tMesh = new THREE.Mesh(
      new THREE.BoxGeometry(ts.w, ts.h, ts.d),
      [sideMat, sideMat, roofMat, roofMat, sideMat, sideMat]
    );
    tMesh.position.set(ts.x, ts.h / 2 + 0.01, ts.z);
    tMesh.castShadow = true;
    city.add(tMesh);

    const rimH = 0.025;
    const p = new THREE.Mesh(new THREE.BoxGeometry(ts.w + 0.016, rimH, ts.d + 0.016), roofMat);
    p.position.set(ts.x, ts.h + 0.01 + rimH * 0.4, ts.z);
    city.add(p);
  }

  // Colorful miniature Philippine jeepneys, buses, sedans moving gently along road!
  const jeep1 = createMiniJeepney(THREE, { bodyColor: 0xe8b923, stripeColor: 0x26549a, scale: 0.52 });
  const jeep2 = createMiniJeepney(THREE, { bodyColor: 0x2d8a5b, stripeColor: 0xe8b923, scale: 0.52 });
  const skyJeep = createMiniJeepney(THREE, { bodyColor: 0xd94b3a, stripeColor: 0xf2d25b, scale: 0.42 });
  const bus1 = createMiniBus(THREE, { bodyColor: 0xe6e7e2, accentColor: 0xc9423a, scale: 0.48 });
  const car1 = createMiniCar(THREE, { bodyColor: 0x3b82c4, scale: 0.5 });
  city.add(jeep1, jeep2, skyJeep, bus1, car1);

  // Soft glowing radial-gradient warm-gold dust bokeh Sprites (us2/frame_008, frame_011)
  const bokehSpriteMat = new THREE.SpriteMaterial({
    map: matLib.bokehMap,
    color: 0xffe29a,
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const motes = [];
  for (let i = 0; i < 48; i++) {
    const m = new THREE.Sprite(bokehSpriteMat);
    const sz = 0.045 + rng() * 0.068;
    m.scale.set(sz, sz, 1);
    const info = {
      mesh: m,
      x: (rng() - 0.5) * 3.4,
      y: 0.8 + rng() * 1.9,
      z: (rng() - 0.5) * 2.2,
      phase: rng() * Math.PI * 2,
    };
    m.position.set(info.x, info.y, info.z);
    g.add(m);
    motes.push(info);
  }

  // Cozy night studio: deep petrol shadows with warm desk-lamp pool (us2/frame_011, 013)
  const hemi = new THREE.HemisphereLight(0x4d738a, 0x3b2c1e, 0.58);
  const deskLamp = new THREE.DirectionalLight(0xffd091, 2.75);
  deskLamp.position.set(1.6, 3.6, 2.4);
  deskLamp.castShadow = true;
  deskLamp.shadow.mapSize.set(2048, 2048);
  deskLamp.shadow.normalBias = 0.035;
  const deskSpot = new THREE.PointLight(0xffc97a, 3.2, 4.2, 1.5);
  deskSpot.position.set(0.15, 1.58, 0.18);
  const frontFill = new THREE.DirectionalLight(0xd4e6f5, 0.62);
  frontFill.position.set(-0.6, 2.2, 4.2);
  const rim = new THREE.DirectionalLight(0x6d97c2, 0.95);
  rim.position.set(-2.8, 2.6, -1.6);
  const cityGlow = new THREE.PointLight(0xffcf7e, 2.35, 3.4);
  cityGlow.position.set(-0.75, 1.15, 0.35);
  g.add(hemi, deskLamp, deskSpot, frontFill, rim, cityGlow);

  return {
    group: g,
    lighting: { bg: 0x1b2a32, fog: null },
    update: (t = 0) => {
      bladeHub.rotation.z = t * 14.0;

      // Smooth looping traffic on mini road
      const loop = (offset, speed) => -0.68 + ((t * speed + offset) % 1.36);
      jeep1.position.set(-0.06, 0.025, loop(0.0, 0.22));
      jeep2.position.set(0.18, 0.025, -loop(0.45, 0.18));
      jeep2.rotation.y = Math.PI;
      bus1.position.set(0.06, 0.025, loop(0.85, 0.16));
      const sp = skywayCurve.getPoint(((t * 0.24) % 1));
      const spN = skywayCurve.getPoint(Math.min(1, ((t * 0.24) % 1) + 0.02));
      car1.position.set(sp.x, sp.y + 0.012, sp.z);
      car1.lookAt(city.position.x + spN.x, city.position.y + spN.y + 0.012, city.position.z + spN.z);

      const jp = skywayCurve.getPoint(((t * 0.16 + 0.52) % 1));
      const jpN = skywayCurve.getPoint(Math.min(1, ((t * 0.16 + 0.52) % 1) + 0.02));
      skyJeep.position.set(jp.x, jp.y + 0.012, jp.z);
      skyJeep.lookAt(city.position.x + jpN.x, city.position.y + jpN.y + 0.012, city.position.z + jpN.z);

      for (const mo of motes) {
        mo.mesh.position.y = mo.y + Math.sin(t * 0.9 + mo.phase) * 0.08;
        mo.mesh.position.x = mo.x + Math.cos(t * 0.6 + mo.phase) * 0.04;
      }
    },
    meta: { deskY },
  };
}

export function createUrbanClayEnvironment(THREE, { preset = 'barangay-court-street', seed = 1042 } = {}) {
  const moodMap = {
    'barangay-court-street': 'afternoon-sun',
    'diorama-cutaway': 'diorama-night',
    'filipino-home-interior': 'home-warm',
    'creator-desk-night': 'studio-night',
  };
  const mood = moodMap[preset] || 'afternoon-sun';
  const matLib = createUrbanClayMaterialLibrary(THREE, { mood, seed });

  let built;
  if (preset === 'diorama-cutaway') built = buildDioramaCutaway(THREE, matLib);
  else if (preset === 'filipino-home-interior') built = buildFilipinoHomeInterior(THREE, matLib);
  else if (preset === 'creator-desk-night') built = buildCreatorDeskNight(THREE, matLib);
  else built = buildBarangayCourtStreet(THREE, matLib);

  return {
    preset,
    group: built.group,
    lighting: built.lighting,
    matLib,
    update: built.update,
    applyToScene: (scene) => {
      scene.background = new THREE.Color(built.lighting.bg);
      scene.environment = matLib.envMap;
      scene.fog = built.lighting.fog
        ? new THREE.Fog(built.lighting.fog.color, built.lighting.fog.near, built.lighting.fog.far)
        : null;
    },
    meta: built.meta,
  };
}
