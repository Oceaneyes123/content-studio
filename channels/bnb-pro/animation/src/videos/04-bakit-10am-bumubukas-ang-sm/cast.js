import {
  createStorybookStickman,
  createCareerStickman,
  createGroundContactAO,
  addWithFx,
} from '../../../../skills/storybook-toon-stickman/lib/index.js';

/**
 * Remove preset hand prop Groups while keeping the character's mitten Mesh intact.
 */
function clearHandPropGroups(handGroup) {
  for (let i = handGroup.children.length - 1; i >= 0; i--) {
    const child = handGroup.children[i];
    if (child.isGroup) handGroup.remove(child);
  }
}

/**
 * Oversized polished-brass pocket/wrist watch prop with rotating hour & minute hands.
 */
function createBrassWatch(THREE, matLib) {
  const group = new THREE.Group();
  const brassMat = matLib.materials.polishedBrass;
  const inkMat = new THREE.MeshBasicMaterial({ color: 0x12131a });
  const redMat = new THREE.MeshBasicMaterial({ color: 0xc93138 });
  const faceMat = new THREE.MeshBasicMaterial({ color: 0xfff8e7 });

  // Outer brass case
  const body = addWithFx(
    THREE,
    group,
    new THREE.CylinderGeometry(0.145, 0.145, 0.046, 28),
    brassMat,
    { outlineWidth: 0.008 },
  );
  body.rotation.x = Math.PI / 2;

  // Bezel rim ring
  const bezel = addWithFx(
    THREE,
    group,
    new THREE.TorusGeometry(0.142, 0.016, 10, 28),
    brassMat,
    { outlineWidth: 0.005 },
  );
  bezel.position.z = 0.022;

  // Top crown + loop ring
  const crown = addWithFx(
    THREE,
    group,
    new THREE.CylinderGeometry(0.022, 0.022, 0.042, 12),
    brassMat,
    { outlineWidth: 0.004 },
  );
  crown.position.set(0, 0.165, 0);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.007, 8, 16), brassMat);
  ring.position.set(0, 0.205, 0);
  group.add(ring);

  // Cream dial face (unlit matte so time stays legible in every lighting preset)
  const dial = new THREE.Mesh(new THREE.CircleGeometry(0.126, 28), faceMat);
  dial.position.z = 0.025;
  group.add(dial);

  // 12 hour ticks
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const major = i % 3 === 0;
    const tick = new THREE.Mesh(
      new THREE.BoxGeometry(major ? 0.012 : 0.006, major ? 0.026 : 0.015, 0.004),
      inkMat,
    );
    tick.position.set(Math.sin(a) * 0.104, Math.cos(a) * 0.104, 0.028);
    tick.rotation.z = -a;
    group.add(tick);
  }

  // Pivots for hour & minute hands
  const hourPivot = new THREE.Group();
  hourPivot.position.z = 0.032;
  const hourBar = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.068, 0.004), inkMat);
  hourBar.position.y = 0.028;
  hourPivot.add(hourBar);
  group.add(hourPivot);

  const minPivot = new THREE.Group();
  minPivot.position.z = 0.036;
  const minBar = new THREE.Mesh(new THREE.BoxGeometry(0.010, 0.098, 0.004), redMat);
  minBar.position.y = 0.044;
  minPivot.add(minBar);
  group.add(minPivot);

  const pin = new THREE.Mesh(new THREE.CircleGeometry(0.012, 12), brassMat);
  pin.position.z = 0.040;
  group.add(pin);

  function setTime(hours) {
    const hMod = ((hours % 12) + 12) % 12;
    const mFrac = ((hours % 1) + 1) % 1;
    hourPivot.rotation.z = -(hMod / 12) * Math.PI * 2;
    minPivot.rotation.z = -mFrac * Math.PI * 2;
  }
  setTime(9.75);

  return { group, setTime };
}

/**
 * Woven shopping tote held in shopper's left hand.
 */
function createShoppingTote(THREE, matLib) {
  const g = new THREE.Group();
  const bagMat = matLib.makeWovenClothMaterial(0xd99b43, { side: THREE.FrontSide });
  const trimMat = matLib.makeWovenClothMaterial(0x1f5ec2, { side: THREE.FrontSide });

  const body = addWithFx(
    THREE,
    g,
    new THREE.BoxGeometry(0.24, 0.27, 0.12),
    bagMat,
    { outlineWidth: 0.006 },
  );
  body.position.y = -0.18;

  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.245, 0.055, 0.125), trimMat);
  stripe.position.y = -0.12;
  g.add(stripe);

  for (const sz of [-0.04, 0.04]) {
    const strap = new THREE.Mesh(
      new THREE.TorusGeometry(0.075, 0.011, 6, 16, Math.PI),
      trimMat,
    );
    strap.position.set(0, -0.045, sz);
    g.add(strap);
  }
  return g;
}

