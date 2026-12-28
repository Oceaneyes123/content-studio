/**
 * Storybook Toon Stickman — 8-Expression Close-Up QA Showcase.
 * Renders portrait close-ups at t = 0..7 showing every preset from lib/expressions.js
 * with matching gaze, head tilt, and expressive shoulder/hand attitude.
 *
 * Usage:
 *   python stickman-skill-creator/scripts/render_preview.py \
 *     --scene stickman-skill-creator/sandbox/storybook-expression-showcase.js \
 *     --out stickman-skill-creator/artifacts/storybook-expressions-qa \
 *     --width 720 --height 1280 --presets "" --times 0,1,2,3,4,5,6,7
 */

import {
  createStorybookStickman,
  createStorybookEnvironment,
  createGroundContactAO,
} from './storybook-toon-stickman.js';
import { EXPRESSION_NAMES } from '../skills/storybook-toon-stickman/lib/expressions.js';

const EXPRESSION_POSES = [
  {
    name: 'neutral',
    label: 'NEUTRAL',
    spine: [0.0, 0.0, 0.0],
    head: [0.0, 0.0, 0.0],
    leftArm: [0.04, 0, -0.34, -0.18, 0, 0.16],
    rightArm: [0.04, 0, 0.34, -0.18, 0, -0.16],
    lookOverride: { lookX: 0.0, lookY: 0.0 },
    sampleT: 0.1,
  },
  {
    name: 'happy',
    label: 'HAPPY',
    spine: [-0.02, 0.0, 0.02],
    head: [-0.02, 0.0, 0.02],
    leftArm: [-0.14, 0, -1.05, -0.25, 0, -0.78],
    rightArm: [-0.18, 0, 1.32, -0.22, 0, 0.92],
    lookOverride: { lookX: 0.0, lookY: 0.04 },
    sampleT: 0.1,
  },
  {
    name: 'talk',
    label: 'TALK',
    spine: [0.02, 0.04, -0.02],
    head: [-0.01, -0.04, 0.02],
    leftArm: [0.06, 0, -0.45, -0.28, 0, -0.58],
    rightArm: [-0.38, 0, 1.05, -0.35, 0, 1.02],
    lookOverride: { talkPulse: 0.86 },
    sampleT: 0.25,
  },
  {
    name: 'wink',
    label: 'WINK',
    spine: [0.0, -0.04, -0.03],
    head: [-0.02, 0.06, -0.10],
    leftArm: [0.12, 0, -0.56, -0.20, 0, 0.78],
    rightArm: [-0.22, 0, 1.48, -0.18, 0, 0.98],
    lookOverride: { lookX: 0.10, lookY: 0.02 },
    sampleT: 0.1,
  },
  {
    name: 'joyClosed',
    label: 'JOY ^ ^',
    spine: [-0.03, 0.0, 0.02],
    head: [-0.04, 0.0, 0.03],
    leftArm: [-0.18, 0, -1.56, -0.16, 0, -0.92],
    rightArm: [-0.18, 0, 1.56, -0.16, 0, 0.92],
    lookOverride: {},
    sampleT: 0.1,
  },
  {
    name: 'surprised',
    label: 'SURPRISED',
    spine: [-0.05, 0.0, 0.0],
    head: [-0.04, 0.0, 0.0],
    leftArm: [-0.22, 0, -1.35, -0.35, 0, -0.45],
    rightArm: [-0.22, 0, 1.35, -0.35, 0, 0.45],
    lookOverride: { lookX: 0.0, lookY: 0.08 },
    sampleT: 0.1,
  },
  {
    name: 'skeptical',
    label: 'SKEPTICAL',
    spine: [0.02, -0.08, 0.03],
    head: [0.02, -0.12, 0.06],
    leftArm: [0.08, 0, -0.55, -0.24, 0, 0.85],
    rightArm: [-0.52, 0.18, 0.78, -0.45, 0, 1.25],
    lookOverride: { lookX: 0.45, lookY: 0.06 },
    sampleT: 0.1,
  },
  {
    name: 'determined',
    label: 'DETERMINED',
    spine: [0.08, 0.0, 0.0],
    head: [0.06, 0.0, 0.0],
    leftArm: [-0.42, 0, -0.92, -0.36, 0, -0.92],
    rightArm: [-0.48, 0, 1.15, -0.38, 0, 0.88],
    lookOverride: { lookX: 0.0, lookY: -0.06 },
    sampleT: 0.1,
  },
];

export function createScene({ THREE, width, height }) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 120);

  const env = createStorybookEnvironment(THREE, { preset: 'makulay-day' });
  scene.add(env.group);

  const hero = createStorybookStickman(THREE);
  scene.add(hero.root);
  env.applyToScene(scene, hero);
  scene.add(createGroundContactAO(THREE, 0.0165));

  function poseIndexAt(t) {
    return Math.max(0, Math.min(EXPRESSION_POSES.length - 1, Math.round(t)));
  }

  function renderAt(t = 0) {
    const idx = poseIndexAt(t);
    const cfg = EXPRESSION_POSES[idx];
    const { hips, spine, neck, headGroup, leftArm, rightArm, leftLeg, rightLeg } = hero.joints;

    env.update(idx * 0.4);

    hips.position.y = hero.hipHeight;
    hips.rotation.set(0, 0, 0);
    spine.rotation.set(...cfg.spine);
    neck.rotation.set(0, 0, 0);
    headGroup.rotation.set(...cfg.head);
    headGroup.scale.set(1, 1, 1);

    leftLeg.hip.rotation.set(0, 0, 0);
    rightLeg.hip.rotation.set(0, 0, 0);
    leftLeg.knee.rotation.set(0, 0, 0);
    rightLeg.knee.rotation.set(0, 0, 0);

    leftArm.shoulder.rotation.set(cfg.leftArm[0], cfg.leftArm[1], cfg.leftArm[2]);
    leftArm.elbow.rotation.set(cfg.leftArm[3], cfg.leftArm[4], cfg.leftArm[5]);
    rightArm.shoulder.rotation.set(cfg.rightArm[0], cfg.rightArm[1], cfg.rightArm[2]);
    rightArm.elbow.rotation.set(cfg.rightArm[3], cfg.rightArm[4], cfg.rightArm[5]);

    hero.applyExpression(cfg.name, cfg.sampleT, {
      autoBlink: false,
      applyHeadMotion: false,
      ...cfg.lookOverride,
    });

    // Crisp portrait close-up showing hat, full face, collar, torso & raised hands
    camera.position.set(0.0, 1.38, 1.98);
    camera.lookAt(0.0, 1.32, 0.0);
  }

  function getCaptionAt(t = 0) {
    const cfg = EXPRESSION_POSES[poseIndexAt(t)];
    return {
      type: 'banner',
      title: '',
      subtitle: cfg.label,
      subtitleScale: 1.0,
    };
  }

  return {
    scene,
    camera,
    renderAt,
    getCaptionAt,
    meta: {
      duration: EXPRESSION_NAMES.length,
      width,
      height,
      style: 'storybook-toon-stickman-expressions-qa',
      expressions: EXPRESSION_NAMES,
    },
  };
}
