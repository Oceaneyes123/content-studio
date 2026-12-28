import { mountStorybookScene } from '../../renderer.js';
import {
  createStorybookStickman,
  createStorybookEnvironment,
  createGroundContactAO,
  createCameraTrack,
  actor,
  anchor,
  applyCamera,
} from '../../../../skills/storybook-toon-stickman/lib/index.js';
import { createStorybookDog, createForestCritters } from './dogs.js';
import { createHomeSet, createWildernessExtras } from './sets.js';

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

/**
 * Episode 01: Bakit Nga Ba Umiikot ang Aso Bago Matulog?
 *
 * `starts` = [tHook, tScratch, tWildNest, tCritters, tSniff, tScent, tHomeLoop, tEnd]
 * Scene 1 (0.00 -> 36.70s) has 7 kinetic storytelling beats in one continuous drone sweep:
 *   B1 (0.00 - 5.92s):  Play-bow + bouncy red ball -> trot to cushion + spin while owner walks in skeptically
 *   B2 (5.92 - 13.22s): Dog hops onto soft human bed ("malambot mong kama"), sleepy Zzz circle; owner reacts beside bed
 *   B3 (13.22 - 19.82s): Owner steps forward as animated host with floating golden "?" ("Alamin natin...")
 *   B4 (19.82 - 23.28s): Dog bounces on soft cushion -> hops onto cool ceramic tiles ("malamig na tiles sa sala")
 *   B5 (23.28 - 26.96s): Dog spins 3x with swirling golden motion arcs while owner counts 1-2-3!
 *   B6 (26.96 - 31.80s): Vigorous floor scratching with comic dust puffs -> cozy plop onto cushion
 *   B7 (31.80 - 36.70s): Dog snuggles/fidgets on cushion while owner gives a big skeptical shrug
 */
