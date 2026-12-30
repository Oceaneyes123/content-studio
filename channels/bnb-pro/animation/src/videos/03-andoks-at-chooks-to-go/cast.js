import {
  createStorybookStickman,
  createGroundContactAO,
  addWithFx,
} from '../../../../skills/storybook-toon-stickman/lib/index.js';

/**
 * Create a crisp Episode 03 character rig with grounded contact shadow & episode props.
 */
export function createEp03Cast(THREE) {
  // Lead ("Ikaw"): crisp Chooks-to-Go-inspired branch supervisor uniform
  const lead = createStorybookStickman(THREE, {
    hat: 'none',
    shirtColor: '#F5F7FA',
    showMustache: false,
    hairStyle: 'none',
  });
  // Sleek orange supervisor ID badge + thin lanyard flush against shirt
  const badge = addWithFx(
    THREE,
    lead.joints.chest,
    new THREE.BoxGeometry(0.065, 0.082, 0.014),
    new THREE.MeshStandardMaterial({ color: 0xf0651c, roughness: 0.4 }),
    { outlineWidth: 0.0025 },
  );
  badge.position.set(0.065, 0.04, 0.145);
  const collarTrim = new THREE.Mesh(
    new THREE.TorusGeometry(0.105, 0.018, 8, 18),
    new THREE.MeshStandardMaterial({ color: 0xf0651c, roughness: 0.45 }),
  );
  collarTrim.rotation.x = Math.PI / 2;
  collarTrim.position.set(0, 0.145, 0);
  lead.joints.chest.add(collarTrim);

  // Upright blue umbrella attached cleanly to lead.root (always stays upright overhead!)
  const umbrella = new THREE.Group();
  const umbShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 1.35, 8), new THREE.MeshStandardMaterial({ color: 0x222733 }));
  umbShaft.position.y = 1.48;
  umbrella.add(umbShaft);
  const umbCanopy = addWithFx(
    THREE,
    umbrella,
    new THREE.SphereGeometry(0.86, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.46),
    new THREE.MeshStandardMaterial({ color: 0x2e6dd4, roughness: 0.42, side: THREE.DoubleSide }),
    { outlineWidth: 0.009 },
  );
  umbCanopy.position.y = 1.82;
  umbrella.position.set(0.18, 0, 0);
  umbrella.visible = false;
  lead.root.add(umbrella);

  // Roasted chicken plastic takeaway bag (with visible warm roasted chicken peeking inside!)
  const chickenBag = new THREE.Group();
  const bagMesh = addWithFx(
    THREE,
    chickenBag,
    new THREE.BoxGeometry(0.22, 0.20, 0.16),
    new THREE.MeshStandardMaterial({ color: 0xfff8eb, roughness: 0.32, transparent: true, opacity: 0.85 }),
    { outlineWidth: 0.005 },
  );
  bagMesh.position.y = -0.10;
  const peekChicken = new THREE.Mesh(
    new THREE.SphereGeometry(0.095, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0xc97428, roughness: 0.32 }),
  );
  peekChicken.scale.set(1.15, 0.78, 0.85);
  peekChicken.position.y = 0.01;
  chickenBag.add(peekChicken);
  const bagHandle = new THREE.Mesh(
    new THREE.TorusGeometry(0.075, 0.012, 6, 14, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0xf0651c, roughness: 0.4 }),
  );
  bagHandle.position.y = 0.04;
  chickenBag.add(bagHandle);
  chickenBag.visible = false;
  lead.joints.leftArm.handGroup.add(chickenBag);

  const leadAO = createGroundContactAO(THREE, 0.016);

  // Tatay: classic Andok's-inspired red/yellow apron, warm mustache
  const tatay = createStorybookStickman(THREE, {
    hat: 'none',
    shirtColor: '#C82424',
    showMustache: true,
    hairStyle: 'none',
  });
  // Classic yellow bib apron flush across Tatay's curved chest & waist
  const apron = addWithFx(
    THREE,
    tatay.joints.chest,
    new THREE.BoxGeometry(0.21, 0.25, 0.024),
    new THREE.MeshStandardMaterial({ color: 0xf4c42e, roughness: 0.68 }),
    { outlineWidth: 0.0035 },
  );
  apron.position.set(0, -0.055, 0.172);

  // Tatay handheld props: brown paper bag + warm sauce cup
  const sauceCup = new THREE.Group();
  const cup = addWithFx(
    THREE,
    sauceCup,
    new THREE.CylinderGeometry(0.072, 0.056, 0.11, 12),
    new THREE.MeshStandardMaterial({ color: 0xfcfcfc, roughness: 0.3 }),
    { outlineWidth: 0.004 },
  );
  const gravy = new THREE.Mesh(
    new THREE.CylinderGeometry(0.066, 0.066, 0.02, 12),
    new THREE.MeshStandardMaterial({ color: 0x5c3014, roughness: 0.22 }),
  );
  gravy.position.y = 0.052;
  sauceCup.add(gravy);
  // Subtle rising warm steam wisps above sauce cup (Act 5!)
  const sauceSteam = [];
  for (let i = 0; i < 3; i++) {
    const sp = new THREE.Mesh(
      new THREE.SphereGeometry(0.028, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, depthWrite: false }),
    );
    sp.position.set((i - 1) * 0.028, 0.10 + i * 0.05, 0);
    sauceCup.add(sp);
    sauceSteam.push(sp);
  }
  sauceCup.visible = false;
  tatay.joints.rightArm.handGroup.add(sauceCup);

  // Clean white paper receipt prop held by Lead during Act 2 polite bow!
  const receipt = addWithFx(
    THREE,
    lead.joints.rightArm.handGroup,
    new THREE.BoxGeometry(0.11, 0.18, 0.008),
    new THREE.MeshStandardMaterial({ color: 0xfcfcfc, roughness: 0.65 }),
    { outlineWidth: 0.003 },
  );
  receipt.position.set(0, -0.06, 0.04);
  receipt.rotation.x = -0.35;
  receipt.visible = false;

  const brownBag = new THREE.Group();
  addWithFx(
    THREE,
    brownBag,
    new THREE.BoxGeometry(0.22, 0.26, 0.14),
    new THREE.MeshStandardMaterial({ color: 0x9c6e44, roughness: 0.85 }),
    { outlineWidth: 0.005 },
  );
  brownBag.position.y = -0.13;
  brownBag.visible = false;
  tatay.joints.leftArm.handGroup.add(brownBag);

  const tatayAO = createGroundContactAO(THREE, 0.016);

  // Nanay (Act 1 flashback)
  const nanay = createStorybookStickman(THREE, {
    gender: 'female',
    hat: 'none',
    shirtColor: '#8C5B6E',
    hairStyle: 'bun',
    hairColor: '#2B2226',
    lowerStyle: 'skirt',
    skirtColor: '#3B4258',
  });
  const nanayAO = createGroundContactAO(THREE, 0.016);

  // Impatient customer (Act 2 rainy queue outburst)
  const customer = createStorybookStickman(THREE, {
    hat: 'none',
    shirtColor: '#48607A',
    showMustache: false,
  });
  const customerAO = createGroundContactAO(THREE, 0.016);

  // Delivery helper (Act 3 unloading crates)
  const crew = createStorybookStickman(THREE, {
    hat: 'none',
    shirtColor: '#F0651C',
    showMustache: false,
  });
  const crewAO = createGroundContactAO(THREE, 0.016);

  // Queue extras (Act 2 laughing Andok's queue vs brisk Chooks commuters / Act 3 Chooks line!)
  const extraColors = ['#3B6CB0', '#5B8A5E', '#8C5B6E', '#6B5B95'];
  const extras = extraColors.map((col, idx) => {
    const r = createStorybookStickman(THREE, {
      gender: idx % 2 === 1 ? 'female' : 'male',
      hat: 'none',
      shirtColor: col,
      showMustache: false,
      hairStyle: idx % 2 === 1 ? 'ponytail' : 'none',
    });
    const ao = createGroundContactAO(THREE, 0.016);
    r.root.visible = false;
    ao.visible = false;
    return { rig: r, ao };
  });

  // Childhood Memory kids (Act 2 nostalgic doorway vignette!)
  const childLead = createStorybookStickman(THREE, {
    hat: 'none',
    shirtColor: '#3A7EC2',
    showMustache: false,
  });
  childLead.root.scale.setScalar(0.68);
  const childLeadAO = createGroundContactAO(THREE, 0.016);

  const sibling = createStorybookStickman(THREE, {
    gender: 'female',
    hat: 'none',
    shirtColor: '#E08E45',
    showMustache: false,
    hairStyle: 'pigtails',
  });
  sibling.root.scale.setScalar(0.60);
  const siblingAO = createGroundContactAO(THREE, 0.016);

  return {
    lead,
    leadAO,
    umbrella,
    chickenBag,
    receipt,
    tatay,
    tatayAO,
    sauceCup,
    sauceSteam,
    brownBag,
    nanay,
    nanayAO,
    customer,
    customerAO,
    crew,
    crewAO,
    extras,
    childLead,
    childLeadAO,
    sibling,
    siblingAO,
  };
}

