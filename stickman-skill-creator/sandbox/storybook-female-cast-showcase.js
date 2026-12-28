/**
 * Storybook Toon Stickman — Female & Mixed-Gender Cast Showcase QA (6 frames).
 *
 * Frames (`t = 0..5`):
 *   t = 0: TEACHER          (chestnut bun, glasses, burgundy cardigan, skirt, book+apple, pointer, happy)
 *   t = 1: SCIENTIST        (auburn ponytail, goggles, lab coat, lavender turtleneck, glowing flask, surprised)
 *   t = 2: PILOT            (espresso bob, peaked captain cap, epaulettes, scarf, logbook, wink)
 *   t = 3: ARTIST           (blonde pigtails, crimson beret, Breton shirt, smock+skirt, palette+brush, joyClosed)
 *   t = 4: FEMALE VILLAGER  (coral shirt, braided straw hat, chestnut ponytail, lashes, happy)
 *   t = 5: MIXED 6-CAST     (teacher, scientist, artist, chef, firefighter, astronaut on sunlit path)
 *
 * Usage:
 *   python stickman-skill-creator/scripts/render_preview.py \
 *     --scene stickman-skill-creator/sandbox/storybook-female-cast-showcase.js \
 *     --out stickman-skill-creator/artifacts/storybook-female-cast-qa \
 *     --width 720 --height 1280 --presets "" --times 0,1,2,3,4,5
 */

import {
  createStorybookEnvironment,
  createGroundContactAO,
} from './storybook-toon-stickman.js';
import { createCareerStickman } from '../skills/storybook-toon-stickman/lib/careers.js';

const PORTRAIT_SLOTS = [
  {
    career: 'teacher',
    label: 'TEACHER',
    opts: {},
    expr: 'happy',
    sampleT: 0.1,
    spine: [-0.01, 0.0, 0.01],
    head: [-0.02, 0.02, 0.02],
    leftArm: [-0.22, 0.16, -0.54, -0.28, 0.08, -0.14],
    rightArm: [-0.14, -0.06, 0.56, -0.18, 0.0, 0.16],
    look: { lookX: 0.0, lookY: 0.02 },
    camPos: [0.0, 1.24, 3.05],
    camTarget: [0.0, 1.12, 0.0],
  },
  {
    career: 'scientist',
    label: 'SCIENTIST',
    opts: {},
    expr: 'surprised',
    sampleT: 0.1,
    spine: [-0.02, 0.0, 0.0],
    head: [-0.03, 0.06, -0.02],
    leftArm: [-0.10, 0.0, -0.44, -0.20, 0.0, 0.52],
    rightArm: [-0.18, -0.08, 0.60, -0.22, 0.0, 0.22],
    look: { lookX: 0.24, lookY: 0.0 },
    camPos: [0.0, 1.28, 2.96],
    camTarget: [0.05, 1.18, 0.0],
  },
  {
    career: 'pilot',
    label: 'PILOT',
    opts: {},
    expr: 'wink',
    sampleT: 0.1,
    spine: [0.0, -0.03, -0.015],
    head: [-0.02, 0.05, -0.06],
    leftArm: [-0.24, 0.16, -0.52, -0.32, 0.10, -0.12],
    rightArm: [-0.12, 0.0, 0.48, -0.24, 0.0, 0.62],
    look: { lookX: 0.08, lookY: 0.02 },
    camPos: [0.0, 1.28, 2.90],
    camTarget: [0.0, 1.20, 0.0],
  },
  {
    career: 'artist',
    label: 'ARTIST',
    opts: {},
    expr: 'joyClosed',
    sampleT: 0.1,
    spine: [-0.02, 0.0, 0.02],
    head: [-0.03, 0.0, 0.03],
    leftArm: [-0.22, 0.14, -0.56, -0.30, 0.10, -0.16],
    rightArm: [-0.14, -0.06, 0.58, -0.20, 0.0, 0.20],
    look: {},
    camPos: [0.0, 1.24, 3.12],
    camTarget: [0.0, 1.14, 0.0],
  },
  {
    career: 'villager',
    label: 'FEMALE VILLAGER',
    opts: {
      gender: 'female',
      shirtColor: '#D95B66',
      hat: 'straw',
      hatBandColor: '#2A4870',
      hairStyle: 'ponytail',
      hairColor: '#6B3E26',
      hairAccentColor: '#2A4870',
    },
    expr: 'happy',
    sampleT: 0.1,
    spine: [-0.02, 0.0, 0.02],
    head: [-0.02, -0.14, 0.02], // subtle turn so ponytail peeking behind straw hat brim shines!
    leftArm: [-0.12, 0.0, -0.44, -0.20, 0.0, 0.42],
    rightArm: [-0.16, 0.0, 0.46, -0.22, 0.0, -0.34],
    look: { lookX: 0.08, lookY: 0.02 },
    camPos: [0.18, 1.32, 2.75],
    camTarget: [0.0, 1.24, 0.0],
  },
];

