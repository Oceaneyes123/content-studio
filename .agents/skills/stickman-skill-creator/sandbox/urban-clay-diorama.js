/**
 * Urban Clay Diorama — Hero Vertical Slice (`barangay-court-street`).
 * Supports camera presets: 'front', 'three-quarter', 'side', 'shot'
 * Animated deterministic timeline of kids playing basketball on the barangay court.
 */

import { createUrbanClayCharacter, buildBasketballProp } from '../skills/urban-clay-diorama/lib/character.js';
import { createUrbanClayEnvironment } from '../skills/urban-clay-diorama/lib/environments.js';
import { createHoloRing, createHudCard } from '../skills/urban-clay-diorama/lib/graphics.js';
import { evaluateExpressionTimeline } from '../skills/urban-clay-diorama/lib/expressions.js';

export function createScene({ THREE, width, height }) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 120);

  const env = createUrbanClayEnvironment(THREE, { preset: 'barangay-court-street', seed: 1042 });
  env.applyToScene(scene);
  scene.add(env.group);

  // Hero kid dribbling (matches us1 frame_009!)
  const heroKid = createUrbanClayCharacter(THREE, {
    age: 'child',
    gender: 'male',
    skinTone: 0xd89a68,
    hairStyle: 'bangs-tuft',
    shirtColor: 0xf2d25b,
    pantsColor: 0x2f9e8f,
    pantsStyle: 'shorts',
    footwear: 'tsinelas',
    shoeColor: 0x2d77b8,
    materials: env.matLib,
  });
  heroKid.root.position.set(-0.6, 0.01, -0.35);
  scene.add(heroKid.root);

  // Background friend in red tee chasing
  const friendKid = createUrbanClayCharacter(THREE, {
    age: 'child',
    gender: 'male',
    skinTone: 0xc98a58,
    hairStyle: 'bangs-tuft',
    shirtColor: 0xd44e46,
    pantsColor: 0x24344d,
    pantsStyle: 'shorts',
    footwear: 'tsinelas',
    shoeColor: 0x2d77b8,
    materials: env.matLib,
  });
  friendKid.root.position.set(-1.35, 0.01, -2.05);
  friendKid.root.rotation.y = 0.28;
  scene.add(friendKid.root);

  // Free bouncing basketball on court floor
  const ballRadius = 0.135;
  const basketball = buildBasketballProp(THREE, env.matLib, ballRadius);
  scene.add(basketball);

  // Ground contact shadow beneath bouncing ball
  const ballShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.42, 0.42),
    env.matLib.contactShadowMat
  );
  ballShadow.rotation.x = -Math.PI / 2;
  ballShadow.position.y = 0.015;
  scene.add(ballShadow);

  // Subtle cyan holographic ring around court zone (like us1 frame_001)
  const holoRing = createHoloRing(THREE, { radius: 1.48, color: 0x4ce0ff });
  holoRing.position.set(-0.6, 0.018, -0.35);
  scene.add(holoRing);

  // Compact navy/gold HUD status pill floating cleanly high in shot
  const hudCard = createHudCard(THREE, {
    title: 'BRGY. COURT — SPONGE DEMO',
    subtitle: 'Soft-matte clay PBR • Zero ink outlines',
    accentHex: '#F2C94C',
    dashedBorder: true,
    width: 1.72,
    height: 0.42,
  });
  hudCard.position.set(-0.6, 2.38, -0.35);
  scene.add(hudCard);

  const heroExprs = [
    { t: 0.0, expr: 'laugh' },
    { t: 1.0, expr: 'happy' },
    { t: 1.8, expr: 'laugh' },
    { t: 2.6, expr: 'surprised' },
  ];

  function renderAt(t = 0, { cameraPreset = 'shot' } = {}) {
    env.update(t);
    holoRing.userData.update(t);

    // Deterministic bounce cycle
    const dribblePhase = Math.abs(Math.sin(t * 4.4));
    const ballY = ballRadius + 0.01 + dribblePhase * 0.48;
    basketball.position.set(-0.48, ballY, 0.02);
    basketball.rotation.x = t * 5.2;
    ballShadow.position.set(-0.48, 0.015, 0.02);
    const sScale = 1.0 - dribblePhase * 0.35;
    ballShadow.scale.set(sScale, sScale, 1);

    // Hero playful dribble pose
    const bob = Math.sin(t * 4.4) * 0.025;
    heroKid.setPose({
      hipY: heroKid.hipHeight - 0.03 + bob,
      spineRot: [0.1, Math.sin(t * 2.2) * 0.08, 0.03],
      headRot: [-0.06, Math.sin(t * 1.5) * 0.1, -0.04],
      rightShoulder: [-0.58 - dribblePhase * 0.25, 0, 0.28],
      rightElbow: [-0.72 + dribblePhase * 0.3, 0, 0],
      leftShoulder: [-0.25, 0, -0.68],
      leftElbow: [-0.35, 0, 0],
      leftHip: [-0.26, 0, -0.04],
      leftKnee: [0.32, 0, 0],
      rightHip: [0.18, 0, 0.05],
      rightKnee: [0.22, 0, 0],
    });
    heroKid.applyExpression(evaluateExpressionTimeline(heroExprs, t), t, { autoBlink: false });

    // Friend running happily behind
    const run = Math.sin(t * 5.6);
    friendKid.setPose({
      hipY: friendKid.hipHeight - 0.02 + Math.abs(run) * 0.03,
      spineRot: [0.14, -run * 0.12, 0],
      rightShoulder: [-0.5 + run * 0.45, 0, 0.42],
      rightElbow: [-0.5, 0, 0],
      leftShoulder: [-0.5 - run * 0.45, 0, -0.42],
      leftElbow: [-0.5, 0, 0],
      leftHip: [run * 0.42, 0, 0],
      leftKnee: [Math.max(0, -run) * 0.55, 0, 0],
      rightHip: [-run * 0.42, 0, 0],
      rightKnee: [Math.max(0, run) * 0.55, 0, 0],
    });
    friendKid.applyExpression('happy', t, { blinkOffset: 1.4 });

    // Camera presets
    const cx = -0.6;
    const cy = 0.85;
    const cz = -0.35;
    if (cameraPreset === 'front') {
      camera.position.set(cx, 1.0, cz + 3.0);
      camera.lookAt(cx, 0.82, cz);
      hudCard.visible = false;
    } else if (cameraPreset === 'three-quarter') {
      camera.position.set(cx - 1.65, 1.25, cz + 2.65);
      camera.lookAt(cx, 0.82, cz);
      hudCard.visible = false;
    } else if (cameraPreset === 'side') {
      // View from open court (-X) side so chain-link fence never crosses lens!
      camera.position.set(cx - 2.95, 1.02, cz + 0.12);
      camera.lookAt(cx, 0.82, cz);
      hudCard.visible = false;
    } else {
      // 'shot' — dynamic hero low-angle action framing matching us1 frame_009
      const drift = Math.sin(t * 0.85) * 0.28;
      camera.position.set(cx + 0.35 + drift, 1.18, cz + 3.15);
      camera.lookAt(cx - 0.1, 0.96, cz - 0.4);
      hudCard.visible = true;
      hudCard.lookAt(camera.position);
    }
  }

  return {
    scene,
    camera,
    renderAt,
    meta: { duration: 3.0, width, height, preset: 'barangay-court-street' },
  };
}