/**
 * Deterministic, seek-safe FK pose helpers (`y = 0` grounded soles).
 */
export function resetPose(rig) {
  const j = rig.joints;
  j.hips.position.y = rig.hipHeight;
  j.hips.rotation.set(0, 0, 0);
  j.spine.rotation.set(0, 0, 0);
  j.chest.rotation.set(0, 0, 0);
  j.headGroup.rotation.set(0, 0, 0);
  // Outward rotation matching stickman.js side signs (-1 leftArm -> -Z outward, +1 rightArm -> +Z outward)
  j.leftArm.shoulder.rotation.set(-0.08, 0, -0.26);
  j.leftArm.elbow.rotation.set(-0.18, 0, 0);
  j.rightArm.shoulder.rotation.set(-0.08, 0, 0.26);
  j.rightArm.elbow.rotation.set(-0.18, 0, 0);
  j.leftLeg.hip.rotation.set(0, 0, 0);
  j.leftLeg.knee.rotation.set(0, 0, 0);
  j.rightLeg.hip.rotation.set(0, 0, 0);
  j.rightLeg.knee.rotation.set(0, 0, 0);
}

export function poseBreathing(rig, t, phase = 0) {
  j(rig).chest.rotation.x = Math.sin(t * 2.1 + phase) * 0.02;
  j(rig).headGroup.rotation.y = Math.sin(t * 0.9 + phase) * 0.04;
}

