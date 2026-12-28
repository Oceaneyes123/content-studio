/**
 * Storybook Toon Stickman — PBR Materials, Trees, Grass & Living Motion Close-Up QA.
 * Renders 6 targeted close-up frames at t = 0..5:
 *   t = 0: Hero material contrast close-up (porcelain vs matte woven cloth vs leather vs brass buckle)
 *   t = 1: Detailed branching oak & multi-tiered pine trees close-up
 *   t = 2: Curved 3-blade grass, lavender, wildflowers, mossy rock & feathered dirt path
 *   t = 3: Cottage craft close-up (stone, stucco, glossy glass, flowerbox, iron-hooped barrel, brass knob)
 *   t = 4: Windmill woven cloth sails, brushed iron hub/bolts & cottage chimney smoke
 *   t = 5: Living motion delta frame (meadow/cottage view shifted by +1.2s showing smoke, wind, butterfly, windmill)
 *
 * Usage:
 *   python stickman-skill-creator/scripts/render_preview.py \
 *     --scene stickman-skill-creator/sandbox/storybook-materials-showcase.js \
 *     --out stickman-skill-creator/artifacts/storybook-materials-qa \
 *     --width 720 --height 1280 --presets "" --times 0,1,2,3,4,5
 */

import {
  createStorybookStickman,
  createStorybookEnvironment,
  createGroundContactAO,
  groundHeight,
} from './storybook-toon-stickman.js';

const SHOTS = [
  {
    label: 'HERO PBR CONTRAST',
    sampleT: 0.4,
    pos: [0.58, 1.16, 1.82],
    target: [0.02, 1.05, 0.0],
    fov: 36,
    showHero: true,
    expr: 'happy',
  },
  {
    label: 'OAK & PINE DETAIL',
    sampleT: 0.8,
    pos: [-1.15, 2.55, -0.8],
    target: [-4.6, 2.65, -5.0],
    fov: 42,
    showHero: false,
  },
  {
    label: 'GRASS, FLORA & MOSS',
    sampleT: 1.0,
    pos: [0.55, 0.68, -0.15],
    target: [1.45, 0.16, -2.05],
    fov: 42,
    showHero: false,
  },
  {
    label: 'COTTAGE & BARREL PBR',
    sampleT: 1.1,
    pos: [-0.15, 1.32, -4.35],
    target: [-2.15, 0.98, -7.85],
    fov: 42,
    showHero: false,
  },
  {
    label: 'WINDMILL, CLOTH & SMOKE',
    sampleT: 1.4,
    pos: [0.45, 5.25, -5.8],
    target: [-0.35, 5.45, -16.8],
    fov: 44,
    showHero: false,
  },
  {
    label: 'LIVING MOTION (+1.2s)',
    sampleT: 2.6,
    pos: [0.85, 2.85, 4.15],
    target: [-0.25, 2.05, -8.5],
    fov: 42,
    showHero: true,
    expr: 'wink',
  },
];

export function createScene({ THREE, width, height }) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 120);

  const env = createStorybookEnvironment(THREE, { preset: 'makulay-day' });
  scene.add(env.group);

  // Place showcase barrel clearly in front of the left cottage step (unoccluded iron hoops & brass rivets!)
  const fgBarrel = env.builders.createBarrel();
  fgBarrel.position.set(-1.32, groundHeight(-1.32, -6.55) - 0.01, -6.55);
  scene.add(fgBarrel);

  // Add one showcase pine right beside the left oak so t=1 frames both hero-grade oak & pine cleanly
  const heroPine = env.builders.createPineTree(0.92, 707);
  heroPine.position.set(-6.05, groundHeight(-6.05, -5.8) - 0.10, -5.8);
  scene.add(heroPine);

  // Hero character grounded cleanly on path at (0, 0, 0)
  const hero = createStorybookStickman(THREE);
  scene.add(hero.root);
  const contactAO = createGroundContactAO(THREE, 0.0165);
  scene.add(contactAO);

  env.applyToScene(scene, hero);

  function shotIndexAt(t) {
    return Math.max(0, Math.min(SHOTS.length - 1, Math.round(t)));
  }

  function renderAt(t = 0) {
    const cfg = SHOTS[shotIndexAt(t)];
    env.update(cfg.sampleT);

    hero.root.visible = cfg.showHero;
    contactAO.visible = cfg.showHero;

    if (cfg.showHero) {
      const { hips, spine, neck, headGroup, leftArm, rightArm, leftLeg, rightLeg } = hero.joints;
      hips.position.y = hero.hipHeight;
      hips.rotation.set(0, 0.14, 0);
      spine.rotation.set(0.02, 0, 0);
      neck.rotation.set(0, 0, 0);
      headGroup.rotation.set(0, 0, 0);
      headGroup.scale.set(1, 1, 1);
      leftLeg.hip.rotation.set(0, 0, 0);
      rightLeg.hip.rotation.set(0, 0, 0);
      leftLeg.knee.rotation.set(0, 0, 0);
      rightLeg.knee.rotation.set(0, 0, 0);

      rightArm.shoulder.rotation.set(-0.22, 0, 1.32);
      rightArm.elbow.rotation.set(-0.24, 0, 0.96);
      leftArm.shoulder.rotation.set(0.08, 0, -0.44);
      leftArm.elbow.rotation.set(-0.22, 0, 0.56);

      hero.applyExpression(cfg.expr || 'happy', cfg.sampleT, {
        autoBlink: false,
        applyHeadMotion: true,
      });
    }

    camera.fov = cfg.fov;
    camera.updateProjectionMatrix();
    camera.position.set(...cfg.pos);
    camera.lookAt(...cfg.target);
  }

  function getCaptionAt(t = 0) {
    const cfg = SHOTS[shotIndexAt(t)];
    return {
      type: 'banner',
      title: '',
      subtitle: cfg.label,
      subtitleScale: 0.72,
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
      style: 'storybook-toon-stickman-materials-qa',
    },
  };
}