/**
 * Guard clipboard with paper checklist (attached to guard's leftArm.handGroup).
 */
function createGuardClipboard(THREE, matLib) {
  const g = new THREE.Group();
  const board = addWithFx(
    THREE,
    g,
    new THREE.BoxGeometry(0.18, 0.25, 0.016),
    matLib.materials.weatheredWood,
    { outlineWidth: 0.004 },
  );
  board.position.set(0, 0.04, 0.04);

  const paper = new THREE.Mesh(
    new THREE.BoxGeometry(0.15, 0.21, 0.006),
    new THREE.MeshStandardMaterial({ color: 0xfbfaf4, roughness: 0.85 }),
  );
  paper.position.set(0, 0.036, 0.05);
  g.add(paper);

  const clip = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.025, 0.018),
    matLib.materials.brushedIron,
  );
  clip.position.set(0, 0.145, 0.054);
  g.add(clip);

  // Subtle ink checklist lines
  const lineMat = new THREE.MeshBasicMaterial({ color: 0x263248 });
  for (let i = 0; i < 4; i++) {
    const line = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.008, 0.003), lineMat);
    line.position.set(0.005, 0.095 - i * 0.036, 0.055);
    g.add(line);
  }
  g.rotation.x = -0.35;
  return g;
}

/**
 * Wide push-broom for pre-opening mall crew (`crew2`).
 */
function createPushBroom(THREE, matLib) {
  const g = new THREE.Group();
  // Single rigid broom assembly so the head & bristles stay permanently locked to the handle tip
  const pivot = new THREE.Group();
  pivot.position.set(0.06, -0.02, 0.06);
  pivot.rotation.set(0.45, 0.0, -0.22);

  const handle = addWithFx(
    THREE,
    pivot,
    new THREE.CylinderGeometry(0.018, 0.018, 1.05, 10),
    matLib.materials.weatheredWood,
    { outlineWidth: 0.004 },
  );
  handle.position.set(0, -0.50, 0);

  const head = addWithFx(
    THREE,
    pivot,
    new THREE.BoxGeometry(0.48, 0.06, 0.09),
    new THREE.MeshStandardMaterial({ color: 0xd9822b, roughness: 0.65 }),
    { outlineWidth: 0.005 },
  );
  head.position.set(0, -1.03, 0);

  const bristles = addWithFx(
    THREE,
    pivot,
    new THREE.BoxGeometry(0.46, 0.095, 0.078),
    new THREE.MeshStandardMaterial({ color: 0x2c3042, roughness: 0.92 }),
    { outlineWidth: 0.004 },
  );
  bristles.position.set(0, -1.10, 0);

  g.add(pivot);
  return g;
}

/**
 * Wheeled red steel hand-truck stacked with 3 cardboard delivery crates (placed on floor y = 0).
 */