function j(rig) {
  return rig.joints;
}

export function poseWalk(rig, t, speed = 8.5, amp = 0.55) {
  const s = Math.sin(t * speed);
  const c = Math.cos(t * speed);
  j(rig).hips.position.y = rig.hipHeight + Math.abs(s) * 0.045;
  j(rig).spine.rotation.x = 0.09;
  j(rig).leftLeg.hip.rotation.x = s * amp;
  j(rig).rightLeg.hip.rotation.x = -s * amp;
  j(rig).leftLeg.knee.rotation.x = Math.max(0, -c) * 0.52;
  j(rig).rightLeg.knee.rotation.x = Math.max(0, c) * 0.52;
  j(rig).leftArm.shoulder.rotation.x = -s * amp * 0.8;
  j(rig).rightArm.shoulder.rotation.x = s * amp * 0.8;
}

export function poseWave(rig, t, hand = 'right') {
  const arm = hand === 'right' ? j(rig).rightArm : j(rig).leftArm;
  // +Z swings rightArm outward & up; -Z swings leftArm outward & up
  const sgn = hand === 'right' ? 1 : -1;
  arm.shoulder.rotation.set(-0.15, 0, sgn * 2.28);
  arm.elbow.rotation.set(0, 0, sgn * (0.28 + Math.sin(t * 7.5) * 0.32));
}

export function poseSit(rig, seatHeight = 0.44) {
  j(rig).hips.position.y = seatHeight + 0.06;
  j(rig).leftLeg.hip.rotation.x = -1.45;
  j(rig).rightLeg.hip.rotation.x = -1.45;
  j(rig).leftLeg.knee.rotation.x = 1.48;
  j(rig).rightLeg.knee.rotation.x = 1.48;
}

export function poseSlump(rig, t) {
  poseSit(rig, 0.44);
  j(rig).spine.rotation.x = 0.24 + Math.sin(t * 1.4) * 0.015;
  j(rig).headGroup.rotation.x = 0.26;
  j(rig).leftArm.shoulder.rotation.set(-0.55, 0, -0.22);
  j(rig).rightArm.shoulder.rotation.set(-0.55, 0, 0.22);
}