// Mixed-gender 6-cast: 3 female (teacher, scientist, artist) + 3 male (chef, firefighter, astronaut)
const GROUP_SPECS = [
  {
    career: 'chef',
    opts: {},
    expr: 'happy',
    leftArm: [-0.14, 0.0, -0.54, -0.18, 0.0, -0.16],
    rightArm: [-0.18, 0.0, 0.58, -0.16, 0.0, 0.22],
    pos: [-1.42, -0.78, 0.28],
  },
  {
    career: 'scientist',
    opts: {},
    expr: 'surprised',
    leftArm: [-0.10, 0.0, -0.42, -0.20, 0.0, 0.48],
    rightArm: [-0.18, -0.06, 0.54, -0.20, 0.0, 0.20],
    pos: [-0.46, -1.08, 0.10],
  },
  {
    career: 'firefighter',
    opts: {},
    expr: 'determined',
    leftArm: [-0.14, 0.0, -0.42, -0.22, 0.0, 0.52],
    rightArm: [-0.14, -0.08, 0.54, -0.20, 0.0, 0.16],
    pos: [0.46, -1.08, -0.10],
  },
  {
    career: 'teacher',
    opts: {},
    expr: 'happy',
    leftArm: [-0.22, 0.16, -0.52, -0.28, 0.08, -0.14],
    rightArm: [-0.14, -0.06, 0.52, -0.18, 0.0, 0.18],
    pos: [-0.82, 0.72, 0.18],
  },
  {
    career: 'artist',
    opts: {},
    expr: 'joyClosed',
    leftArm: [-0.22, 0.14, -0.52, -0.30, 0.10, -0.16],
    rightArm: [-0.14, -0.06, 0.54, -0.20, 0.0, 0.20],
    pos: [0.82, 0.72, -0.18],
  },
  {
    career: 'astronaut',
    opts: {},
    expr: 'surprised',
    leftArm: [-0.16, 0.0, -0.50, -0.22, 0.0, -0.24],
    rightArm: [-0.12, -0.08, 0.52, -0.16, 0.0, 0.18],
    pos: [1.42, -0.78, -0.28],
  },
];

function syncHeroRim(rig, lighting) {
  if (rig.rimMat?.uniforms) {
    rig.rimMat.uniforms.uColor.value.setHex(lighting.heroRimColor);
    rig.rimMat.uniforms.uPower.value = lighting.heroRimPower;
    rig.rimMat.uniforms.uStrength.value = lighting.heroRimStrength;
  }
  if (rig.hatRimMat?.uniforms) {
    rig.hatRimMat.uniforms.uColor.value.setHex(lighting.hatRimColor);
    rig.hatRimMat.uniforms.uPower.value = lighting.heroRimPower - 0.1;
    rig.hatRimMat.uniforms.uStrength.value = lighting.heroRimStrength * 0.94;
  }
}