export function createHandTruckWithCrates(THREE, matLib) {
  const g = new THREE.Group();
  const redSteel = new THREE.MeshStandardMaterial({ color: 0xc93138, roughness: 0.38, metalness: 0.55 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x161820, roughness: 0.88 });
  const crateMat = new THREE.MeshStandardMaterial({ color: 0xc49a6c, roughness: 0.88 });
  const tapeMat = new THREE.MeshBasicMaterial({ color: 0xe6d2ab });

  // Vertical twin rails + handle bar
  for (const sx of [-0.18, 0.18]) {
    const rail = addWithFx(THREE, g, new THREE.CylinderGeometry(0.02, 0.02, 1.18, 10), redSteel, { outlineWidth: 0.004 });
    rail.position.set(sx, 0.68, -0.22);
    rail.rotation.x = -0.14;
  }
  const crossbar = addWithFx(THREE, g, new THREE.CylinderGeometry(0.02, 0.02, 0.42, 10), redSteel, { outlineWidth: 0.004 });
  crossbar.rotation.z = Math.PI / 2;
  crossbar.position.set(0, 1.24, -0.30);

  // Toe plate flush near ground
  const plate = addWithFx(THREE, g, new THREE.BoxGeometry(0.46, 0.028, 0.48), redSteel, { outlineWidth: 0.004 });
  plate.position.set(0, 0.10, 0.02);

  // Wheels resting strictly at y = 0
  const wheels = [];
  for (const sx of [-0.24, 0.24]) {
    const w = addWithFx(THREE, g, new THREE.CylinderGeometry(0.11, 0.11, 0.06, 16), tireMat, { outlineWidth: 0.004 });
    w.rotation.z = Math.PI / 2;
    w.position.set(sx, 0.11, -0.22);
    wheels.push(w);
  }

  // 3 stacked cardboard delivery crates
  const sizes = [
    [0.42, 0.30, 0.38, 0, 0.265, 0.02, 0.0],
    [0.38, 0.26, 0.34, 0.02, 0.545, 0.01, 0.06],
    [0.32, 0.22, 0.28, -0.02, 0.785, 0.0, -0.08],
  ];
  for (const [bw, bh, bd, px, py, pz, ry] of sizes) {
    const box = addWithFx(THREE, g, new THREE.BoxGeometry(bw, bh, bd), crateMat, { outlineWidth: 0.005 });
    box.position.set(px, py, pz);
    box.rotation.y = ry;
    const tape = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.006, 0.04, 0.06), tapeMat);
    tape.position.set(px, py + bh * 0.5 - 0.016, pz);
    tape.rotation.y = ry;
    g.add(tape);
  }

  return { group: g, wheels };
}

/**
 * Create the complete Episode 04 cast (all grounded at y = 0 with contact AO).
 */
export function createEp04Cast(THREE, matLib) {
  // 1. Lead Shopper (villager, male, striped boater hat, chunky warm tunic)
  const shopper = createStorybookStickman(THREE, {
    hat: 'boater',
    hatBandColor: '#EAE4D3',
    shirtColor: '#E07A3D',
    showMustache: true,
    outfit: 'regular-shirt',
  });
  const watch = createBrassWatch(THREE, matLib);
  // Flip X rotation positive so the watch dial faces forward toward the camera during poseTapWatch
  watch.group.position.set(0.02, -0.02, 0.08);
  watch.group.rotation.set(1.12, 0.0, 0.0);
  watch.group.scale.setScalar(1.08);
  shopper.joints.rightArm.handGroup.add(watch.group);

  const tote = createShoppingTote(THREE, matLib);
  tote.position.set(0, -0.02, 0.02);
  shopper.joints.leftArm.handGroup.add(tote);
  const shopperAO = createGroundContactAO(THREE, 0.016);

  // 2. Mall Security Guard (police preset + clipboard + silver whistle lanyard)
  const guard = createCareerStickman(THREE, {
    career: 'police',
    gender: 'male',
    materials: matLib,
    showMustache: true,
  });
  const clipboard = createGuardClipboard(THREE, matLib);
  clipboard.position.set(-0.02, -0.02, 0.04);
  guard.joints.leftArm.handGroup.add(clipboard);

  // Silver whistle on lanyard resting flush on guard chest
  const lanyard = new THREE.Mesh(
    new THREE.TorusGeometry(0.075, 0.005, 6, 18, Math.PI),
    new THREE.MeshBasicMaterial({ color: 0x161820 }),
  );
  lanyard.rotation.z = Math.PI;
  lanyard.position.set(0, 0.145, 0.125);
  guard.joints.chest.add(lanyard);
  const whistle = addWithFx(
    THREE,
    guard.joints.chest,
    new THREE.CapsuleGeometry(0.014, 0.024, 4, 8),
    matLib.materials.brushedIron,
    { outlineWidth: 0.003 },
  );
  whistle.rotation.z = Math.PI / 2;
  whistle.position.set(0, 0.065, 0.142);
  const guardAO = createGroundContactAO(THREE, 0.016);

  // 3. Pre-Opening Crew 1 (engineer pushing delivery hand-truck)
  const crew1 = createCareerStickman(THREE, {
    career: 'engineer',
    gender: 'male',
    materials: matLib,
  });
  clearHandPropGroups(crew1.joints.rightArm.handGroup);
  clearHandPropGroups(crew1.joints.leftArm.handGroup);
  const crew1AO = createGroundContactAO(THREE, 0.016);

  // 4. Pre-Opening Crew 2 (villager sweeping with push-broom)
  const crew2 = createCareerStickman(THREE, {
    career: 'villager',
    gender: 'male',
    materials: matLib,
    shirtColor: '#1FA3A3',
    hat: 'none',
    showMustache: false,
  });
  const broom = createPushBroom(THREE, matLib);
  broom.position.set(0.0, 0.02, 0.04);
  crew2.joints.rightArm.handGroup.add(broom);
  const crew2AO = createGroundContactAO(THREE, 0.016);

  // 5. HVAC Technician (engineer, female, keeps wrench & blueprint!)
  const tech = createCareerStickman(THREE, {
    career: 'engineer',
    gender: 'female',
    materials: matLib,
    hairStyle: 'ponytail',
    hairColor: '#2B2226',
    hairAccentColor: '#F06E1B',
  });
  const techAO = createGroundContactAO(THREE, 0.016);

  // 6. Morning Rush Commuters / Arriving Mall Families (4 distinct career rigs)
  const commuterSpecs = [
    { career: 'teacher', gender: 'female' },
    { career: 'doctor', gender: 'male' },
    { career: 'villager', gender: 'male', shirtColor: '#6A28A8', hat: 'none', showMustache: false },
    { career: 'pilot', gender: 'female' },
  ];
  const commuters = commuterSpecs.map((spec) => {
    const rig = createCareerStickman(THREE, {
      ...spec,
      materials: matLib,
    });
    const ao = createGroundContactAO(THREE, 0.016);
    return { rig, ao };
  });

  return {
    shopper,
    shopperAO,
    watch,
    tote,
    guard,
    guardAO,
    clipboard,
    crew1,
    crew1AO,
    crew2,
    crew2AO,
    broom,
    tech,
    techAO,
    commuters,
  };
}

