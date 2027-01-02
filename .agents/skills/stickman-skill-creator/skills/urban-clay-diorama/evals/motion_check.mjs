import assert from 'node:assert/strict';
import * as THREE from '../../../../channels/unwritten-stories/node_modules/three/build/three.module.js';
import { createUrbanClayCharacter } from '../lib/character.js';
import {
  EXPRESSIONS,
  EXPRESSION_NAMES,
  applyExpression,
} from '../lib/expressions.js';
import {
  evaluateWalk,
  evaluateRun,
  turnToFace,
  sitPose,
  crouchPose,
  kneelPose,
  lieSupinePose,
  actPhoneTap,
  actPhoneCall,
  actWrite,
  actDraw,
  actHandOff,
  actHug,
  blendPose,
  evaluatePoseTimeline,
  measureFootGrounding,
  measureHandPropDistance,
} from '../lib/motion.js';

// Minimal DOM canvas stub so materials.js canvas textures construct cleanly in Node
function makeCtx() {
  const grad = { addColorStop() {} };
  return {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    lineCap: '',
    font: '',
    textAlign: 'left',
    globalAlpha: 1,
    fillRect() {},
    strokeRect() {},
    clearRect() {},
    beginPath() {},
    closePath() {},
    moveTo() {},
    lineTo() {},
    arc() {},
    ellipse() {},
    roundRect() {},
    quadraticCurveTo() {},
    bezierCurveTo() {},
    fill() {},
    stroke() {},
    fillText() {},
    save() {},
    restore() {},
    translate() {},
    rotate() {},
    scale() {},
    createLinearGradient: () => grad,
    createRadialGradient: () => grad,
    getImageData: (_, __, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
    putImageData() {},
  };
}
if (!globalThis.document) {
  globalThis.document = {
    createElement: () => ({
      width: 256,
      height: 256,
      getContext: () => makeCtx(),
    }),
  };
}

const results = [];
const check = (name, fn) => {
  fn();
  results.push({ name, passed: true });
};

const adult = createUrbanClayCharacter(THREE, { age: 'adult', gender: 'male', watch: true });
const elder = createUrbanClayCharacter(THREE, { age: 'elder', gender: 'male', glasses: true, shirtStyle: 'cardigan' });
const baby = createUrbanClayCharacter(THREE, { age: 'baby', gender: 'female' });
const child = createUrbanClayCharacter(THREE, { age: 'child', gender: 'female' });

check('expressions-presets-and-headTilt', () => {
  for (const name of ['worried', 'guilty', 'crying', 'forcedSmile', 'sleep', 'skeptical']) {
    assert.ok(EXPRESSION_NAMES.includes(name), `Missing preset ${name}`);
    assert.ok(EXPRESSIONS[name], `Missing preset definition ${name}`);
  }
  adult.setPose({ headRot: [0, 0, 0.02] });
  applyExpression(adult.face, 'guilty', 0.5, { autoBlink: false });
  assert.ok(Math.abs(adult.face.headGroup.rotation.z - (0.02 + EXPRESSIONS.guilty.headTilt)) < 1e-5, 'headTilt not applied idempotently');
  // Repeat call must not accumulate drift
  applyExpression(adult.face, 'guilty', 0.5, { autoBlink: false });
  assert.ok(Math.abs(adult.face.headGroup.rotation.z - (0.02 + EXPRESSIONS.guilty.headTilt)) < 1e-5, 'headTilt drifted on repeat call');
});

check('expressions-gaze-alias-and-auto-talk', () => {
  applyExpression(adult.face, 'neutral', 0.2, { autoBlink: false, lookX: 0, lookY: 0 });
  const eyeX0 = adult.face.leftEye.group.position.x;
  applyExpression(adult.face, 'neutral', 0.2, { autoBlink: false, gazeX: 0.8, gazeY: 0.5 });
  const eyeX1 = adult.face.leftEye.group.position.x;
  assert.ok(Math.abs(eyeX1 - eyeX0) > 0.004, 'gazeX alias did not move eyes');

  const mouthState = () => ({
    mode: adult.face.oMouthGroup.visible ? 'o' : adult.face.laughGroup.visible ? 'laugh' : 'smile',
    sy: adult.face.oMouthGroup.visible
      ? adult.face.oMouthGroup.scale.y
      : adult.face.laughGroup.visible
        ? adult.face.laughGroup.scale.y
        : adult.face.smileMesh.scale.y,
  });
  applyExpression(adult.face, 'talk', 0.1, { autoBlink: false });
  const m0 = mouthState();
  applyExpression(adult.face, 'talk', 0.35, { autoBlink: false });
  const m1 = mouthState();
  assert.ok(m0.mode !== m1.mode || Math.abs(m1.sy - m0.sy) > 0.05, `talk did not auto-animate mouth: ${JSON.stringify([m0, m1])}`);

  // Tears visible on crying
  applyExpression(adult.face, 'crying', 0.4, { autoBlink: false });
  assert.ok(adult.face.tears.some((d) => d.visible), 'crying did not show tears');
  // Sleep keeps lids closed
  applyExpression(adult.face, 'sleep', 1.2, { autoBlink: true });
  assert.ok(adult.face.leftBlinkLid.visible, 'sleep did not keep eyes closed');
});

check('character-chest-split-wrists-ankles-grips', () => {
  const handPosA = new THREE.Vector3();
  const handPosB = new THREE.Vector3();
  adult.setPose({ chestRot: [0, 0, 0], rightWrist: [0, 0, 0], rightAnkle: [0, 0, 0], rightGrip: 'open' });
  adult.root.updateMatrixWorld(true);
  adult.joints.rightArm.hand.getWorldPosition(handPosA);
  const fOpen = adult.joints.rightArm.handRig.fingers[0].rotation.x;

  adult.setPose({ chestRot: [0, 0.5, 0], rightWrist: [0.3, 0, 0], rightAnkle: [-0.2, 0, 0], rightGrip: 'fist' });
  adult.root.updateMatrixWorld(true);
  adult.joints.rightArm.hand.getWorldPosition(handPosB);
  const fFist = adult.joints.rightArm.handRig.fingers[0].rotation.x;

  assert.ok(handPosA.distanceTo(handPosB) > 0.05, 'chestRot did not twist shoulder/arm');
  assert.ok(Math.abs(fFist - fOpen) > 0.8, 'grip preset did not curl fingers');
  assert.ok(Math.abs(adult.joints.rightLeg.ankle.rotation.x + 0.2) < 1e-5, 'ankle control failed');
  assert.strictEqual(adult.joints.anatomical.leftArm, adult.joints.rightArm, 'anatomical alias mismatch');
  assert.ok(baby.height < child.height && child.height < elder.height, 'age proportion ordering invalid');
});

check('motion-joint-deltas-walk-run-actions', () => {
  const wA = evaluateWalk(adult, { from: [0, 0, 0], to: [2, 0, 0], p: 0.25, t: 0.4 });
  const wB = evaluateWalk(adult, { from: [0, 0, 0], to: [2, 0, 0], p: 0.55, t: 0.9 });
  assert.ok(Math.abs(wA.pose.leftHip[0] - wB.pose.leftHip[0]) > 0.2, 'walk cycle has insufficient leg delta');

  const rA = evaluateRun(adult, { from: [0, 0, 0], to: [3, 0, 0], p: 0.30, t: 0.3 });
  const rB = evaluateRun(adult, { from: [0, 0, 0], to: [3, 0, 0], p: 0.42, t: 0.6 });
  assert.ok(Math.abs(rA.pose.leftHip[0] - rB.pose.leftHip[0]) > 0.4, 'run cycle has insufficient leg delta');

  const t0 = turnToFace(adult, 0, Math.PI / 2, 0.25);
  assert.ok(Math.abs(t0.headYaw) > 0.05 || Math.abs(t0.chestYaw) > 0.05, 'turnToFace stagger failed');

  const tap0 = actPhoneTap(0.1, 0.1);
  const tap1 = actPhoneTap(0.48, 0.48);
  assert.ok(Math.abs(tap0.leftShoulder[0] - tap1.leftShoulder[0]) > 0.08, 'actPhoneTap missing motion');

  const wr0 = actWrite(0.1, 0.1);
  const wr1 = actWrite(0.5, 0.35);
  assert.ok(Math.hypot(wr0.rightWrist[0] - wr1.rightWrist[0], wr0.rightWrist[1] - wr1.rightWrist[1]) > 0.08, 'actWrite missing wrist motion');

  const dr0 = actDraw(0.1, 0.1, child);
  const dr1 = actDraw(0.5, 0.32, child);
  assert.ok(Math.abs(dr0.rightElbow[0] - dr1.rightElbow[0]) > 0.08, 'actDraw missing stroke motion');

  const call0 = actPhoneCall(0.0, 0.0, { dropping: true });
  const call1 = actPhoneCall(1.0, 1.0, { dropping: true });
  assert.ok(Math.abs(call0.rightShoulder[0] - call1.rightShoulder[0]) > 0.5, 'actPhoneCall missing drop arc');

  const h0 = actHug(adult, child, 0.0, 0.0);
  const h1 = actHug(adult, child, 1.0, 1.0);
  assert.ok(h1.hugProgress > h0.hugProgress + 0.8, 'actHug did not converge');

  const blended = blendPose(crouchPose(adult, 0), kneelPose(adult), 0.5);
  assert.ok(blended.hipY < adult.hipHeight, 'blendPose did not lower hipY');
  const tl = evaluatePoseTimeline(
    [
      { t: 0, pose: crouchPose(adult, 0) },
      { t: 1, pose: crouchPose(adult, 1), ease: 'inOut' },
    ],
    0.5
  );
  assert.ok(tl.hipY < adult.hipHeight * 0.9, 'evaluatePoseTimeline did not interpolate');
});

check('grounding-and-supine-posture', () => {
  adult.root.position.set(0, 0, 0);
  adult.root.rotation.set(0, 0, 0);
  adult.setPose(sitPose(adult, 0.46, 'relaxed'));
  const sitG = measureFootGrounding(adult);
  assert.ok(Math.abs(sitG.minY) < 0.06, `sitPose feet ungrounded: minY=${sitG.minY.toFixed(3)}`);

  evaluateWalk(adult, { from: [0, 0, 0], to: [1, 0, 0], p: 0.0, t: 0 });
  const walkG = measureFootGrounding(adult);
  assert.ok(Math.abs(walkG.minY) < 0.03, `walk stance foot ungrounded: minY=${walkG.minY.toFixed(3)}`);

  lieSupinePose(elder, { pillowX: -0.49, z: -0.65, mattressY: 0.5, headToward: -1 });
  elder.root.updateMatrixWorld(true);
  const faceDir = new THREE.Vector3(0, 0, 1).applyQuaternion(elder.root.quaternion);
  const headPos = elder.joints.headGroup.getWorldPosition(new THREE.Vector3());
  assert.ok(faceDir.y > 0.95, `lieSupinePose face not pointing up: ${faceDir.toArray()}`);
  assert.ok(Math.abs(headPos.x - -0.49) < 0.08, `lieSupinePose head off pillow: headX=${headPos.x.toFixed(3)}`);
});

check('hand-prop-socket-contact-and-handoff', () => {
  const prop = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.16, 0.02), new THREE.MeshBasicMaterial());
  adult.root.position.set(0, 0, 0);
  adult.root.rotation.set(0, 1.1, 0);
  adult.setPose({ rightShoulder: [-0.7, 0, 0.2], rightElbow: [-1.0, 0, 0] });
  adult.attachPropToHand(prop, 'right', { grip: 'holdCard' });
  const dist = measureHandPropDistance(adult, 'right', prop);
  assert.ok(dist < 0.12, `attachPropToHand too far from palm: ${dist.toFixed(3)}`);

  const before = actHandOff(adult, child, prop, 0.2, 0.2);
  const after = actHandOff(adult, child, prop, 0.8, 0.8);
  assert.equal(before.transferred, false);
  assert.equal(after.transferred, true);
});

