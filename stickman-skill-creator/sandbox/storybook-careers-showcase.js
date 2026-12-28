/**
 * Storybook Toon Stickman — Multi-Career Cast Showcase & QA Scene (8 frames).
 *
 * Frames (`t = 0..7`):
 *   t = 0: CHEF         (medium portrait — toque, neckerchief, pan + egg, spoon, happy)
 *   t = 1: DOCTOR       (medium portrait — glasses, head mirror, stethoscope, clipboard, happy)
 *   t = 2: FIREFIGHTER  (medium portrait — red helmet + shield, reflective coat, axe, determined)
 *   t = 3: ENGINEER     (medium portrait — hard hat, orange hi-vis vest, wrench + blueprint, wink)
 *   t = 4: POLICE       (medium portrait — peaked cap, gold badge, tie, walkie-talkie, skeptical)
 *   t = 5: ASTRONAUT    (medium portrait — bubble helmet, chest box, jetpack, flag, surprised)
 *   t = 6: FULL LINEUP  (all 6 careers side-by-side in a sunlit village semi-circle)
 *   t = 7: 3/4 SHOWCASE (angled group view proving depth, jetpack, rear helmet guard & grounding)
 *
 * Usage:
 *   python stickman-skill-creator/scripts/render_preview.py \
 *     --scene stickman-skill-creator/sandbox/storybook-careers-showcase.js \
 *     --out stickman-skill-creator/artifacts/storybook-careers-qa \
 *     --width 720 --height 1280 --presets "" --times 0,1,2,3,4,5,6,7
 */

import {
  createStorybookEnvironment,
  createGroundContactAO,
} from './storybook-toon-stickman.js';
import { createCareerStickman } from '../skills/storybook-toon-stickman/lib/careers.js';

const CAREER_SLOTS = [
  {
    career: 'chef',
    label: 'CHEF',
    expr: 'happy',
    sampleT: 0.1,
    spine: [-0.02, 0.0, 0.015],
    head: [-0.02, 0.0, 0.02],
    leftArm: [-0.14, 0.0, -0.58, -0.18, 0.0, -0.18],
    rightArm: [-0.18, 0.0, 0.62, -0.16, 0.0, 0.22],
    look: { lookX: 0.0, lookY: 0.03 },
    camPos: [0.0, 1.32, 3.05],
    camTarget: [0.0, 1.24, 0.0],
  },
  {
    career: 'doctor',
    label: 'DOCTOR',
    expr: 'happy',
    sampleT: 0.1,
    spine: [0.0, 0.0, -0.01],
    head: [-0.01, 0.02, 0.02],
    leftArm: [-0.26, 0.16, -0.52, -0.32, 0.08, -0.12],
    rightArm: [-0.12, 0.0, 0.44, -0.22, 0.0, -0.38],
    look: { lookX: 0.0, lookY: 0.02 },
    camPos: [0.0, 1.30, 2.75],
    camTarget: [0.0, 1.22, 0.0],
  },
  {
    career: 'firefighter',
    label: 'FIREFIGHTER',
    expr: 'determined',
    sampleT: 0.1,
    spine: [0.05, 0.0, 0.0],
    head: [0.04, 0.0, 0.0],
    leftArm: [-0.14, 0.0, -0.44, -0.22, 0.0, 0.56],
    rightArm: [-0.14, -0.08, 0.58, -0.20, 0.0, 0.16],
    look: { lookX: 0.0, lookY: -0.04 },
    camPos: [0.0, 1.30, 3.16],
    camTarget: [0.06, 1.22, 0.0],
  },
  {
    career: 'engineer',
    label: 'ENGINEER',
    expr: 'wink',
    sampleT: 0.1,
    spine: [0.0, -0.03, -0.02],
    head: [-0.02, 0.06, -0.08],
    leftArm: [-0.22, 0.12, -0.52, -0.28, 0.10, -0.12],
    rightArm: [-0.16, -0.06, 0.60, -0.20, 0.0, 0.18],
    look: { lookX: 0.08, lookY: 0.02 },
    camPos: [0.0, 1.30, 2.94],
    camTarget: [0.0, 1.22, 0.0],
  },
  {
    career: 'police',
    label: 'POLICE',
    expr: 'skeptical',
    sampleT: 0.1,
    spine: [0.01, -0.05, 0.02],
    head: [0.02, -0.08, 0.04],
    leftArm: [0.06, 0.0, -0.44, -0.22, 0.0, 0.72],
    rightArm: [-0.20, -0.08, 0.56, -0.24, 0.0, 0.34],
    look: { lookX: 0.35, lookY: 0.04 },
    camPos: [0.0, 1.30, 2.86],
    camTarget: [0.0, 1.22, 0.0],
  },
  {
    career: 'astronaut',
    label: 'ASTRONAUT',
    expr: 'surprised',
    sampleT: 0.1,
    spine: [-0.03, 0.0, 0.0],
    head: [-0.02, 0.0, 0.02],
    leftArm: [-0.16, 0.0, -0.52, -0.22, 0.0, -0.26],
    rightArm: [-0.12, -0.08, 0.54, -0.16, 0.0, 0.18],
    look: { lookX: 0.0, lookY: 0.05 },
    camPos: [0.0, 1.32, 3.22],
    camTarget: [0.08, 1.24, 0.0],
  },
];

