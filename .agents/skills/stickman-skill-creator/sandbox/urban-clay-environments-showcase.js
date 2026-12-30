/**
 * Urban Clay Diorama — 4-Environment Visual QA Showcase (8 frames, 2 angles per preset).
 *   t = 0: barangay-court-street (court angle w/ kids)
 *   t = 1: barangay-court-street (sidewalk/street angle w/ maintenance workers)
 *   t = 2: diorama-cutaway       (isometric hero cutaway angle)
 *   t = 3: diorama-cutaway       (low cistern & drainage pipe close-up)
 *   t = 4: filipino-home-interior (family dinner medium shot)
 *   t = 5: filipino-home-interior (wide room view w/ clock, window, portrait, sofa)
 *   t = 6: creator-desk-night    (over-desk Manila miniature skyway angle)
 *   t = 7: creator-desk-night    (studio wide angle w/ parol, sticky notes & creator)
 */

import { createUrbanClayCharacter } from '../skills/urban-clay-diorama/lib/character.js';
import { createUrbanClayEnvironment } from '../skills/urban-clay-diorama/lib/environments.js';
import { createHudCard, createHoloRing } from '../skills/urban-clay-diorama/lib/graphics.js';

export function createScene({ THREE, width, height }) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 120);

  const envCourt = createUrbanClayEnvironment(THREE, { preset: 'barangay-court-street', seed: 101 });
  const envCut = createUrbanClayEnvironment(THREE, { preset: 'diorama-cutaway', seed: 202 });
  const envHome = createUrbanClayEnvironment(THREE, { preset: 'filipino-home-interior', seed: 303 });
  const envDesk = createUrbanClayEnvironment(THREE, { preset: 'creator-desk-night', seed: 404 });

  // Populate court with maintenance workers & HUD pill
  const w1 = createUrbanClayCharacter(THREE, {
    age: 'adult',
    gender: 'male',
    hat: 'hardhat-yellow',
    shirtColor: 0xcfe041,
    pantsColor: 0x3b3530,
    footwear: 'sneakers',
    prop: 'clipboard',
    materials: envCourt.matLib,
  });
  w1.root.position.set(2.9, 0.14, -2.0);
  w1.setPose({ leftShoulder: [-0.5, 0, -0.2], leftElbow: [-1.1, 0.2, 0.4] });
  w1.applyExpression('happy', 0.3, { autoBlink: false });
  envCourt.group.add(w1.root);

  const w2 = createUrbanClayCharacter(THREE, {
    age: 'adult',
    gender: 'male',
    hat: 'hardhat-white',
    shirtColor: 0xcfe041,
    pantsColor: 0x34465d,
    footwear: 'sneakers',
    prop: 'rake',
    materials: envCourt.matLib,
  });
  w2.root.position.set(4.85, 0.0, 0.35);
  w2.root.rotation.y = -0.35;
  w2.setPose({ spineRot: [0.22, -0.1, 0], rightShoulder: [-0.85, 0, 0.2], rightElbow: [-0.5, 0, 0] });
  w2.applyExpression('focused', 0.3, { autoBlink: false });
  envCourt.group.add(w2.root);

  const courtCard = createHudCard(THREE, {
    title: 'MAAYOS NA DRAINAGE',
    subtitle: 'Regular na maintenance',
    badge: 'icon',
    width: 2.0,
    height: 0.48,
  });
  courtCard.position.set(3.85, 2.75, -0.8);
  envCourt.group.add(courtCard);

  const holo = createHoloRing(THREE, { radius: 1.55 });
  holo.position.set(-2.2, 0.02, -2.5);
  envCourt.group.add(holo);

  // Sponge city HUD pill
  const spongeCard = createHudCard(THREE, {
    title: 'KONSEPTO: SPONGE CITY',
    accentHex: '#F2C94C',
    dashedBorder: true,
    width: 3.1,
    height: 0.56,
  });
  spongeCard.position.set(0.0, 3.25, 0.0);
  envCut.group.add(spongeCard);

  // Populate Filipino home with family
  const dad = createUrbanClayCharacter(THREE, {
    age: 'adult', gender: 'male', hairStyle: 'parted', shirtStyle: 'polo', shirtColor: 0x7bb8dc, pantsColor: 0x24344d, watch: true, materials: envHome.matLib,
  });
  dad.root.position.set(-0.78, 0, -0.36);
  dad.root.rotation.y = 0.68;
  dad.setPose({ hipY: dad.hipHeight - 0.16, leftHip: [-1.45, 0, 0], leftKnee: [1.45, 0, 0], rightHip: [-1.45, 0, 0], rightKnee: [1.45, 0, 0], rightShoulder: [-0.65, 0, 0.2], rightElbow: [-0.85, 0, 0] });
  dad.applyExpression('happy', 0.4, { autoBlink: false });
  envHome.group.add(dad.root);

  const kid = createUrbanClayCharacter(THREE, {
    age: 'child', gender: 'male', hairStyle: 'bangs-tuft', shirtColor: 0xf2d25b, pantsColor: 0x2f9e8f, pantsStyle: 'shorts', materials: envHome.matLib,
  });
  kid.root.position.set(0.0, 0.18, -0.92);
  kid.applyExpression('laugh', 0.4, { autoBlink: false });
  envHome.group.add(kid.root);

  const mom = createUrbanClayCharacter(THREE, {
    age: 'adult', gender: 'female', hairStyle: 'top-bun', shirtColor: 0xe88284, shirtTrimColor: 0x241f1d, earrings: true, showLashes: true, materials: envHome.matLib,
  });
  mom.root.position.set(0.78, 0, -0.36);
  mom.root.rotation.y = -0.68;
  mom.setPose({ hipY: mom.hipHeight - 0.16, leftHip: [-1.45, 0, 0], leftKnee: [1.45, 0, 0], rightHip: [-1.45, 0, 0], rightKnee: [1.45, 0, 0], leftShoulder: [-0.65, 0, -0.2], leftElbow: [-0.85, 0, 0] });
  mom.applyExpression('happy', 0.4, { autoBlink: false });
  envHome.group.add(mom.root);

  // Populate creator desk with cast-wearing creator
  const creator = createUrbanClayCharacter(THREE, {
    age: 'adult', gender: 'male', hairStyle: 'short-crop', shirtColor: 0x2b2d33, pantsColor: 0xa3a098, armCast: true, withContactShadow: false, materials: envDesk.matLib,
  });
  creator.root.position.set(0.35, 0.02, 1.02);
  creator.root.rotation.y = Math.PI;
  creator.setPose({
    hipY: creator.hipHeight - 0.14,
    leftHip: [-1.48, 0, 0], leftKnee: [1.48, 0, 0],
    rightHip: [-1.48, 0, 0], rightKnee: [1.48, 0, 0],
    leftShoulder: [-0.36, 0, -0.26], leftElbow: [-1.18, 0.42, 0.88],
    rightShoulder: [-0.9, 0, 0.08], rightElbow: [-0.45, 0, -0.15],
  });
  creator.applyExpression('happy', 0.4, { autoBlink: false });
  envDesk.group.add(creator.root);

  const envs = [envCourt, envCut, envHome, envDesk];
  for (const e of envs) scene.add(e.group);

  function renderAt(t = 0) {
    const idx = Math.max(0, Math.min(7, Math.round(t)));
    const envIdx = Math.floor(idx / 2);

    envs.forEach((e, i) => {
      e.group.visible = i === envIdx;
    });
    envs[envIdx].applyToScene(scene);

    if (idx === 0) {
      envCourt.update(1.0);
      holo.userData.update(1.0);
      courtCard.visible = false;
      camera.position.set(-0.2, 2.25, 4.8);
      camera.lookAt(-2.6, 1.25, -4.5);
    } else if (idx === 1) {
      envCourt.update(1.0);
      courtCard.visible = true;
      camera.position.set(4.15, 1.88, 6.25);
      camera.lookAt(3.92, 1.15, -0.75);
      courtCard.lookAt(camera.position);
    } else if (idx === 2) {
      envCut.update(1.2);
      spongeCard.visible = true;
      camera.position.set(6.4, 5.1, 9.2);
      camera.lookAt(0.0, 0.25, 0.0);
      spongeCard.lookAt(camera.position);
    } else if (idx === 3) {
      envCut.update(2.4);
      spongeCard.visible = false;
      camera.position.set(3.2, -0.3, 5.2);
      camera.lookAt(0.3, -0.78, 0.8);
    } else if (idx === 4) {
      envHome.update(1.0);
      camera.position.set(0.0, 1.88, 4.15);
      camera.lookAt(0.0, 1.05, -0.3);
    } else if (idx === 5) {
      envHome.update(1.0);
      camera.position.set(-0.65, 1.88, 4.95);
      camera.lookAt(0.1, 1.38, -2.5);
    } else if (idx === 6) {
      envDesk.update(1.6);
      camera.position.set(-0.62, 1.32, 1.85);
      camera.lookAt(-0.72, 0.88, -0.2);
    } else {
      envDesk.update(2.1);
      camera.position.set(-0.9, 1.82, 3.85);
      camera.lookAt(0.15, 1.28, -0.35);
    }
  }

  return {
    scene,
    camera,
    renderAt,
    meta: { duration: 7.0, width, height },
  };
}
