import {
  createStorybookStickman,
  createCareerStickman,
  createGroundContactAO,
  addWithFx,
} from '../../../../skills/storybook-toon-stickman/lib/index.js';

function clearHandPropGroups(handGroup) {
  for (let i = handGroup.children.length - 1; i >= 0; i--) {
    const child = handGroup.children[i];
    if (child.isGroup) handGroup.remove(child);
  }
}

function makePatisLabelTex(THREE) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 160;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#FFF5D6';
  ctx.fillRect(0, 0, 256, 160);
  ctx.strokeStyle = '#B8292F';
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 240, 144);
  ctx.fillStyle = '#B8292F';
  ctx.fillRect(14, 14, 228, 36);
  ctx.fillStyle = '#FFE47A';
  ctx.font = '900 22px "Montserrat", "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SPECIAL', 128, 33);
  ctx.fillStyle = '#181A22';
  ctx.font = '900 54px "Montserrat", "Segoe UI", sans-serif';
  ctx.fillText('PATIS', 128, 96);
  ctx.fillStyle = '#8C4B1C';
  ctx.font = '700 16px "Montserrat", "Segoe UI", sans-serif';
  ctx.fillText('FISH SAUCE', 128, 134);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Shiny stainless-steel Filipino soup ladle (sandok) held by the home cook.
 */
function createLadle(THREE, matLib) {
  const g = new THREE.Group();
  const metal = matLib.materials.brushedIron;
  const wood = matLib.materials.paintedWood;

  const stem = addWithFx(
    THREE,
    g,
    new THREE.CylinderGeometry(0.011, 0.013, 0.42, 10),
    metal,
    { outlineWidth: 0.004 },
  );
  stem.position.set(0, 0.16, 0);

  const grip = addWithFx(
    THREE,
    g,
    new THREE.CylinderGeometry(0.017, 0.015, 0.13, 10),
    wood,
    { outlineWidth: 0.004 },
  );
  grip.position.set(0, -0.02, 0);

  const bowl = addWithFx(
    THREE,
    g,
    new THREE.SphereGeometry(0.072, 16, 12, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55),
    metal,
    { outlineWidth: 0.005 },
  );
  bowl.position.set(0, 0.38, 0.045);
  bowl.rotation.x = 0.25;

  const soup = new THREE.Mesh(
    new THREE.CircleGeometry(0.062, 14),
    new THREE.MeshBasicMaterial({ color: 0xe6a639, side: THREE.DoubleSide }),
  );
  soup.position.set(0, 0.375, 0.045);
  soup.rotation.x = -Math.PI / 2 + 0.25;
  g.add(soup);

  return g;
}

/**
 * Iconic amber glass bottle of Patis held upright & clearly visible by Mama.
 */
function createPatisBottle(THREE, matLib) {
  const g = new THREE.Group();
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xa64d0e,
    roughness: 0.14,
    metalness: 0.06,
    clearcoat: 0.9,
    clearcoatRoughness: 0.1,
  });
  const capMat = matLib.makePaintedWoodMaterial(0xd62828);
  const labelTex = makePatisLabelTex(THREE);
  const labelMat = new THREE.MeshBasicMaterial({ map: labelTex });

  const body = addWithFx(
    THREE,
    g,
    new THREE.CylinderGeometry(0.066, 0.07, 0.27, 18),
    glassMat,
    { outlineWidth: 0.007 },
  );
  body.position.y = 0.135;

  const shoulder = addWithFx(
    THREE,
    g,
    new THREE.CylinderGeometry(0.026, 0.066, 0.085, 18),
    glassMat,
    { outlineWidth: 0.006 },
  );
  shoulder.position.y = 0.31;

  const neck = addWithFx(
    THREE,
    g,
    new THREE.CylinderGeometry(0.024, 0.026, 0.105, 14),
    glassMat,
    { outlineWidth: 0.005 },
  );
  neck.position.y = 0.405;

  const cap = addWithFx(
    THREE,
    g,
    new THREE.CylinderGeometry(0.029, 0.029, 0.036, 14),
    capMat,
    { outlineWidth: 0.004 },
  );
  cap.position.y = 0.475;

  const label = new THREE.Mesh(
    new THREE.CylinderGeometry(0.072, 0.073, 0.145, 20, 1, true, -Math.PI * 0.45, Math.PI * 0.9),
    labelMat,
  );
  label.position.y = 0.14;
  g.add(label);

  return g;
}

/**
 * Curved, fitted kitchen apron with neck strap, waist tie, and stitched pocket.
 */
