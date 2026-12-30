import { mountStorybookScene } from '../../renderer.js';
import {
  createCameraTrack,
  actor,
  anchor,
  applyCamera,
} from '../../../../skills/storybook-toon-stickman/lib/index.js';
import {
  createCornerHighwaySet,
  createHomeKitchenSet,
  createMemorySet,
  createExplainerBoards,
} from './sets.js';
import {
  createEp03Cast,
  resetPose,
  poseBreathing,
  poseWalk,
  poseWave,
  poseSlump,
  poseSit,
  poseKneel,
  poseHoldUmbrella,
  poseOffer,
  poseGrillWork,
  poseBow,
  poseYell,
  poseHeavyLift,
  poseAvertWrap,
  posePullShutter,
} from './cast.js';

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
 * Episode 03 v2: Magkatapat sa Kanto — Script-Locked 37-Shot Choreography
 *
 * Synced verbatim to productions/bnb-pro/03-andoks-at-chooks-to-go/BOARD.md
 * and jacob-d1-take/timing.json (733.555s).
 *
 * Continuous camera segments (cuts ONLY when entering/exiting indoor sets):
 *   Seg 0 (  0.00 ->  91.34): Opening highway dusk, wave (42.02s), Tatay avert/wrap (49.98s), Act 1 intro
 *   Seg 1 ( 91.34 -> 104.34): Home Kitchen flashback (water glass & Tatay's whisper)
 *   Seg 2 (104.34 -> 169.70): Banner drop (108.0s), Tatay reaction, Hotelling's Law (134.3s), drifting smoke
 *   Seg 3 (169.70 -> 184.46): Golden-amber Childhood Payday Memory Vignette (kids waiting at doorway)
 *   Seg 4 (184.46 -> 269.60): Crowd contrast, queue outburst (213.1s), polite bow + receipt (225.5s), flavors card
 *   Seg 5 (269.60 -> 282.08): Home Kitchen late night (quiet Tatay + cold sauce lid on sink)
 *   Seg 6 (282.08 -> 733.56): Act 3 shortage & lights off -> Act 4 storm, heavy lift, shutter jam, sprint (471.3s),
 *                             "Tay!" (478.4s), shutter shut (493.1s) -> Act 5 stools, steaming sauce cup,
 *                             split chicken, shared laugh (654.8s), rain stops (709.1s), walk home & shimmering finale!
 */
export function createEpisodeScene({ THREE, width, height, starts }) {
  const s =
    starts && starts.length >= 7
      ? starts
      : [0.0, 69.32, 157.2, 282.08, 401.66, 540.72, 733.555];
  const [tOpen, tAct1, tAct2, tAct3, tAct4, tAct5, tEnd] = s;

  // Exact measured SCRIPT.md anchors from jacob-d1-take/timing.json
  const tWaveStart = 42.02;
  const tEyesMeet = 47.52;
  const tAvertWrap = 49.98;
  const tColdWater = 61.18;

  const tHome1In = 91.34;
  const tHome1Out = 104.34;
  const tBannerHang = 108.0;
  const tBannerLocked = 113.28;
  const tTatayHurt = 115.28;
  const tHotellingOn = 134.3;
  const tHotellingOff = 147.6;

  const tMemoryIn = 169.7;
  const tMemoryOut = 184.46;
  const tAndoksQueueEnd = 191.46;
  const tRainStart = 191.46;
  const tCustomerYell = 213.1;
  const tCustomerEnd = 220.62;
  const tBowReceipt = 225.5;
  const tFlavorOn = 240.66;
  const tFlavorOff = 266.88;
  const tHome2In = 269.6;
  const tHome2Out = tAct3;

  const tUbosStart = 293.54;
  const tTruckArrive = 316.54;
  const tTruckParked = 322.0;
  const tTatayWatch = 342.34;
  const tVerticalOn = 364.0;
  const tVerticalOff = 386.86;
  const tChooksLightsOff = 391.4;

  const tOvenOff = 416.02;
  const tPickupBag = 421.0;
  const tHeavyCarry = 439.36;
  const tShutterTry = 449.48;
  const tShutterJam = 452.0;
  const tTatayFall = 455.62;
  const tUmbrellaPop = 468.5;
  const tSprintStart = 471.32;
  const tSprintEnd = 477.62;
  const tShoutTay = 478.4;
  const tShutterPull = 493.08;
  const tShutterClosed = 502.56;
  const tMenuOn = 510.56;
  const tMenuOff = 533.16;

  const tTataySit = 550.2;
  const tLeadSit = 555.86;
  const tLunchBagOpen = 562.52;
  const tBrownBagOut = 566.5;
  const tSauceReveal = 572.24;
  const tChickenBagOut = 625.02;
  const tChickenSplit = 632.78;
  const tDipMoment = 649.94;
  const tSharedLaugh = 654.84;
  const tTwoMomentsOn = 667.78;
  const tTwoMomentsOff = 694.04;
  const tRainStop = 709.12;
  const tWalkHome = 711.52;
  const tFinaleReveal = 718.76;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 140);

  // World A: Connected wet highway corner
  const extRoot = new THREE.Group();
  const extSet = createCornerHighwaySet(THREE);
  extRoot.add(extSet.group);
  extRoot.add(extSet.lighting.hemi);
  extRoot.add(extSet.lighting.moonKey);
  extRoot.add(extSet.lighting.warmRim);

  const boards = createExplainerBoards(THREE);
  extRoot.add(boards.group);

  const cast = createEp03Cast(THREE);
  extRoot.add(cast.lead.root);
  extRoot.add(cast.leadAO);
  extRoot.add(cast.tatay.root);
  extRoot.add(cast.tatayAO);
  extRoot.add(cast.customer.root);
  extRoot.add(cast.customerAO);
  extRoot.add(cast.crew.root);
  extRoot.add(cast.crewAO);
  for (const ex of cast.extras) {
    extRoot.add(ex.rig.root);
    extRoot.add(ex.ao);
  }
  scene.add(extRoot);

  // World B: Cozy modest Home Kitchen (Act 1 flashback + Act 2 late-night return)
  const homeRoot = new THREE.Group();
  const homeSet = createHomeKitchenSet(THREE);
  homeRoot.add(homeSet.group);
  homeRoot.add(homeSet.lighting.hemi);
  homeRoot.add(homeSet.lighting.kLight);
  const homeCast = createEp03Cast(THREE);
  homeRoot.add(homeCast.lead.root);
  homeRoot.add(homeCast.leadAO);
  homeRoot.add(homeCast.tatay.root);
  homeRoot.add(homeCast.tatayAO);
  homeRoot.add(homeCast.nanay.root);
  homeRoot.add(homeCast.nanayAO);
  homeRoot.visible = false;
  scene.add(homeRoot);

  // World C: Warm golden-amber Childhood Payday Memory Vignette (169.70 - 184.46s)
  const memRoot = new THREE.Group();
  const memSet = createMemorySet(THREE);
  memRoot.add(memSet.group);
  memRoot.add(memSet.lighting.hemi);
  memRoot.add(memSet.lighting.glow);
  const memCast = createEp03Cast(THREE);
  memRoot.add(memCast.tatay.root);
  memRoot.add(memCast.tatayAO);
  memRoot.add(memCast.childLead.root);
  memRoot.add(memCast.childLeadAO);
  memRoot.add(memCast.sibling.root);
  memRoot.add(memCast.siblingAO);
  memRoot.visible = false;
  scene.add(memRoot);

  // -------------------------------------------------------------------------
  // Pure Actor Position Functions
  // -------------------------------------------------------------------------
  function leadPosAt(t) {
    if (t < tSprintStart) {
      return [0.0, 0, -4.95];
    }
    if (t < tSprintEnd) {
      const u = smoothstep(tSprintStart, tSprintEnd, t);
      return lerp3([0.0, 0, -4.95], [-0.42, 0, 5.18], u);
    }
    if (t < tWalkHome) {
      return [-0.42, 0, 5.18];
    }
    const u = smoothstep(tWalkHome, tEnd, t);
    return lerp3([-0.42, 0, 5.18], [-8.4, 0, 5.18], u);
  }

  function tatayPosAt(t) {
    if (t >= tAct3 && t < tWalkHome) {
      return [0.48, 0, 5.18];
    }
    if (t >= tWalkHome) {
      const u = smoothstep(tWalkHome, tEnd, t);
      return lerp3([0.48, 0, 5.18], [-7.5, 0, 5.18], u);
    }
    return [0.0, 0, 5.15];
  }

  const anchors = {
    chooks: [0, 1.5, -5.8],
    andoks: [0, 1.5, 5.8],
    highway: [0, 0.8, 0],
    banner: [0, 2.75, -5.25],
    truck: [5.4, 1.4, -2.95],
    stools: [0.03, 0.9, 5.18],
    homeTable: [0, 0.95, 0],
    homeSink: [1.55, 0.95, -2.18],
    memDoor: [0, 1.0, -1.2],
  };

  // Continuous camera track (7 segments; cuts ONLY at indoor transitions)
  const track = createCameraTrack({
    actors: { lead: leadPosAt, tatay: tatayPosAt },
    anchors,
    segments: [
      // Seg 0: Opening & Act 1 Intro (0.00 -> 91.34)
      [
        [tOpen, [-5.6, 3.1, 0.0], anchor('highway', [0, 0.8, 0]), 54, 0.015],
        [7.48, [1.55, 1.58, -0.15], actor('lead', [0, 1.5, -0.25]), 56, 0.0],
        [19.66, [-2.4, 1.8, 0.2], actor('tatay', [0, 1.25, 0]), 48, 0.01],
        [28.04, [-1.4, 1.45, 1.65], actor('tatay', [0, 1.25, 0]), 42, 0.0],
        [40.0, [1.85, 1.52, 0.45], actor('tatay', [0, 1.25, 0]), 46, -0.01],
        [tWaveStart, [1.55, 1.58, -0.15], actor('lead', [0, 1.45, -0.2]), 54, 0.0],
        [tEyesMeet, [-1.5, 1.48, 1.25], actor('tatay', [0, 1.25, 0]), 44, 0.0],
        [55.0, [-1.35, 1.42, 1.9], actor('tatay', [0, 1.15, 0]), 40, 0.0],
        [tColdWater, [1.4, 1.52, -0.8], actor('lead', [0, 1.35, 0]), 48, 0.0],
        [tAct1, [3.8, 2.2, 0.0], anchor('highway', [0, 0.8, 0]), 54, 0.01],
        [82.0, [1.65, 1.55, -0.75], actor('lead', [0, 1.3, 0]), 48, 0.0],
        [tHome1In, [-1.8, 1.55, -1.2], actor('lead', [0, 1.25, 0]), 48, 0.0],
      ],
      // Seg 1: Act 1 Home Kitchen Flashback (91.34 -> 104.34)
      [
        [tHome1In, [0.45, 1.52, 3.0], anchor('homeTable', [0, 0.12, -0.25]), 44, 0.0],
        [98.0, [-0.85, 1.34, 2.05], anchor('homeTable', [-0.15, 0.02, -0.35]), 39, -0.01],
        [tHome1Out, [-0.25, 1.38, 1.95], anchor('homeTable', [-0.08, 0.08, -0.6]), 40, 0.0],
      ],
      // Seg 2: Banner Drop, Tatay Reaction, Hotelling's Law, Smoke Drift (104.34 -> 169.70)
      [
        [tHome1Out, [2.4, 1.85, -0.6], anchor('banner', [0, 0, 0]), 48, 0.0],
        [tBannerLocked, [0.0, 2.25, 0.25], anchor('banner', [0, 0, 0]), 48, 0.0],
        [tTatayHurt, [-1.6, 1.48, 1.6], actor('tatay', [0, 1.25, 0]), 44, 0.0],
        [124.48, [4.8, 2.7, 0.0], anchor('highway', [0, 0.8, 0]), 54, 0.0],
        [tHotellingOn, [0.0, 9.6, 1.8], [0, 1.0, -0.4], 54, 0.0],
        [142.0, [0.0, 8.6, 1.8], [0, 1.1, -0.4], 54, 0.0],
        [tHotellingOff, [0.0, 2.2, 0.0], anchor('highway', [0, 0.9, 0]), 52, 0.0],
        [tAct2, [-4.2, 2.1, 1.6], anchor('andoks', [0, 0.1, -0.4]), 48, 0.015],
        [tMemoryIn, [1.8, 1.8, -0.8], actor('lead', [0, 1.2, 0]), 48, 0.0],
      ],
      // Seg 3: Childhood Payday Memory Vignette (169.70 -> 184.46)
      [
        [tMemoryIn, [1.4, 1.42, 2.95], anchor('memDoor', [0, -0.1, 0.2]), 46, 0.0],
        [177.0, [-0.65, 1.25, 2.35], anchor('memDoor', [0, -0.12, 0.4]), 42, -0.01],
        [tMemoryOut, [0.35, 1.18, 2.15], anchor('memDoor', [0, -0.15, 0.5]), 40, 0.0],
      ],
      // Seg 4: Crowd Contrast, Queue Outburst, Polite Bow + Receipt, Flavors Card (184.46 -> 269.60)
      [
        [tMemoryOut, [-3.4, 1.85, 1.4], anchor('andoks', [0.0, 0.0, -0.5]), 50, 0.01],
        [tAndoksQueueEnd, [2.9, 1.8, -1.2], anchor('chooks', [0.1, -0.1, 0.5]), 52, -0.01],
        [198.34, [2.1, 1.55, -1.2], actor('lead', [0.25, 1.15, 0.35]), 48, 0.0],
        [tCustomerYell, [-1.5, 1.48, -1.6], actor('lead', [0.3, 1.18, 0.4]), 44, 0.01],
        [tBowReceipt, [1.45, 1.38, -2.0], actor('lead', [0.25, 1.12, 0.35]), 44, 0.0],
        [tFlavorOn, [0.0, 2.8, 1.0], [0, 2.1, -1.8], 48, 0.0],
        [tFlavorOff, [0.0, 2.8, 1.0], [0, 2.1, -1.8], 48, 0.0],
        [tHome2In, [1.5, 1.5, -2.0], actor('lead', [0, 1.15, 0]), 46, 0.0],
      ],
      // Seg 5: Act 2 Late-Night Home Kitchen (269.60 -> 282.08)
      [
        [tHome2In, [0.7, 1.62, 1.9], anchor('homeTable', [-0.45, 0.15, -0.35]), 44, 0.0],
        [274.52, [1.42, 1.32, -0.92], anchor('homeSink', [0, -0.02, 0]), 38, 0.0],
        [tHome2Out, [1.22, 1.36, -0.58], anchor('homeSink', [0, 0.0, 0]), 40, 0.0],
      ],
      // Seg 6: Act 3 -> Act 4 -> Act 5 & Shimmering Finale (282.08 -> 733.555)
      [
        [tHome2Out, [-2.8, 1.9, 0.8], anchor('highway', [0, 0.8, 0]), 52, 0.0],
        [tUbosStart, [1.6, 1.75, 0.4], anchor('andoks', [0.1, 0.05, -0.3]), 50, 0.0],
        [tTruckArrive, [1.2, 2.35, 1.6], anchor('truck', [-0.5, -0.1, 0]), 54, -0.01],
        [332.0, [2.2, 1.65, -1.2], actor('lead', [0.2, 1.25, 0.1]), 48, 0.0],
        [tTatayWatch, [-1.45, 1.65, 0.75], actor('tatay', [-0.35, 1.05, 0]), 52, 0.0],
        [tVerticalOn, [0.0, 3.0, 1.6], [0, 2.2, -2.0], 50, 0.0],
        [tVerticalOff, [0.0, 3.0, 1.6], [0, 2.2, -2.0], 50, 0.0],
        [tChooksLightsOff, [1.8, 1.75, -0.5], actor('lead', [0, 1.25, 0]), 52, 0.0],
        [tAct4, [-5.4, 2.9, 0.0], anchor('highway', [0, 0.8, 0]), 54, 0.02],
        [tOvenOff, [1.55, 1.55, -0.45], actor('lead', [0, 1.35, -0.2]), 52, 0.0],
        [432.0, [-2.2, 1.75, 1.1], actor('tatay', [0, 1.0, 0]), 48, -0.01],
        [tHeavyCarry, [-1.9, 1.55, 1.35], actor('tatay', [0, 0.95, 0]), 46, 0.01],
        [tShutterJam, [-2.4, 1.75, 1.2], anchor('andoks', [0, 0.25, -0.4]), 48, -0.015],
        [tTatayFall, [-1.85, 1.25, 1.65], actor('tatay', [0, 0.72, 0]), 44, 0.02],
        [tSprintStart, [3.9, 1.85, 0.5], actor('lead', [0, 1.05, 0]), 54, -0.01],
        [474.8, [4.0, 1.9, 0.8], actor('lead', [0, 1.05, 0]), 54, -0.01],
        [tShoutTay, [2.6, 1.62, 1.5], actor('tatay', [-0.25, 1.0, 0]), 50, 0.0],
        [tShutterPull, [-2.4, 1.6, 1.4], anchor('stools', [0, 0.45, 0]), 50, 0.0],
        [tMenuOn, [0.0, 2.8, 0.8], [0, 2.1, 2.2], 50, 0.0],
        [tMenuOff, [0.0, 2.8, 0.8], [0, 2.1, 2.2], 50, 0.0],
        [tAct5, [2.6, 1.55, 1.2], anchor('stools', [0, 0.25, 0]), 48, 0.0],
        [tTataySit, [1.9, 1.45, 1.55], anchor('stools', [0, 0.12, 0]), 44, 0.0],
        [tSauceReveal, [-1.25, 1.32, 2.25], anchor('stools', [0.15, 0.05, 0]), 40, 0.0],
        [604.0, [1.45, 1.34, 2.2], anchor('stools', [-0.15, 0.08, 0]), 42, 0.0],
        [tChickenBagOut, [0.15, 1.38, 2.1], anchor('stools', [0, 0.06, 0]), 40, 0.0],
        [tDipMoment, [-0.35, 1.28, 2.02], anchor('stools', [0, 0.06, 0]), 39, 0.0],
        [tSharedLaugh, [-0.55, 1.32, 2.05], anchor('stools', [0, 0.08, 0]), 40, 0.0],
        [tTwoMomentsOn, [0.0, 2.9, 0.6], [0, 2.1, 2.4], 50, 0.0],
        [tTwoMomentsOff, [0.0, 2.9, 0.6], [0, 2.1, 2.4], 50, 0.0],
        [tWalkHome, [0.0, 1.9, 0.8], anchor('stools', [0, 0.4, 0]), 52, 0.0],
        [tFinaleReveal, [-2.5, 2.1, 0.2], actor('lead', [0.45, 1.25, 0]), 54, 0.0],
        [726.0, [4.8, 3.6, 0.0], anchor('highway', [0, 0.8, 0]), 56, 0.0],
        [tEnd, [6.2, 4.5, 0.0], anchor('highway', [-1.2, 0.9, 0]), 56, 0.0],
      ],
    ],
  });

  function hideExtras() {
    for (const ex of cast.extras) {
      ex.rig.root.visible = false;
      ex.ao.visible = false;
    }
  }

  function renderAt(t) {
    const time = Math.max(0, Math.min(tEnd, Number(t) || 0));
    const inHome1 = time >= tHome1In && time < tHome1Out;
    const inMem = time >= tMemoryIn && time < tMemoryOut;
    const inHome2 = time >= tHome2In && time < tHome2Out;
    const inHome = inHome1 || inHome2;

    extRoot.visible = !inHome && !inMem;
    homeRoot.visible = inHome;
    memRoot.visible = inMem;

    if (inHome) {
      scene.fog = homeSet.lighting.fog;
      scene.background = new THREE.Color(0x282636);
      resetPose(homeCast.lead);
      resetPose(homeCast.tatay);
      resetPose(homeCast.nanay);

      if (inHome1) {
        homeCast.lead.root.visible = true;
        homeCast.leadAO.visible = true;
        homeCast.tatay.root.visible = true;
        homeCast.tatayAO.visible = true;
        homeCast.nanay.root.visible = true;
        homeCast.nanayAO.visible = true;

        homeCast.lead.root.position.set(0.0, 0, 0.85);
        homeCast.lead.root.rotation.y = Math.PI;
        homeCast.leadAO.position.set(0.0, 0.016, 0.85);
        poseSit(homeCast.lead, 0.44);
        homeCast.lead.applyExpression('talk', time);

        homeCast.tatay.root.position.set(0.0, 0, -0.85);
        homeCast.tatay.root.rotation.y = 0;
        homeCast.tatayAO.position.set(0.0, 0.016, -0.85);
        poseSlump(homeCast.tatay, time);
        homeCast.tatay.applyExpression('skeptical', time, { lookY: -0.45 });

        homeCast.nanay.root.position.set(-1.35, 0, -0.25);
        homeCast.nanay.root.rotation.y = Math.PI * 0.45;
        homeCast.nanayAO.position.set(-1.35, 0.016, -0.25);
        poseSit(homeCast.nanay, 0.44);
        homeCast.nanay.applyExpression('neutral', time);
      } else {
        // Act 2 late-night home kitchen: quiet Tatay + cold sauce lid on sink
        homeCast.lead.root.visible = false;
        homeCast.leadAO.visible = false;
        homeCast.tatay.root.visible = true;
        homeCast.tatayAO.visible = true;
        homeCast.nanay.root.visible = false;
        homeCast.nanayAO.visible = false;

        homeCast.tatay.root.position.set(-1.15, 0, -0.5);
        homeCast.tatay.root.rotation.y = 0.5;
        homeCast.tatayAO.position.set(-1.15, 0.016, -0.5);
        poseSlump(homeCast.tatay, time);
        homeCast.tatay.applyExpression('neutral', time, { lookY: -0.35 });
      }
    } else if (inMem) {
      // Warm golden-amber Childhood Payday Memory Vignette!
      scene.fog = memSet.lighting.fog;
      scene.background = new THREE.Color(0x6e4f34);
      resetPose(memCast.tatay);
      resetPose(memCast.childLead);
      resetPose(memCast.sibling);

      const u = smoothstep(tMemoryIn, tMemoryIn + 4.0, time);
      const tz = lerp(-2.2, -0.85, u);
      memCast.tatay.root.position.set(0.0, 0, tz);
      memCast.tatayAO.position.set(0.0, 0.016, tz);
      memCast.tatay.root.rotation.y = 0;
      memCast.brownBag.visible = true;
      memCast.sauceCup.visible = time >= tMemoryIn + 5.5;
      if (u < 0.98) {
        poseWalk(memCast.tatay, time, 6.2, 0.45);
      } else {
        poseOffer(memCast.tatay, 'right');
      }
      memCast.tatay.applyExpression('happy', time);

      // Excited little kids greeting Tatay at the doorway!
      memCast.childLead.root.position.set(-0.62, 0, 0.25);
      memCast.childLeadAO.position.set(-0.62, 0.016, 0.25);
      memCast.childLead.root.rotation.y = Math.PI - 0.5;
      poseWave(memCast.childLead, time, 'right');
      memCast.childLead.applyExpression('joyClosed', time);

      memCast.sibling.root.position.set(0.62, 0, 0.35);
      memCast.siblingAO.position.set(0.62, 0.016, 0.35);
      memCast.sibling.root.rotation.y = Math.PI + 0.5;
      poseWave(memCast.sibling, time + 0.4, 'left');
      memCast.sibling.applyExpression('happy', time);
    } else {
      scene.fog = extSet.lighting.fog;
      scene.background = new THREE.Color(0x161c34);

      const rain =
        time >= tRainStart && time < tHome2In
          ? 0.52
          : time >= tAct3 && time < tAct4
            ? 0.38
            : time >= tAct4 && time < tRainStop
              ? 1.0 - smoothstep(tRainStop - 3.0, tRainStop + 2.0, time)
              : 0.0;
      const wind = time >= tAct4 && time < 550 ? 0.95 : rain * 0.2;
      const shutterY =
        time < tAct3
          ? 3.7
          : time < tShutterTry
            ? 2.25
            : time < tShutterJam
              ? lerp(3.7, 2.15, smoothstep(tShutterTry, tShutterJam, time))
              : time < tShutterPull
                ? 2.15
                : lerp(2.15, 1.1, smoothstep(tShutterPull, tShutterClosed, time));
      const shutterTilt = time >= tShutterJam && time < tShutterPull ? 0.14 : 0.0;
      const truckX =
        time < tTruckArrive
          ? 18.0
          : lerp(18.0, 5.4, smoothstep(tTruckArrive, tTruckParked, time));
      const chooksDim =
        time >= tChooksLightsOff && time < tAct4
          ? 0.24
          : time >= tWalkHome
            ? 1.08
            : 1.0;
      const ovenOn = !(time >= tChooksLightsOff && time < tAct4) && !(time >= tOvenOff && time < tWalkHome);

      extSet.update(time, {
        rainIntensity: rain,
        stormWind: wind,
        smokeDriftNorth: time >= tAct2 && time < tAct3,
        carsActive: time < tAct4 || time >= 698,
        shutterY,
        shutterTilt,
        bannerVisible: time >= tBannerHang && time < tAct4,
        bannerDrop: smoothstep(tBannerHang, tBannerHang + 2.2, time),
        ubosVisible: time >= tUbosStart && time < tAct4,
        truckVisible: time >= tTruckArrive && time < tAct4,
        truckX,
        heavyVisible: time >= tHeavyCarry && time < tAct5,
        heavyLiftY: time >= tHeavyCarry && time < tShutterTry ? 0.18 + Math.sin(time * 5.2) * 0.08 : 0.0,
        lunchBagVisible: time >= tAct5 && time < tWalkHome,
        andoksFlicker: time >= tAct4 && time < tAct5,
        andoksDim: time >= tAct4 && time < tAct5 ? 0.65 : 1.0,
        chooksDim,
        ovenOn,
        wetShimmer: time >= tFinaleReveal ? 0.34 : rain > 0.1 ? 0.22 : 0.12,
      });

      // Diegetic business explainer boards (EXACT spoken windows!)
      boards.hideAll();
      if (time >= tHotellingOn && time < tHotellingOff) {
        boards.cards.hotelling.visible = true;
        boards.cards.hotelling.position.set(0, 4.3, -0.4);
        boards.cards.hotelling.rotation.set(-1.35, 0, 0);
        boards.cards.hotelling.scale.setScalar(0.86);
      } else if (time >= tFlavorOn && time < tFlavorOff) {
        boards.cards.flavors.visible = true;
        boards.cards.flavors.position.set(0, 2.35, -2.0);
        boards.cards.flavors.rotation.set(0, 0, 0);
        boards.cards.flavors.scale.setScalar(1.0);
      } else if (time >= tVerticalOn && time < tVerticalOff) {
        boards.cards.vertical.visible = true;
        boards.cards.vertical.position.set(0, 2.45, -2.1);
        boards.cards.vertical.rotation.set(0, 0, 0);
        boards.cards.vertical.scale.setScalar(1.0);
      } else if (time >= tMenuOn && time < tMenuOff) {
        boards.cards.menuLoad.visible = true;
        boards.cards.menuLoad.position.set(0, 2.35, 2.3);
        boards.cards.menuLoad.rotation.set(0, Math.PI, 0);
        boards.cards.menuLoad.scale.setScalar(1.0);
      } else if (time >= tTwoMomentsOn && time < tTwoMomentsOff) {
        boards.cards.twoMoments.visible = true;
        boards.cards.twoMoments.position.set(0, 2.35, 2.5);
        boards.cards.twoMoments.rotation.set(0, Math.PI, 0);
        boards.cards.twoMoments.scale.setScalar(1.0);
      }

      // Reset poses & prop flags
      resetPose(cast.lead);
      resetPose(cast.tatay);
      resetPose(cast.customer);
      resetPose(cast.crew);
      cast.umbrella.visible = false;
      cast.chickenBag.visible = false;
      cast.receipt.visible = false;
      cast.sauceCup.visible = false;
      cast.brownBag.visible = false;
      hideExtras();

      const lp = leadPosAt(time);
      const tp = tatayPosAt(time);
      cast.lead.root.position.set(lp[0], lp[1], lp[2]);
      cast.leadAO.position.set(lp[0], 0.016, lp[2]);
      cast.tatay.root.position.set(tp[0], tp[1], tp[2]);
      cast.tatayAO.position.set(tp[0], 0.016, tp[2]);

      // Steam wisps animate above sauce cup when visible
      for (let i = 0; i < cast.sauceSteam.length; i++) {
        const life = (time * 0.8 + i * 0.33) % 1;
        cast.sauceSteam[i].position.set(
          Math.sin(time * 2.5 + i) * 0.02,
          0.08 + life * 0.22,
          Math.cos(time * 2.0 + i) * 0.015,
        );
        cast.sauceSteam[i].scale.setScalar(0.7 + life * 0.9);
      }

      if (time < tAct1) {
        cast.lead.root.rotation.y = 0;
        cast.tatay.root.rotation.y = Math.PI;
        if (time >= tWaveStart && time < tAvertWrap) {
          poseWave(cast.lead, time, 'right');
          cast.lead.applyExpression('happy', time);
        } else if (time >= tColdWater) {
          poseBreathing(cast.lead, time);
          cast.lead.applyExpression('surprised', time, { lookY: -0.2 });
        } else {
          poseBreathing(cast.lead, time);
          // Forced polite smile early at counter
          cast.lead.applyExpression('neutral', time);
        }

        if (time >= tAvertWrap) {
          poseAvertWrap(cast.tatay, time);
          cast.brownBag.visible = true;
          cast.sauceCup.visible = true;
          cast.tatay.applyExpression('neutral', time, { lookX: 0.55 });
        } else {
          poseGrillWork(cast.tatay, time);
          cast.tatay.applyExpression('neutral', time);
        }
      } else if (time < tAct2) {
        cast.lead.root.rotation.y = 0;
        poseBreathing(cast.lead, time);
        cast.lead.applyExpression('neutral', time);
        cast.tatay.root.rotation.y = Math.PI;
        poseGrillWork(cast.tatay, time);
        cast.tatay.applyExpression(time >= tTatayHurt ? 'skeptical' : 'neutral', time);
      } else if (time < tAct3) {
        cast.lead.root.rotation.y = 0;
        cast.tatay.root.rotation.y = Math.PI;
        poseGrillWork(cast.tatay, time);
        cast.tatay.applyExpression('happy', time);

        // Laughing smoky queue at Andok's (184.46 - 191.46)
        if (time >= tMemoryOut && time < tAndoksQueueEnd) {
          for (let i = 0; i < 3; i++) {
            const ex = cast.extras[i];
            ex.rig.root.visible = true;
            ex.ao.visible = true;
            const px = -1.25 + i * 0.65;
            ex.rig.root.position.set(px, 0, 4.35);
            ex.ao.position.set(px, 0.016, 4.35);
            ex.rig.root.rotation.y = 0;
            poseBreathing(ex.rig, time, i);
            ex.rig.applyExpression(i === 1 ? 'joyClosed' : 'happy', time);
          }
        }
        // Brisk commuters at Chooks in starting rain (191.46 - 200.0)
        else if (time >= tAndoksQueueEnd && time < 200.0) {
          for (let i = 0; i < 2; i++) {
            const ex = cast.extras[i];
            ex.rig.root.visible = true;
            ex.ao.visible = true;
            const u = ((time - tAndoksQueueEnd) * 0.25 + i * 0.45) % 1;
            const px = lerp(-3.2, 2.2, u);
            ex.rig.root.position.set(px, 0, -4.1);
            ex.ao.position.set(px, 0.016, -4.1);
            ex.rig.root.rotation.y = Math.PI / 2;
            poseWalk(ex.rig, time, 7.8, 0.52);
            ex.rig.applyExpression('neutral', time);
          }
        }

        // Impatient customer yelling strictly during 213.10 - 220.62s!
        if (time >= 198.34 && time < tFlavorOn) {
          cast.customer.root.visible = true;
          cast.customerAO.visible = true;
          cast.customer.root.position.set(0.85, 0, -4.15);
          cast.customer.root.rotation.y = Math.PI * 0.85;
          cast.customerAO.position.set(0.85, 0.016, -4.15);
          if (time >= tCustomerYell && time < tCustomerEnd) {
            poseYell(cast.customer, time);
            cast.customer.applyExpression('determined', time);
            poseBreathing(cast.lead, time);
            cast.lead.applyExpression('surprised', time);
          } else if (time >= tBowReceipt) {
            poseBreathing(cast.customer, time);
            cast.customer.applyExpression('neutral', time);
            poseBow(cast.lead, 0.42);
            poseOffer(cast.lead, 'right');
            cast.receipt.visible = true;
            cast.lead.applyExpression('neutral', time);
          } else {
            poseBreathing(cast.customer, time);
            cast.customer.applyExpression('skeptical', time);
            poseBreathing(cast.lead, time);
            cast.lead.applyExpression('neutral', time);
          }
        } else {
          cast.customer.root.visible = false;
          cast.customerAO.visible = false;
          poseBreathing(cast.lead, time);
          cast.lead.applyExpression('neutral', time);
        }
      } else if (time < tAct4) {
        cast.customer.root.visible = false;
        cast.customerAO.visible = false;
        cast.lead.root.rotation.y = 0;
        poseBreathing(cast.lead, time);
        cast.lead.applyExpression('neutral', time);
        poseSlump(cast.tatay, time);
        cast.tatay.applyExpression('neutral', time, { lookY: -0.35 });

        if (time >= tTruckArrive) {
          cast.crew.root.visible = true;
          cast.crewAO.visible = true;
          const u = (Math.sin(time * 0.8) + 1) * 0.5;
          const cp = lerp3([2.6, 0, -4.0], [5.8, 0, -4.0], u);
          cast.crew.root.position.set(cp[0], cp[1], cp[2]);
          cast.crewAO.position.set(cp[0], 0.016, cp[2]);
          cast.crew.root.rotation.y = Math.cos(time * 0.8) >= 0 ? Math.PI / 2 : -Math.PI / 2;
          poseWalk(cast.crew, time, 6.5, 0.45);
          cast.crew.applyExpression('happy', time);

          // 3-person line waiting outside Chooks-to-Go!
          for (let i = 0; i < 3; i++) {
            const ex = cast.extras[i];
            ex.rig.root.visible = true;
            ex.ao.visible = true;
            const px = -1.6 - i * 0.72;
            ex.rig.root.position.set(px, 0, -4.15);
            ex.ao.position.set(px, 0.016, -4.15);
            ex.rig.root.rotation.y = Math.PI * 0.5;
            poseBreathing(ex.rig, time, i);
            ex.rig.applyExpression('neutral', time);
          }
        }
      } else if (time < tAct5) {
        cast.customer.root.visible = false;
        cast.customerAO.visible = false;
        cast.crew.root.visible = false;
        cast.crewAO.visible = false;

        if (time < tHeavyCarry) {
          cast.tatay.root.rotation.y = Math.PI;
          poseGrillWork(cast.tatay, time);
          cast.tatay.applyExpression('neutral', time);
        } else if (time < tShutterTry) {
          cast.tatay.root.rotation.y = Math.PI;
          poseHeavyLift(cast.tatay, time);
          cast.tatay.applyExpression('determined', time);
        } else if (time < tTatayFall) {
          cast.tatay.root.rotation.y = Math.PI;
          posePullShutter(cast.tatay, time);
          cast.tatay.applyExpression('determined', time);
        } else {
          cast.tatay.root.rotation.y = Math.PI;
          poseKneel(cast.tatay);
          cast.tatay.applyExpression('surprised', time);
        }

        if (time < tSprintStart) {
          cast.lead.root.rotation.y = 0;
          cast.chickenBag.visible = time >= tPickupBag;
          cast.umbrella.visible = time >= tUmbrellaPop;
          cast.umbrella.position.set(0.08, 0, 0);
          poseBreathing(cast.lead, time);
          cast.lead.applyExpression('neutral', time);
        } else if (time < tSprintEnd) {
          cast.lead.root.rotation.y = 0;
          cast.umbrella.visible = true;
          cast.umbrella.position.set(0.08, 0, 0);
          cast.chickenBag.visible = true;
          poseWalk(cast.lead, time, 11.2, 0.72);
          poseHoldUmbrella(cast.lead, time);
          cast.lead.applyExpression('determined', time);
        } else {
          cast.lead.root.rotation.y = Math.PI * 0.85;
          cast.umbrella.visible = time < tShutterPull;
          cast.umbrella.position.set(-0.32, 0, 0.15);
          cast.chickenBag.visible = true;
          if (time >= tShutterPull && time < tShutterClosed) {
            posePullShutter(cast.lead, time);
          } else {
            poseHoldUmbrella(cast.lead, time);
          }
          cast.lead.applyExpression('determined', time);
        }
      } else if (time < tWalkHome) {
        cast.customer.root.visible = false;
        cast.customerAO.visible = false;
        cast.crew.root.visible = false;
        cast.crewAO.visible = false;

        cast.tatay.root.rotation.y = Math.PI + 0.32;
        cast.lead.root.rotation.y = Math.PI - 0.32;

        // Exact sitting timestamps! (Tatay 550.2s, Lead 555.86s)
        if (time >= tTataySit) poseSit(cast.tatay, 0.44);
        else poseBreathing(cast.tatay, time);
        if (time >= tLeadSit) poseSit(cast.lead, 0.44);
        else poseBreathing(cast.lead, time);

        cast.brownBag.visible = time >= tBrownBagOut && time < tSauceReveal;
        cast.sauceCup.visible = time >= tSauceReveal;
        cast.chickenBag.visible = time >= tChickenBagOut;
        if (time >= tSauceReveal) poseOffer(cast.tatay, 'right');
        if (time >= tChickenSplit) poseOffer(cast.lead, 'left');

        if (time >= tSharedLaugh && time < tTwoMomentsOn) {
          cast.lead.applyExpression('joyClosed', time);
          cast.tatay.applyExpression('joyClosed', time);
        } else if (time >= tSauceReveal) {
          cast.lead.applyExpression('happy', time);
          cast.tatay.applyExpression('happy', time);
        } else {
          cast.lead.applyExpression('neutral', time);
          cast.tatay.applyExpression('neutral', time);
        }
      } else {
        cast.customer.root.visible = false;
        cast.customerAO.visible = false;
        cast.crew.root.visible = false;
        cast.crewAO.visible = false;

        cast.lead.root.rotation.y = -Math.PI / 2;
        cast.tatay.root.rotation.y = -Math.PI / 2;
        cast.umbrella.visible = true;
        cast.umbrella.position.set(0.0, 0, -0.45);
        cast.chickenBag.visible = true;
        poseWalk(cast.lead, time, 5.2, 0.42);
        poseHoldUmbrella(cast.lead, time);
        poseWalk(cast.tatay, time, 5.2, 0.38);
        cast.lead.applyExpression('happy', time);
        cast.tatay.applyExpression('happy', time);
      }
    }

    applyCamera(camera, track.camAt(time));
  }

  renderAt(0);

  return {
    scene,
    camera,
    renderAt,
    dispose() {},
  };
}

export function createFilm(canvas, starts) {
  return mountStorybookScene(canvas, createEpisodeScene, { starts, exposure: 1.06 });
}