function applyPose(rig, { spine = [0, 0, 0], head = [0, 0, 0], leftArm, rightArm, expr, sampleT = 0.1, look = {} }) {
  const { hips, spine: sp, neck, headGroup, leftArm: la, rightArm: ra, leftLeg, rightLeg } = rig.joints;
  hips.position.y = rig.hipHeight;
  hips.rotation.set(0, 0, 0);
  sp.rotation.set(...spine);
  neck.rotation.set(0, 0, 0);
  headGroup.rotation.set(...head);
  headGroup.scale.set(1, 1, 1);

  leftLeg.hip.rotation.set(0, 0, 0);
  rightLeg.hip.rotation.set(0, 0, 0);
  leftLeg.knee.rotation.set(0, 0, 0);
  rightLeg.knee.rotation.set(0, 0, 0);

  la.shoulder.rotation.set(leftArm[0], leftArm[1], leftArm[2]);
  la.elbow.rotation.set(leftArm[3], leftArm[4], leftArm[5]);
  ra.shoulder.rotation.set(rightArm[0], rightArm[1], rightArm[2]);
  ra.elbow.rotation.set(rightArm[3], rightArm[4], rightArm[5]);

  rig.applyExpression(expr, sampleT, {
    autoBlink: false,
    applyHeadMotion: false,
    ...look,
  });
}

export function createScene({ THREE, width, height }) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 120);

  const env = createStorybookEnvironment(THREE, { preset: 'makulay-day' });
  scene.add(env.group);
  env.applyToScene(scene);

  const sharedMatLib = env.matLib;

  const portraits = PORTRAIT_SLOTS.map((slot) => {
    const rig = createCareerStickman(THREE, {
      career: slot.career,
      materials: sharedMatLib,
      ...slot.opts,
    });
    syncHeroRim(rig, env.lighting);
    const ao = createGroundContactAO(THREE, 0.0165);
    const wrapper = new THREE.Group();
    wrapper.add(rig.root, ao);
    scene.add(wrapper);
    return { slot, rig, wrapper };
  });

  const groupMembers = GROUP_SPECS.map((spec) => {
    const rig = createCareerStickman(THREE, {
      career: spec.career,
      materials: sharedMatLib,
      ...spec.opts,
    });
    syncHeroRim(rig, env.lighting);
    const ao = createGroundContactAO(THREE, 0.0165);
    const wrapper = new THREE.Group();
    wrapper.add(rig.root, ao);
    wrapper.position.set(spec.pos[0], 0, spec.pos[1]);
    wrapper.rotation.y = spec.pos[2];
    wrapper.visible = false;
    scene.add(wrapper);
    return { spec, rig, wrapper };
  });

  function frameIndexAt(t) {
    return Math.max(0, Math.min(5, Math.round(t)));
  }

  function renderAt(t = 0) {
    const idx = frameIndexAt(t);
    env.update(idx * 0.45);

    if (idx < 5) {
      camera.fov = 34;
      camera.updateProjectionMatrix();

      portraits.forEach((entry, i) => {
        const active = i === idx;
        entry.wrapper.visible = active;
        if (active) {
          applyPose(entry.rig, entry.slot);
          camera.position.set(...entry.slot.camPos);
          camera.lookAt(...entry.slot.camTarget);
        }
      });
      groupMembers.forEach((g) => { g.wrapper.visible = false; });
      return;
    }

    portraits.forEach((p) => { p.wrapper.visible = false; });
    groupMembers.forEach((entry) => {
      entry.wrapper.visible = true;
      applyPose(entry.rig, {
        leftArm: entry.spec.leftArm,
        rightArm: entry.spec.rightArm,
        expr: entry.spec.expr,
        sampleT: 0.1,
      });
    });

    camera.fov = 44;
    camera.updateProjectionMatrix();
    camera.position.set(0.0, 2.05, 8.75);
    camera.lookAt(0.0, 0.96, -0.25);
  }

  function getCaptionAt(t = 0) {
    const idx = frameIndexAt(t);
    if (idx < 5) {
      return {
        type: 'banner',
        title: '',
        subtitle: PORTRAIT_SLOTS[idx].label,
        subtitleScale: 1.0,
      };
    }
    return {
      type: 'banner',
      title: '',
      subtitle: 'MIXED-GENDER CAST',
      subtitleScale: 1.0,
    };
  }

  return {
    scene,
    camera,
    renderAt,
    getCaptionAt,
    meta: {
      duration: 6,
      width,
      height,
      style: 'storybook-toon-stickman-female-cast-qa',
      slots: [...PORTRAIT_SLOTS.map((p) => p.career), 'mixed-group'],
    },
  };
}