function attachApron(THREE, rig, matLib, colorHex = 0xfaf6ec, accentHex = 0xe05246) {
  const apronMat = matLib.makeWovenClothMaterial(colorHex, { side: THREE.DoubleSide });
  const accentMat = matLib.makeWovenClothMaterial(accentHex, { side: THREE.DoubleSide });
  const apronGroup = new THREE.Group();

  // Curved front cloth shell hugging the rounded torso cylinder
  const bibCurve = addWithFx(
    THREE,
    apronGroup,
    new THREE.CylinderGeometry(0.172, 0.192, 0.34, 18, 1, true, -Math.PI * 0.34, Math.PI * 0.68),
    apronMat,
    { outlineWidth: 0.004 },
  );
  bibCurve.position.set(0, -0.04, 0.004);

  // Curved front pocket with stitched accent trim
  const pocket = addWithFx(
    THREE,
    apronGroup,
    new THREE.CylinderGeometry(0.186, 0.196, 0.10, 14, 1, true, -Math.PI * 0.2, Math.PI * 0.4),
    accentMat,
    { outlineWidth: 0.003 },
  );
  pocket.position.set(0, -0.11, 0.006);

  // Waist tie band wrapping around the torso
  const waistBand = addWithFx(
    THREE,
    apronGroup,
    new THREE.TorusGeometry(0.178, 0.013, 8, 22),
    accentMat,
    { outlineWidth: 0.003 },
  );
  waistBand.rotation.x = Math.PI / 2;
  waistBand.position.set(0, -0.02, 0.0);

  // Left & right neck straps curving over shoulders
  for (const sx of [-0.075, 0.075]) {
    const strap = addWithFx(
      THREE,
      apronGroup,
      new THREE.CylinderGeometry(0.01, 0.01, 0.14, 8),
      accentMat,
      { outlineWidth: 0.002 },
    );
    strap.position.set(sx, 0.16, 0.12);
    strap.rotation.x = -0.58;
    strap.rotation.z = sx > 0 ? 0.18 : -0.18;
  }

  rig.joints.chest.add(apronGroup);
  return apronGroup;
}

function attachSweatDrops(THREE, rig) {
  const g = new THREE.Group();
  const dropMat = new THREE.MeshBasicMaterial({ color: 0x6dd5ff });
  const drops = [];
  for (let i = 0; i < 3; i++) {
    const d = addWithFx(
      THREE,
      g,
      new THREE.ConeGeometry(0.024, 0.07, 10),
      dropMat,
      { outlineWidth: 0.004 },
    );
    d.position.set(0.22 + i * 0.04, 0.24 - i * 0.06, 0.12);
    d.rotation.z = -0.25 - i * 0.12;
    drops.push(d);
  }
  rig.joints.headGroup.add(g);
  return {
    group: g,
    update(t, visible) {
      g.visible = visible;
      if (!visible) return;
      for (let i = 0; i < drops.length; i++) {
        const phase = (t * 2.4 + i * 0.33) % 1;
        drops[i].position.y = 0.28 - phase * 0.22;
        const s = 0.65 + Math.sin(phase * Math.PI) * 0.55;
        drops[i].scale.setScalar(s);
      }
    },
  };
}

