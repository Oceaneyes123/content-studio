/**
 * Urban Clay Diorama — Stylized Vinyl/Clay FK Character Builder.
 * Strictly NO BackSide black ink outlines. Soft-matte PBR clay aesthetic
 * modeled after us1.mp4 and us2.mp4.
 */

import { applyExpression } from './expressions.js';
import { createUrbanClayMaterialLibrary } from './materials.js';

function surfaceZ(x, y, rx, ry, rz) {
  const nx = x / rx;
  const ny = y / ry;
  const k = Math.max(0.05, 1 - nx * nx - ny * ny);
  return rz * Math.sqrt(k);
}

/**
 * Builds a sculpted rounded clay palm + 4 distinct rounded fingers + opposable thumb.
 */
function buildClayHand(THREE, skinMat, side = 1, scale = 1) {
  const g = new THREE.Group();
  // Palm
  const palmGeo = new THREE.SphereGeometry(0.044 * scale, 16, 12);
  palmGeo.scale(1.02, 1.12, 0.56);
  const palm = new THREE.Mesh(palmGeo, skinMat);
  palm.position.set(0, -0.036 * scale, 0);
  palm.castShadow = true;
  palm.receiveShadow = true;
  g.add(palm);

  const fingers = [];
  const fSpecs = [
    { x: -0.027, len: 0.042, r: 0.0115 },
    { x: -0.009, len: 0.049, r: 0.012 },
    { x: 0.01, len: 0.046, r: 0.0115 },
    { x: 0.027, len: 0.036, r: 0.0102 },
  ];
  for (const fs of fSpecs) {
    const fPivot = new THREE.Group();
    fPivot.position.set(fs.x * side * scale, -0.068 * scale, 0.002 * scale);
    const fGeo = new THREE.CapsuleGeometry(fs.r * scale, fs.len * scale, 6, 10);
    const fMesh = new THREE.Mesh(fGeo, skinMat);
    fMesh.position.y = -(fs.len * 0.5) * scale;
    fMesh.castShadow = true;
    fPivot.add(fMesh);
    g.add(fPivot);
    fingers.push(fPivot);
  }

  // Opposable thumb on inner side (+X for right hand when facing +Z? Wait: right hand is at -X of body in standard facing +Z)
  const thumbPivot = new THREE.Group();
  thumbPivot.position.set(-0.034 * side * scale, -0.03 * scale, 0.012 * scale);
  thumbPivot.rotation.set(0.28, 0, -0.58 * side);
  const thumbGeo = new THREE.CapsuleGeometry(0.013 * scale, 0.032 * scale, 6, 10);
  const thumb = new THREE.Mesh(thumbGeo, skinMat);
  thumb.position.y = -0.016 * scale;
  thumb.castShadow = true;
  thumbPivot.add(thumb);
  g.add(thumbPivot);

  return { group: g, fingers, thumb: thumbPivot };
}

function buildFootwear(THREE, { footwear, shoeColor, skinMat, matLib, side, scale }) {
  const g = new THREE.Group();
  if (footwear === 'tsinelas') {
    // Cushioned rubber sole flush at y = 0
    const soleMat = matLib.makeClay(shoeColor ?? 0x2d77b8, 0.78);
    const strapMat = matLib.makeClay(0xf3f5f2, 0.68);
    const soleGeo = new THREE.CapsuleGeometry(0.048 * scale, 0.115 * scale, 8, 12);
    soleGeo.rotateX(Math.PI / 2);
    soleGeo.scale(1.06, 0.34, 1.0);
    const sole = new THREE.Mesh(soleGeo, soleMat);
    sole.position.set(0, 0.017 * scale, 0.042 * scale);
    sole.castShadow = true;
    sole.receiveShadow = true;
    g.add(sole);

    // Fuller sculpted bare foot on top with rounded toe mound
    const footGeo = new THREE.CapsuleGeometry(0.04 * scale, 0.092 * scale, 8, 14);
    footGeo.rotateX(Math.PI / 2);
    footGeo.scale(1.04, 0.8, 1.0);
    const foot = new THREE.Mesh(footGeo, skinMat);
    foot.position.set(0, 0.052 * scale, 0.036 * scale);
    foot.castShadow = true;
    g.add(foot);

    // Cushioned V-strap across forefoot
    for (const dir of [-1, 1]) {
      const strap = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.01 * scale, 0.078 * scale, 6, 8),
        strapMat
      );
      strap.position.set(dir * 0.022 * scale, 0.068 * scale, 0.056 * scale);
      strap.rotation.set(0.92, 0, dir * 0.38);
      g.add(strap);
    }
  } else if (footwear === 'sneakers') {
    const upperMat = matLib.makeClay(shoeColor ?? 0xeeefe9, 0.68);
    const soleMat = matLib.makeClay(0xdedcd3, 0.88);
    const soleGeo = new THREE.CapsuleGeometry(0.052 * scale, 0.125 * scale, 8, 14);
    soleGeo.rotateX(Math.PI / 2);
    soleGeo.scale(1.04, 0.38, 1.0);
    const sole = new THREE.Mesh(soleGeo, soleMat);
    sole.position.set(0, 0.019 * scale, 0.046 * scale);
    sole.castShadow = true;
    sole.receiveShadow = true;
    g.add(sole);

    const upperGeo = new THREE.CapsuleGeometry(0.049 * scale, 0.11 * scale, 8, 14);
    upperGeo.rotateX(Math.PI / 2);
    upperGeo.scale(1.04, 0.94, 1.0);
    const upper = new THREE.Mesh(upperGeo, upperMat);
    upper.position.set(0, 0.06 * scale, 0.044 * scale);
    upper.castShadow = true;
    g.add(upper);

    const toeGeo = new THREE.SphereGeometry(0.048 * scale, 14, 10);
    toeGeo.scale(1.04, 0.72, 1.0);
    const toe = new THREE.Mesh(toeGeo, soleMat);
    toe.position.set(0, 0.046 * scale, 0.104 * scale);
    g.add(toe);
  } else {
    // Fuller rounded matte slipons
    const upperMat = matLib.makeClay(shoeColor ?? 0x262321, 0.56);
    const soleGeo = new THREE.CapsuleGeometry(0.05 * scale, 0.12 * scale, 8, 14);
    soleGeo.rotateX(Math.PI / 2);
    soleGeo.scale(1.04, 0.34, 1.0);
    const sole = new THREE.Mesh(soleGeo, matLib.makeClay(0x1b1817, 0.85));
    sole.position.set(0, 0.017 * scale, 0.044 * scale);
    sole.castShadow = true;
    g.add(sole);

    const upperGeo = new THREE.CapsuleGeometry(0.048 * scale, 0.11 * scale, 8, 14);
    upperGeo.rotateX(Math.PI / 2);
    upperGeo.scale(1.04, 0.9, 1.0);
    const upper = new THREE.Mesh(upperGeo, upperMat);
    upper.position.set(0, 0.056 * scale, 0.042 * scale);
    upper.castShadow = true;
    g.add(upper);
  }
  return g;
}