// Clean staggered 2-row semi-circle where EVERY single character face, hat & foot reads unblocked!
// X order: chef(-1.38), engineer(-0.72), doctor(-0.42), firefighter(+0.42), police(+0.72), astronaut(+1.38)
const GROUP_LAYOUT = [
  { x: -1.42, z: -0.78, rotY: 0.30 },  // chef (back-far-left)
  { x: -0.44, z: -1.08, rotY: 0.10 },  // doctor (back-mid-left)
  { x: 0.44,  z: -1.08, rotY: -0.10 }, // firefighter (back-mid-right)
  { x: -0.82, z: 0.72,  rotY: 0.18 },  // engineer (front-left)
  { x: 0.82,  z: 0.72,  rotY: -0.18 }, // police (front-right)
  { x: 1.42,  z: -0.78, rotY: -0.30 }, // astronaut (back-far-right)
];

function applySlotPose(rig, slot) {
  const { hips, spine, neck, headGroup, leftArm, rightArm, leftLeg, rightLeg } = rig.joints;
  hips.position.y = rig.hipHeight;
  hips.rotation.set(0, 0, 0);
  spine.rotation.set(...slot.spine);
  neck.rotation.set(0, 0, 0);
  headGroup.rotation.set(...slot.head);
  headGroup.scale.set(1, 1, 1);

  leftLeg.hip.rotation.set(0, 0, 0);
  rightLeg.hip.rotation.set(0, 0, 0);
  leftLeg.knee.rotation.set(0, 0, 0);
  rightLeg.knee.rotation.set(0, 0, 0);

  leftArm.shoulder.rotation.set(slot.leftArm[0], slot.leftArm[1], slot.leftArm[2]);
  leftArm.elbow.rotation.set(slot.leftArm[3], slot.leftArm[4], slot.leftArm[5]);
  rightArm.shoulder.rotation.set(slot.rightArm[0], slot.rightArm[1], slot.rightArm[2]);
  rightArm.elbow.rotation.set(slot.rightArm[3], slot.rightArm[4], slot.rightArm[5]);

  rig.applyExpression(slot.expr, slot.sampleT, {
    autoBlink: false,
    applyHeadMotion: false,
    ...slot.look,
  });
}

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

export function createScene({ THREE, width, height }) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 120);

  const env = createStorybookEnvironment(THREE, { preset: 'makulay-day' });
  scene.add(env.group);
  env.applyToScene(scene);

  const sharedMatLib = env.matLib;
  const characters = CAREER_SLOTS.map((slot) => {
    const rig = createCareerStickman(THREE, {
      career: slot.career,
      materials: sharedMatLib,
    });
    syncHeroRim(rig, env.lighting);
    const ao = createGroundContactAO(THREE, 0.0165);
    const wrapper = new THREE.Group();
    wrapper.add(rig.root);
    wrapper.add(ao);
    scene.add(wrapper);
    return { slot, rig, wrapper };
  });

  function frameIndexAt(t) {
    return Math.max(0, Math.min(7, Math.round(t)));
  }

  function renderAt(t = 0) {
    const idx = frameIndexAt(t);
    env.update(idx * 0.45);

    if (idx < 6) {
      camera.fov = 34;
      camera.updateProjectionMatrix();

      characters.forEach((entry, i) => {
        const active = i === idx;
        entry.wrapper.visible = active;
        if (active) {
          entry.wrapper.position.set(0, 0, 0);
          entry.wrapper.rotation.set(0, 0, 0);
          applySlotPose(entry.rig, entry.slot);
          camera.position.set(...entry.slot.camPos);
          camera.lookAt(...entry.slot.camTarget);
        }
      });
      return;
    }

    // Group lineup frames (t = 6 front semi-circle, t = 7 3/4 angled showcase)
    characters.forEach((entry, i) => {
      entry.wrapper.visible = true;
      const layout = GROUP_LAYOUT[i];
      entry.wrapper.position.set(layout.x, 0, layout.z);
      entry.wrapper.rotation.set(0, layout.rotY, 0);
      applySlotPose(entry.rig, entry.slot);
    });

    camera.fov = 44;
    camera.updateProjectionMatrix();
    if (idx === 6) {
      // Slightly elevated wide front view framing all 6 faces, hats, props & grounded feet cleanly!
      camera.position.set(0.0, 2.05, 8.65);
      camera.lookAt(0.0, 0.96, -0.25);
    } else {
      // Angled 3/4 view fitting all 6 characters cleanly inside frame with depth & rear silhouette detail!
      camera.position.set(6.35, 2.15, 5.15);
      camera.lookAt(0.0, 0.96, -0.30);
    }
  }

  function getCaptionAt(t = 0) {
    const idx = frameIndexAt(t);
    if (idx < 6) {
      return {
        type: 'banner',
        title: '',
        subtitle: CAREER_SLOTS[idx].label,
        subtitleScale: 1.0,
      };
    }
    return {
      type: 'banner',
      title: '',
      subtitle: idx === 6 ? '6-CAREER CAST' : '3/4 GROUP VIEW',
      subtitleScale: 1.0,
    };
  }

  return {
    scene,
    camera,
    renderAt,
    getCaptionAt,
    meta: {
      duration: 8,
      width,
      height,
      style: 'storybook-toon-stickman-careers-qa',
      careers: CAREER_SLOTS.map((c) => c.career),
    },
  };
}