export function createEp05Cast(THREE, matLib, createSachetFn, logos) {
  // Lead: Home Cook (classic storybook hero with fitted kitchen apron + ladle + mini Ajinomoto prop)
  const cook = createStorybookStickman(THREE, {
    materials: matLib,
    shirtColor: '#2E6F95',
    hat: 'none',
    showMustache: false,
  });
  attachApron(THREE, cook, matLib, 0xfaf6ec, 0xe05246);
  const sweat = attachSweatDrops(THREE, cook);
  const ladle = createLadle(THREE, matLib);
  ladle.position.set(0.02, -0.02, 0.04);
  ladle.rotation.set(1.25, 0, -0.15);
  cook.joints.rightArm.handGroup.add(ladle);

  // Mini Ajinomoto packet held forward-facing in Cook's left hand during the pinch beat!
  const miniAji = createSachetFn
    ? createSachetFn(THREE, { kind: 'ajinomoto', logoImg: logos?.ajinomotoImg, scale: 0.72 })
    : new THREE.Group();
  miniAji.position.set(0.02, -0.06, 0.14);
  miniAji.rotation.set(0.95, 0.05, -0.08);
  miniAji.visible = false;
  cook.joints.leftArm.handGroup.add(miniAji);

  const cookAO = createGroundContactAO(THREE, 0.016);
  cook.root.add(cookAO);

  // Supporting: Mama (female villager with bun, warm plum tunic, fitted apron, Patis bottle)
  const mama = createCareerStickman(THREE, {
    career: 'villager',
    gender: 'female',
    hairStyle: 'bun',
    showLashes: true,
    lowerStyle: 'skirt',
    materials: matLib,
    shirtColor: '#8B3A62',
    hat: 'none',
  });
  clearHandPropGroups(mama.joints.leftArm.handGroup);
  clearHandPropGroups(mama.joints.rightArm.handGroup);
  attachApron(THREE, mama, matLib, 0xfff0d4, 0xc84b31);
  const patisBottle = createPatisBottle(THREE, matLib);
  // Orient upright relative to raised forearm so label faces camera & never blocks Mama's eyes!
  patisBottle.position.set(0.08, -0.04, 0.08);
  patisBottle.rotation.set(1.38, -0.15, -0.15);
  mama.joints.rightArm.handGroup.add(patisBottle);
  const mamaAO = createGroundContactAO(THREE, 0.016);
  mama.root.add(mamaAO);

  return {
    cook,
    sweat,
    ladle,
    miniAji,
    mama,
    patisBottle,
  };
}

export function resetPose(rig) {
  const j = rig.joints;
  j.hips.position.y = rig.hipHeight;
  j.hips.rotation.set(0, 0, 0);
  j.spine.rotation.set(0, 0, 0);
  j.chest.rotation.set(0, 0, 0);
  j.headGroup.rotation.set(0, 0, 0);
  j.leftArm.shoulder.rotation.set(-0.08, 0, -0.24);
  j.leftArm.elbow.rotation.set(-0.18, 0, 0);
  j.rightArm.shoulder.rotation.set(-0.08, 0, 0.24);
  j.rightArm.elbow.rotation.set(-0.18, 0, 0);
  j.leftLeg.hip.rotation.set(0, 0, 0);
  j.leftLeg.knee.rotation.set(0, 0, 0);
  j.rightLeg.hip.rotation.set(0, 0, 0);
  j.rightLeg.knee.rotation.set(0, 0, 0);
}

export function poseBreathing(rig, t, amp = 1) {
  const j = rig.joints;
  const b = Math.sin(t * 2.6) * 0.014 * amp;
  j.hips.position.y = rig.hipHeight + b;
  j.chest.rotation.x += Math.sin(t * 2.6) * 0.025 * amp;
}

export function poseStirPot(rig, t) {
  resetPose(rig);
  poseBreathing(rig, t, 1.0);
  const j = rig.joints;
  j.spine.rotation.x = 0.1;
  j.headGroup.rotation.x = 0.12;
  j.headGroup.rotation.y = Math.sin(t * 1.8) * 0.16;
  j.rightArm.shoulder.rotation.set(-0.95 + Math.sin(t * 4.5) * 0.14, 0.15, 0.22 + Math.cos(t * 4.5) * 0.14);
  j.rightArm.elbow.rotation.x = -0.62;
  j.leftArm.shoulder.rotation.set(-0.32, 0, -0.28);
  j.leftArm.elbow.rotation.x = -0.5;
}

export function poseSweatPanic(rig, t) {
  resetPose(rig);
  const j = rig.joints;
  const tremble = Math.sin(t * 18) * 0.028;
  j.hips.position.y = rig.hipHeight - 0.01 + Math.abs(Math.sin(t * 6)) * 0.02;
  j.spine.rotation.x = 0.08;
  j.chest.rotation.z = tremble;
  j.headGroup.rotation.y = Math.sin(t * 3.8) * 0.24;
  j.headGroup.rotation.x = -0.05;
  // Hands raised wide in panic (clear of chin/head)
  j.leftArm.shoulder.rotation.set(-1.35, 0.18, -0.68);
  j.leftArm.elbow.rotation.x = -0.95;
  j.rightArm.shoulder.rotation.set(-1.35, -0.18, 0.68);
  j.rightArm.elbow.rotation.x = -0.95;
}

export function poseBombFreeze(rig, t) {
  resetPose(rig);
  const j = rig.joints;
  j.hips.position.y = rig.hipHeight - 0.02;
  j.spine.rotation.x = 0.14;
  j.headGroup.rotation.y = Math.sin(t * 1.4) * 0.12;
  j.leftArm.shoulder.rotation.set(-1.15, 0.18, -0.28);
  j.leftArm.elbow.rotation.x = -0.82;
  j.rightArm.shoulder.rotation.set(-1.15, -0.18, 0.28);
  j.rightArm.elbow.rotation.x = -0.82;
}