check('reverse-seek-determinism', () => {
  const a = evaluateWalk(adult, { from: [0, 0, 0], to: [2, 0, 0], p: 0.4, t: 0.8 });
  evaluateWalk(adult, { from: [0, 0, 0], to: [2, 0, 0], p: 0.9, t: 1.8 });
  const b = evaluateWalk(adult, { from: [0, 0, 0], to: [2, 0, 0], p: 0.4, t: 0.8 });
  assert.deepEqual(a.pose, b.pose, 'evaluateWalk not deterministic on reverse seek');
  assert.deepEqual(a.position, b.position, 'evaluateWalk position not deterministic');
});

check('lookAtWorld-clamps-gaze', () => {
  adult.root.position.set(0, 0, 0);
  adult.root.rotation.set(0, 0, 0);
  adult.setPose({ neckRot: [0, 0, 0], headRot: [0, 0, 0] });
  const g = adult.lookAtWorld(new THREE.Vector3(1.5, 1.4, 2.0), 1.0);
  assert.ok(g.lookX > 0.1 && g.lookX <= 1, `unexpected lookX ${g.lookX}`);
  assert.ok(Math.abs(adult.joints.headGroup.rotation.y) > 0.1, 'lookAtWorld did not turn head');
});

console.log(JSON.stringify({ ok: true, checks: results.length, results }, null, 2));
