/**
 * Storybook Toon Stickman — 3-Environment Visual QA Showcase.
 * Renders 6 distinct frames at t = 0..5:
 *   t = 0: makulay-day    (hero medium shot)
 *   t = 1: makulay-day    (wide establishing shot)
 *   t = 2: malambot-night (hero medium shot)
 *   t = 3: malambot-night (wide establishing shot)
 *   t = 4: sunset-fiesta  (hero medium shot)
 *   t = 5: sunset-fiesta  (wide establishing shot)
 *
 * Usage:
 *   python stickman-skill-creator/scripts/render_preview.py \
 *     --scene stickman-skill-creator/sandbox/storybook-environment-showcase.js \
 *     --out stickman-skill-creator/artifacts/storybook-environments-qa \
 *     --width 720 --height 1280 --presets "" --times 0,1,2,3,4,5
 */

import {
  createStorybookStickman,
  createStorybookEnvironment,
  createGroundContactAO,
} from './storybook-toon-stickman.js';
import { ENVIRONMENT_PRESETS } from '../skills/storybook-toon-stickman/lib/environments.js';

const SHOTS = [
  { preset: 'makulay-day', mode: 'hero', label: 'MAKULAY DAY — HERO', expr: 'happy', sampleT: 0.4 },
  { preset: 'makulay-day', mode: 'wide', label: 'MAKULAY DAY — WIDE', expr: 'happy', sampleT: 1.2 },
  { preset: 'malambot-night', mode: 'hero', label: 'MALAMBOT NIGHT — HERO', expr: 'joyClosed', sampleT: 1.6 },
  { preset: 'malambot-night', mode: 'wide', label: 'MALAMBOT NIGHT — WIDE', expr: 'wink', sampleT: 2.8 },
  { preset: 'sunset-fiesta', mode: 'hero', label: 'SUNSET FIESTA — HERO', expr: 'determined', sampleT: 1.1 },
  { preset: 'sunset-fiesta', mode: 'wide', label: 'SUNSET FIESTA — WIDE', expr: 'wink', sampleT: 2.3 },
];

export function createScene({ THREE, width, height }) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 120);

  const hero = createStorybookStickman(THREE);
  scene.add(hero.root);
  scene.add(createGroundContactAO(THREE, 0.0165));

  const envInstances = {};
  for (const preset of ENVIRONMENT_PRESETS) {
    const env = createStorybookEnvironment(THREE, { preset });
    env.group.visible = false;
    scene.add(env.group);
    envInstances[preset] = env;
  }

  let currentPreset = null;

  function shotIndexAt(t) {
    return Math.max(0, Math.min(SHOTS.length - 1, Math.round(t)));
  }

  function renderAt(t = 0) {
    const cfg = SHOTS[shotIndexAt(t)];

    if (currentPreset !== cfg.preset) {
      for (const p of ENVIRONMENT_PRESETS) {
        envInstances[p].group.visible = p === cfg.preset;
      }
      envInstances[cfg.preset].applyToScene(scene, hero);
      currentPreset = cfg.preset;
    }

    const activeEnv = envInstances[cfg.preset];
    activeEnv.update(cfg.sampleT);

    const { hips, spine, neck, headGroup, leftArm, rightArm, leftLeg, rightLeg } = hero.joints;
    hips.position.y = hero.hipHeight;
    hips.rotation.set(0, 0, 0);
    spine.rotation.set(0.01, 0, 0.02);
    neck.rotation.set(0, 0, 0);
    headGroup.rotation.set(0, 0, 0);
    headGroup.scale.set(1, 1, 1);
    leftLeg.hip.rotation.set(0, 0, 0);
    rightLeg.hip.rotation.set(0, 0, 0);
    leftLeg.knee.rotation.set(0, 0, 0);
    rightLeg.knee.rotation.set(0, 0, 0);

    if (cfg.expr === 'determined') {
      rightArm.shoulder.rotation.set(-0.36, 0, 1.18);
      rightArm.elbow.rotation.set(-0.35, 0, 0.85);
      leftArm.shoulder.rotation.set(-0.28, 0, -0.92);
      leftArm.elbow.rotation.set(-0.32, 0, -0.88);
    } else if (cfg.expr === 'joyClosed') {
      rightArm.shoulder.rotation.set(-0.18, 0, 1.54);
      rightArm.elbow.rotation.set(-0.16, 0, 0.92);
      leftArm.shoulder.rotation.set(-0.18, 0, -1.54);
      leftArm.elbow.rotation.set(-0.16, 0, -0.92);
    } else {
      rightArm.shoulder.rotation.set(-0.18, 0, 1.44);
      rightArm.elbow.rotation.set(-0.18, 0, 0.96);
      leftArm.shoulder.rotation.set(0.08, 0, -0.45);
      leftArm.elbow.rotation.set(-0.22, 0, 0.65);
    }

    hero.applyExpression(cfg.expr, cfg.sampleT, {
      autoBlink: false,
      applyHeadMotion: true,
    });

    if (cfg.mode === 'wide') {
      camera.position.set(0.85, 3.05, 8.2);
      camera.lookAt(-0.1, 1.15, -5.5);
    } else {
      camera.position.set(-0.25, 1.08, 4.15);
      camera.lookAt(0.0, 1.18, -1.5);
    }
  }

  function getCaptionAt(t = 0) {
    const cfg = SHOTS[shotIndexAt(t)];
    return {
      type: 'banner',
      title: '',
      subtitle: cfg.label,
      subtitleScale: 0.92,
    };
  }

  return {
    scene,
    camera,
    renderAt,
    getCaptionAt,
    meta: {
      duration: SHOTS.length,
      width,
      height,
      style: 'storybook-toon-stickman-environments-qa',
      presets: ENVIRONMENT_PRESETS,
    },
  };
}