export function poseTurnKnob(rig, t, knobPhase) {
  resetPose(rig);
  poseBreathing(rig, t, 0.8);
  const j = rig.joints;
  j.spine.rotation.y = -0.22;
  j.headGroup.rotation.y = 0.24;
  // Right hand reaches cleanly onto the silver Volume Knob dial and twists it!
  j.rightArm.shoulder.rotation.set(-1.05, -0.22, 0.42 - knobPhase * 0.28);
  j.rightArm.elbow.rotation.x = -0.45;
  j.leftArm.shoulder.rotation.set(-0.45, 0.2, -0.35);
  j.leftArm.elbow.rotation.x = -0.65;
}

export function poseBandCheer(rig, t) {
  resetPose(rig);
  const j = rig.joints;
  const bounce = Math.abs(Math.sin(t * 6.2)) * 0.06;
  j.hips.position.y = rig.hipHeight + bounce;
  j.chest.rotation.z = Math.sin(t * 3.1) * 0.08;
  j.headGroup.rotation.z = -Math.sin(t * 3.1) * 0.1;
  j.leftArm.shoulder.rotation.set(-1.6 + Math.sin(t * 6.2) * 0.25, 0, -0.45);
  j.leftArm.elbow.rotation.x = -0.45;
  j.rightArm.shoulder.rotation.set(-1.6 - Math.sin(t * 6.2) * 0.25, 0, 0.45);
  j.rightArm.elbow.rotation.x = -0.45;
}

export function posePinchDrop(rig, t, dropProgress) {
  resetPose(rig);
  poseBreathing(rig, t, 0.5);
  const j = rig.joints;
  j.spine.rotation.x = 0.1;
  j.headGroup.rotation.x = 0.12;
  // Right hand reaches high & directly over the pot pinching MSG; left hand holds mini Ajinomoto outward!
  j.rightArm.shoulder.rotation.set(-1.55 + dropProgress * 0.1, -0.25, 0.42);
  j.rightArm.elbow.rotation.x = -0.28;
  j.leftArm.shoulder.rotation.set(-0.92, 0.15, -0.48);
  j.leftArm.elbow.rotation.x = -0.65;
}

export function poseTasteHappy(rig, t, lift) {
  resetPose(rig);
  const j = rig.joints;
  j.hips.position.y = rig.hipHeight + lift * 0.04;
  j.spine.rotation.x = -0.05 * lift;
  j.headGroup.rotation.x = -0.08 * lift;
  j.rightArm.shoulder.rotation.set(-1.42, 0.25, 0.18);
  j.rightArm.elbow.rotation.x = -1.25;
  j.leftArm.shoulder.rotation.set(-0.9 * lift, 0.1, -(0.55 * lift + 0.18));
  j.leftArm.elbow.rotation.x = -0.62;
}

export function poseShockFreeze(rig, t) {
  resetPose(rig);
  const j = rig.joints;
  j.hips.position.y = rig.hipHeight - 0.03;
  j.spine.rotation.x = -0.12;
  j.chest.rotation.z = Math.sin(t * 22) * 0.025;
  j.leftArm.shoulder.rotation.set(-1.85, 0.15, -0.58);
  j.leftArm.elbow.rotation.x = -0.65;
  j.rightArm.shoulder.rotation.set(-1.85, -0.15, 0.58);
  j.rightArm.elbow.rotation.x = -0.65;
}

export function poseMamaPatis(rig, t, raiseAlpha) {
  resetPose(rig);
  poseBreathing(rig, t, 0.5);
  const j = rig.joints;
  j.spine.rotation.x = -0.04;
  j.headGroup.rotation.x = 0.04;
  // Left hand on hip (classic Filipino nanay stance!)
  j.leftArm.shoulder.rotation.set(-0.25, 0.1, -0.62);
  j.leftArm.elbow.rotation.set(-0.2, 0, 1.15);
  // Right arm extends OUTWARD to her right (+Z/+X) while raising Patis bottle cleanly beside her head, NEVER blocking her face!
  const pitch = -0.55 - raiseAlpha * 0.92;
  j.rightArm.shoulder.rotation.set(pitch, -0.25, 0.42 + raiseAlpha * 0.22);
  j.rightArm.elbow.rotation.x = -0.55 + raiseAlpha * 0.25;
}