function buildHair(THREE, { hairStyle, hairColor, hrx, hry, hrz, matLib }) {
  const g = new THREE.Group();
  if (!hairStyle || hairStyle === 'none') return g;
  const hairMat = matLib.hairMat(hairColor ?? 0x241913);

  // Single continuous smooth matte clay dome (sealed against backGeo, raised above brows)
  const capGeo = new THREE.SphereGeometry(hrx * 1.06, 36, 26, 0, Math.PI * 2, 0, Math.PI * 0.48);
  capGeo.scale(1.01, (hry / hrx) * 1.02, (hrz / hrx) * 1.04);
  const cap = new THREE.Mesh(capGeo, hairMat);
  cap.position.set(0, hry * 0.16, -hrz * 0.06);
  cap.rotation.x = -0.24;
  cap.castShadow = true;
  cap.receiveShadow = true;
  g.add(cap);

  // Smooth tucked back-of-head volume overlapping cleanly inside dome (no hairline gap)
  const backGeo = new THREE.SphereGeometry(hrx * 1.055, 28, 20, 0, Math.PI, Math.PI * 0.06, Math.PI * 0.52);
  backGeo.scale(1.0, (hry / hrx) * 0.99, (hrz / hrx) * 1.03);
  const back = new THREE.Mesh(backGeo, hairMat);
  back.position.set(0, hry * 0.11, -hrz * 0.04);
  back.rotation.y = Math.PI;
  back.castShadow = true;
  g.add(back);

  // Neat tapered sideburns flanking top of ears
  for (const dir of [-1, 1]) {
    const burn = new THREE.Mesh(new THREE.CapsuleGeometry(hrx * 0.1, hry * 0.18, 6, 10), hairMat);
    burn.scale.set(0.55, 1.0, 1.15);
    burn.position.set(dir * hrx * 0.94, hry * 0.22, 0.0);
    burn.rotation.x = -0.14;
    g.add(burn);
  }

  if (hairStyle === 'bangs-tuft') {
    // Playful tiny crown tuft on kid hair
    const tuftGeo = new THREE.ConeGeometry(hrx * 0.11, hry * 0.2, 12);
    const tuft = new THREE.Mesh(tuftGeo, hairMat);
    tuft.position.set(hrx * 0.05, hry * 1.15, -hrz * 0.06);
    tuft.rotation.set(-0.22, 0, -0.4);
    tuft.castShadow = true;
    g.add(tuft);
  } else if (hairStyle === 'top-bun') {
    const tieMat = matLib.makeClay(0xf2c94c, 0.55);
    const bun = new THREE.Mesh(new THREE.SphereGeometry(hrx * 0.42, 22, 18), hairMat);
    bun.position.set(0, hry * 1.18, -hrz * 0.26);
    bun.castShadow = true;
    g.add(bun);

    const tie = new THREE.Mesh(new THREE.TorusGeometry(hrx * 0.31, hrx * 0.072, 10, 22), tieMat);
    tie.rotation.x = Math.PI / 2 + 0.2;
    tie.position.set(0, hry * 0.95, -hrz * 0.22);
    g.add(tie);
  } else if (hairStyle === 'parted') {
    // Subtle sculpted side-part accent softly blended near top-left
    const partAccent = new THREE.Mesh(new THREE.SphereGeometry(hrx * 0.34, 18, 12), hairMat);
    partAccent.scale.set(1.25, 0.32, 0.95);
    partAccent.position.set(hrx * 0.26, hry * 0.92, hrz * 0.18);
    partAccent.rotation.set(0.28, 0.15, -0.22);
    g.add(partAccent);
  }

  return g;
}

