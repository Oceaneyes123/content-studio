/**
 * Urban Clay Diorama — Stylized Vinyl/Clay FK Character Builder.
 * Strictly NO BackSide black ink outlines. Soft-matte PBR clay aesthetic
 * modeled after us1.mp4 and us2.mp4.
 *
 * Left/Right naming convention (preserved for backwards compatibility with existing sandboxes):
 *   - joints.leftArm  / joints.leftLeg  -> dir = -1 (screen-left when character faces +Z)
 *   - joints.rightArm / joints.rightLeg -> dir = +1 (screen-right when character faces +Z)
 *   - joints.anatomical.leftArm  -> character's anatomical left arm  (dir = +1)
 *   - joints.anatomical.rightArm -> character's anatomical right arm (dir = -1)
 *   Use `getSide(side, { anatomical: true })` or `joints.anatomical` in new narrative episodes.
 */

import { applyExpression } from './expressions.js';
import { createUrbanClayMaterialLibrary } from './materials.js';

export const GRIP_PRESETS = {
  open: { fingers: [-0.04, -0.02, -0.02, -0.05], thumbX: 0.14, thumbZ: 0.56 },
  relaxed: { fingers: [-0.18, -0.22, -0.24, -0.26], thumbX: 0.28, thumbZ: 0.58 },
  pinch: { fingers: [-0.72, -0.54, -0.36, -0.28], thumbX: -0.52, thumbZ: 0.26 },
  holdCard: { fingers: [-0.34, -0.34, -0.32, -0.3], thumbX: 0.08, thumbZ: 0.42 },
  gripCylinder: { fingers: [-1.02, -1.06, -1.08, -1.02], thumbX: -0.48, thumbZ: 0.22 },
  point: { fingers: [-0.06, -1.18, -1.24, -1.26], thumbX: -0.42, thumbZ: 0.24 },
  fist: { fingers: [-1.32, -1.38, -1.4, -1.36], thumbX: -0.64, thumbZ: 0.16 },
};

const AGE_SPECS = {
  adult: { s: 1.0, shinLen: 0.335, thighLen: 0.345, torsoLen: 0.43, neckLen: 0.068, hrx: 0.212, hry: 0.244, hrz: 0.218, upperArmLen: 0.235, foreArmLen: 0.225, headBodyNote: '1:3.5' },
  child: { s: 0.72, shinLen: 0.21, thighLen: 0.23, torsoLen: 0.32, neckLen: 0.05, hrx: 0.186, hry: 0.212, hrz: 0.19, upperArmLen: 0.165, foreArmLen: 0.16, headBodyNote: '1:3.0' },
  toddler: { s: 0.58, shinLen: 0.145, thighLen: 0.155, torsoLen: 0.245, neckLen: 0.036, hrx: 0.172, hry: 0.19, hrz: 0.178, upperArmLen: 0.125, foreArmLen: 0.12, headBodyNote: '1:2.6' },
  baby: { s: 0.5, shinLen: 0.115, thighLen: 0.125, torsoLen: 0.215, neckLen: 0.026, hrx: 0.162, hry: 0.178, hrz: 0.168, upperArmLen: 0.105, foreArmLen: 0.1, headBodyNote: '1:2.4' },
  elder: { s: 0.96, shinLen: 0.32, thighLen: 0.325, torsoLen: 0.405, neckLen: 0.062, hrx: 0.208, hry: 0.238, hrz: 0.212, upperArmLen: 0.225, foreArmLen: 0.215, headBodyNote: '1:3.4', stoop: 0.085 },
};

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

  const thumbPivot = new THREE.Group();
  thumbPivot.position.set(-0.034 * side * scale, -0.03 * scale, 0.012 * scale);
  thumbPivot.rotation.set(0.28, 0, -0.58 * side);
  const thumbGeo = new THREE.CapsuleGeometry(0.013 * scale, 0.032 * scale, 6, 10);
  const thumb = new THREE.Mesh(thumbGeo, skinMat);
  thumb.position.y = -0.016 * scale;
  thumb.castShadow = true;
  thumbPivot.add(thumb);
  g.add(thumbPivot);

  return { group: g, fingers, thumb: thumbPivot, side };
}