// ---------------------------------------------------------------------------
// Pure Deterministic Seek-Safe FK Pose Helpers
// ---------------------------------------------------------------------------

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

export function poseBreathing(rig, t, phase = 0) {
  const j = rig.joints;
  j.chest.rotation.x = Math.sin(t * 2.1 + phase) * 0.022;
  j.headGroup.rotation.y = Math.sin(t * 0.85 + phase) * 0.04;
}

export function poseWalk(rig, t, speed = 7.2, amp = 0.48) {
  const j = rig.joints;
  const s = Math.sin(t * speed);
  const c = Math.cos(t * speed);
  j.hips.position.y = rig.hipHeight + Math.abs(s) * 0.036;
  j.spine.rotation.x = 0.06;
  j.leftLeg.hip.rotation.x = s * amp;
  j.rightLeg.hip.rotation.x = -s * amp;
  j.leftLeg.knee.rotation.x = Math.max(0, -c) * 0.45;
  j.rightLeg.knee.rotation.x = Math.max(0, c) * 0.45;
  j.leftArm.shoulder.rotation.x = -s * amp * 0.7;
  j.rightArm.shoulder.rotation.x = s * amp * 0.7;
}

export function poseTapWatch(rig, t) {
  const j = rig.joints;
  const tap = Math.max(0, Math.sin(t * 6.5)) * 0.10;
  j.spine.rotation.x = 0.04;
  j.headGroup.rotation.set(0.14, -0.14, 0.04);
  // Hold watch arm straight forward-ish so the cream brass dial faces camera
  j.rightArm.shoulder.rotation.set(-0.55, -0.18, 0.34);
  j.rightArm.elbow.rotation.set(-0.88, -0.12, 0);
  // Left hand lightly reaches across to tap watch bezel
  j.leftArm.shoulder.rotation.set(-0.72 - tap, 0.32, -0.24);
  j.leftArm.elbow.rotation.set(-0.62 + tap, 0, 0);
}

export function poseShowWatchHappy(rig, t) {
  const j = rig.joints;
  j.chest.rotation.x = -0.04;
  j.headGroup.rotation.set(-0.04, 0.06, 0.04);
  j.rightArm.shoulder.rotation.set(-0.58 + Math.sin(t * 3.5) * 0.04, -0.14, 0.38);
  j.rightArm.elbow.rotation.set(-0.92, -0.08, 0);
  j.leftArm.shoulder.rotation.set(-0.18, 0, -0.45);
  j.leftArm.elbow.rotation.set(-0.22, 0, 0);
}

export function poseCupGlass(rig, t) {
  const j = rig.joints;
  j.spine.rotation.x = 0.18;
  j.headGroup.rotation.set(-0.05, Math.sin(t * 1.6) * 0.12, 0);
  j.leftArm.shoulder.rotation.set(-1.28, 0.22, -0.30);
  j.leftArm.elbow.rotation.set(-0.82, 0, 0);
  j.rightArm.shoulder.rotation.set(-1.28, -0.22, 0.30);
  j.rightArm.elbow.rotation.set(-0.82, 0, 0);
}