function buildHardhat(THREE, { hat, hrx, hry, hrz, matLib }) {
  const g = new THREE.Group();
  if (hat !== 'hardhat-white' && hat !== 'hardhat-yellow') return g;
  const color = hat === 'hardhat-white' ? 0xf1f2ee : 0xf2bf2e;
  const hatMat = matLib.makeClay(color, 0.36, 0.05);

  const domeGeo = new THREE.SphereGeometry(hrx * 1.18, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.54);
  domeGeo.scale(1.0, 0.9, (hrz / hrx) * 1.08);
  const dome = new THREE.Mesh(domeGeo, hatMat);
  dome.position.set(0, hry * 0.56, -hrz * 0.03);
  dome.castShadow = true;
  dome.receiveShadow = true;
  g.add(dome);

  // Central strengthening ridge
  const ridgeGeo = new THREE.CapsuleGeometry(hrx * 0.13, hrz * 1.12, 6, 12);
  ridgeGeo.rotateX(Math.PI / 2);
  ridgeGeo.scale(0.8, 0.52, 1.0);
  const ridge = new THREE.Mesh(ridgeGeo, hatMat);
  ridge.position.set(0, hry * 1.2, -hrz * 0.02);
  ridge.castShadow = true;
  g.add(ridge);

  // Brim raised cleanly above eyebrows
  const brimGeo = new THREE.CylinderGeometry(hrx * 1.24, hrx * 1.28, 0.024, 30);
  brimGeo.scale(1.0, 1.0, (hrz / hrx) * 1.15);
  const brim = new THREE.Mesh(brimGeo, hatMat);
  brim.position.set(0, hry * 0.56, hrz * 0.05);
  brim.rotation.x = 0.05;
  brim.castShadow = true;
  g.add(brim);

  // Front visor extension
  const visorGeo = new THREE.SphereGeometry(hrx * 0.85, 18, 10);
  visorGeo.scale(1.05, 0.09, 0.72);
  const visor = new THREE.Mesh(visorGeo, hatMat);
  visor.position.set(0, hry * 0.55, hrz * 0.95);
  visor.rotation.x = 0.16;
  visor.castShadow = true;
  g.add(visor);

  return g;
}

export function buildBasketballProp(THREE, matLib, radius = 0.125) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 24, 18), matLib.basketballMat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function buildClipboardProp(THREE, matLib, scale = 1) {
  const g = new THREE.Group();
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(0.19 * scale, 0.25 * scale, 0.014 * scale),
    matLib.makeClay(0x7e5a38, 0.76)
  );
  board.castShadow = true;
  g.add(board);

  const paper = new THREE.Mesh(
    new THREE.BoxGeometry(0.16 * scale, 0.21 * scale, 0.008 * scale),
    matLib.makeClay(0xf6f5f0, 0.9)
  );
  paper.position.set(0, -0.005 * scale, 0.009 * scale);
  g.add(paper);

  // Subtle ink rows
  const inkMat = matLib.makeClay(0x4b5563, 0.9);
  for (let i = 0; i < 5; i++) {
    const line = new THREE.Mesh(new THREE.BoxGeometry(0.11 * scale, 0.008 * scale, 0.003 * scale), inkMat);
    line.position.set(-0.005 * scale, (0.065 - i * 0.03) * scale, 0.015 * scale);
    g.add(line);
  }

  const clip = new THREE.Mesh(
    new THREE.BoxGeometry(0.075 * scale, 0.03 * scale, 0.02 * scale),
    matLib.silverMetal
  );
  clip.position.set(0, 0.112 * scale, 0.013 * scale);
  g.add(clip);
  return g;
}

function buildRakeProp(THREE, matLib, scale = 1) {
  const g = new THREE.Group();
  const handleMat = matLib.makeClay(0xb07c49, 0.78);
  const headMat = matLib.makeClay(0x3e7e4d, 0.52);

  // Handle spans from y = -0.62 to +0.58 relative to grip point
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.014 * scale, 0.014 * scale, 1.32 * scale, 10), handleMat);
  handle.position.y = -0.08 * scale;
  handle.castShadow = true;
  g.add(handle);

  const head = new THREE.Group();
  head.position.y = -0.74 * scale;
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.32 * scale, 0.026 * scale, 0.028 * scale), headMat);
  bar.castShadow = true;
  head.add(bar);

  for (let i = -4; i <= 4; i++) {
    const tine = new THREE.Mesh(
      new THREE.BoxGeometry(0.011 * scale, 0.12 * scale, 0.012 * scale),
      headMat
    );
    tine.position.set(i * 0.035 * scale, -0.06 * scale, 0.028 * scale);
    tine.rotation.x = 0.55;
    tine.castShadow = true;
    head.add(tine);
  }
  g.add(head);
  return g;
}

function buildSpoonProp(THREE, matLib, scale = 1) {
  const g = new THREE.Group();
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.005 * scale, 0.004 * scale, 0.13 * scale, 8), matLib.silverMetal);
  stem.position.y = 0.05 * scale;
  g.add(stem);
  const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.018 * scale, 10, 8), matLib.silverMetal);
  bowl.scale.set(0.85, 0.35, 1.35);
  bowl.position.set(0, 0.12 * scale, 0.004 * scale);
  g.add(bowl);
  return g;
}

