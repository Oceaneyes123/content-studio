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
  createEp04Cast,
  createHandTruckWithCrates,
  resetPose,
  poseBreathing,
  poseWalk,
  poseTapWatch,
  poseShowWatchHappy,
  poseCupGlass,
  poseTapPlaque,
  posePushCart,
  poseSweep,
  poseBriefHuddle,
  poseInspectUp,
  poseFlipSign,
  poseWave,
} from './cast.js';
import {
  hideCentralVillageLandmarks,
  createMallPlazaSet,
  createAtriumPreOpenSet,
  createChillerAndEscalatorSet,
  createEdsaRushSet,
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

export const DEFAULT_STARTS = [0.0, 16.26, 33.0, 58.84, 82.74, 97.4315];

/**
 * Shared pure actor position functions used by both camera track & render loop.
 */
function buildActorPositions(starts) {
  const [t0, t1, t2, t3, t4, tEnd] = starts;

  function shopperPosAt(t) {
    if (t < t1) {
      return [-0.38, 0, -2.35];
    }
    if (t >= t4 && t < 87.5) {
      return [-0.35, 0, -2.25];
    }
    if (t >= 87.5 && t < 94.96) {
      // Strolls smiling through open glass doors
      const u = smoothstep(87.5, 92.2, t);
      return lerp3([-0.35, 0, -2.25], [0.0, 0, -3.95], u);
    }
    if (t >= 94.96) {
      // Smoothly matches opening loop position
      const u = smoothstep(94.96, tEnd, t);
      return lerp3([0.0, 0, -3.95], [-0.38, 0, -2.35], u);
    }
    return [-0.38, 0, -2.35];
  }

  function guardPosAt(t) {
    if (t < 8.4) return [2.55, 0, -2.55];
    if (t < t1) {
      const u = smoothstep(8.4, 10.2, t);
      return lerp3([2.55, 0, -2.55], [0.92, 0, -2.62], u);
    }
    if (t < t2) {
      return [1.85, 0, 1.45];
    }
    if (t < t4) {
      return [1.45, 0, 3.62];
    }
    // Seg 4: stands clearly between open door & 10:00 AM plaque
    const u = smoothstep(84.2, 86.2, t);
    return lerp3([0.92, 0, -2.62], [1.32, 0, -2.85], u);
  }

  function crew1PosAt(t) {
    const u = smoothstep(t1 + 0.5, 25.5, t);
    return lerp3([2.1, 0, -4.4], [0.15, 0, -0.8], u);
  }

  function techPosAt() {
    return [-2.35, 0, -1.65];
  }

  return { shopperPosAt, guardPosAt, crew1PosAt, techPosAt };
}

/**
 * Pure continuous drone camera track with 5 zero-cut setting segments.
 */
export function buildCameraTrack(starts = DEFAULT_STARTS) {
  const [t0, t1, t2, t3, t4, tEnd] = starts;
  const pos = buildActorPositions(starts);

  return createCameraTrack({
    actors: {
      shopper: pos.shopperPosAt,
      guard: pos.guardPosAt,
      crew1: pos.crew1PosAt,
      tech: pos.techPosAt,
    },
    anchors: {
      door: [0, 1.45, -4.1],
      plaque: [2.38, 1.48, -2.55],
      shutter: [-3.9, 1.85, -2.2],
      aisle: [0.0, 1.4, -0.6],
      meter: [-2.3, 2.25, -4.65],
      chiller: [-4.0, 1.75, -2.0],
      escalator: [4.1, 1.55, -1.8],
      thermo: [2.3, 2.75, -4.65],
      avenue: [-0.4, 1.25, -0.4],
      sign11: [2.02, 1.56, 3.65],
    },
    segments: [
      // Seg 0 (0.00 -> 16.26): Mall Plaza Exterior
      [
        [t0, actor('shopper', [0.42, 1.42, 3.75]), actor('shopper', [0.04, 1.02, 0.0]), 44, 0.0],
        [3.6, actor('shopper', [1.15, 1.52, 4.15]), actor('shopper', [0.0, 1.10, -0.35]), 46, 0.01],
        [8.4, [1.25, 1.75, 4.15], [0.85, 1.22, -2.65], 50, -0.01],
        [12.4, [1.15, 1.65, 3.85], [0.95, 1.22, -2.85], 49, 0.0],
        [t1, [0.12, 1.58, -1.45], anchor('door', [0, 0.05, 0]), 48, 0.0],
      ],
      // Seg 1 (16.26 -> 33.00): Mall Atrium Pre-Opening
      [
        [t1, [1.35, 2.05, 2.95], anchor('shutter', [0.2, -0.1, 0.0]), 52, 0.0],
        [20.2, [1.65, 2.05, 3.35], anchor('shutter', [1.6, -0.4, 0.5]), 52, 0.01],
        [23.4, [2.35, 1.85, 3.65], actor('crew1', [-0.25, 0.95, 0.0]), 50, -0.01],
        [27.2, [-1.55, 2.15, 4.85], [0.35, 1.15, 0.35], 52, 0.0],
        [t2, [0.0, 3.45, 6.45], [0.0, 1.45, -2.15], 54, 0.0],
      ],
      // Seg 2 (33.00 -> 58.84): HVAC Chiller Room & Empty 7:30 AM Atrium
      [
        [t2, [-2.25, 2.28, 0.65], anchor('meter', [0, -0.12, 0]), 46, 0.0],
        [36.5, [-2.15, 2.22, 0.75], anchor('meter', [0, -0.15, 0]), 46, 0.0],
        [39.8, [-1.65, 1.98, 2.75], [-3.15, 1.65, -2.25], 52, 0.015],
        [44.2, [2.65, 2.35, 4.25], anchor('escalator', [-0.25, 0.25, -0.15]), 54, -0.015],
        [51.2, [4.65, 2.65, 3.65], anchor('escalator', [-0.35, 0.35, -0.35]), 52, 0.01],
        [55.2, [2.55, 2.65, 4.15], [3.05, 2.95, -4.55], 54, 0.0],
        [t3, [2.35, 2.85, 4.35], [2.95, 2.95, -4.55], 54, 0.0],
      ],
      // Seg 3 (58.84 -> 82.74): Morning Avenue / EDSA Rush -> Holiday 11 AM Shift
      [
        [t3, [-4.8, 4.15, 9.65], [-0.4, 1.35, -0.6], 54, 0.015],
        [65.5, [-0.85, 3.65, 10.2], [-0.45, 1.35, -0.5], 54, 0.0],
        [71.6, [1.65, 4.45, 9.45], [-0.2, 1.65, -1.2], 56, -0.015],
        [75.4, [2.15, 2.35, 8.25], [1.95, 1.85, 3.15], 50, 0.01],
        [78.2, [1.95, 1.72, 7.85], anchor('sign11', [-0.08, 0.08, 0]), 48, 0.0],
        [t4, [1.95, 1.72, 7.95], anchor('sign11', [-0.08, 0.12, 0]), 48, 0.0],
      ],
      // Seg 4 (82.74 -> 97.4315): Mall Plaza Exterior — 10:00 AM Payoff & Loop
      [
        [t4, actor('shopper', [0.42, 1.48, 3.65]), actor('shopper', [0.05, 1.05, -0.15]), 44, 0.0],
        [86.5, [0.45, 1.85, 3.45], [0.1, 1.35, -3.55], 52, 0.0],
        [91.8, [0.25, 1.75, 2.85], [0.0, 1.35, -3.85], 50, 0.0],
        [95.2, actor('shopper', [0.48, 1.45, 3.70]), actor('shopper', [0.04, 1.04, 0.0]), 44, 0.0],
        [tEnd, actor('shopper', [0.42, 1.42, 3.75]), actor('shopper', [0.04, 1.02, 0.0]), 44, 0.0],
      ],
    ],
  });
}

export function createEpisodeScene({ THREE, width, height, starts }) {
  const s = starts && starts.length >= 6 ? starts : DEFAULT_STARTS;
  const [t0, t1, t2, t3, t4, tEnd] = s;
  const pos = buildActorPositions(s);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 140);

  // Full PBR storybook environments (3 moods reused across the 5 settings)
  const envDay = createStorybookEnvironment(THREE, { preset: 'makulay-day' });
  const envNight = createStorybookEnvironment(THREE, { preset: 'malambot-night' });
  const envFiesta = createStorybookEnvironment(THREE, { preset: 'sunset-fiesta' });
  hideCentralVillageLandmarks(envDay);
  hideCentralVillageLandmarks(envNight);
  hideCentralVillageLandmarks(envFiesta, { keepBanderitas: true });

  scene.add(envDay.group, envNight.group, envFiesta.group);

  // Shared episode cast (uses day matLib PBR library)
  const cast = createEp04Cast(THREE, envDay.matLib);
  const handTruck = createHandTruckWithCrates(THREE, envDay.matLib);

  // World containers toggled cleanly by segment
  const plazaSet = createMallPlazaSet(THREE, envDay.matLib);
  const atriumSet = createAtriumPreOpenSet(THREE, envDay.matLib);
  const chillerSet = createChillerAndEscalatorSet(THREE, envNight.matLib);
  const edsaSet = createEdsaRushSet(THREE, envDay.matLib);

  scene.add(plazaSet.group, atriumSet.group, chillerSet.group, edsaSet.group);
  scene.add(handTruck.group);

  // Attach cast once to scene and toggle visibility per segment
  const allCastPairs = [
    [cast.shopper, cast.shopperAO],
    [cast.guard, cast.guardAO],
    [cast.crew1, cast.crew1AO],
    [cast.crew2, cast.crew2AO],
    [cast.tech, cast.techAO],
    ...cast.commuters.map((c) => [c.rig, c.ao]),
  ];
  for (const [rig, ao] of allCastPairs) {
    scene.add(rig.root, ao);
  }

  // Deterministic expression timelines
  const shopperExpr = [
    { t: 0.0, expr: 'skeptical', lookX: -0.15, lookY: -0.25 },
    { t: 3.6, expr: 'surprised', blend: 0.20, lookY: 0.08 },
    { t: 8.6, expr: 'skeptical', blend: 0.22, lookX: 0.45 },
    { t: 82.74, expr: 'happy', blend: 0.16, lookY: -0.10 },
    { t: 86.2, expr: 'joyClosed', blend: 0.18 },
    { t: 89.2, expr: 'happy', blend: 0.22 },
    { t: 94.96, expr: 'skeptical', blend: 0.35, lookX: -0.15 },
  ];
  const guardExpr = [
    { t: 0.0, expr: 'neutral' },
    { t: 9.8, expr: 'talk', blend: 0.18 },
    { t: 16.26, expr: 'talk', blend: 0.18 },
    { t: 58.84, expr: 'neutral' },
    { t: 74.0, expr: 'happy', blend: 0.22 },
    { t: 77.5, expr: 'determined', blend: 0.16 },
    { t: 82.74, expr: 'happy', blend: 0.18 },
  ];
  const techExpr = [
    { t: 33.0, expr: 'neutral' },
    { t: 35.4, expr: 'surprised', blend: 0.18, lookY: 0.28 },
    { t: 40.5, expr: 'skeptical', blend: 0.22 },
    { t: 54.4, expr: 'happy', blend: 0.25 },
  ];

  const track = buildCameraTrack(s);
  let activeEnvPreset = null;

  function applyEnv(env) {
    if (activeEnvPreset === env.preset) return;
    activeEnvPreset = env.preset;
    env.applyToScene(scene, cast.shopper);
    // Sync Fresnel rim colors onto all active rigs
    for (const [rig] of allCastPairs) {
      if (rig.rimMat?.uniforms) {
        rig.rimMat.uniforms.uColor.value.setHex(env.lighting.heroRimColor);
        rig.rimMat.uniforms.uPower.value = env.lighting.heroRimPower;
        rig.rimMat.uniforms.uStrength.value = env.lighting.heroRimStrength;
      }
      if (rig.hatRimMat?.uniforms) {
        rig.hatRimMat.uniforms.uColor.value.setHex(env.lighting.hatRimColor);
        rig.hatRimMat.uniforms.uPower.value = env.lighting.hatRimPower ?? (env.lighting.heroRimPower - 0.1);
        rig.hatRimMat.uniforms.uStrength.value = env.lighting.heroRimStrength * 0.92;
      }
    }
  }

  function hideAllCast() {
    for (const [rig, ao] of allCastPairs) {
      rig.root.visible = false;
      ao.visible = false;
      resetPose(rig);
    }
    handTruck.group.visible = false;
  }

  function place(rig, ao, p, rotY = 0) {
    rig.root.visible = true;
    ao.visible = true;
    rig.root.position.set(p[0], p[1], p[2]);
    rig.root.rotation.y = rotY;
    ao.position.set(p[0], 0.016, p[2]);
  }

  function renderAt(t) {
    const time = Math.max(0, Math.min(tEnd, Number(t) || 0));
    hideAllCast();

    const segPlaza0 = time < t1;
    const segAtrium = time >= t1 && time < t2;
    const segChiller = time >= t2 && time < t3;
    const segEdsa = time >= t3 && time < t4;
    const segPlaza4 = time >= t4;
    const useFiesta = segEdsa && time >= 73.96;

    envDay.group.visible = segPlaza0 || segAtrium || segPlaza4 || (segEdsa && !useFiesta);
    envNight.group.visible = segChiller;
    envFiesta.group.visible = useFiesta;

    plazaSet.group.visible = segPlaza0 || segPlaza4;
    atriumSet.group.visible = segAtrium;
    chillerSet.group.visible = segChiller;
    edsaSet.group.visible = segEdsa;

    if (segChiller) {
      applyEnv(envNight);
      envNight.update(time);
    } else if (useFiesta) {
      applyEnv(envFiesta);
      envFiesta.update(time);
    } else {
      applyEnv(envDay);
      envDay.update(time);
    }

    // -----------------------------------------------------------------------
    // Segment 0 (0.00 -> 16.26): Mall Plaza Exterior
    // -----------------------------------------------------------------------
    if (segPlaza0) {
      plazaSet.update(time, { doorOpen: 0, isTenAM: false, mistStrength: 0 });
      cast.watch.setTime(9.75);

      const sp = pos.shopperPosAt(time);
      const gp = pos.guardPosAt(time);
      if (time < 3.6) {
        place(cast.shopper, cast.shopperAO, sp, 0.32);
        poseTapWatch(cast.shopper, time);
      } else if (time < 8.6) {
        place(cast.shopper, cast.shopperAO, sp, Math.PI - 0.58);
        poseCupGlass(cast.shopper, time);
      } else {
        place(cast.shopper, cast.shopperAO, sp, 0.62);
        poseBreathing(cast.shopper, time);
      }
      cast.shopper.applyExpression(evaluateExpressionTimeline(shopperExpr, time), time);

      if (time >= 8.2) {
        place(cast.guard, cast.guardAO, gp, time < 10.2 ? -Math.PI * 0.42 : -0.35);
        if (time < 10.2) poseWalk(cast.guard, time, 6.2, 0.42);
        else poseTapPlaque(cast.guard, time);
        cast.guard.applyExpression(evaluateExpressionTimeline(guardExpr, time), time);
      }
    }

    // -----------------------------------------------------------------------
    // Segment 1 (16.26 -> 33.00): Mall Atrium Pre-Opening
    // -----------------------------------------------------------------------
    else if (segAtrium) {
      const shutterOpen = smoothstep(t1 + 0.2, 20.5, time);
      const showSparkles = smoothstep(27.0, 31.0, time);
      atriumSet.update(time, { shutterOpen, showSparkles });

      const c1 = pos.crew1PosAt(time);
      place(cast.crew1, cast.crew1AO, c1, -0.52);
      if (time < 25.5) posePushCart(cast.crew1, time);
      else poseBreathing(cast.crew1, time);
      cast.crew1.applyExpression('determined', time);

      handTruck.group.visible = true;
      handTruck.group.position.set(c1[0] - 0.38, 0, c1[2] + 0.64);
      handTruck.group.rotation.y = -0.52;
      const wheelRot = (time - t1) * (time < 25.5 ? 2.4 : 0);
      for (const w of handTruck.wheels) w.rotation.x = wheelRot;

      place(cast.crew2, cast.crew2AO, [-0.95, 0, 0.72], 0.42);
      poseSweep(cast.crew2, time);
      cast.crew2.applyExpression('happy', time);

      // Guard briefing small huddle with clipboard
      place(cast.guard, cast.guardAO, [1.85, 0, 1.45], -0.45);
      poseBriefHuddle(cast.guard, time);
      cast.guard.applyExpression('talk', time);

      place(cast.commuters[0].rig, cast.commuters[0].ao, [1.15, 0, 2.35], 2.25);
      poseBreathing(cast.commuters[0].rig, time, 0.4);
      cast.commuters[0].rig.applyExpression('happy', time);

      place(cast.commuters[1].rig, cast.commuters[1].ao, [2.35, 0, 2.42], -2.45);
      poseBreathing(cast.commuters[1].rig, time, 1.2);
      cast.commuters[1].rig.applyExpression('neutral', time);
    }

    // -----------------------------------------------------------------------
    // Segment 2 (33.00 -> 58.84): HVAC Chiller Room & Empty 7:30 AM Atrium
    // -----------------------------------------------------------------------
    else if (segChiller) {
      const meterLoad = smoothstep(34.5, 39.2, time) * (1 - 0.35 * smoothstep(54.12, 57.5, time));
      const shudder = smoothstep(38.0, 39.5, time) * (1 - smoothstep(46.0, 52.0, time));
      const frostActive = smoothstep(36.0, 39.0, time) * 0.85 + 0.15;
      const coolProgress = smoothstep(54.12, 57.2, time);
      chillerSet.update(time, { meterLoad, shudder, frostActive, coolProgress });

      place(cast.tech, cast.techAO, pos.techPosAt(), 0.28);
      poseInspectUp(cast.tech, time);
      cast.tech.applyExpression(evaluateExpressionTimeline(techExpr, time), time);
    }

    // -----------------------------------------------------------------------
    // Segment 3 (58.84 -> 82.74): Morning Avenue / EDSA Rush -> Holiday 11 AM
    // -----------------------------------------------------------------------
    else if (segEdsa) {
      const trafficClear = smoothstep(71.12, 75.0, time);
      const greenLight = time >= 71.12;
      const parolGlow = smoothstep(73.96, 75.6, time);
      const signFlip = smoothstep(77.54, 78.6, time);
      edsaSet.update(time, { trafficClear, greenLight, parolGlow, signFlip });

      // Morning commuters waiting tightly on left sidewalk
      const cPos = [
        [-2.45, 0, 3.65, 0.25],
        [-1.65, 0, 3.85, -0.15],
        [-0.85, 0, 3.62, 0.12],
        [-0.08, 0, 3.88, -0.22],
      ];
      for (let i = 0; i < 4; i++) {
        const [x, y, z, ry] = cPos[i];
        place(cast.commuters[i].rig, cast.commuters[i].ao, [x, y, z], ry);
        poseBreathing(cast.commuters[i].rig, time, i * 0.9);
        // Stagger time offset so commuters never auto-blink in lockstep
        cast.commuters[i].rig.applyExpression(time >= 71.5 ? 'happy' : 'skeptical', time + i * 1.17);
      }

      place(cast.guard, cast.guardAO, [1.45, 0, 3.62], 0.35);
      if (time >= 77.2 && time <= 78.9) {
        poseFlipSign(cast.guard, (time - 77.2) / 1.7);
      } else {
        poseBreathing(cast.guard, time);
      }
      cast.guard.applyExpression(evaluateExpressionTimeline(guardExpr, time), time);
    }

    // -----------------------------------------------------------------------
    // Segment 4 (82.74 -> 97.4315): Mall Plaza Exterior — 10:00 AM Payoff & Loop
    // -----------------------------------------------------------------------
    else {
      const doorOpen = smoothstep(85.8, 87.6, time) * (1 - smoothstep(94.96, tEnd, time));
      const mistStrength = doorOpen * (0.42 - 0.1 * Math.sin(time * 3.0));
      plazaSet.update(time, { doorOpen, isTenAM: time < 95.8, mistStrength });
      cast.watch.setTime(time < 95.8 ? 10.0 : 9.75);

      const sp = pos.shopperPosAt(time);
      const gp = pos.guardPosAt(time);
      if (time < 87.5) {
        place(cast.shopper, cast.shopperAO, sp, 0.28);
        poseShowWatchHappy(cast.shopper, time);
      } else if (time < 94.96) {
        place(cast.shopper, cast.shopperAO, sp, Math.PI);
        poseWalk(cast.shopper, time, 5.8, 0.40);
      } else {
        place(cast.shopper, cast.shopperAO, sp, 0.32);
        poseTapWatch(cast.shopper, time);
      }
      cast.shopper.applyExpression(evaluateExpressionTimeline(shopperExpr, time), time);

      place(cast.guard, cast.guardAO, gp, -0.35);
      if (time >= 86.2 && time < 93.8) poseWave(cast.guard, time, 'right');
      else poseBreathing(cast.guard, time);
      cast.guard.applyExpression('happy', time);

      // Arriving mall families strolling inside smiling (87.8 -> 94.6s)
      if (time >= 87.6 && time < 94.9) {
        for (let i = 0; i < 2; i++) {
          const u = smoothstep(87.8 + i * 0.9, 93.2 + i * 0.9, time);
          const p = lerp3([i === 0 ? -1.45 : 1.05, 0, 1.4], [i === 0 ? -0.45 : 0.45, 0, -3.75], u);
          place(cast.commuters[i].rig, cast.commuters[i].ao, p, Math.PI);
          poseWalk(cast.commuters[i].rig, time + i * 0.4, 5.6, 0.38);
          cast.commuters[i].rig.applyExpression('happy', time);
        }
      }
    }

    applyCamera(camera, track.camAt(time));
  }

  renderAt(0);

  return {
    scene,
    camera,
    renderAt,
    track,
    dispose() {},
  };
}

export function createFilm(canvas, starts) {
  return mountStorybookScene(canvas, createEpisodeScene, { starts, exposure: 1.06 });
}