export function createEpisodeScene({ THREE, width, height, starts }) {
  const s = starts && starts.length >= 8 ? starts : [0, 19.82, 36.7, 50.0, 58.94, 63.24, 69.72, 76.649];
  const [tHook, tScratch, tWildNest, tCritters, tSniff, tScent, tHomeLoop, tEnd] = s;

  // Fine-grained Scene 1 beat timestamps anchored to Jesse's narration
  const tBallEnd = 2.95;
  const tBedStart = 6.2;
  const tHostStart = 13.22;
  const tTileStart = 21.35;
  const tSpinStart = 23.28;
  const tDigStart = 26.96;
  const tPlopStart = 29.65;
  const tShrugStart = 31.8;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 120);

  // -------------------------------------------------------------------------
  // World A: Cozy Filipino Home (Setting 1 & Setting 3)
  // -------------------------------------------------------------------------
  const homeRoot = new THREE.Group();
  const homeSet = createHomeSet(THREE);
  homeRoot.add(homeSet.group);

  const owner = createStorybookStickman(THREE, {
    hat: 'none',
    shirtColor: '#3A7EC2',
    showMustache: false,
  });
  homeRoot.add(owner.root);
  const ownerAO = createGroundContactAO(THREE, 0.015);
  homeRoot.add(ownerAO);

  const petDog = createStorybookDog(THREE, { variant: 'pet', scale: 0.92 });
  homeRoot.add(petDog.root);
  scene.add(homeRoot);

  // -------------------------------------------------------------------------
  // World B: Wild Ancestor Forest / Meadow (Setting 2 — sunset-fiesta mood)
  // -------------------------------------------------------------------------
  const wildRoot = new THREE.Group();
  const wildEnv = createStorybookEnvironment(THREE, { preset: 'sunset-fiesta' });
  wildRoot.add(wildEnv.group);

  const wildExtras = createWildernessExtras(THREE);
  wildRoot.add(wildExtras.group);

  const wolf = createStorybookDog(THREE, { variant: 'wolf', scale: 1.06 });
  wildRoot.add(wolf.root);

  const critters = createForestCritters(THREE);
  critters.group.position.set(0, 0, 0.5);
  wildRoot.add(critters.group);

  wildRoot.visible = false;
  scene.add(wildRoot);

  // -------------------------------------------------------------------------
  // Deterministic Positions for Owner & Pet Dog across all 7 Home Beats
  // -------------------------------------------------------------------------
  const [cx, cy, cz] = homeSet.cushionCenter; // [0.15, 0.10, 0.25]
  const [bx, by, bz] = homeSet.bedCenter;     // [-1.95, 0.64, -1.25]
  const [tx, ty, tz] = homeSet.tileSpot;      // [1.15, 0.0, 0.65]

  function ownerPosAt(t) {
    if (t >= tHomeLoop) return [-0.56, 0, -0.62];
    if (t < tBedStart) {
      // Walks in from left-back to watch the dog playing
      const u = smoothstep(0.0, 3.2, t);
      return lerp3([-1.35, 0, -0.95], [-0.56, 0, -0.62], u);
    }
    if (t < tHostStart) {
      // Steps over beside the human bed to point at the sleepy dog
      const u = smoothstep(tBedStart, tBedStart + 1.4, t);
      return lerp3([-0.56, 0, -0.62], [-0.95, 0, -0.78], u);
    }
    if (t < tScratch) {
      // Steps forward center-left as animated host for "Alamin natin..."
      const u = smoothstep(tHostStart, tHostStart + 1.2, t);
      return lerp3([-0.95, 0, -0.78], [-0.28, 0, -0.35], u);
    }
    if (t < tDigStart) {
      // Steps aside to frame the dog hopping from cushion -> cool tiles -> 3x spin
      const u = smoothstep(tScratch, tScratch + 1.5, t);
      return lerp3([-0.28, 0, -0.35], [-0.52, 0, -0.65], u);
    }
    return [-0.56, 0, -0.62];
  }

  function petPosAt(t) {
    if (t >= tHomeLoop) return [cx, cy, cz];

    // Beat 1a: Play-bow & chase ball on rug (0.0 -> 2.95s)
    if (t < tBallEnd) {
      const hop = Math.abs(Math.sin(t * 5.5)) * 0.08;
      return [0.35 + Math.sin(t * 2.4) * 0.14, 0.02 + hop, 0.62];
    }
    // Beat 1b: Trot onto cushion & quick spin (2.95 -> 6.2s)
    if (t < tBedStart) {
      const u = smoothstep(tBallEnd, tBallEnd + 0.9, t);
      const base = lerp3([0.35, 0.02, 0.62], [cx, cy, cz], u);
      const spinU = clamp01((t - (tBallEnd + 0.9)) / Math.max(0.5, tBedStart - (tBallEnd + 0.9)));
      const ang = spinU * Math.PI * 3.0;
      const r = 0.13 * spinU;
      return [base[0] + Math.cos(ang) * r, base[1], base[2] + Math.sin(ang) * r];
    }
    // Beat 2: Hop UP onto the soft human bed & drowsy circle (6.2 -> 13.22s)
    if (t < tHostStart) {
      const hopU = smoothstep(tBedStart, tBedStart + 1.0, t);
      if (hopU < 1) {
        const p = lerp3([cx, cy, cz], [bx + 0.12, by, bz + 0.18], hopU);
        p[1] += Math.sin(hopU * Math.PI) * 0.52; // clear parabolic hop onto mattress!
        return p;
      }
      const circleU = clamp01((t - (tBedStart + 1.0)) / Math.max(1, tHostStart - (tBedStart + 1.0)));
      const ang = circleU * Math.PI * 2.4;
      return [bx + 0.12 + Math.cos(ang) * 0.18, by, bz + 0.18 + Math.sin(ang) * 0.18];
    }
    // Beat 3: Hop down from bed back toward cushion while owner hosts (13.22 -> 19.82s)
    if (t < tScratch) {
      const u = smoothstep(tHostStart + 1.5, tScratch - 0.5, t);
      const p = lerp3([bx + 0.12, by, bz + 0.18], [cx, cy, cz], u);
      if (u > 0.01 && u < 0.99) p[1] += Math.sin(u * Math.PI) * 0.25;
      return p;
    }
    // Beat 4a: Test/bounce on soft cushion (19.82 -> 21.35s)
    if (t < tTileStart) {
      const b = Math.abs(Math.sin((t - tScratch) * 7.0)) * 0.09;
      return [cx, cy + b, cz];
    }
    // Beat 4b: Hop onto cool ceramic tiles (21.35 -> 23.28s)
    if (t < tSpinStart) {
      const u = smoothstep(tTileStart, tTileStart + 0.85, t);
      const p = lerp3([cx, cy, cz], [tx, ty, tz], u);
      if (u < 1) p[1] += Math.sin(u * Math.PI) * 0.22;
      return p;
    }
    // Beat 5: 3 crisp energetic circles on the tiles/rug edge (23.28 -> 26.96s)
    if (t < tDigStart) {
      const u = clamp01((t - tSpinStart) / Math.max(0.5, tDigStart - tSpinStart));
      const ang = u * Math.PI * 6.0; // exact 3 full turns ("dalawa o tatlong beses")
      return [tx - 0.1 + Math.cos(ang) * 0.24, ty, tz - 0.05 + Math.sin(ang) * 0.24];
    }
    // Beat 6a: Return to cushion & dig/scratch vigorously (26.96 -> 29.65s)
    if (t < tPlopStart) {
      const u = smoothstep(tDigStart, tDigStart + 0.75, t);
      const p = lerp3([tx - 0.1, ty, tz - 0.05], [cx, cy, cz], u);
      if (u < 1) p[1] += Math.sin(u * Math.PI) * 0.18;
      return p;
    }
    // Beat 6b & 7: Plop down & fidget/snuggle on cushion (29.65 -> 36.70s)
    const fidget = t > tShrugStart ? Math.sin((t - tShrugStart) * 4.2) * 0.035 : 0;
    return [cx + fidget, cy, cz];
  }

  function wolfPosAt(t) {
    const wx = 0;
    const wz = 0.5;
    if (t < tCritters) {
      const u = clamp01((t - tWildNest) / Math.max(1, tCritters - tWildNest));
      const ang = u * Math.PI * 6.0;
      const rad = 0.24;
      return [wx + Math.cos(ang) * rad, 0.015, wz + Math.sin(ang) * rad];
    }
    if (t < tSniff) return [wx - 0.05, 0.015, wz + 0.05];
    if (t < tScent) return [wx, 0.015, wz + 0.08];
    const u = clamp01((t - tScent) / Math.max(1, tHomeLoop - tScent));
    const ang = u * Math.PI * 2.4;
    return [wx + Math.cos(ang) * 0.2, 0.015, wz + Math.sin(ang) * 0.2];
  }

  // -------------------------------------------------------------------------
  // Continuous Drone Camera Track:
  //   - Dog/wolf stays inside the 9:16 frame 100% of the time!
  //   - Pulls back wide during every dog transfer (mat <-> bed, mat <-> tiles)
  //   - Energetic multi-axis swoops, elevation arcs & subtle banking
  // -------------------------------------------------------------------------
  const track = createCameraTrack({
    actors: {
      pet: (t) => petPosAt(t),
      owner: (t) => ownerPosAt(t),
      wolf: (t) => wolfPosAt(t),
    },
    anchors: {
      cushion: [cx, cy, cz],
      bed: [bx, by, bz],
      tile: [tx, ty, tz],
      nest: [0, 0, 0.5],
    },
    segments: [
      // Segment 1: Cozy Home — dog always framed, wide pull-back on every transfer!
      [
        // B1: Energetic wide arc tracking play-bow dog + ball + owner
        [tHook, [1.65, 1.15, 3.55], actor('pet', [-0.12, 0.42, -0.15]), 51, -0.026],
        [tBallEnd * 0.55, [0.45, 1.62, 3.85], actor('pet', [-0.15, 0.45, -0.15]), 51, 0.028],
        [tBallEnd + 0.8, [-0.55, 1.48, 3.65], actor('pet', [-0.18, 0.48, -0.15]), 51, -0.022],
        // B1->B2 TRANSFER (6.2s): Zoom out wide so dog's entire parabolic hop onto bed stays in frame!
        [tBedStart, [0.85, 2.25, 4.15], actor('pet', [0, 0.35, 0]), 55, 0.032],
        [tBedStart + 1.3, [0.25, 2.05, 2.95], actor('pet', [0.18, 0.32, 0.05]), 53, -0.03],
        [tBedStart + 4.0, [-0.95, 1.68, 2.95], actor('pet', [0.15, 0.3, 0.05]), 52, 0.028],
        // B2->B3 TRANSFER (13.22..19.82s): Pull wide to keep BOTH hosting owner + "?" AND dog hopping down!
        [tHostStart, [0.55, 2.05, 3.65], actor('pet', [0.28, 0.38, 0.12]), 54, -0.028],
        [tHostStart + 2.2, [0.75, 1.95, 3.95], actor('pet', [0.15, 0.45, 0.05]), 55, 0.026],
        [tHostStart + 4.6, [-0.35, 1.85, 3.95], actor('pet', [-0.08, 0.48, -0.08]), 54, -0.024],
        // B4 TRANSFER (19.82..23.28s): Wide tracking glide as dog bounces on mat -> hops onto cool tiles
        [tScratch + 0.5, [1.45, 1.58, 3.75], actor('pet', [-0.05, 0.35, 0]), 53, 0.028],
        [tTileStart + 0.3, [2.35, 1.78, 3.95], actor('pet', [0, 0.32, 0]), 54, -0.032],
        // B5: Energetic fast parallax orbit tracking 3x spinning dog + golden motion arcs!
        [tSpinStart + 1.0, [2.75, 1.75, 2.95], actor('pet', [-0.08, 0.32, 0]), 52, 0.038],
        [tSpinStart + 2.5, [1.15, 1.32, 3.75], actor('pet', [-0.08, 0.34, 0]), 52, -0.032],
        // B5->B6 TRANSFER (26.96s): Wide swoop as dog hops back from tiles -> flat mat & digs!
        [tDigStart + 0.2, [1.95, 1.75, 3.85], actor('pet', [0, 0.32, 0]), 54, 0.03],
        [tDigStart + 1.3, [1.65, 1.05, 2.95], actor('pet', [-0.08, 0.32, -0.05]), 50, -0.028],
        [tPlopStart + 0.7, [-0.35, 1.35, 3.35], actor('pet', [-0.12, 0.42, -0.12]), 51, 0.024],
        // B7: Wide two-shot tracking snuggled dog + shrugging owner before wilderness cut
        [tShrugStart + 1.4, [0.95, 1.62, 3.75], actor('pet', [-0.18, 0.52, -0.18]), 52, -0.022],
        [tWildNest - 0.001, [0.35, 1.52, 3.65], actor('pet', [-0.18, 0.52, -0.18]), 51, 0.0],
      ],
      // Segment 2: Wild Ancestor Forest — wolf always centered in-frame + energetic sweeping drone!
      [
        [tWildNest, [1.55, 2.85, 5.45], actor('wolf', [0, 0.36, 0]), 53, 0.0],
        [tWildNest + (tCritters - tWildNest) * 0.4, [-2.25, 1.95, 3.65], actor('wolf', [0, 0.34, 0]), 51, 0.036],
        [tWildNest + (tCritters - tWildNest) * 0.8, [0.45, 1.45, 3.85], actor('wolf', [0, 0.32, 0]), 50, -0.03],
        [tCritters, [2.05, 1.38, 3.35], actor('wolf', [0.12, 0.24, 0.14]), 50, 0.032],
        [tCritters + (tSniff - tCritters) * 0.55, [0.35, 1.18, 3.25], actor('wolf', [0.08, 0.24, 0.14]), 49, -0.026],
        [tSniff, [-1.75, 1.28, 2.95], actor('wolf', [0, 0.45, 0.1]), 48, 0.03],
        [tSniff + (tScent - tSniff) * 0.6, [-0.55, 1.52, 3.35], actor('wolf', [0, 0.38, 0.06]), 49, -0.026],
        [tScent, [1.05, 2.15, 3.25], actor('wolf', [0, 0.18, 0]), 51, 0.032],
        [tHomeLoop - 0.001, [1.45, 2.95, 4.65], actor('wolf', [0, 0.32, 0]), 53, 0.0],
      ],
      // Segment 3: Return to Cozy Home — wide energetic sweep tracking dog back to opening loop!
      [
        [tHomeLoop, [-0.85, 1.72, 3.75], actor('pet', [-0.15, 0.48, -0.15]), 51, 0.026],
        [(tHomeLoop + tEnd) * 0.45, [0.75, 1.48, 3.55], actor('pet', [-0.12, 0.45, -0.12]), 51, -0.028],
        [tEnd, [1.65, 1.15, 3.55], actor('pet', [-0.12, 0.42, -0.15]), 51, -0.026],
      ],
    ],
  });

  // -------------------------------------------------------------------------
  // Pure Deterministic Frame Evaluation
  // -------------------------------------------------------------------------
  function renderAt(t = 0) {
    const inWild = t >= tWildNest && t < tHomeLoop;
    homeRoot.visible = !inWild;
    wildRoot.visible = inWild;

    if (!inWild) {
      scene.background = new THREE.Color(0xe9dfd0);
      scene.fog = new THREE.Fog(0xe9dfd0, 10, 26);

      // Position owner & contact AO
      const [ox, oy, oz] = ownerPosAt(t);
      owner.root.position.set(ox, oy, oz);
      ownerAO.position.set(ox, 0.015, oz);

      const { hips, spine, headGroup, leftArm, rightArm, leftLeg, rightLeg } = owner.joints;
      const breath = Math.sin(t * 2.4) * 0.012;
      hips.position.y = owner.hipHeight;
      spine.rotation.set(0.03 + breath * 0.4, 0, Math.sin(t * 1.6) * 0.022);
      headGroup.rotation.set(0.08, 0.08, 0);
      leftLeg.hip.rotation.set(0, 0, 0);
      rightLeg.hip.rotation.set(0, 0, 0);
      leftLeg.knee.rotation.set(0, 0, 0);
      rightLeg.knee.rotation.set(0, 0, 0);

      // Subtle walk cycle when owner transitions between spots
      const isWalking =
        (t < 3.1) ||
        (t >= tBedStart && t < tBedStart + 1.4) ||
        (t >= tHostStart && t < tHostStart + 1.2) ||
        (t >= tScratch && t < tScratch + 1.5);
      if (isWalking && t < tHomeLoop) {
        const wph = t * 8.0;
        leftLeg.hip.rotation.x = Math.sin(wph) * 0.32;
        rightLeg.hip.rotation.x = -Math.sin(wph) * 0.32;
        leftLeg.knee.rotation.x = Math.max(0, Math.cos(wph)) * 0.25;
        rightLeg.knee.rotation.x = Math.max(0, -Math.cos(wph)) * 0.25;
        hips.position.y = owner.hipHeight + Math.abs(Math.sin(wph)) * 0.025;
      }

      // Owner facing & acting per beat
      if (t >= tHomeLoop) {
        owner.root.rotation.y = 0.42;
        const isWink = t > tEnd - 3.2;
        owner.applyExpression(isWink ? 'wink' : 'happy', t, { applyHeadMotion: true });
        rightArm.shoulder.rotation.set(-0.18, 0, 1.38 + Math.sin(t * 6.5) * 0.18);
        rightArm.elbow.rotation.set(-0.2, 0, 0.9);
        leftArm.shoulder.rotation.set(0.08, 0, -0.42);
        leftArm.elbow.rotation.set(-0.22, 0, -0.5);
      } else if (t < tBedStart) {
        // Beat 1: Watching dog skeptically, hand on chin
        owner.root.rotation.y = 0.42;
        owner.applyExpression('skeptical', t, { applyHeadMotion: true });
        rightArm.shoulder.rotation.set(-0.45, 0.25, 0.85);
        rightArm.elbow.rotation.set(-0.4, 0, 1.25);
        leftArm.shoulder.rotation.set(0.12, 0, -0.35);
        leftArm.elbow.rotation.set(-0.25, 0, -0.55);
      } else if (t < tHostStart) {
        // Beat 2: Beside bed, gesturing at the sleepy dog with surprised/talk energy
        owner.root.rotation.y = -0.82;
        owner.applyExpression(t < tBedStart + 2.5 ? 'surprised' : 'talk', t, { applyHeadMotion: true });
        rightArm.shoulder.rotation.set(-0.32, 0, 1.18 + Math.sin(t * 5.2) * 0.15);
        rightArm.elbow.rotation.set(-0.22, 0, 0.72);
        leftArm.shoulder.rotation.set(-0.25, 0, -0.92);
        leftArm.elbow.rotation.set(-0.2, 0, -0.68);
      } else if (t < tScratch) {
        // Beat 3: Animated host stepping forward ("Alamin natin...")
        owner.root.rotation.y = 0.15;
        const hostExpr = t < tHostStart + 2.8 ? 'determined' : 'talk';
        owner.applyExpression(hostExpr, t, { applyHeadMotion: true });
        rightArm.shoulder.rotation.set(-0.22, 0, 1.55 + Math.sin(t * 7.0) * 0.16);
        rightArm.elbow.rotation.set(-0.18, 0, 0.82);
        leftArm.shoulder.rotation.set(-0.28, 0, -1.05 + Math.cos(t * 5.5) * 0.14);
        leftArm.elbow.rotation.set(-0.25, 0, -0.78);
      } else if (t < tDigStart) {
        // Beat 4 & 5: Watching dog hop to tiles & counting 1-2-3 spins!
        owner.root.rotation.y = 0.65;
        owner.applyExpression(t >= tSpinStart ? 'surprised' : 'happy', t, { applyHeadMotion: true });
        const pulse = Math.sin(t * 6.5) * 0.22;
        rightArm.shoulder.rotation.set(-0.25, 0, 1.25 + pulse);
        rightArm.elbow.rotation.set(-0.22, 0, 0.92);
        leftArm.shoulder.rotation.set(-0.18, 0, -0.88 - pulse * 0.6);
        leftArm.elbow.rotation.set(-0.22, 0, -0.72);
      } else if (t < tShrugStart) {
        // Beat 6: Amused watching the floor scratching + dust puffs
        owner.root.rotation.y = 0.45;
        owner.applyExpression('surprised', t, { applyHeadMotion: true });
        rightArm.shoulder.rotation.set(-0.2, 0, 1.32);
        rightArm.elbow.rotation.set(-0.22, 0, 0.85);
        leftArm.shoulder.rotation.set(-0.2, 0, -1.15);
        leftArm.elbow.rotation.set(-0.22, 0, -0.8);
      } else {
        // Beat 7: Big comedic two-handed shrug ("pihikan lang sa pwesto")
        owner.root.rotation.y = 0.25;
        owner.applyExpression(t > tWildNest - 1.6 ? 'wink' : 'skeptical', t, { applyHeadMotion: true });
        const shrug = Math.sin((t - tShrugStart) * 3.5) * 0.12;
        rightArm.shoulder.rotation.set(-0.12, 0, 1.48 + shrug);
        rightArm.elbow.rotation.set(-0.25, 0, 1.15);
        leftArm.shoulder.rotation.set(-0.12, 0, -1.48 - shrug);
        leftArm.elbow.rotation.set(-0.25, 0, -1.15);
      }

      // Position & pose pet dog across all 7 Home beats
      const [px, py, pz] = petPosAt(t);
      petDog.root.position.set(px, py, pz);

      if (t >= tHomeLoop) {
        petDog.root.rotation.y = 0.45;
        petDog.setPose('sleep', t, { sleepMix: 1.0 });
      } else if (t < tBallEnd) {
        // Beat 1a: Play-bow facing the bouncing red ball!
        petDog.root.rotation.y = 1.15;
        petDog.setPose('playbow', t);
      } else if (t < tBedStart) {
        // Beat 1b: Spin on cushion
        const spinU = clamp01((t - (tBallEnd + 0.9)) / Math.max(0.5, tBedStart - (tBallEnd + 0.9)));
        petDog.root.rotation.y = -spinU * Math.PI * 3.0;
        petDog.setPose('walk', t, { walkSpeed: 7.5 });
      } else if (t < tHostStart) {
        // Beat 2: Drowsy sleepy circle on the human bed
        const circleU = clamp01((t - (tBedStart + 1.0)) / Math.max(1, tHostStart - (tBedStart + 1.0)));
        petDog.root.rotation.y = -circleU * Math.PI * 2.4;
        petDog.setPose('sleepyWalk', t);
      } else if (t < tScratch) {
        // Beat 3: Trotting back toward the living room cushion
        petDog.root.rotation.y = 0.72;
        petDog.setPose('walk', t, { walkSpeed: 6.8 });
      } else if (t < tSpinStart) {
        // Beat 4: Testing cushion & hopping onto cool tiles
        petDog.root.rotation.y = 0.95;
        petDog.setPose('walk', t, { walkSpeed: 8.0 });
      } else if (t < tDigStart) {
        // Beat 5: 3 energetic spins on the tiles
        const u = clamp01((t - tSpinStart) / Math.max(0.5, tDigStart - tSpinStart));
        petDog.root.rotation.y = -u * Math.PI * 6.0;
        petDog.setPose('walk', t, { walkSpeed: 9.2 });
      } else if (t < tPlopStart) {
        // Beat 6a: Vigorous floor/cushion scratching!
        petDog.root.rotation.y = 0.52;
        petDog.setPose('scratch', t);
      } else {
        // Beat 6b & 7: Cozy plop & curled up snuggle
        const sleepMix = smoothstep(tPlopStart, tPlopStart + 1.2, t);
        petDog.root.rotation.y = 0.45 + (t > tShrugStart ? Math.sin((t - tShrugStart) * 3.0) * 0.16 : 0);
        petDog.setPose('sleep', t, { sleepMix });
      }

      // Drive all interactive Scene 1 props!
      const ballBounce = t < tBallEnd ? Math.abs(Math.sin(t * 5.8)) * 0.28 : 0;
      const ballX = t < tBallEnd ? 0.72 + Math.sin(t * 2.6) * 0.18 : 1.55;
      const ballZ = t < tBallEnd ? 0.65 + Math.cos(t * 2.6) * 0.12 : 1.15;

      const showZzz =
        smoothstep(tBedStart + 0.8, tBedStart + 1.5, t) * (1 - smoothstep(tHostStart - 0.5, tHostStart, t));
      const showQuestion =
        smoothstep(tHostStart + 0.3, tHostStart + 0.8, t) * (1 - smoothstep(tScratch - 0.6, tScratch, t));
      const showCoolTile =
        smoothstep(tTileStart + 0.2, tTileStart + 0.7, t) * (1 - smoothstep(tDigStart - 0.4, tDigStart, t));
      const showSpinArcs =
        smoothstep(tSpinStart, tSpinStart + 0.35, t) * (1 - smoothstep(tDigStart - 0.3, tDigStart, t));
      const showDust =
        smoothstep(tDigStart + 0.55, tDigStart + 0.9, t) * (1 - smoothstep(tPlopStart - 0.2, tPlopStart + 0.2, t));
      const cushionSquash =
        t >= tScratch && t < tTileStart
          ? Math.abs(Math.sin((t - tScratch) * 7.0)) * 0.55
          : t >= tPlopStart && t < tPlopStart + 0.7
            ? Math.sin(((t - tPlopStart) / 0.7) * Math.PI) * 0.75
            : 0;

      homeSet.updateProps(t, {
        ballPos: [ballX, 0.11 + ballBounce, ballZ],
        showZzz: t < tHomeLoop ? showZzz : 0,
        showQuestion: t < tHomeLoop ? showQuestion : 0,
        questionPos: [ox + 0.48, 1.78, oz + 0.1],
        showCoolTile: t < tHomeLoop ? showCoolTile : 0,
        showSpinArcs: t < tHomeLoop ? showSpinArcs : 0,
        spinCenter: [tx - 0.1, 0.16, tz - 0.05],
        showDust: t < tHomeLoop ? showDust : 0,
        dustCenter: [cx, 0.14, cz],
        cushionSquash,
      });
    } else {
      // Wild Ancestor Forest (sunset-fiesta)
      wildEnv.applyToScene(scene, null);
      wildEnv.update(t);

      const [wx, wy, wz] = wolfPosAt(t);
      wolf.root.position.set(wx, wy, wz);

      const flatten = smoothstep(tWildNest + 1.0, tCritters - 1.5, t);
      const showSoil = smoothstep(tCritters, tCritters + 3.0, t);
      const fleeProgress = smoothstep(tCritters + 0.8, tSniff - 1.0, t);
      const showWind =
        smoothstep(tSniff, tSniff + 1.2, t) * (1 - smoothstep(tScent - 0.8, tScent, t));
      const showScent = smoothstep(tScent + 0.5, tScent + 2.5, t);

      wildExtras.update(t, { flatten, showSoil, showWind, showScent });
      critters.update(t, fleeProgress);

      if (t < tCritters) {
        const u = clamp01((t - tWildNest) / Math.max(1, tCritters - tWildNest));
        wolf.root.rotation.y = -u * Math.PI * 6.0;
        wolf.setPose('walk', t, { walkSpeed: 7.6 });
      } else if (t < tSniff) {
        wolf.root.rotation.y = 0.55;
        wolf.setPose('scratch', t);
      } else if (t < tScent) {
        wolf.root.rotation.y = -0.35;
        wolf.setPose('sniff', t);
      } else {
        const u = clamp01((t - tScent) / Math.max(1, tHomeLoop - tScent));
        wolf.root.rotation.y = -u * Math.PI * 2.4;
        wolf.setPose('walk', t, { walkSpeed: 5.5 });
      }
    }

    // Apply continuous drone camera
    applyCamera(camera, track.camAt(Math.min(t, tEnd)));
  }

  return {
    scene,
    camera,
    renderAt,
    meta: { duration: tEnd, width, height, style: 'storybook-toon-stickman' },
  };
}

export function createFilm(canvas, starts) {
  return mountStorybookScene(canvas, createEpisodeScene, { starts });
}