export function poseKneel(rig) {
  j(rig).hips.position.y = 0.38;
  j(rig).spine.rotation.x = 0.38;
  j(rig).headGroup.rotation.x = 0.28;
  j(rig).leftLeg.hip.rotation.x = -1.15;
  j(rig).leftLeg.knee.rotation.x = 1.85;
  j(rig).rightLeg.hip.rotation.x = -0.35;
  j(rig).rightLeg.knee.rotation.x = 1.65;
  j(rig).rightArm.shoulder.rotation.set(-0.8, 0, 0.25);
  j(rig).leftArm.shoulder.rotation.set(-0.65, 0, -0.25);
}

export function poseHoldUmbrella(rig, t) {
  j(rig).rightArm.shoulder.rotation.set(-0.55, 0.05, 0.28);
  j(rig).rightArm.elbow.rotation.set(-0.62 + Math.sin(t * 2.2) * 0.02, 0, 0);
}

export function poseOffer(rig, hand = 'right') {
  const arm = hand === 'right' ? j(rig).rightArm : j(rig).leftArm;
  const sgn = hand === 'right' ? 1 : -1;
  arm.shoulder.rotation.set(-0.92, 0, sgn * 0.16);
  arm.elbow.rotation.set(-0.22, 0, 0);
}

export function poseGrillWork(rig, t) {
  j(rig).spine.rotation.x = 0.12;
  j(rig).headGroup.rotation.x = 0.16;
  j(rig).rightArm.shoulder.rotation.set(-0.75 + Math.sin(t * 3.1) * 0.18, -0.1, 0.28);
  j(rig).rightArm.elbow.rotation.set(-0.55, 0, 0);
  j(rig).leftArm.shoulder.rotation.set(-0.65, 0.08, -0.24);
}

export function poseBow(rig, amount = 0.38) {
  j(rig).spine.rotation.x = amount;
  j(rig).headGroup.rotation.x = amount * 0.5;
}

export function poseYell(rig, t) {
  j(rig).spine.rotation.x = -0.05;
  j(rig).rightArm.shoulder.rotation.set(-1.35 + Math.sin(t * 8.0) * 0.18, 0, 0.35);
  j(rig).leftArm.shoulder.rotation.set(-0.55, 0, -0.35);
}

export function poseHeavyLift(rig, t) {
  const strain = Math.sin(t * 5.2) * 0.04;
  j(rig).hips.position.y = rig.hipHeight - 0.10;
  j(rig).spine.rotation.x = 0.32 + strain;
  j(rig).headGroup.rotation.x = 0.18;
  j(rig).leftLeg.hip.rotation.x = -0.35;
  j(rig).rightLeg.hip.rotation.x = -0.35;
  j(rig).leftLeg.knee.rotation.x = 0.55;
  j(rig).rightLeg.knee.rotation.x = 0.55;
  j(rig).leftArm.shoulder.rotation.set(-1.05 + strain, 0, -0.18);
  j(rig).rightArm.shoulder.rotation.set(-1.05 + strain, 0, 0.18);
  j(rig).leftArm.elbow.rotation.set(-0.28, 0, 0);
  j(rig).rightArm.elbow.rotation.set(-0.28, 0, 0);
}

export function poseAvertWrap(rig, t) {
  j(rig).spine.rotation.x = 0.14;
  j(rig).headGroup.rotation.set(0.18, 0.42, 0.06); // turns face deliberately away
  j(rig).leftArm.shoulder.rotation.set(-0.78 + Math.sin(t * 2.8) * 0.08, 0.12, -0.22);
  j(rig).rightArm.shoulder.rotation.set(-0.75 + Math.cos(t * 2.8) * 0.08, -0.12, 0.22);
}

export function posePullShutter(rig, t) {
  const tug = Math.sin(t * 4.5) * 0.12;
  j(rig).spine.rotation.x = 0.20 + tug * 0.4;
  j(rig).leftArm.shoulder.rotation.set(-1.55 + tug, 0, -0.20);
  j(rig).rightArm.shoulder.rotation.set(-1.55 + tug, 0, 0.20);
  j(rig).leftArm.elbow.rotation.set(-0.22, 0, 0);
  j(rig).rightArm.elbow.rotation.set(-0.22, 0, 0);
}
