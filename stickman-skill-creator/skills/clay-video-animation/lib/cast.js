import { ink, paper, teal, mango, tomato, indigo, ease, mix } from './studio.js';

const cast = {
  vendor: { skin: '#ab6748', hair: '#32272a', shirt: teal, trim: '#65a79a', apron: '#ead1a5', style: 'bun', height: 1.05 },
  shopper: { skin: '#df9a6a', hair: '#422931', shirt: tomato, trim: '#f1bd77', apron: '#e4a157', style: 'bob', height: 1 },
  clerk: { skin: '#784936', hair: '#252333', shirt: indigo, trim: '#8bb2c6', apron: '#698590', style: 'crop', height: 1.12 },
};

export function performer(api, id, kind, at, yaw = 0) {
  const { scene, group, ball, rounded, rod, vector, world, shadow } = api;
  const { skin, hair, shirt, trim, apron, style, height } = cast[kind];
  const root = group(scene, id, at);
  root.rotation.y = yaw;
  root.scale.setScalar(height);
  shadow(root, 0, 0.04, 0.40, 0.25);
  const hips = group(root, 'hips', [0, 0.86, 0]);
  const spine = group(hips, 'spine', [0, 0.14, 0]);
  const chest = group(spine, 'chest', [0, 0.27, 0]);
  ball(chest, 'shirt-body', shirt, [0, -0.20, 0], [0.34, 0.45, 0.21]);
  if (kind === 'vendor') {
    rounded(chest, 'workwear-panel', apron, [0, -0.25, 0.177], [0.37, 0.47, 0.075]);
    rounded(chest, 'patch-pocket', trim, [0.08, -0.35, 0.225], [0.15, 0.13, 0.03], 0.023, false);
  } else if (kind === 'shopper') {
    rod(chest, 'woven-strap', apron, [-0.20, 0.14, 0.15], [0.24, -0.43, 0.16], 0.037);
    rounded(chest, 'woven-bag', apron, [0.249, -0.44, 0.15], [0.25, 0.25, 0.106], 0.036);
    for (const y of [-0.37, -0.43, -0.49]) {
      rod(chest, 'bag-weave-' + y, trim, [0.15, y, 0.22], [0.344, y, 0.22], 0.011);
    }
  } else {
    rounded(chest, 'name-pin', paper, [-0.15, -0.055, 0.193], [0.15, 0.062, 0.027], 0.016, false);
    rod(chest, 'shirt-placket', apron, [0, 0.105, 0.177], [0, -0.31, 0.212], 0.025);
  }
  ball(chest, 'collar', trim, [0, 0.19, 0.055], [0.16, 0.045, 0.15], false);
  const neck = group(chest, 'neck', [0, 0.20, 0]);
  ball(neck, 'neck-skin', skin, [0, 0.05, 0.015], [0.12, 0.14, 0.12]);
  const head = group(neck, 'head', [0, 0.39, 0.02]);
  ball(head, 'head-shape', skin, [0, 0, 0], [0.37, 0.40, 0.30]);
  ball(head, 'hair-cap', hair, [0, 0.15, -0.09], [0.39, 0.31, 0.28]);
  const sweep = ball(head, 'hair-sweep', hair, [-0.11, 0.28, 0.14], [0.29, 0.13, 0.22]);
  sweep.rotation.z = 0.23;
  ball(head, 'temple-lock', hair, [0.26, 0.15, 0.09], [0.13, 0.19, 0.14]);
  if (style === 'bun') {
    ball(head, 'bun', hair, [0.26, 0.35, -0.23], [0.20, 0.20, 0.17]);
    ball(head, 'bun-tie', mango, [0.26, 0.34, -0.14], [0.15, 0.043, 0.13], false);
  } else if (style === 'bob') {
    for (const s of [-1, 1]) ball(head, 'bob-lock-' + s, hair, [s * 0.30, -0.08, -0.10], [0.13, 0.30, 0.18]);
    ball(head, 'barrette', mango, [0.26, 0.20, 0.198], [0.09, 0.024, 0.018], false).rotation.z = -0.20;
  } else {
    for (const [i, x] of [-0.22, -0.06, 0.12].entries()) {
      ball(head, 'curl-' + i, hair, [x, 0.34 + i * 0.025, 0.05], [0.15, 0.13, 0.17]);
    }
  }
  const eyes = [];
  for (const s of [-1, 1]) {
    ball(head, 'ear-' + s, skin, [s * 0.364, -0.03, 0.016], [0.062, 0.085, 0.06]);
    if (style === 'bun') ball(head, 'stud-' + s, mango, [s * 0.385, -0.073, 0.061], [0.028, 0.028, 0.014], false);
    const eye = group(head, 'eye-' + s, [s * 0.136, 0.036, 0.277]);
    ball(eye, 'white', paper, [0, 0, 0], [0.079, 0.063, 0.026], false);
    const pupil = ball(eye, 'pupil', ink, [0, 0, 0.023], [0.035, 0.043, 0.014], false);
    ball(pupil, 'glint', paper, [-0.25, 0.34, 0.72], [0.27, 0.24, 0.35], false);
    const brow = ball(head, 'brow-' + s, hair, [s * 0.14, 0.141, 0.272], [0.082, 0.017, 0.022], false);
    eyes.push({ eye, pupil, brow, s });
  }
  ball(head, 'nose', skin, [0, -0.047, 0.299], [0.068, 0.047, 0.064], false);
  const mouth = ball(head, 'mouth', ink, [0, -0.18, 0.27], [0.078, 0.022, 0.022], false);
  const smile = rod(head, 'smile-corner', ink, [0.04, -0.18, 0.283], [0.088, -0.147, 0.279], 0.013);

  const soles = [];
  for (const s of [-1, 1]) {
    const hip = group(hips, 'hip-' + s, [s * 0.16, 0, 0]);
    rod(hip, 'upper-leg', indigo, [0, 0, 0], [s * 0.035, -0.41, 0.07], 0.105, true);
    const knee = group(hip, 'knee-' + s, [s * 0.035, -0.41, 0.07]);
    ball(knee, 'knee-cover', indigo, [0, 0, 0], [0.093, 0.101, 0.10], false);
    rod(knee, 'lower-leg', indigo, [0, 0, 0], [s * 0.035, -0.34, -0.07], 0.083, true);
    const foot = group(knee, 'foot-' + s, [s * 0.035, -0.34, -0.07]);
    ball(foot, 'shoe', ink, [0, -0.031, 0.083], [0.13, 0.079, 0.21], false);
    soles.push(group(foot, 'floor-contact', [0, -0.11, 0.083]));
  }

  const upper = 0.38, lower = 0.41;
  const arms = [-1, 1].map((s) => {
    const shoulder = group(chest, 'shoulder-' + s, [s * 0.30, 0.054, 0.005]);
    ball(shoulder, 'sleeve', shirt, [0, -0.105, 0], [0.125, 0.158, 0.128]);
    rod(shoulder, 'upper-arm', skin, [0, -0.14, 0], [0, -upper, 0], 0.068, true);
    const elbow = group(shoulder, 'elbow-' + s, [0, -upper, 0]);
    ball(elbow, 'elbow-cover', skin, [0, 0, 0], [0.071, 0.071, 0.071], false);
    rod(elbow, 'forearm', skin, [0, 0, 0], [0, -lower, 0], 0.061, true);
    const hand = group(elbow, 'hand-' + s, [0, -lower, 0]);
    ball(hand, 'palm', skin, [0, 0.035, 0], [0.082, 0.112, 0.061]);
    const thumb = ball(hand, 'thumb', skin, [s * 0.056, -0.031, 0.042], [0.039, 0.063, 0.038], false);
    return { s, shoulder, elbow, hand, thumb };
  });
  const down = vector([0, -1, 0]);
  function poseArm({ s, shoulder, elbow, thumb }, target, grip) {
    const requested = target
      ? chest.worldToLocal(vector(target))
      : vector([s * 0.49, -0.61, 0.13]);
    const direction = requested.sub(shoulder.position);
    const distance = Math.min(upper + lower - 0.001, Math.max(Math.abs(upper - lower) + 0.001, direction.length()));
    direction.normalize();
    if (direction.lengthSq() === 0) direction.copy(down);
    const bend = vector([s * 0.45, -1, -0.31]);
    bend.addScaledVector(direction, -bend.dot(direction));
    if (bend.lengthSq() < 0.00001) bend.set(0, direction.z, -direction.y);
    bend.normalize();
    const along = (upper ** 2 + distance ** 2 - lower ** 2) / (2 * distance);
    const elbowPoint = direction.clone().multiplyScalar(along)
      .addScaledVector(bend, Math.sqrt(upper ** 2 - along ** 2));
    shoulder.quaternion.setFromUnitVectors(down, elbowPoint.clone().normalize());
    const forearm = direction.multiplyScalar(distance).sub(elbowPoint);
    const inverse = shoulder.quaternion.clone().invert();
    elbow.quaternion.setFromUnitVectors(down, forearm.applyQuaternion(inverse).normalize());
    thumb.rotation.x = grip ? -0.6 : 0.16;
  }

  function pose({ gaze, attention = 1, headFollow = attention, reach, leftReach, grip = false, expression = 0, blink = 0, lean = 0 } = {}) {
    chest.rotation.x = lean;
    const local = gaze ? root.worldToLocal(vector(gaze)) : vector([0, 1.8, 2]);
    const delta = local.sub(vector([0, 1.86, 0.02]));
    const turn = Math.max(-0.63, Math.min(0.63, Math.atan2(delta.x, Math.max(0.65, delta.z))));
    head.rotation.y = turn * headFollow;
    head.rotation.x = Math.max(-0.22, Math.min(0.29, -delta.y * 0.25)) * headFollow;
    head.rotation.z = -0.09 * expression;
    for (const { eye, pupil, brow, s } of eyes) {
      eye.scale.y = mix(1 + Math.max(0, expression) * 0.19, 0.11, blink);
      pupil.position.x = turn * (0.050 * attention - 0.026 * headFollow);
      pupil.position.y = Math.max(-0.02, Math.min(0.02, delta.y * 0.02)) * attention;
      brow.position.y = 0.141 + 0.037 * expression * (s > 0 ? 1 : 0.5);
      brow.rotation.z = s * -0.11 * expression;
    }
    mouth.scale.y = expression < -0.2 ? 0.047 : 0.021;
    mouth.scale.x = expression < -0.2 ? 0.048 : 0.078;
    smile.visible = expression > 0.35;
    poseArm(arms[0], leftReach, false);
    poseArm(arms[1], reach, grip);
  }

  return {
    root, pose,
    hand: arms[1].hand,
    sample: () => ({
      soles: soles.map((sole) => world(sole).toArray()),
      hand: world(arms[1].hand).toArray(),
      elbow: world(arms[1].elbow).toArray(),
      shoulder: world(arms[1].shoulder).toArray(),
      head: world(head).toArray(),
    }),
  };
}

export const blinkAt = (t, when) => ease(t, when - 0.075, when) * (1 - ease(t, when, when + 0.095));
