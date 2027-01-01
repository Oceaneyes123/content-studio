import { mountStorybookScene } from '../../renderer.js';
import {
  createStorybookEnvironment,
  createCameraTrack,
  evaluateExpressionTimeline,
  actor,
  anchor,
  applyCamera,
} from '../../../../skills/storybook-toon-stickman/lib/index.js';
import {
  createEp05Cast,
  poseStirPot,
  poseSweatPanic,
  poseBombFreeze,
  poseTurnKnob,
  poseBandCheer,
  posePinchDrop,
  poseTasteHappy,
  poseShockFreeze,
  poseMamaPatis,
} from './cast.js';
import {
  hideCentralVillageLandmarks,
  createSeasoningSachet,
  createKitchenSet,
  createAjinomotoStageSet,
  createMagicSarapStageSet,
} from './sets.js';

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function lerp(a, b, u) {
  return a + (b - a) * u;
}

function lerp3(a, b, u) {
  return [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
}

function smoothstep(a, b, x) {
  if (b <= a) return x >= b ? 1 : 0;
  const u = clamp01((x - a) / (b - a));
  return u * u * (3 - 2 * u);
}

export const DEFAULT_STARTS = [0.0, 30.78, 44.64, 60.38, 96.1846];

function buildActorPositions(starts) {
  const [, t1, t2, t3] = starts;

  function cookPosAt(t) {
    if (t < t1) {
      // Seg 0: Cook stands to the LEFT of the soup pot (-1.02) so pot & steam are NEVER blocked!
      const u = smoothstep(12.6, 14.4, t);
      return lerp3([-1.02, 0, -1.62], [0.45, 0, -1.62], u);
    }
    if (t < t2) {
      // Positioned close enough to physically turn the lowered Volume Knob!
      return [0.22, 0, -1.25];
    }
    if (t < t3) {
      return [-1.75, 0, -0.55];
    }
    // Seg 3: Slides slightly closer to pot during Ajinomoto pinch (72.7 -> 77.6s)!
    const pinchClose = smoothstep(72.5, 73.6, t) * (1 - smoothstep(77.4, 78.4, t));
    return lerp3([-1.02, 0, -1.62], [-0.74, 0, -1.78], pinchClose);
  }

  function mamaPosAt(t) {
    const u = smoothstep(81.2, 83.6, t);
    return lerp3([4.65, 0, -0.65], [3.25, 0, -0.65], u);
  }

  return { cookPosAt, mamaPosAt };
}

export function buildCameraTrack(starts = DEFAULT_STARTS) {
  const [t0, t1, t2, t3, tEnd] = starts;
  const pos = buildActorPositions(starts);

  return createCameraTrack({
    actors: {
      cook: pos.cookPosAt,
      mama: pos.mamaPosAt,
    },
    anchors: {
      pot: [-0.15, 1.38, -2.82],
      cabinet: [1.65, 2.02, -3.0],
      clock: [-2.25, 2.55, -3.32],
      board: [-1.78, 1.12, -2.75],
      sachets: [1.18, 1.32, -2.55],
      ajiHero: [-1.15, 1.25, -2.55],
      knob: [0.95, 1.18, -1.55],
      magicHero: [0.0, 1.55, -3.05],
      egg: [0.0, 0.72, -0.15],
    },
    segments: [
      // Seg 0 (0.00 -> 30.78): Home Kitchen Hook (pulled back so Cook + Pot + Magic Sarap + Ajinomoto all fit!), 10-Min Panic, Cabinet Bomb Defusal
      [
        [t0, [0.22, 1.78, 3.25], [0.22, 1.24, -2.55], 50, 0.0],
        [7.16, [-0.85, 2.02, 2.65], [-1.05, 1.62, -2.85], 50, 0.012],
        [13.12, [0.85, 1.92, 1.55], anchor('cabinet', [-0.2, -0.05, 0.0]), 46, -0.01],
        [19.22, [1.62, 2.05, -0.25], anchor('cabinet', [0.0, -0.05, 0.0]), 42, 0.0],
        [26.94, [1.58, 1.98, -0.08], anchor('cabinet', [0.0, -0.05, 0.0]), 41, 0.0],
        [t1, [1.45, 1.95, 0.1], anchor('cabinet', [0.0, -0.05, 0.0]), 42, 0.0],
      ],
      // Seg 1 (30.78 -> 44.64): Ajinomoto Pure MSG, No-Spice Badges & Volume Knob Studio
      [
        [t1, [-0.95, 1.72, 1.75], anchor('ajiHero', [0.12, 0.25, 0.0]), 46, 0.0],
        [35.72, [-0.15, 1.88, 2.65], [-0.25, 1.48, -2.25], 50, 0.015],
        [38.82, [0.45, 1.82, 2.45], [0.65, 1.15, -1.75], 50, -0.012],
        [42.0, [0.95, 2.05, 2.15], [0.95, 1.25, -2.35], 50, 0.0],
        [t2, [0.75, 2.15, 2.45], [0.45, 1.25, -2.45], 50, 0.0],
      ],
      // Seg 2 (44.64 -> 60.38): Magic Sarap All-in-One Spice Band Stage
      [
        [t2, [0.0, 1.85, 2.25], anchor('magicHero', [0.0, 0.05, 0.0]), 48, 0.0],
        [47.76, [-0.45, 1.95, 3.05], [0.0, 1.15, -2.05], 52, 0.015],
        [53.0, [0.65, 1.85, 2.85], [0.0, 1.05, -1.85], 50, -0.015],
        [57.38, [0.25, 1.72, 2.05], anchor('egg', [0.0, 0.05, 0.0]), 44, 0.0],
        [t3, [0.15, 1.55, 1.75], anchor('egg', [0.0, 0.05, 0.0]), 42, 0.0],
      ],
      // Seg 3 (60.38 -> 96.5221): Back in Kitchen — 5 Min, Board, Wave, Pinch, Perfect!, Mama Patis & Loop
      [
        [t3, [-1.45, 2.25, 1.55], anchor('clock', [0.35, -0.25, 0.0]), 48, 0.0],
        [64.5, [-1.25, 1.78, 2.45], [-1.35, 1.18, -2.35], 48, 0.01],
        [69.0, [-0.55, 1.82, 2.05], [-0.52, 1.32, -2.35], 46, -0.01],
        [75.26, [-0.55, 1.72, 1.45], [-0.52, 1.35, -2.25], 44, 0.0],
        [78.74, [-0.75, 1.68, 1.35], actor('cook', [0.05, 1.25, 0.0]), 44, 0.0],
        [82.5, [0.55, 1.58, 0.75], actor('mama', [0.0, 1.18, 0.0]), 48, 0.01],
        [86.5, [0.85, 1.56, 0.35], actor('mama', [0.0, 1.18, 0.0]), 46, 0.0],
        [89.0, [0.95, 1.56, 0.25], actor('mama', [0.0, 1.22, 0.0]), 45, 0.0],
        [90.64, [1.18, 1.48, 0.35], anchor('sachets', [0.0, 0.02, 0.0]), 44, 0.0],
        [95.18, [0.55, 1.72, 2.65], [0.35, 1.25, -2.55], 49, 0.0],
        [tEnd, [0.22, 1.78, 3.25], [0.22, 1.24, -2.55], 50, 0.0],
      ],
    ],
  });
}

// Fixed `expr` key (matching expressions.js evaluateExpressionTimeline)!
const COOK_EXPRESSIONS = [
  { t: 0.0, expr: 'skeptical', lookX: 0.35, lookY: -0.1 },
  { t: 7.16, expr: 'surprised', lookX: -0.4, lookY: 0.2 },
  { t: 11.72, expr: 'surprised', lookX: 0.25, lookY: 0.1 },
  { t: 16.52, expr: 'skeptical', lookX: 0.45, lookY: 0.25 },
  { t: 26.94, expr: 'determined', lookX: 0.0, lookY: 0.0 },
  { t: 30.78, expr: 'talk', lookX: -0.35, lookY: 0.0 },
  { t: 38.82, expr: 'happy', lookX: 0.35, lookY: -0.1 },
  { t: 44.64, expr: 'joyClosed', lookX: 0.3, lookY: 0.1 },
  { t: 57.38, expr: 'happy', lookX: 0.4, lookY: -0.15 },
  { t: 60.38, expr: 'skeptical', lookX: -0.35, lookY: 0.15 },
  { t: 68.6, expr: 'surprised', lookX: 0.25, lookY: -0.1 },
  { t: 72.88, expr: 'determined', lookX: 0.25, lookY: -0.18 },
  { t: 78.74, expr: 'joyClosed', lookX: 0.0, lookY: 0.05 },
  { t: 81.2, expr: 'surprised', lookX: 0.6, lookY: 0.0 },
  { t: 89.04, expr: 'surprised', lookX: 0.55, lookY: 0.05 },
  { t: 90.64, expr: 'wink', lookX: 0.0, lookY: 0.0 },
];

const MAMA_EXPRESSIONS = [
  { t: 80.5, expr: 'skeptical', lookX: -0.25, lookY: 0.0 },
  { t: 83.2, expr: 'determined', lookX: -0.1, lookY: 0.0 },
  { t: 87.5, expr: 'determined', lookX: 0.0, lookY: 0.05 },
];

export function createFilm(canvas, starts = DEFAULT_STARTS, logos = {}) {
  return mountStorybookScene(canvas, ({ THREE, width, height }) => {
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 160);

    const envDay = createStorybookEnvironment(THREE, { preset: 'makulay-day' });
    const envNight = createStorybookEnvironment(THREE, { preset: 'malambot-night' });
    const envSunset = createStorybookEnvironment(THREE, { preset: 'sunset-fiesta' });

    hideCentralVillageLandmarks(envDay);
    hideCentralVillageLandmarks(envNight);
    hideCentralVillageLandmarks(envSunset);

    scene.add(envDay.group);
    scene.add(envNight.group);
    scene.add(envSunset.group);

    const matLib = envDay.matLib;
    const cast = createEp05Cast(THREE, matLib, createSeasoningSachet, logos);
    scene.add(cast.cook.root);
    scene.add(cast.mama.root);

    const kitchenSet = createKitchenSet(THREE, matLib, logos);
    const ajiStage = createAjinomotoStageSet(THREE, matLib, logos);
    const magicStage = createMagicSarapStageSet(THREE, matLib, logos);
    scene.add(kitchenSet.group);
    scene.add(ajiStage.group);
    scene.add(magicStage.group);

    const pos = buildActorPositions(starts);
    const track = buildCameraTrack(starts);
    let activeEnvKey = null;

    function selectEnv(key) {
      if (activeEnvKey === key) return;
      activeEnvKey = key;
      envDay.group.visible = key === 'day';
      envNight.group.visible = key === 'night';
      envSunset.group.visible = key === 'sunset';
      const activeEnv = key === 'day' ? envDay : key === 'night' ? envNight : envSunset;
      activeEnv.applyToScene(scene, cast.cook);
    }

    function renderAt(t) {
      const [, t1, t2, t3] = starts;
      const inSeg0 = t < t1;
      const inSeg1 = t >= t1 && t < t2;
      const inSeg2 = t >= t2 && t < t3;
      const inSeg3 = t >= t3;

      kitchenSet.group.visible = inSeg0 || inSeg3;
      ajiStage.group.visible = inSeg1;
      magicStage.group.visible = inSeg2;

      if (inSeg0 || inSeg3) {
        selectEnv('day');
        envDay.update(t);
      } else if (inSeg1) {
        selectEnv('night');
        envNight.update(t);
      } else {
        selectEnv('sunset');
        envSunset.update(t);
      }

      const cp = pos.cookPosAt(t);
      cast.cook.root.position.set(cp[0], cp[1], cp[2]);
      const mp = pos.mamaPosAt(t);
      cast.mama.root.position.set(mp[0], mp[1], mp[2]);
      cast.mama.root.visible = inSeg3 && t >= 80.8;

      // Ladle hidden during panic & pinch beats so it never pokes Cook's chin!
      cast.ladle.visible = (inSeg0 && t < 9.7) || (inSeg3 && t < 68.4) || (inSeg3 && t >= 77.6 && t < 81.2);
      // Mini Ajinomoto packet visible in Cook's left hand during the pinch beat!
      cast.miniAji.visible = inSeg3 && t >= 72.7 && t < 77.6;

      let sweating = false;
      if (inSeg0) {
        if (t < 9.7) {
          cast.cook.root.rotation.y = 0.42;
          poseStirPot(cast.cook, t);
        } else if (t < 16.5) {
          cast.cook.root.rotation.y = 0.35;
          poseSweatPanic(cast.cook, t);
          sweating = true;
        } else {
          cast.cook.root.rotation.y = 0.55;
          poseBombFreeze(cast.cook, t);
          sweating = t < 26.94;
        }
      } else if (inSeg1) {
        cast.cook.root.rotation.y = 0.25;
        const knobLvl = smoothstep(38.6, 42.2, t);
        const noBadgesAlpha = smoothstep(35.5, 36.2, t) * (1 - smoothstep(38.5, 39.2, t));
        poseTurnKnob(cast.cook, t, knobLvl);
        ajiStage.update(t, knobLvl, noBadgesAlpha);
      } else if (inSeg2) {
        cast.cook.root.rotation.y = 0.52;
        poseBandCheer(cast.cook, t);
        const bandEnergy = smoothstep(47.4, 48.8, t);
        const eggBurst = smoothstep(57.2, 58.3, t);
        magicStage.update(t, bandEnergy, eggBurst);
      } else {
        if (t < 68.4) {
          cast.cook.root.rotation.y = t < 66.5 ? -0.35 : 0.42;
          poseStirPot(cast.cook, t);
        } else if (t < 72.7) {
          cast.cook.root.rotation.y = 0.32;
          poseSweatPanic(cast.cook, t);
          sweating = true;
        } else if (t < 77.6) {
          cast.cook.root.rotation.y = 0.55;
          const dropP = smoothstep(75.8, 77.3, t);
          posePinchDrop(cast.cook, t, dropP);
        } else if (t < 81.2) {
          cast.cook.root.rotation.y = 0.18;
          const lift = smoothstep(77.8, 79.0, t);
          poseTasteHappy(cast.cook, t, lift);
        } else if (t < 90.64) {
          cast.cook.root.rotation.y = lerp(0.18, 1.35, smoothstep(81.2, 82.2, t));
          poseShockFreeze(cast.cook, t);
          sweating = true;
        } else {
          cast.cook.root.rotation.y = 0.42;
          poseStirPot(cast.cook, t);
        }
      }

      if (cast.mama.root.visible) {
        cast.mama.root.rotation.y = -Math.PI / 2 - 0.14;
        const patisRaise = smoothstep(84.8, 88.2, t);
        poseMamaPatis(cast.mama, t, patisRaise);
        const mamaState = evaluateExpressionTimeline(MAMA_EXPRESSIONS, t);
        // Deadpan closed mouth for Mama's serious silent glare!
        mamaState.mouthStyle = 'smirk';
        mamaState.mouthScaleX = 0.72;
        mamaState.mouthScaleY = 0.55;
        cast.mama.applyExpression(mamaState, t);
      }

      cast.cook.applyExpression(evaluateExpressionTimeline(COOK_EXPRESSIONS, t), t);
      cast.sweat.update(t, sweating);

      if (kitchenSet.group.visible) {
        const cabOpen = inSeg0 ? smoothstep(13.0, 14.6, t) : 0.0;
        const showCounterSachets = (inSeg0 && t < 12.6) || (inSeg3 && t >= 89.6);
        const bombPulse = inSeg0 ? smoothstep(18.6, 19.6, t) * (1 - smoothstep(27.0, 28.0, t) * 0.5) : 0;
        const doorOpen = inSeg3 ? smoothstep(81.0, 82.4, t) : 0;
        const mamaDrama = inSeg3 ? smoothstep(81.2, 83.2, t) * (1 - smoothstep(89.8, 90.6, t)) : 0;
        let clockMins = 10;
        if (inSeg0) {
          clockMins = 10 - clamp01((t - 7.16) / 21) * 2.5;
        } else {
          const freezeT = Math.min(t, 75.26);
          clockMins = 5 - clamp01((freezeT - 60.38) / 14.88) * 1.2;
        }
        const saltyWave = inSeg3 ? smoothstep(68.6, 69.4, t) * (1 - smoothstep(71.8, 72.6, t)) : 0;
        const pinchProgress = inSeg3 && t >= 75.8 && t <= 77.6 ? (t - 75.8) / 1.8 : -1;
        const timeFreeze = inSeg3 ? smoothstep(75.1, 75.5, t) * (1 - smoothstep(77.1, 77.6, t)) : 0;
        const finalePresent = inSeg3 ? smoothstep(90.4, 91.5, t) * (1 - smoothstep(95.1, 96.4, t)) : 0;

        kitchenSet.update(t, {
          cabOpen,
          bombPulse,
          doorOpen,
          clockMinutesLeft: clockMins,
          saltyWave,
          pinchProgress,
          finalePresent,
          showCounterSachets,
          mamaDrama,
          timeFreeze,
        });
      }

      applyCamera(camera, track.camAt(t));
    }

    return {
      scene,
      camera,
      renderAt,
      dispose() {
        scene.traverse((obj) => {
          if (obj.geometry) obj.geometry.dispose();
          if (obj.material) {
            const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
            for (const m of mats) {
              if (m.map) m.map.dispose();
              m.dispose();
            }
          }
        });
      },
    };
  });
}