function applyGripToHand(handRig, gripNameOrObj) {
  if (!handRig) return;
  const preset =
    typeof gripNameOrObj === 'string'
      ? GRIP_PRESETS[gripNameOrObj] || GRIP_PRESETS.relaxed
      : gripNameOrObj || GRIP_PRESETS.relaxed;
  const curls = preset.fingers || [0, 0, 0, 0];
  for (let i = 0; i < handRig.fingers.length; i++) {
    handRig.fingers[i].rotation.set(curls[i] ?? curls[0] ?? 0, 0, 0);
  }
  if (handRig.thumb) {
    const s = handRig.side === -1 ? -1 : 1;
    handRig.thumb.rotation.set(preset.thumbX ?? 0.28, 0, -(preset.thumbZ ?? 0.58) * s);
  }
}

function buildFootwear(THREE, { footwear, shoeColor, skinMat, matLib, scale }) {
  const g = new THREE.Group();
  if (footwear === 'tsinelas') {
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

    const footGeo = new THREE.CapsuleGeometry(0.04 * scale, 0.092 * scale, 8, 14);
    footGeo.rotateX(Math.PI / 2);
    footGeo.scale(1.04, 0.8, 1.0);
    const foot = new THREE.Mesh(footGeo, skinMat);
    foot.position.set(0, 0.052 * scale, 0.036 * scale);
    foot.castShadow = true;
    g.add(foot);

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

  const capGeo = new THREE.SphereGeometry(hrx * 1.06, 36, 26, 0, Math.PI * 2, 0, Math.PI * 0.48);
  capGeo.scale(1.01, (hry / hrx) * 1.02, (hrz / hrx) * 1.04);
  const cap = new THREE.Mesh(capGeo, hairMat);
  cap.position.set(0, hry * 0.16, -hrz * 0.06);
  cap.rotation.x = -0.24;
  cap.castShadow = true;
  cap.receiveShadow = true;
  g.add(cap);

  const backGeo = new THREE.SphereGeometry(hrx * 1.055, 28, 20, 0, Math.PI, Math.PI * 0.06, Math.PI * 0.52);
  backGeo.scale(1.0, (hry / hrx) * 0.99, (hrz / hrx) * 1.03);
  const back = new THREE.Mesh(backGeo, hairMat);
  back.position.set(0, hry * 0.11, -hrz * 0.04);
  back.rotation.y = Math.PI;
  back.castShadow = true;
  g.add(back);

  for (const dir of [-1, 1]) {
    const burn = new THREE.Mesh(new THREE.CapsuleGeometry(hrx * 0.1, hry * 0.18, 6, 10), hairMat);
    burn.scale.set(0.55, 1.0, 1.15);
    burn.position.set(dir * hrx * 0.94, hry * 0.22, 0.0);
    burn.rotation.x = -0.14;
    g.add(burn);
  }

  if (hairStyle === 'bangs-tuft') {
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
    const partAccent = new THREE.Mesh(new THREE.SphereGeometry(hrx * 0.34, 18, 12), hairMat);
    partAccent.scale.set(1.25, 0.32, 0.95);
    partAccent.position.set(hrx * 0.26, hry * 0.92, hrz * 0.18);
    partAccent.rotation.set(0.28, 0.15, -0.22);
    g.add(partAccent);
  }

  return g;
}

function buildGlasses(THREE, { hrx, hry, hrz, matLib }) {
  const g = new THREE.Group();
  const frameMat = matLib.makeClay(0x4b423a, 0.38, 0.35);
  const eyeY = hry * 0.09;
  for (const dir of [-1, 1]) {
    const ex = dir * hrx * 0.36;
    const ez = surfaceZ(ex, eyeY, hrx, hry, hrz) + 0.022;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(hrx * 0.23, 0.006, 8, 22), frameMat);
    rim.position.set(ex, eyeY, ez);
    rim.rotation.y = dir * 0.22;
    g.add(rim);

    const temple = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, hrz * 0.95, 6), frameMat);
    temple.rotation.x = Math.PI / 2;
    temple.position.set(dir * hrx * 0.84, eyeY + 0.008, hrz * 0.18);
    temple.rotation.y = dir * -0.18;
    g.add(temple);
  }
  const bridge = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, hrx * 0.28, 6), frameMat);
  bridge.rotation.z = Math.PI / 2;
  bridge.position.set(0, eyeY + 0.008, hrz * 0.98);
  g.add(bridge);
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

  const ridgeGeo = new THREE.CapsuleGeometry(hrx * 0.13, hrz * 1.12, 6, 12);
  ridgeGeo.rotateX(Math.PI / 2);
  ridgeGeo.scale(0.8, 0.52, 1.0);
  const ridge = new THREE.Mesh(ridgeGeo, hatMat);
  ridge.position.set(0, hry * 1.2, -hrz * 0.02);
  ridge.castShadow = true;
  g.add(ridge);

  const brimGeo = new THREE.CylinderGeometry(hrx * 1.24, hrx * 1.28, 0.024, 30);
  brimGeo.scale(1.0, 1.0, (hrz / hrx) * 1.15);
  const brim = new THREE.Mesh(brimGeo, hatMat);
  brim.position.set(0, hry * 0.56, hrz * 0.05);
  brim.rotation.x = 0.05;
  brim.castShadow = true;
  g.add(brim);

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
    hairStyle = gender === 'female' ? 'top-bun' : age === 'child' || age === 'baby' || age === 'toddler' ? 'bangs-tuft' : 'short-crop',
    hairColor = age === 'elder' ? 0xa3a49e : 0x2b1e17,
    browColor = age === 'elder' ? 0x8f908a : null,
    shirtColor = age === 'child' || age === 'toddler' || age === 'baby' ? 0xf2d25b : gender === 'female' ? 0xe88284 : 0x7bb8dc,
    shirtTrimColor = null,
    shirtStyle = gender === 'male' && (age === 'adult' || age === 'elder') ? 'tee' : 'tee',
    pantsColor = age === 'child' || age === 'toddler' || age === 'baby' ? 0x2f9e8f : 0x24344d,
    pantsStyle = age === 'child' || age === 'toddler' ? 'shorts' : 'pants',
    footwear = age === 'child' || age === 'toddler' || age === 'baby' ? 'tsinelas' : 'slipons',
    shoeColor = null,
    hat = 'none',
    glasses = false,
    armCast = false,
    watch = false,
    earrings = gender === 'female' && age !== 'baby',
    showLashes = gender === 'female',
    prop = 'none',
    withContactShadow = true,
    materials = null,
  } = opts;

  const spec = AGE_SPECS[age] || AGE_SPECS.adult;
  const isChildLike = age === 'child' || age === 'toddler' || age === 'baby';
  const isBaby = age === 'baby';
  const s = spec.s;

  const matLib = materials || createUrbanClayMaterialLibrary(THREE);
  const skinMat = matLib.makeSkin(skinTone);
  const shirtMat = matLib.makeFabric(shirtColor);
  const trimMat = shirtTrimColor != null ? matLib.makeFabric(shirtTrimColor) : shirtMat;
  const pantsMat = matLib.makeFabric(pantsColor);
  const activeBrowMat = browColor != null ? matLib.makeClay(browColor, 0.8) : matLib.browMat;

  const footH = 0.068 * s;
  const shinLen = spec.shinLen;
  const thighLen = spec.thighLen;
  const hipHeight = footH + shinLen + thighLen;

  const torsoLen = spec.torsoLen;
  const chestY = torsoLen * 0.45;
  const neckLen = spec.neckLen;
  const hrx = spec.hrx;
  const hry = spec.hry;
  const hrz = spec.hrz;
  const widthBoost = isBaby ? 1.16 : age === 'toddler' ? 1.08 : 1.0;

  const root = new THREE.Group();
  root.name = `clay-char-${age}-${gender}`;

  let shadowDisc = null;
  if (withContactShadow) {
    shadowDisc = new THREE.Mesh(
      new THREE.PlaneGeometry(0.66 * s * widthBoost, 0.48 * s * widthBoost),
      matLib.contactShadowMat
    );
    shadowDisc.rotation.x = -Math.PI / 2;
    shadowDisc.position.y = 0.004;
    root.add(shadowDisc);
  }

  // Strict FK Hierarchy:
  //   root -> hips -> spine (lower torso) -> chest (upper torso, shoulders, neck, head)
  const hips = new THREE.Group();
  hips.position.y = hipHeight;
  root.add(hips);

  const pelvisGeo = new THREE.CylinderGeometry(0.145 * s * widthBoost, 0.16 * s * widthBoost, 0.15 * s, 20);
  pelvisGeo.scale(1.06, 1.0, isBaby ? 0.92 : 0.76);
  const pelvis = new THREE.Mesh(pelvisGeo, pantsMat);
  pelvis.position.y = -0.02 * s;
  pelvis.castShadow = true;
  pelvis.receiveShadow = true;
  hips.add(pelvis);

  const spine = new THREE.Group();
  spine.position.y = 0.02 * s;
  hips.add(spine);

  // Lower shirt hem stays on spine so chest can twist independently from hips
  const lowerPts = [
    new THREE.Vector2(0.001, -0.06 * s),
    new THREE.Vector2(0.195 * s * widthBoost, -0.06 * s),
    new THREE.Vector2(0.184 * s * widthBoost, 0.02 * s),
    new THREE.Vector2(0.155 * s * widthBoost, chestY + 0.015 * s),
    new THREE.Vector2(0.001, chestY + 0.015 * s),
  ];
  const lowerShirtGeo = new THREE.LatheGeometry(lowerPts, 24);
  lowerShirtGeo.scale(1.08, 1.0, isBaby ? 0.94 : 0.78);
  const lowerShirt = new THREE.Mesh(lowerShirtGeo, shirtMat);
  lowerShirt.castShadow = true;
  lowerShirt.receiveShadow = true;
  spine.add(lowerShirt);

  // True Chest Split: upper torso, collar, polo/cardigan, sling, neck, head, and arms all live under `chest`
  const chest = new THREE.Group();
  chest.position.y = chestY;
  spine.add(chest);

  const upperSpan = torsoLen - chestY;
  const upperPts = [
    new THREE.Vector2(0.001, -0.02 * s),
    new THREE.Vector2(0.152 * s * widthBoost, -0.02 * s),
    new THREE.Vector2(0.156 * s * widthBoost, 0.02 * s),
    new THREE.Vector2(0.162 * s * widthBoost, upperSpan * 0.72),
    new THREE.Vector2(0.132 * s * widthBoost, upperSpan * 0.96),
    new THREE.Vector2(0.072 * s * widthBoost, upperSpan + 0.04 * torsoLen),
    new THREE.Vector2(0.001, upperSpan + 0.04 * torsoLen),
  ];
  const upperShirtGeo = new THREE.LatheGeometry(upperPts, 24);
  upperShirtGeo.scale(1.08, 1.0, isBaby ? 0.94 : 0.78);
  const upperShirt = new THREE.Mesh(upperShirtGeo, shirtMat);
  upperShirt.castShadow = true;
  upperShirt.receiveShadow = true;
  chest.add(upperShirt);

  const collarY = torsoLen * 1.03 - chestY;
  const collarTorus = new THREE.Mesh(
    new THREE.TorusGeometry(0.088 * s * widthBoost, 0.017 * s, 10, 24),
    trimMat
  );
  collarTorus.rotation.x = Math.PI / 2;
  collarTorus.position.set(0, collarY, 0.006 * s);
  collarTorus.scale.set(1.04, 0.9, 1.0);
  chest.add(collarTorus);

  if (shirtStyle === 'polo') {
    const innerTee = new THREE.Mesh(
      new THREE.CylinderGeometry(0.076 * s, 0.082 * s, 0.04 * s, 16),
      matLib.makeFabric(0xf1f3f0)
    );
    innerTee.position.set(0, torsoLen * 1.02 - chestY, 0.012 * s);
    chest.add(innerTee);

    const placket = new THREE.Mesh(
      new THREE.BoxGeometry(0.042 * s, 0.14 * s, 0.02 * s),
      shirtMat
    );
    placket.position.set(0, torsoLen * 0.84 - chestY, 0.128 * s);
    chest.add(placket);

    for (let i = 0; i < 2; i++) {
      const btn = new THREE.Mesh(
        new THREE.SphereGeometry(0.008 * s, 8, 8),
        matLib.makeClay(0xf3f4f2, 0.45)
      );
      btn.position.set(0, torsoLen * 0.88 - chestY - i * 0.045 * s, 0.14 * s);
      chest.add(btn);
    }
  } else if (shirtStyle === 'cardigan') {
    // Elder cardigan open center stripe + subtle button dots
    const inner = new THREE.Mesh(
      new THREE.BoxGeometry(0.068 * s * widthBoost, torsoLen * 0.56, 0.022 * s),
      trimMat
    );
    inner.position.set(0, torsoLen * 0.72 - chestY, 0.124 * s * widthBoost);
    chest.add(inner);
    for (let i = 0; i < 3; i++) {
      const btn = new THREE.Mesh(
        new THREE.SphereGeometry(0.0085 * s, 8, 8),
        matLib.makeClay(0x4b423a, 0.55)
      );
      btn.position.set(0.048 * s, torsoLen * 0.78 - chestY - i * 0.062 * s, 0.132 * s * widthBoost);
      chest.add(btn);
    }
  }

  if (armCast) {
    const slingMat = matLib.makeFabric(0x253459);
    const slingCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.08 * s, torsoLen * 0.56 - chestY, -0.145 * s),
      new THREE.Vector3(0.115 * s, torsoLen * 1.03 - chestY, -0.02 * s),
      new THREE.Vector3(0.095 * s, torsoLen * 0.98 - chestY, 0.115 * s),
      new THREE.Vector3(0.015 * s, torsoLen * 0.68 - chestY, 0.165 * s),
      new THREE.Vector3(-0.075 * s, torsoLen * 0.36 - chestY, 0.18 * s),
      new THREE.Vector3(-0.155 * s, torsoLen * 0.25 - chestY, 0.1 * s),
      new THREE.Vector3(-0.06 * s, torsoLen * 0.28 - chestY, -0.14 * s),
    ]);
    const slingGeo = new THREE.TubeGeometry(slingCurve, 32, 0.022 * s, 8, false);
    const sling = new THREE.Mesh(slingGeo, slingMat);
    sling.castShadow = true;
    chest.add(sling);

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
    chest.add(buckle);
  }

  // Neck (parented to chest)
  const neck = new THREE.Group();
  neck.position.y = torsoLen * 1.04 - chestY;
  chest.add(neck);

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
  headGroup.userData.poseHeadZ = 0;
  neck.add(headGroup);

  const headGeo = new THREE.SphereGeometry(1, 32, 24);
  headGeo.scale(hrx, hry, hrz);
  const headMesh = new THREE.Mesh(headGeo, skinMat);
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  headGroup.add(headMesh);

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

  // Sculpted button/wedge nose
  const noseY = -hry * 0.12;
  const noseGeo = new THREE.SphereGeometry(0.027 * s * (isBaby ? 1.15 : 1), 16, 12);
  noseGeo.scale(1.02, 1.18, 0.85);
  const nose = new THREE.Mesh(noseGeo, skinMat);
  nose.position.set(0, noseY, surfaceZ(0, noseY, hrx, hry, hrz) + 0.007 * s);
  nose.rotation.x = -0.22;
  nose.castShadow = true;
  nose.receiveShadow = true;
  headGroup.add(nose);

  // Subtle rosy cheeks on baby/toddler for warm readability
  if (isBaby || age === 'toddler') {
    const cheekMat = matLib.makeClay(0xe9a398, 0.86);
    for (const dir of [-1, 1]) {
      const cx = dir * hrx * 0.48;
      const cy = -hry * 0.18;
      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.032 * s, 10, 8), cheekMat);
      cheek.scale.set(1.25, 0.72, 0.25);
      cheek.position.set(cx, cy, surfaceZ(cx, cy, hrx, hry, hrz) - 0.004);
      cheek.rotation.y = dir * 0.35;
      headGroup.add(cheek);
    }
  }

  const tearMat = new THREE.MeshStandardMaterial({
    color: 0xdff4ff,
    roughness: 0.08,
    metalness: 0.05,
    transparent: true,
    opacity: 0.88,
  });
  const tears = [];

  function makeEye(dir) {
    const baseX = dir * hrx * 0.36;
    const baseY = hry * 0.09;
    const baseZ = surfaceZ(baseX, baseY, hrx, hry, hrz) - 0.002 * s;
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(baseX, baseY, baseZ);
    eyeGroup.rotation.y = dir * 0.24;

    const eRx = 0.025 * s * (isBaby ? 1.24 : 1);
    const eRy = 0.044 * s * (isBaby ? 1.18 : 1);
    const eyeGeo = new THREE.SphereGeometry(1, 18, 14);
    eyeGeo.scale(eRx, eRy, 0.018 * s);
    const eye = new THREE.Mesh(eyeGeo, matLib.eyeGloss);
    eyeGroup.add(eye);

    const catchGeo = new THREE.SphereGeometry(0.009 * s * (isBaby ? 1.3 : 1), 10, 8);
    catchGeo.scale(0.88, 1.08, 0.4);
    const catchlight = new THREE.Mesh(catchGeo, matLib.eyeCatchlight);
    catchlight.position.set(-eRx * 0.32, eRy * 0.34, 0.017 * s);
    eyeGroup.add(catchlight);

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

    const lidCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-eRx * 1.1, 0, 0),
      new THREE.Vector3(0, -eRy * 0.45, 0.004 * s),
      new THREE.Vector3(eRx * 1.1, 0, 0)
    );
    const lid = new THREE.Mesh(
      new THREE.TubeGeometry(lidCurve, 10, 0.006 * s, 6, false),
      activeBrowMat
    );
    lid.position.set(baseX, baseY - 0.005 * s, baseZ + 0.014 * s);
    lid.rotation.y = dir * 0.24;
    lid.visible = false;
    headGroup.add(lid);

    // Tear drop mesh (hidden by default; animated by expressions.js during `crying`)
    const tearGeo = new THREE.SphereGeometry(0.012 * s, 10, 8);
    tearGeo.scale(0.78, 1.25, 0.6);
    const tear = new THREE.Mesh(tearGeo, tearMat);
    const tearBaseY = baseY - eRy * 0.95;
    tear.position.set(baseX + dir * 0.004, tearBaseY, baseZ + 0.016 * s);
    tear.userData.baseY = tearBaseY;
    tear.visible = false;
    headGroup.add(tear);
    tears.push(tear);

    return { group: eyeGroup, catchlight, lid, baseX, baseY };
  }

  const leftEye = makeEye(-1);
  const rightEye = makeEye(1);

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
    const mesh = new THREE.Mesh(geo, activeBrowMat);
    mesh.position.set(bx, browBaseY, bz);
    mesh.rotation.y = dir * 0.26;
    mesh.castShadow = true;
    headGroup.add(mesh);
    return mesh;
  }
  const leftBrow = makeBrow(-1);
  const rightBrow = makeBrow(1);

  const mouthY = -hry * 0.42;
  const mouthZ = surfaceZ(0, mouthY, hrx, hry, hrz) + 0.003 * s;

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

  const oMouthGroup = new THREE.Group();
  oMouthGroup.position.set(0, mouthY - 0.004 * s, mouthZ + 0.001 * s);
  const oGeo = new THREE.SphereGeometry(0.032 * s, 14, 12);
  oGeo.scale(1.0, 0.95, 0.35);
  const oMesh = new THREE.Mesh(oGeo, matLib.mouthDark);
  oMouthGroup.add(oMesh);
  oMouthGroup.visible = false;
  headGroup.add(oMouthGroup);

  const hairGroup = buildHair(THREE, { hairStyle, hairColor, hrx, hry, hrz, matLib });
  headGroup.add(hairGroup);
  if (glasses) {
    headGroup.add(buildGlasses(THREE, { hrx, hry, hrz, matLib }));
  }
  const hatGroup = buildHardhat(THREE, { hat, hrx, hry, hrz, matLib });
  headGroup.add(hatGroup);

  // Arms (parented to chest so upper torso twists move both shoulders naturally!)
  const upperArmLen = spec.upperArmLen;
  const foreArmLen = spec.foreArmLen;
  const shoulderX = 0.2 * s * widthBoost;
  const shoulderY = torsoLen * 0.87 - chestY;

  function makeArm(dir) {
    const shoulder = new THREE.Group();
    shoulder.position.set(dir * (shoulderX - 0.018 * s), shoulderY - 0.01 * s, 0);
    chest.add(shoulder);

    const sleeve = new THREE.Mesh(
      new THREE.CylinderGeometry(0.048 * s, 0.068 * s, 0.14 * s, 18),
      shirtMat
    );
    sleeve.position.set(dir * 0.01 * s, -0.056 * s, 0);
    sleeve.rotation.z = dir * 0.14;
    sleeve.castShadow = true;
    sleeve.receiveShadow = true;
    shoulder.add(sleeve);

    const topCap = new THREE.Mesh(new THREE.SphereGeometry(0.049 * s, 14, 10), shirtMat);
    topCap.scale.set(0.98, 0.56, 0.98);
    topCap.position.set(dir * 0.002 * s, 0.01 * s, 0);
    topCap.castShadow = true;
    shoulder.add(topCap);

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

    const armR = 0.043 * s * (isBaby ? 1.12 : 1);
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

  const leftArm = makeArm(-1); // Character's anatomical right side when facing +Z (kept for legacy sandboxes)
  const rightArm = makeArm(1); // Character's anatomical left side when facing +Z

  const legSpreadX = 0.092 * s * widthBoost;
  function makeLeg(dir) {
    const hip = new THREE.Group();
    hip.position.set(dir * legSpreadX, -0.02 * s, 0);
    hips.add(hip);

    if (pantsStyle === 'shorts') {
      const shortLeg = new THREE.Mesh(
        new THREE.CylinderGeometry(0.072 * s, 0.098 * s, thighLen * 0.78, 18),
        pantsMat
      );
      shortLeg.position.y = -thighLen * 0.34;
      shortLeg.castShadow = true;
      shortLeg.receiveShadow = true;
      hip.add(shortLeg);

      const legR = 0.048 * s * (isBaby ? 1.15 : 1);
      const thigh = new THREE.Mesh(
        new THREE.CapsuleGeometry(legR, thighLen - legR * 0.4, 10, 14),
        skinMat
      );
      thigh.position.y = -thighLen * 0.5;
      thigh.castShadow = true;
      thigh.receiveShadow = false;
      hip.add(thigh);
    } else {
      const legR = 0.057 * s * (isBaby ? 1.12 : 1);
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

    const ankle = new THREE.Group();
    ankle.position.y = -shinLen;
    knee.add(ankle);

    const foot = new THREE.Group();
    foot.position.y = -footH; // exactly y = 0 when upright at hipHeight
    ankle.add(foot);

    const shoeMesh = buildFootwear(THREE, { footwear, shoeColor, skinMat, matLib, side: dir, scale: s });
    foot.add(shoeMesh);

    return { hip, knee, ankle, foot, shoeMesh };
  }

  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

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
    tears,
  };

  function setPose(pose = {}) {
    if (pose.hipY !== undefined) hips.position.y = pose.hipY;
    if (pose.hipsRot) hips.rotation.set(...pose.hipsRot);
    if (pose.spineRot) spine.rotation.set(...pose.spineRot);
    if (pose.chestRot) chest.rotation.set(...pose.chestRot);
    if (pose.neckRot) neck.rotation.set(...pose.neckRot);
    if (pose.headRot) {
      headGroup.rotation.set(...pose.headRot);
      headGroup.userData.poseHeadZ = pose.headRot[2] ?? 0;
    }
    if (pose.leftShoulder) leftArm.shoulder.rotation.set(...pose.leftShoulder);
    if (pose.leftElbow) leftArm.elbow.rotation.set(...pose.leftElbow);
    if (pose.leftWrist) leftArm.hand.rotation.set(...pose.leftWrist);
    if (pose.rightShoulder) rightArm.shoulder.rotation.set(...pose.rightShoulder);
    if (pose.rightElbow) rightArm.elbow.rotation.set(...pose.rightElbow);
    if (pose.rightWrist) rightArm.hand.rotation.set(...pose.rightWrist);
    if (pose.leftGrip) applyGripToHand(leftArm.handRig, pose.leftGrip);
    if (pose.rightGrip) applyGripToHand(rightArm.handRig, pose.rightGrip);
    if (pose.leftHip) leftLeg.hip.rotation.set(...pose.leftHip);
    if (pose.leftKnee) leftLeg.knee.rotation.set(...pose.leftKnee);
    if (pose.leftAnkle) leftLeg.ankle.rotation.set(...pose.leftAnkle);
    if (pose.rightHip) rightLeg.hip.rotation.set(...pose.rightHip);
    if (pose.rightKnee) rightLeg.knee.rotation.set(...pose.rightKnee);
    if (pose.rightAnkle) rightLeg.ankle.rotation.set(...pose.rightAnkle);
  }

  function getArm(side = 'right', { anatomical = false } = {}) {
    if (anatomical) return side === 'left' ? rightArm : leftArm;
    return side === 'left' ? leftArm : rightArm;
  }

  /**
   * Local-space hand prop socket oriented along the palm normal so props stay
   * cleanly gripped at ANY character yaw/turn angle.
   * When `reparent` is false (default), updates world transform of `propObj` in place.
   */
  function attachPropToHand(
    propObj,
    side = 'right',
    {
      anatomical = false,
      grip = 'gripCylinder',
      localOffset = [0, -0.045, 0.032],
      localRotation = [0, 0, 0],
      reparent = false,
      clearance = 0.008,
    } = {}
  ) {
    if (!propObj) return propObj;
    const arm = getArm(side, { anatomical });
    const hand = arm.hand;
    applyGripToHand(arm.handRig, grip);
    root.updateMatrixWorld(true);

    const sc = s * root.scale.x;
    const ox = localOffset[0] * s;
    const oy = localOffset[1] * s;
    const oz = (localOffset[2] + clearance) * s;

    if (reparent) {
      if (propObj.parent !== hand) hand.add(propObj);
      propObj.position.set(ox, oy, oz);
      propObj.rotation.set(localRotation[0], localRotation[1], localRotation[2]);
    } else {
      const worldPos = hand.localToWorld(new THREE.Vector3(ox, oy, oz));
      const handQuat = new THREE.Quaternion();
      hand.getWorldQuaternion(handQuat);
      const localQuat = new THREE.Quaternion().setFromEuler(
        new THREE.Euler(localRotation[0], localRotation[1], localRotation[2])
      );
      propObj.position.copy(worldPos);
      propObj.quaternion.copy(handQuat).multiply(localQuat);
      void sc;
    }
    propObj.visible = true;
    return propObj;
  }

  /**
   * Computes clamped eye gaze (lookX/lookY) and optional head/neck follow toward a world-space point.
   */
  function lookAtWorld(targetVec3, weight = 1.0, { headShare = 0.45, neckShare = 0.2 } = {}) {
    if (!targetVec3) return { lookX: 0, lookY: 0, headYaw: 0, headPitch: 0 };
    root.updateMatrixWorld(true);
    const localTarget = neck.parent.worldToLocal(targetVec3.clone());
    const dx = localTarget.x - neck.position.x;
    const dy = localTarget.y - (neck.position.y + neckLen + hry * 0.88);
    const dz = Math.max(0.05, localTarget.z - neck.position.z);

    const rawYaw = Math.atan2(dx, dz);
    const rawPitch = -Math.atan2(dy, Math.hypot(dx, dz));
    const yaw = Math.max(-0.95, Math.min(0.95, rawYaw)) * weight;
    const pitch = Math.max(-0.55, Math.min(0.55, rawPitch)) * weight;

    const headYaw = yaw * headShare;
    const headPitch = pitch * headShare;
    if (weight > 0) {
      neck.rotation.y = yaw * neckShare;
      neck.rotation.x = pitch * neckShare;
      headGroup.rotation.y = headYaw;
      headGroup.rotation.x = headPitch;
    }
    const lookX = Math.max(-1, Math.min(1, (yaw * 1.45) / 0.8));
    const lookY = Math.max(-1, Math.min(1, (-pitch * 1.65) / 0.6));
    return { lookX, lookY, headYaw, headPitch };
  }

  // Default relaxed neutral pose (elder gets natural slight shoulder stoop)
  const baseChestPitch = spec.stoop ?? 0;
  if (armCast) {
    setPose({
      chestRot: [baseChestPitch, 0, 0],
      leftShoulder: [-0.28, 0, -0.34],
      leftElbow: [-1.18, 0.36, 0.85],
      rightShoulder: [-0.25, 0, 0.14],
      rightElbow: [-0.55, 0, 0],
      leftGrip: 'relaxed',
      rightGrip: 'relaxed',
    });
  } else {
    setPose({
      chestRot: [baseChestPitch, 0, 0],
      leftShoulder: [0.04, 0, -0.14],
      leftElbow: [-0.14, 0, 0],
      rightShoulder: [0.04, 0, 0.14],
      rightElbow: [-0.14, 0, 0],
      leftGrip: 'relaxed',
      rightGrip: 'relaxed',
    });
  }

  const totalHeight = footH + shinLen + thighLen + torsoLen + neckLen + hry * 1.9;

  return {
    root,
    joints: {
      hips,
      spine,
      chest,
      neck,
      headGroup,
      leftArm,
      rightArm,
      leftLeg,
      rightLeg,
      anatomical: {
        leftArm: rightArm,
        rightArm: leftArm,
        leftLeg: rightLeg,
        rightLeg: leftLeg,
      },
    },
    face,
    props: propRefs,
    shadowDisc,
    height: age === 'adult' ? 1.74 : age === 'child' ? 1.28 : Number(totalHeight.toFixed(3)),
    hipHeight,
    groundY: 0,
    spec,
    age,
    scaleFactor: s,
    dimensions: { footH, shinLen, thighLen, torsoLen, chestY, neckLen, hrx, hry, hrz, hipHeight },
    applyExpression: (expr, t = 0, exprOpts = {}) => applyExpression(face, expr, t, exprOpts),
    setPose,
    getArm,
    attachPropToHand,
    lookAtWorld,
    setFootwearVisible: (visible = true) => {
      if (leftLeg.shoeMesh) leftLeg.shoeMesh.visible = visible;
      if (rightLeg.shoeMesh) rightLeg.shoeMesh.visible = visible;
    },
    dispose: () => {
      root.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
      });
    },
  };
}
