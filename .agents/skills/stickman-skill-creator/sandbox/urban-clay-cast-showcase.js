/**
 * Urban Clay Diorama — 6-Frame Cast & Expression Showcase.
 *   t = 0: Kid basketball player (yellow tee, teal shorts, tsinelas, basketball)
 *   t = 1: Maintenance worker (yellow hardhat, lime hi-vis tee, clipboard)
 *   t = 2: Maintenance worker (white hardhat, lime hi-vis tee, rake)
 *   t = 3: Filipino family trio (dad blue polo, kid yellow tee, mom coral-pink tee + top-bun)
 *   t = 4: Creator w/ blue forearm cast + navy sling & silver buckle at night studio desk
 *   t = 5: Close-up 6-head expression grid (neutral, happy, laugh, talk, focused, surprised)
 */

import { createUrbanClayCharacter, buildBasketballProp } from '../skills/urban-clay-diorama/lib/character.js';
import { createUrbanClayEnvironment } from '../skills/urban-clay-diorama/lib/environments.js';

export function createScene({ THREE, width, height }) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);

  // Neutral-warm cyclorama stage for cast shots (0,1,2,3,5)
  const stageEnv = createUrbanClayEnvironment(THREE, { preset: 'barangay-court-street', seed: 101 });
  scene.add(stageEnv.group);

  // Studio environment solely for creator shot (t = 4)
  const deskEnv = createUrbanClayEnvironment(THREE, { preset: 'creator-desk-night', seed: 202 });
  deskEnv.group.visible = false;
  scene.add(deskEnv.group);

  // Home environment for family shot (t = 3)
  const homeEnv = createUrbanClayEnvironment(THREE, { preset: 'filipino-home-interior', seed: 303 });
  homeEnv.group.visible = false;
  scene.add(homeEnv.group);

  // Expression grid dark studio backdrop (t = 5)
  const gridGroup = new THREE.Group();
  gridGroup.visible = false;
  const gridHemi = new THREE.HemisphereLight(0xeef4fa, 0x706050, 1.0);
  const gridKey = new THREE.DirectionalLight(0xfff1d6, 2.1);
  gridKey.position.set(3, 5, 6);
  const gridRim = new THREE.DirectionalLight(0x9bc4f0, 0.7);
  gridRim.position.set(-4, 3, -4);
  gridGroup.add(gridHemi, gridKey, gridRim);

  const exprList = ['neutral', 'happy', 'laugh', 'talk', 'focused', 'surprised'];
  const gridChars = [];
  for (let i = 0; i < exprList.length; i++) {
    const ch = createUrbanClayCharacter(THREE, {
      age: 'adult',
      gender: i % 2 === 1 ? 'female' : 'male',
      skinTone: i % 3 === 0 ? 0xd89a68 : i % 3 === 1 ? 0xe0a676 : 0xc98a58,
      hairStyle: i % 2 === 1 ? 'top-bun' : i === 2 ? 'bangs-tuft' : 'parted',
      shirtColor: [0x7bb8dc, 0xe88284, 0xf2d25b, 0xcfe041, 0x2b2d33, 0xd44e46][i],
      withContactShadow: false,
      materials: stageEnv.matLib,
    });
    const col = i % 2;
    const row = Math.floor(i / 2);
    // Clean 3x2 headshot/bust grid (hide legs so row shoes never poke through shirts below)
    ch.joints.leftLeg.hip.visible = false;
    ch.joints.rightLeg.hip.visible = false;
    ch.root.position.set((col === 0 ? -0.44 : 0.44), 0.16 - row * 0.92, -row * 0.04);
    ch.applyExpression(exprList[i], 0.5, { autoBlink: false });
    gridGroup.add(ch.root);
    gridChars.push(ch);
  }
  scene.add(gridGroup);

  // Shot 0: Kid basketball player
  const kid = createUrbanClayCharacter(THREE, {
    age: 'child',
    gender: 'male',
    skinTone: 0xd89a68,
    hairStyle: 'bangs-tuft',
    shirtColor: 0xf2d25b,
    pantsColor: 0x2f9e8f,
    pantsStyle: 'shorts',
    footwear: 'tsinelas',
    shoeColor: 0x2d77b8,
    materials: stageEnv.matLib,
  });
  kid.root.position.set(-0.6, 0.01, -0.3);
  kid.setPose({
    rightShoulder: [-0.45, 0, 0.28],
    rightElbow: [-0.75, 0, 0],
    leftShoulder: [-0.15, 0, -0.58],
    leftElbow: [-0.35, 0, 0],
    leftHip: [-0.18, 0, -0.05],
    leftKnee: [0.22, 0, 0],
  });
  kid.applyExpression('laugh', 0.4, { autoBlink: false });
  const kidBall = buildBasketballProp(THREE, stageEnv.matLib, 0.13);
  kidBall.position.set(-0.46, 0.14, 0.08);
  kid.root.visible = false;
  kidBall.visible = false;
  scene.add(kid.root, kidBall);

  // Shot 1: Maintenance worker yellow hardhat + clipboard
  const worker1 = createUrbanClayCharacter(THREE, {
    age: 'adult',
    gender: 'male',
    skinTone: 0xc98a58,
    hairStyle: 'short-crop',
    hat: 'hardhat-yellow',
    shirtColor: 0xcfe041,
    pantsColor: 0x3b3530,
    pantsStyle: 'pants',
    footwear: 'sneakers',
    prop: 'clipboard',
    materials: stageEnv.matLib,
  });
  worker1.root.position.set(2.95, 0.14, -1.6);
  worker1.setPose({
    leftShoulder: [-0.55, 0, -0.18],
    leftElbow: [-1.15, 0.25, 0.42],
    rightShoulder: [-0.62, 0, 0.2],
    rightElbow: [-1.1, -0.25, -0.38],
  });
  worker1.applyExpression('happy', 0.6, { autoBlink: false });
  worker1.root.visible = false;
  scene.add(worker1.root);

  // Shot 2: Maintenance worker white hardhat + rake
  const worker2 = createUrbanClayCharacter(THREE, {
    age: 'adult',
    gender: 'male',
    skinTone: 0xd89a68,
    hairStyle: 'short-crop',
    hat: 'hardhat-white',
    shirtColor: 0xcfe041,
    pantsColor: 0x34465d,
    pantsStyle: 'pants',
    footwear: 'sneakers',
    prop: 'rake',
    materials: stageEnv.matLib,
  });
  worker2.root.position.set(4.85, 0.0, 0.2);
  worker2.root.rotation.y = -0.32;
  worker2.setPose({
    spineRot: [0.18, -0.16, 0],
    headRot: [0.16, 0.08, 0],
    // Right arm lower grip + left arm upper grip holding rake handle diagonally away from chin
    rightShoulder: [-0.72, -0.1, -0.22],
    rightElbow: [-0.52, 0.12, 0.18],
    leftShoulder: [-0.86, 0.14, 0.18],
    leftElbow: [-0.54, -0.18, 0.14],
    leftHip: [-0.14, 0, 0],
    leftKnee: [0.2, 0, 0],
    rightHip: [0.18, 0, 0],
    rightKnee: [0.16, 0, 0],
  });
  worker2.applyExpression('focused', 0.6, { autoBlink: false });
  worker2.root.visible = false;
  scene.add(worker2.root);

  // Shot 3: Filipino family trio at dining table
  const dad = createUrbanClayCharacter(THREE, {
    age: 'adult',
    gender: 'male',
    skinTone: 0xc98a58,
    hairStyle: 'parted',
    shirtStyle: 'polo',
    shirtColor: 0x7bb8dc,
    pantsColor: 0x24344d,
    watch: true,
    prop: 'spoon',
    materials: homeEnv.matLib,
  });
  dad.root.position.set(-0.78, 0.0, -0.38);
  dad.root.rotation.y = 0.68;
  dad.setPose({
    hipY: dad.hipHeight - 0.16,
    leftHip: [-1.45, 0, 0], leftKnee: [1.45, 0, 0],
    rightHip: [-1.45, 0, 0], rightKnee: [1.45, 0, 0],
    rightShoulder: [-0.72, 0, 0.25], rightElbow: [-0.95, 0, 0],
    leftShoulder: [-0.52, 0, -0.25], leftElbow: [-0.78, 0, 0],
  });
  dad.applyExpression('happy', 0.5, { autoBlink: false });

  const famKid = createUrbanClayCharacter(THREE, {
    age: 'child',
    gender: 'male',
    skinTone: 0xd89a68,
    hairStyle: 'bangs-tuft',
    shirtColor: 0xf2d25b,
    pantsColor: 0x2f9e8f,
    pantsStyle: 'shorts',
    materials: homeEnv.matLib,
  });
  famKid.root.position.set(-0.02, 0.18, -0.92);
  famKid.setPose({
    leftShoulder: [-0.62, 0, -0.2], leftElbow: [-0.65, 0, 0],
    rightShoulder: [-0.62, 0, 0.2], rightElbow: [-0.65, 0, 0],
  });
  famKid.applyExpression('laugh', 0.5, { autoBlink: false });

  const mom = createUrbanClayCharacter(THREE, {
    age: 'adult',
    gender: 'female',
    skinTone: 0xe0a676,
    hairStyle: 'top-bun',
    shirtColor: 0xe88284,
    shirtTrimColor: 0x241f1d,
    pantsColor: 0x3b4856,
    earrings: true,
    showLashes: true,
    materials: homeEnv.matLib,
  });
  mom.root.position.set(0.78, 0.0, -0.38);
  mom.root.rotation.y = -0.68;
  mom.setPose({
    hipY: mom.hipHeight - 0.16,
    leftHip: [-1.45, 0, 0], leftKnee: [1.45, 0, 0],
    rightHip: [-1.45, 0, 0], rightKnee: [1.45, 0, 0],
    leftShoulder: [-0.72, 0, -0.25], leftElbow: [-0.95, 0, 0],
    rightShoulder: [-0.52, 0, 0.25], rightElbow: [-0.78, 0, 0],
  });
  mom.applyExpression('happy', 0.5, { autoBlink: false });
  dad.root.visible = false;
  famKid.root.visible = false;
  mom.root.visible = false;
  scene.add(dad.root, famKid.root, mom.root);

  // Shot 4: Creator w/ blue forearm cast & navy sling w/ silver buckle at night desk
  const creator = createUrbanClayCharacter(THREE, {
    age: 'adult',
    gender: 'male',
    skinTone: 0xd89a68,
    hairStyle: 'short-crop',
    shirtColor: 0x2b2d33,
    pantsColor: 0xa3a098,
    armCast: true,
    withContactShadow: false,
    materials: deskEnv.matLib,
  });
  creator.root.position.set(0.32, 0.02, 1.05);
  creator.root.rotation.y = Math.PI;
  creator.setPose({
    hipY: creator.hipHeight - 0.14,
    leftHip: [-1.48, 0, 0], leftKnee: [1.48, 0, 0],
    rightHip: [-1.48, 0, 0], rightKnee: [1.48, 0, 0],
    // Cast arm (character's right = leftArm) cradled cleanly in navy sling horizontally across chest
    leftShoulder: [-0.46, 0.08, -0.06],
    leftElbow: [-1.48, 0.22, 1.44],
    // Free typing hand reaching forward to mechanical keyboard
    rightShoulder: [-0.92, 0, 0.06],
    rightElbow: [-0.45, 0, -0.14],
  });
  creator.applyExpression('happy', 0.4, { autoBlink: false });
  creator.root.visible = false;
  scene.add(creator.root);

  function renderAt(t = 0) {
    const idx = Math.max(0, Math.min(5, Math.round(t)));

    stageEnv.group.visible = idx === 0 || idx === 1 || idx === 2;
    homeEnv.group.visible = idx === 3;
    deskEnv.group.visible = idx === 4;
    gridGroup.visible = idx === 5;

    kid.root.visible = idx === 0;
    kidBall.visible = idx === 0;
    worker1.root.visible = idx === 1;
    worker2.root.visible = idx === 2;
    dad.root.visible = idx === 3;
    famKid.root.visible = idx === 3;
    mom.root.visible = idx === 3;
    creator.root.visible = idx === 4;

    if (idx === 0) {
      stageEnv.applyToScene(scene);
      camera.position.set(-0.45, 0.96, 2.35);
      camera.lookAt(-0.6, 0.72, -0.3);
    } else if (idx === 1) {
      stageEnv.applyToScene(scene);
      camera.position.set(2.95, 1.38, 1.35);
      camera.lookAt(2.95, 1.05, -1.6);
    } else if (idx === 2) {
      stageEnv.applyToScene(scene);
      camera.position.set(4.15, 1.35, 3.15);
      camera.lookAt(4.85, 0.92, 0.2);
    } else if (idx === 3) {
      homeEnv.applyToScene(scene);
      camera.position.set(0.0, 1.98, 4.35);
      camera.lookAt(0.0, 1.08, -0.38);
    } else if (idx === 4) {
      deskEnv.applyToScene(scene);
      deskEnv.update(1.4);
      // Clear of foreground tower: full head, matte hair, blue cast, curved sling + silver buckle, keyboard, glowing bokeh
      camera.position.set(-0.08, 1.54, -0.68);
      camera.lookAt(0.32, 1.18, 0.98);
    } else {
      scene.background = new THREE.Color(0x1f2d3a);
      scene.environment = stageEnv.matLib.envMap;
      scene.fog = null;
      // Clean 3x2 headshot/bust grid framing with generous margin around every face
      camera.position.set(0.0, 0.68, 4.45);
      camera.lookAt(0.0, 0.64, 0.0);
    }
  }

  return {
    scene,
    camera,
    renderAt,
    meta: { duration: 5.0, width, height },
  };
}