export function poseTapPlaque(rig, t) {
  const j = rig.joints;
  const tap = Math.max(0, Math.sin(t * 5.2)) * 0.16;
  j.spine.rotation.x = 0.04;
  j.headGroup.rotation.set(0.02, -0.16, 0);
  // Left hand holds clipboard neatly
  j.leftArm.shoulder.rotation.set(-0.62, 0.18, -0.24);
  j.leftArm.elbow.rotation.set(-0.68, 0, 0);
  // Right hand taps outward toward sign plaque
  j.rightArm.shoulder.rotation.set(-1.05 - tap, 0.25, 0.42);
  j.rightArm.elbow.rotation.set(-0.22, 0, 0);
}

export function posePushCart(rig, t) {
  const j = rig.joints;
  poseWalk(rig, t, 6.2, 0.38);
  j.spine.rotation.x = 0.20;
  j.headGroup.rotation.x = -0.10;
  j.leftArm.shoulder.rotation.set(-1.08, 0.05, -0.16);
  j.leftArm.elbow.rotation.set(-0.20, 0, 0);
  j.rightArm.shoulder.rotation.set(-1.08, -0.05, 0.16);
  j.rightArm.elbow.rotation.set(-0.20, 0, 0);
}

export function poseSweep(rig, t) {
  const j = rig.joints;
  const sway = Math.sin(t * 4.4);
  j.spine.rotation.x = 0.18;
  j.spine.rotation.y = sway * 0.22;
  j.headGroup.rotation.set(0.14, sway * 0.10, 0);
  j.rightArm.shoulder.rotation.set(-0.88 + sway * 0.08, -0.1, 0.22 + sway * 0.18);
  j.rightArm.elbow.rotation.set(-0.42, 0, 0);
  j.leftArm.shoulder.rotation.set(-0.72, 0.18, -0.28 + sway * 0.12);
  j.leftArm.elbow.rotation.set(-0.52, 0, 0);
}

export function poseBriefHuddle(rig, t) {
  const j = rig.joints;
  j.leftArm.shoulder.rotation.set(-0.68, 0.14, -0.24);
  j.leftArm.elbow.rotation.set(-0.72, 0, 0);
  j.rightArm.shoulder.rotation.set(-0.88 + Math.sin(t * 3.8) * 0.14, 0, 0.42);
  j.rightArm.elbow.rotation.set(-0.35 + Math.cos(t * 3.8) * 0.12, 0, 0);
  j.headGroup.rotation.y = Math.sin(t * 1.4) * 0.18;
}

export function poseInspectUp(rig, t) {
  const j = rig.joints;
  j.spine.rotation.x = -0.04;
  j.headGroup.rotation.set(-0.22, Math.sin(t * 0.9) * 0.12, 0);
  j.leftArm.shoulder.rotation.set(-0.55, 0.12, -0.26);
  j.leftArm.elbow.rotation.set(-0.65, 0, 0);
  j.rightArm.shoulder.rotation.set(-1.35 + Math.sin(t * 2.2) * 0.06, -0.12, 0.32);
  j.rightArm.elbow.rotation.set(-0.28, 0, 0);
}

export function poseFlipSign(rig, progress) {
  const j = rig.joints;
  const reach = Math.sin(Math.max(0, Math.min(1, progress)) * Math.PI);
  j.spine.rotation.x = 0.08 * reach;
  j.headGroup.rotation.y = -0.22;
  j.rightArm.shoulder.rotation.set(-0.45 - 1.15 * reach, -0.18, 0.38);
  j.rightArm.elbow.rotation.set(-0.35 + 0.18 * reach, 0, 0);
  j.leftArm.shoulder.rotation.set(-0.58, 0.16, -0.26);
  j.leftArm.elbow.rotation.set(-0.65, 0, 0);
}

export function poseWave(rig, t, hand = 'right') {
  const j = rig.joints;
  const arm = hand === 'right' ? j.rightArm : j.leftArm;
  const sgn = hand === 'right' ? 1 : -1;
  arm.shoulder.rotation.set(-0.14, 0, sgn * 2.25);
  arm.elbow.rotation.set(0, 0, sgn * (0.28 + Math.sin(t * 7.2) * 0.32));
}