export function createUrbanClayCharacter(THREE, opts = {}) {
  const {
    age = 'adult',
    gender = 'male',
    skinTone = 0xd89a68,
    hairStyle = gender === 'female' ? 'top-bun' : age === 'child' ? 'bangs-tuft' : 'short-crop',
    hairColor = 0x2b1e17,
    shirtColor = age === 'child' ? 0xf2d25b : gender === 'female' ? 0xe88284 : 0x7bb8dc,
    shirtTrimColor = null,
    shirtStyle = gender === 'male' && age === 'adult' ? 'tee' : 'tee',
    pantsColor = age === 'child' ? 0x2f9e8f : 0x24344d,
    pantsStyle = age === 'child' ? 'shorts' : 'pants',
    footwear = age === 'child' ? 'tsinelas' : 'slipons',
    shoeColor = null,
    hat = 'none',
    armCast = false,
    watch = false,
    earrings = gender === 'female',
    showLashes = gender === 'female',
    prop = 'none',
    withContactShadow = true,
    materials = null,
  } = opts;

  const matLib = materials || createUrbanClayMaterialLibrary(THREE);
  const skinMat = matLib.makeSkin(skinTone);
  const shirtMat = matLib.makeFabric(shirtColor);
  const trimMat = shirtTrimColor != null ? matLib.makeFabric(shirtTrimColor) : shirtMat;
  const pantsMat = matLib.makeFabric(pantsColor);

  const isChild = age === 'child';
  const s = isChild ? 0.72 : 1.0;

  // Dimensions tuned to exact adult (~1.72, 1:3.5) and child (~1.27, 1:3.0) vinyl/clay proportions
  const footH = 0.068 * s;
  const shinLen = (isChild ? 0.21 : 0.335);
  const thighLen = (isChild ? 0.23 : 0.345);
  const hipHeight = footH + shinLen + thighLen; // adult ~0.748, child ~0.489

  const torsoLen = isChild ? 0.32 : 0.43;
  const neckLen = isChild ? 0.05 : 0.068;
  const hrx = isChild ? 0.186 : 0.212;
  const hry = isChild ? 0.212 : 0.244;
  const hrz = isChild ? 0.19 : 0.218;

  const root = new THREE.Group();
  root.name = `clay-char-${age}-${gender}`;

  let shadowDisc = null;
  if (withContactShadow) {
    shadowDisc = new THREE.Mesh(
      new THREE.PlaneGeometry(0.66 * s, 0.48 * s),
      matLib.contactShadowMat
    );
    shadowDisc.rotation.x = -Math.PI / 2;
    shadowDisc.position.y = 0.004;
    root.add(shadowDisc);
  }

  // FK Hierarchy
  const hips = new THREE.Group();
  hips.position.y = hipHeight;
  root.add(hips);

  // Pelvis / shorts waist block
  const pelvisGeo = new THREE.CylinderGeometry(0.145 * s, 0.16 * s, 0.15 * s, 20);
  pelvisGeo.scale(1.06, 1.0, 0.76);
  const pelvis = new THREE.Mesh(pelvisGeo, pantsMat);
  pelvis.position.y = -0.02 * s;
  pelvis.castShadow = true;
  pelvis.receiveShadow = true;
  hips.add(pelvis);

  const spine = new THREE.Group();
  spine.position.y = 0.02 * s;
  hips.add(spine);

  const chest = new THREE.Group();
  chest.position.y = torsoLen * 0.5;
  spine.add(chest);

  // Flared matte cotton shirt body (LatheGeometry creates that soft draped A-line hem in us1!)
  const lathePts = [
    new THREE.Vector2(0.001, -0.06 * s),
    new THREE.Vector2(0.195 * s, -0.06 * s),
    new THREE.Vector2(0.184 * s, 0.02 * s),
    new THREE.Vector2(0.155 * s, torsoLen * 0.45),
    new THREE.Vector2(0.162 * s, torsoLen * 0.85),
    new THREE.Vector2(0.132 * s, torsoLen * 1.0),
    new THREE.Vector2(0.072 * s, torsoLen * 1.04),
    new THREE.Vector2(0.001, torsoLen * 1.04),
  ];
  const shirtGeo = new THREE.LatheGeometry(lathePts, 24);
  shirtGeo.scale(1.08, 1.0, 0.78);
  const shirt = new THREE.Mesh(shirtGeo, shirtMat);
  shirt.castShadow = true;
  shirt.receiveShadow = true;
  spine.add(shirt);

  // Collar rim (or polo folded collar + placket)
  const collarTorus = new THREE.Mesh(
    new THREE.TorusGeometry(0.088 * s, 0.017 * s, 10, 24),
    trimMat
  );
  collarTorus.rotation.x = Math.PI / 2;
  collarTorus.position.set(0, torsoLen * 1.03, 0.006 * s);
  collarTorus.scale.set(1.04, 0.9, 1.0);
  spine.add(collarTorus);

  if (shirtStyle === 'polo') {
    const innerTee = new THREE.Mesh(
      new THREE.CylinderGeometry(0.076 * s, 0.082 * s, 0.04 * s, 16),
      matLib.makeFabric(0xf1f3f0)
    );
    innerTee.position.set(0, torsoLen * 1.02, 0.012 * s);
    spine.add(innerTee);

    const placket = new THREE.Mesh(
      new THREE.BoxGeometry(0.042 * s, 0.14 * s, 0.02 * s),
      shirtMat
    );
    placket.position.set(0, torsoLen * 0.84, 0.128 * s);
    spine.add(placket);

    for (let i = 0; i < 2; i++) {
      const btn = new THREE.Mesh(
        new THREE.SphereGeometry(0.008 * s, 8, 8),
        matLib.makeClay(0xf3f4f2, 0.45)
      );
      btn.position.set(0, (torsoLen * 0.88 - i * 0.045 * s), 0.14 * s);
      spine.add(btn);
    }
  }

  // Clean curved/fitted navy sling strap staying cleanly outside chest shirt down under blue cast
  if (armCast) {
    const slingMat = matLib.makeFabric(0x253459);
    const slingCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.08 * s, torsoLen * 0.56, -0.145 * s),
      new THREE.Vector3(0.115 * s, torsoLen * 1.03, -0.02 * s),
      new THREE.Vector3(0.095 * s, torsoLen * 0.98, 0.115 * s),
      new THREE.Vector3(0.015 * s, torsoLen * 0.68, 0.165 * s),
      new THREE.Vector3(-0.075 * s, torsoLen * 0.36, 0.18 * s),
      new THREE.Vector3(-0.155 * s, torsoLen * 0.25, 0.1 * s),
      new THREE.Vector3(-0.06 * s, torsoLen * 0.28, -0.14 * s),
    ]);
    const slingGeo = new THREE.TubeGeometry(slingCurve, 32, 0.022 * s, 8, false);
    const sling = new THREE.Mesh(slingGeo, slingMat);
    sling.castShadow = true;
    spine.add(sling);

    // Compact silver rectangular buckle cleanly mounted along front chest strap
    const buckle = new THREE.Group();
    const bp = slingCurve.getPoint(0.45);
    buckle.position.set(bp.x, bp.y, bp.z + 0.016 * s);
    buckle.rotation.set(0.06, 0.06, -0.52);
    const frameOuter = new THREE.Mesh(
      new THREE.BoxGeometry(0.052 * s, 0.036 * s, 0.012 * s),
      matLib.silverMetal
    );
    const frameInner = new THREE.Mesh(
      new THREE.BoxGeometry(0.036 * s, 0.022 * s, 0.015 * s),
      slingMat
    );
    const pinBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.04 * s, 0.006 * s, 0.017 * s),
      matLib.silverMetal
    );
    buckle.add(frameOuter, frameInner, pinBar);
    spine.add(buckle);
  }

  // Neck
  const neck = new THREE.Group();
  neck.position.y = torsoLen * 1.04;
  spine.add(neck);

  const neckMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.068 * s, 0.075 * s, neckLen * 1.65, 18),
    skinMat
  );
  neckMesh.position.y = neckLen * 0.55;
  neckMesh.castShadow = true;
  neck.add(neckMesh);

  // Head
  const headGroup = new THREE.Group();
  headGroup.position.y = neckLen + hry * 0.88;
  neck.add(headGroup);

  const headGeo = new THREE.SphereGeometry(1, 32, 24);
  headGeo.scale(hrx, hry, hrz);
  const headMesh = new THREE.Mesh(headGeo, skinMat);
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  headGroup.add(headMesh);

  // Soft rounded side ears (+ optional tiny gold stud earrings)
  for (const dir of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.046 * s, 14, 12), skinMat);
    ear.scale.set(0.55, 1.08, 0.72);
    ear.position.set(dir * (hrx * 0.99), -hry * 0.05, -hrz * 0.04);
    ear.castShadow = true;
    headGroup.add(ear);
    if (earrings) {
      const stud = new THREE.Mesh(
        new THREE.SphereGeometry(0.01 * s, 8, 8),
        matLib.makeClay(0xf2c94c, 0.25, 0.85)
      );
      stud.position.set(dir * (hrx * 1.06), -hry * 0.14, 0.01 * s);
      headGroup.add(stud);
    }
  }

  // Subtle soft sculpted clay button/wedge nose blended close to face (us2/frame_008)
  const noseY = -hry * 0.12;
  const noseGeo = new THREE.SphereGeometry(0.027 * s, 16, 12);
  noseGeo.scale(1.02, 1.18, 0.85);
  const nose = new THREE.Mesh(noseGeo, skinMat);
  nose.position.set(0, noseY, surfaceZ(0, noseY, hrx, hry, hrz) + 0.007 * s);
  nose.rotation.x = -0.22;
  nose.castShadow = true;
  nose.receiveShadow = true;
  headGroup.add(nose);

  // Tall vertical dark glossy oval eyes with crisp white upper-left specular catchlight
  function makeEye(dir) {
    const baseX = dir * hrx * 0.36;
    const baseY = hry * 0.09;
    const baseZ = surfaceZ(baseX, baseY, hrx, hry, hrz) - 0.002 * s;
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(baseX, baseY, baseZ);
    eyeGroup.rotation.y = dir * 0.24;

    const eRx = 0.025 * s;
    const eRy = 0.044 * s;
    const eyeGeo = new THREE.SphereGeometry(1, 18, 14);
    eyeGeo.scale(eRx, eRy, 0.018 * s);
    const eye = new THREE.Mesh(eyeGeo, matLib.eyeGloss);
    eyeGroup.add(eye);

    // Upper-left crisp white catchlight dot
    const catchGeo = new THREE.SphereGeometry(0.009 * s, 10, 8);
    catchGeo.scale(0.88, 1.08, 0.4);
    const catchlight = new THREE.Mesh(catchGeo, matLib.eyeCatchlight);
    catchlight.position.set(-eRx * 0.32, eRy * 0.34, 0.017 * s);
    eyeGroup.add(catchlight);

    // Optional outer eyelash flick for female characters
    if (showLashes) {
      const lash = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.004 * s, 0.022 * s, 4, 6),
        matLib.browMat
      );
      lash.position.set(dir * eRx * 1.15, eRy * 0.56, 0.01 * s);
      lash.rotation.z = dir * -0.95;
      eyeGroup.add(lash);
    }

    headGroup.add(eyeGroup);

    // Closed eyelid arc for blink
    const lidCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-eRx * 1.1, 0, 0),
      new THREE.Vector3(0, -eRy * 0.45, 0.004 * s),
      new THREE.Vector3(eRx * 1.1, 0, 0)
    );
    const lid = new THREE.Mesh(
      new THREE.TubeGeometry(lidCurve, 10, 0.006 * s, 6, false),
      matLib.browMat
    );
    lid.position.set(baseX, baseY - 0.005 * s, baseZ + 0.014 * s);
    lid.rotation.y = dir * 0.24;
    lid.visible = false;
    headGroup.add(lid);

    return { group: eyeGroup, catchlight, lid, baseX, baseY };
  }

  const leftEye = makeEye(-1);
  const rightEye = makeEye(1);

  // Thick flat-rounded curved dark eyebrows floating slightly proud of brow ridge
  const browBaseY = hry * 0.39;
  function makeBrow(dir) {
    const bx = dir * hrx * 0.36;
    const bz = surfaceZ(bx, browBaseY, hrx, hry, hrz) + 0.011 * s;
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-0.042 * s, -0.005 * s, 0),
      new THREE.Vector3(0, 0.012 * s, 0.008 * s),
      new THREE.Vector3(0.042 * s, -0.005 * s, 0)
    );
    const geo = new THREE.TubeGeometry(curve, 12, 0.0125 * s, 8, false);
    geo.scale(1.0, 0.9, 0.55);
    const mesh = new THREE.Mesh(geo, matLib.browMat);
    mesh.position.set(bx, browBaseY, bz);
    mesh.rotation.y = dir * 0.26;
    mesh.castShadow = true;
    headGroup.add(mesh);
    return mesh;
  }
  const leftBrow = makeBrow(-1);
  const rightBrow = makeBrow(1);

  // Mouth rig
  const mouthY = -hry * 0.42;
  const mouthZ = surfaceZ(0, mouthY, hrx, hry, hrz) + 0.003 * s;

  // Smile arc
  const smileCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-0.055 * s, 0.016 * s, -0.006 * s),
    new THREE.Vector3(0, -0.02 * s, 0.006 * s),
    new THREE.Vector3(0.055 * s, 0.016 * s, -0.006 * s)
  );
  const smileMesh = new THREE.Mesh(
    new THREE.TubeGeometry(smileCurve, 14, 0.0085 * s, 8, false),
    matLib.mouthDark
  );
  smileMesh.position.set(0, mouthY, mouthZ);
  headGroup.add(smileMesh);

  // D-shaped open laugh mouth with white upper tooth arc + warm pink tongue (us1 frame_009)
  const laughGroup = new THREE.Group();
  laughGroup.position.set(0, mouthY - 0.004 * s, mouthZ - 0.001 * s);
  const dShape = new THREE.Shape();
  const mw = 0.064 * s;
  const mh = 0.052 * s;
  dShape.moveTo(-mw, mh * 0.42);
  dShape.quadraticCurveTo(0, mh * 0.28, mw, mh * 0.42);
  dShape.bezierCurveTo(mw * 0.9, -mh * 1.1, -mw * 0.9, -mh * 1.1, -mw, mh * 0.42);
  const dGeo = new THREE.ExtrudeGeometry(dShape, { depth: 0.012 * s, bevelEnabled: false, curveSegments: 14 });
  const dMesh = new THREE.Mesh(dGeo, matLib.mouthDark);
  dMesh.position.z = -0.006 * s;
  laughGroup.add(dMesh);

  const toothGeo = new THREE.BoxGeometry(mw * 1.48, 0.016 * s, 0.009 * s);
  const teeth = new THREE.Mesh(toothGeo, matLib.teethMat);
  teeth.position.set(0, mh * 0.2, 0.003 * s);
  laughGroup.add(teeth);

  const tongueGeo = new THREE.SphereGeometry(0.032 * s, 12, 10);
  tongueGeo.scale(1.18, 0.56, 0.35);
  const tongue = new THREE.Mesh(tongueGeo, matLib.tongueMat);
  tongue.position.set(0, -mh * 0.38, 0.004 * s);
  laughGroup.add(tongue);
  laughGroup.visible = false;
  headGroup.add(laughGroup);

  // O-mouth for surprised / talk
  const oMouthGroup = new THREE.Group();
  oMouthGroup.position.set(0, mouthY - 0.004 * s, mouthZ + 0.001 * s);
  const oGeo = new THREE.SphereGeometry(0.032 * s, 14, 12);
  oGeo.scale(1.0, 0.95, 0.35);
  const oMesh = new THREE.Mesh(oGeo, matLib.mouthDark);
  oMouthGroup.add(oMesh);
  oMouthGroup.visible = false;
  headGroup.add(oMouthGroup);

  // Hair & Hardhat
  const hairGroup = buildHair(THREE, { hairStyle, hairColor, hrx, hry, hrz, matLib });
  headGroup.add(hairGroup);
  const hatGroup = buildHardhat(THREE, { hat, hrx, hry, hrz, matLib });
  headGroup.add(hatGroup);

  // Arms (strict FK: shoulder -> upper -> elbow -> forearm -> hand)
  const upperArmLen = isChild ? 0.165 : 0.235;
  const foreArmLen = isChild ? 0.16 : 0.225;
  const shoulderX = 0.2 * s;
  const shoulderY = torsoLen * 0.87;

  function makeArm(dir) {
    const shoulder = new THREE.Group();
    // Tucked slightly inward so torso flows cleanly into short angled sleeve (zero pauldron ball!)
    shoulder.position.set(dir * (shoulderX - 0.018 * s), shoulderY - 0.01 * s, 0);
    spine.add(shoulder);

    const sleeve = new THREE.Mesh(
      new THREE.CylinderGeometry(0.048 * s, 0.068 * s, 0.14 * s, 18),
      shirtMat
    );
    sleeve.position.set(dir * 0.01 * s, -0.056 * s, 0);
    sleeve.rotation.z = dir * 0.14;
    sleeve.castShadow = true;
    sleeve.receiveShadow = true;
    shoulder.add(sleeve);

    // Tucked flush sleeve top cap so ZERO skin ever peeks out above sleeve cylinder
    const topCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.049 * s, 14, 10),
      shirtMat
    );
    topCap.scale.set(0.98, 0.56, 0.98);
    topCap.position.set(dir * 0.002 * s, 0.01 * s, 0);
    topCap.castShadow = true;
    shoulder.add(topCap);

    // Sleeve hem trim cuff
    if (shirtTrimColor != null) {
      const cuff = new THREE.Mesh(
        new THREE.TorusGeometry(0.066 * s, 0.011 * s, 8, 18),
        trimMat
      );
      cuff.rotation.x = Math.PI / 2;
      cuff.rotation.y = dir * -0.14;
      cuff.position.set(dir * 0.018 * s, -0.122 * s, 0);
      shoulder.add(cuff);
    }

    const armR = 0.043 * s;
    const upperArm = new THREE.Mesh(
      new THREE.CapsuleGeometry(armR, upperArmLen - armR * 0.5, 10, 16),
      skinMat
    );
    upperArm.position.y = -upperArmLen * 0.5;
    upperArm.castShadow = true;
    upperArm.receiveShadow = false;
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.y = -upperArmLen;
    shoulder.add(elbow);

    // Seamless tucked elbow sphere (no cast/receive acne rings)
    const elbowCap = new THREE.Mesh(new THREE.SphereGeometry(armR * 0.99, 14, 12), skinMat);
    elbowCap.castShadow = false;
    elbowCap.receiveShadow = false;
    elbow.add(elbowCap);

    const foreArm = new THREE.Mesh(
      new THREE.CapsuleGeometry(armR * 0.96, foreArmLen - armR * 0.5, 10, 16),
      skinMat
    );
    foreArm.position.y = -foreArmLen * 0.5;
    foreArm.castShadow = true;
    foreArm.receiveShadow = false;
    elbow.add(foreArm);

    // Blue forearm cast + white gauze cuff on character's RIGHT arm (dir === -1) when armCast=true
    if (armCast && dir === -1) {
      const gauzeMat = matLib.makeFabric(0xf0ece2);
      const castMat = matLib.makeClay(0x3b82c4, 0.54);
      const gauze = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.052 * s, 0.06 * s, 8, 16),
        gauzeMat
      );
      gauze.position.y = -0.008 * s;
      gauze.castShadow = true;
      elbow.add(gauze);

      const castShell = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.059 * s, foreArmLen * 0.72, 10, 18),
        castMat
      );
      castShell.position.y = -foreArmLen * 0.46;
      castShell.castShadow = true;
      castShell.receiveShadow = true;
      elbow.add(castShell);
    }

    // Wrist watch on left arm (dir === 1) if enabled (dad in us1 frame_015)
    if (watch && dir === 1) {
      const band = new THREE.Mesh(
        new THREE.TorusGeometry(0.04 * s, 0.008 * s, 8, 16),
        matLib.makeClay(0x2a2420, 0.55)
      );
      band.rotation.x = Math.PI / 2;
      band.position.y = -foreArmLen * 0.86;
      elbow.add(band);
      const dial = new THREE.Mesh(
        new THREE.CylinderGeometry(0.018 * s, 0.018 * s, 0.01 * s, 12),
        matLib.teethMat
      );
      dial.rotation.x = Math.PI / 2;
      dial.position.set(0, -foreArmLen * 0.86, 0.044 * s);
      elbow.add(dial);
    }

    const handRig = buildClayHand(THREE, skinMat, dir === 1 ? 1 : -1, s);
    handRig.group.position.y = -foreArmLen;
    elbow.add(handRig.group);

    return { shoulder, elbow, hand: handRig.group, handRig };
  }

  const leftArm = makeArm(-1); // Character's right side when facing +Z
  const rightArm = makeArm(1);

  // Legs (strict FK: hip -> thigh -> knee -> shin -> foot)
  const legSpreadX = 0.092 * s;
  function makeLeg(dir) {
    const hip = new THREE.Group();
    hip.position.set(dir * legSpreadX, -0.02 * s, 0);
    hips.add(hip);

    if (pantsStyle === 'shorts') {
      // Soft relaxed flared matte cotton shorts hem (us1/frame_009)
      const shortLeg = new THREE.Mesh(
        new THREE.CylinderGeometry(0.072 * s, 0.098 * s, thighLen * 0.78, 18),
        pantsMat
      );
      shortLeg.position.y = -thighLen * 0.34;
      shortLeg.castShadow = true;
      shortLeg.receiveShadow = true;
      hip.add(shortLeg);

      const legR = 0.048 * s;
      const thigh = new THREE.Mesh(
        new THREE.CapsuleGeometry(legR, thighLen - legR * 0.4, 10, 14),
        skinMat
      );
      thigh.position.y = -thighLen * 0.5;
      thigh.castShadow = true;
      thigh.receiveShadow = false;
      hip.add(thigh);
    } else {
      const legR = 0.057 * s;
      const thigh = new THREE.Mesh(
        new THREE.CapsuleGeometry(legR, thighLen - legR * 0.4, 10, 16),
        pantsMat
      );
      thigh.position.y = -thighLen * 0.5;
      thigh.castShadow = true;
      thigh.receiveShadow = false;
      hip.add(thigh);
    }

    const knee = new THREE.Group();
    knee.position.y = -thighLen;
    hip.add(knee);

    const shinMat = pantsStyle === 'shorts' ? skinMat : pantsMat;
    const shinR = pantsStyle === 'shorts' ? 0.046 * s : 0.055 * s;
    // Seamless vinyl knee cap (no shadow-acne rings)
    const kneeCap = new THREE.Mesh(new THREE.SphereGeometry(shinR * 0.99, 14, 12), shinMat);
    kneeCap.castShadow = false;
    kneeCap.receiveShadow = false;
    knee.add(kneeCap);
    const shin = new THREE.Mesh(
      new THREE.CapsuleGeometry(shinR, shinLen - shinR * 0.4, 10, 16),
      shinMat
    );
    shin.position.y = -shinLen * 0.5;
    shin.castShadow = true;
    shin.receiveShadow = false;
    knee.add(shin);

    const foot = new THREE.Group();
    foot.position.y = -shinLen - footH; // exactly y = 0 when upright at hipHeight
    knee.add(foot);

    const shoeMesh = buildFootwear(THREE, { footwear, shoeColor, skinMat, matLib, side: dir, scale: s });
    foot.add(shoeMesh);

    return { hip, knee, foot };
  }

  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

  // Attach optional handheld props
  const propRefs = {};
  if (prop === 'basketball') {
    const ball = buildBasketballProp(THREE, matLib, 0.125);
    propRefs.basketball = ball;
    ball.position.set(0.03 * s, -0.09 * s, 0.1 * s);
    rightArm.hand.add(ball);
  } else if (prop === 'clipboard') {
    const board = buildClipboardProp(THREE, matLib, s);
    board.position.set(-0.02 * s, -0.04 * s, 0.06 * s);
    board.rotation.set(0.75, 0.0, -0.1);
    leftArm.hand.add(board);
    propRefs.clipboard = board;
  } else if (prop === 'rake') {
    const rake = buildRakeProp(THREE, matLib, s);
    // Attach tilted cleanly away from head/chin so both hands visibly grip shaft across body
    rake.position.set(0.02 * s, -0.04 * s, 0.08 * s);
    rake.rotation.set(0.88, -0.22, -0.45);
    rightArm.hand.add(rake);
    propRefs.rake = rake;
  } else if (prop === 'spoon') {
    const spoon = buildSpoonProp(THREE, matLib, s);
    spoon.position.set(0.0, -0.05 * s, 0.04 * s);
    spoon.rotation.set(Math.PI * 0.48, 0, 0.25);
    rightArm.hand.add(spoon);
    propRefs.spoon = spoon;
  }

  const face = {
    headGroup,
    leftEye,
    rightEye,
    leftBlinkLid: leftEye.lid,
    rightBlinkLid: rightEye.lid,
    leftBrow,
    rightBrow,
    browBaseY,
    leftBrowBaseRot: 0.05,
    rightBrowBaseRot: -0.05,
    smileMesh,
    laughGroup,
    oMouthGroup,
  };

  function setPose(pose = {}) {
    if (pose.hipY !== undefined) hips.position.y = pose.hipY;
    if (pose.hipsRot) hips.rotation.set(...pose.hipsRot);
    if (pose.spineRot) spine.rotation.set(...pose.spineRot);
    if (pose.neckRot) neck.rotation.set(...pose.neckRot);
    if (pose.headRot) headGroup.rotation.set(...pose.headRot);
    if (pose.leftShoulder) leftArm.shoulder.rotation.set(...pose.leftShoulder);
    if (pose.leftElbow) leftArm.elbow.rotation.set(...pose.leftElbow);
    if (pose.rightShoulder) rightArm.shoulder.rotation.set(...pose.rightShoulder);
    if (pose.rightElbow) rightArm.elbow.rotation.set(...pose.rightElbow);
    if (pose.leftHip) leftLeg.hip.rotation.set(...pose.leftHip);
    if (pose.leftKnee) leftLeg.knee.rotation.set(...pose.leftKnee);
    if (pose.rightHip) rightLeg.hip.rotation.set(...pose.rightHip);
    if (pose.rightKnee) rightLeg.knee.rotation.set(...pose.rightKnee);
  }

  // Default relaxed neutral pose (cast arm tucked across belly if armCast=true)
  if (armCast) {
    setPose({
      leftShoulder: [-0.28, 0, -0.34],
      leftElbow: [-1.18, 0.36, 0.85],
      rightShoulder: [-0.25, 0, 0.14],
      rightElbow: [-0.55, 0, 0],
    });
  } else {
    setPose({
      leftShoulder: [0.04, 0, -0.14],
      leftElbow: [-0.14, 0, 0],
      rightShoulder: [0.04, 0, 0.14],
      rightElbow: [-0.14, 0, 0],
    });
  }

  return {
    root,
    joints: { hips, spine, chest, neck, headGroup, leftArm, rightArm, leftLeg, rightLeg },
    face,
    props: propRefs,
    shadowDisc,
    height: isChild ? 1.28 : 1.74,
    hipHeight,
    groundY: 0,
    applyExpression: (expr, t = 0, exprOpts = {}) => applyExpression(face, expr, t, exprOpts),
    setPose,
    dispose: () => {
      root.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
      });
    },
  };
}
