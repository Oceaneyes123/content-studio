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
  poseWipeSweat,
  poseDipAndLaugh,
  poseWipeCounter,
  poseFanCoals,
  poseHangBanner,
  poseWipeTears,
  poseCheckWatch,
  poseCarryCrate,
  poseJumpJoy,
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
 * Episode 03 (Sunlit V6 + Jim-Paced Opening, Dynamic Action Pass + Official Logos)
 *
 * Synced to storytelling-v6-jim-paced/timing.json (232.001229s, 575 words).
 * Upgrades:
 *   - Official Chooks-to-Go & Andok's logo textures mounted cleanly on both storefronts
 *   - Giant 2-line "MASARAP KAHIT / WALANG SAUCE!" banner held clearly front-on during 43.77-48.5s & 86.82-90.5s
 *   - Continuous physical action across every segment (walking, counter wiping, coal fanning, banner hanging,
 *     crate-running crew, impatient shuffling queue, strolling pedestrians, heavy tray hauling, tolda rescue,
 *     wiping tears, leaning inward dipping & laughing, side-by-side sunset walk)
 */
export function createEpisodeScene({ THREE, width, height, starts, logos }) {
  const s =
    starts && starts.length >= 7
      ? starts
      : [0.0, 27.77, 63.01, 108.23, 141.79, 173.46, 229.311125];
  const [tOpen, tAct1, tAct2, tAct3, tAct4, tAct5, tEnd] = s;

  // Exact measured SCRIPT.md anchors from storytelling-v6-jim-paced-sauce/timing.json
  const tWaveStart = 16.06;
  const tEyesMeet = 18.12;
  const tAvertWrap = 20.06;
  const tColdHurt = 23.34;

  const tHome1In = tAct1; // 27.77
  const tHome1Out = 43.25;
  const tBannerSnap = 43.77;
  const tBannerHoldEnd = 48.6;
  const tClusterOn = 52.22;
  const tClusterOff = 62.06;

  const tMemoryIn = 68.50;
  const tMemoryOut = 74.15;
  const tQueueYell = 80.83;
  const tQueueYellEnd = 84.25;
  const tBowReceipt = 84.63;
  const tBannerRecall = 86.76;
  const tFlavorOn = 90.60;
  const tFlavorOff = 99.53;
  const tHome2In = 100.32;
  const tHome2Out = tAct3; // 108.23

  const tUbosStart = 112.21;
  const tTruckIn = 118.74;
  const tTruckParked = 122.6;
  const tTatayStool = 123.30;
  const tVerticalOn = 130.97;
  const tVerticalOff = 140.86;

  const tHoldBag = 146.29;
  const tHeavyCarry = 149.53;
  const tToldaPull = 161.42;
  const tTatayFall = 164.08;
  const tSprintStart = 165.74;
  const tSprintEnd = 168.15;
  const tShoutTay = 168.32;
  const tToldaDown = 169.5;

  const tGoldenStart = tAct5; // 173.46
  const tSitShade = 176.96;
  const tSauceOut = 180.00;
  const tTears = 192.22;
  const tApology = 198.96;
  const tShareChicken = 205.24;
  const tDipLaugh = 208.27;
  const tWalkHome = 222.02;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 140);

  const highway = createCornerHighwaySet(THREE, logos);
  const home = createHomeKitchenSet(THREE);
  const memory = createMemorySet(THREE);
  scene.add(highway.group, home.group, memory.group);

  const { hemi: hHemi, moonKey: hSun, warmRim: hRim, fog: hFog } = highway.lighting;
  scene.add(hHemi, hSun, hRim);
  const { hemi: kHemi, kLight, fog: kFog } = home.lighting;
  scene.add(kHemi, kLight);
  const { hemi: mHemi, glow: mGlow, fog: mFog } = memory.lighting;
  scene.add(mHemi, mGlow);

  const cast = createEp03Cast(THREE);
  const allActors = [
    [cast.lead.root, cast.leadAO],
    [cast.tatay.root, cast.tatayAO],
    [cast.nanay.root, cast.nanayAO],
    [cast.customer.root, cast.customerAO],
    [cast.crew.root, cast.crewAO],
    [cast.childLead.root, cast.childLeadAO],
    [cast.sibling.root, cast.siblingAO],
    ...cast.extras.map((e) => [e.rig.root, e.ao]),
  ];
  for (const [root, ao] of allActors) scene.add(root, ao);

  function leadPosAt(t) {
    if (t >= tHome1In && t < tHome1Out) return [-1.15, 0, 0.05];
    if (t >= tHome2In && t < tHome2Out) {
      // Walk from doorway toward kitchen sink counter to discover rinsed sauce lid
      const u = smoothstep(tHome2In, tHome2In + 3.2, t);
      return lerp3([-1.4, 0, -0.6], [0.95, 0, -1.65], u);
    }
    if (t >= tOpen && t < 8.5) {
      // Briskly paces along counter wiping & checking oven
      return [Math.sin(t * 0.9) * 0.65, 0, -5.32];
    }
    if (t >= tWaveStart && t < tColdHurt) {
      // Jogs two eager steps out from behind counter to wave across road
      const step = smoothstep(tWaveStart, tWaveStart + 0.85, t);
      return [0, 0, lerp(-5.32, -4.48, step)];
    }
    if (t >= tColdHurt && t < tHome1In) {
      // Steps slowly back slumped into counter shadow
      const back = smoothstep(tColdHurt, tColdHurt + 1.5, t);
      return [0, 0, lerp(-4.48, -5.32, back)];
    }
    if (t >= tBannerSnap && t < tBannerHoldEnd) {
      // Reaches up hanging banner while sliding between left & right corners
      return [Math.sin((t - tBannerSnap) * 1.4) * 0.72, 0, -5.05];
    }
    if (t >= tMemoryOut && t < tBowReceipt) {
      // Scurries anxiously back and forth managing delayed lunch orders
      return [Math.sin(t * 2.1) * 0.75, 0, -5.32];
    }
    if (t >= tBowReceipt && t < tBannerRecall) {
      // Steps forward to apologize & hand customer receipt
      return [0.22, 0, -4.92];
    }
    if (t >= tHoldBag && t < tSprintStart) {
      // Walks along sidewalk swinging shift-end chicken bag while looking across
      return [Math.sin((t - tHoldBag) * 0.8) * 0.55, 0, -4.95];
    }
    if (t >= tSprintStart && t < tSprintEnd) {
      const u = smoothstep(tSprintStart, tSprintEnd, t);
      return lerp3([0, 0, -5.2], [-0.52, 0, 4.45], u);
    }
    if (t >= tSprintEnd && t < tSitShade - 0.6) return [-0.52, 0, 4.45];
    if (t >= tSitShade - 0.6 && t < tWalkHome) return [-0.42, 0, 5.18];
    if (t >= tWalkHome) {
      const u = clamp01((t - tWalkHome) / (tEnd - tWalkHome));
      return lerp3([-0.42, 0, 4.55], [-4.55, 0, 4.55], u);
    }
    return [0, 0, -5.32];
  }

  function tatayPosAt(t) {
    if (t >= tHome1In && t < tHome1Out) return [1.15, 0, 0.05];
    if (t >= tHome2In && t < tHome2Out) return [99, 0, 99];
    if (t >= tOpen && t < tAvertWrap) {
      // Paces cleanly in front of stools fanning embers and flipping skewers
      return [-0.15 + Math.sin(t * 0.7) * 0.42, 0, 4.48];
    }
    if (t >= tAvertWrap && t < tColdHurt) {
      // Stands cleanly beside the single counter wrapping box (zero head blocking!)
      return [-0.66, 0, 5.38];
    }
    if (t >= tUbosStart && t < tTatayStool) {
      return [0.0, 0, 4.45];
    }
    if (t >= tTatayStool && t < tAct4) return [0.48, 0, 5.18];
    if (t >= tHeavyCarry && t < tToldaPull) {
      // Hauls heavy steel tray across sidewalk and loops back for oil jugs
      const cyc = (t - tHeavyCarry) / (tToldaPull - tHeavyCarry);
      return [lerp(1.2, -1.05, Math.abs(Math.sin(cyc * Math.PI * 1.5))), 0, 4.55];
    }
    if (t >= tToldaPull && t < tSitShade - 0.6) return [0.15, 0, 4.42];
    if (t >= tSitShade - 0.6 && t < tWalkHome) return [0.48, 0, 5.18];
    if (t >= tWalkHome) {
      const u = clamp01((t - tWalkHome) / (tEnd - tWalkHome));
      return lerp3([0.48, 0, 4.55], [-3.65, 0, 4.55], u);
    }
    return [0.2, 0, 5.25];
  }

  const track = createCameraTrack({
    actors: {
      lead: leadPosAt,
      tatay: tatayPosAt,
    },
    anchors: {
      chooksSign: [0, 3.65, -5.2],
      bannerCenter: [0, 2.55, -5.18],
      andoksSign: [0, 3.5, 5.4],
      homeTable: [0, 0.92, 0.05],
      sinkLid: [1.55, 0.94, -2.18],
      memoryCenter: [0, 0.62, -0.35],
    },
    segments: [
      // Seg 0 (0.00 -> 27.77s): Sunlit Sunday noon highway, official logos, jeepneys, wave, avert/wrap
      [
        [tOpen, [7.8, 4.3, 2.4], [0.2, 2.2, -4.8], 58, 0.0],
        [4.8, [2.2, 2.0, -0.6], actor('lead', [0, 1.35, 0]), 48, -0.01],
        [8.2, [1.6, 1.9, -1.6], actor('lead', [0, 1.3, 0]), 46, 0.0],
        [10.2, [2.0, 2.35, -1.2], [0, 2.45, 5.4], 56, 0.01],
        [12.6, [1.8, 2.15, -0.4], [0, 1.85, 5.5], 54, 0.01],
        [15.4, [-1.4, 2.25, -0.8], [0, 2.35, 5.4], 54, 0.0],
        [16.8, [2.5, 1.65, -1.1], actor('lead', [0, 1.25, 0.25]), 46, 0.0],
        [19.2, [0.4, 1.55, 0.0], actor('tatay', [0, 1.35, 0]), 44, 0.0],
        // 3/4 side-front over-counter framing: full Tatay + BOTH arms + chicken entering box clearly visible!
        [20.2, [0.55, 1.85, 2.95], [-0.32, 1.18, 5.75], 52, 0.0],
        [22.7, [0.35, 1.82, 3.05], [-0.32, 1.18, 5.75], 52, 0.0],
        [25.2, [1.6, 1.68, -1.4], actor('lead', [0, 1.3, 0]), 44, 0.0],
        [tHome1In - 0.02, [5.2, 3.8, 0.4], [0, 1.8, 0], 56, 0.0],
      ],
      // Seg 1 (27.77 -> 43.25s): Home Kitchen coffee flashback (active mug/shoulder motion!)
      [
        [tHome1In, [0.0, 1.95, 4.9], anchor('homeTable', [0, 0.18, 0.0]), 54, 0.0],
        [35.2, [-0.65, 1.82, 4.6], anchor('homeTable', [0.0, 0.18, 0.0]), 52, 0.0],
        [40.4, [0.45, 1.58, 3.4], actor('tatay', [-0.15, 1.22, 0]), 46, 0.0],
        [tHome1Out - 0.02, [-0.15, 1.72, 4.2], anchor('homeTable', [0.0, 0.18, 0.0]), 50, 0.0],
      ],
      // Seg 2 (43.25 -> 68.50s): Official Chooks-to-Go logo tagline hold -> Retail Clustering -> smoke
      [
        [tHome1Out, [0.0, 2.85, 2.2], anchor('chooksSign', [0, -0.35, 0]), 54, 0.0],
        [44.6, [0.0, 2.95, 2.1], anchor('chooksSign', [0, -0.25, 0]), 54, 0.0],
        [48.2, [0.0, 2.95, 2.1], anchor('chooksSign', [0, -0.25, 0]), 54, 0.0],
        [52.0, [2.8, 3.8, -0.5], [0, 2.0, -4.8], 54, 0.0],
        // Visual Retail Clustering: smooth cross-road reveal of Andok's front -> busy jeepney crosswalk -> Chooks front!
        [54.5, [1.8, 2.7, -1.8], [0.0, 2.1, 5.5], 56, 0.012],
        [57.8, [6.8, 5.6, 0.0], [0.0, 1.8, 0.0], 60, -0.01],
        [61.2, [-1.4, 2.8, 2.0], [0.0, 2.1, -5.5], 56, 0.0],
        [65.2, [5.6, 3.4, 0.6], [0, 1.7, 0.5], 54, 0.0],
        [tMemoryIn - 0.02, [2.6, 2.1, 1.2], [0, 1.8, 4.5], 50, 0.0],
      ],
      // Seg 3 (68.50 -> 74.09s): Childhood Memory Vignette (kids bouncing & dipping joyfully!)
      [
        [tMemoryIn, [0.0, 1.55, 3.2], anchor('memoryCenter', [0, 0.1, 0]), 46, 0.0],
        [71.6, [0.45, 1.38, 2.75], anchor('memoryCenter', [0, 0.12, 0]), 44, 0.0],
        [tMemoryOut - 0.02, [-0.35, 1.48, 2.95], anchor('memoryCenter', [0, 0.1, 0]), 46, 0.0],
      ],
      // Seg 4 (74.09 -> 100.32s): Crowded queue, yell, bow -> BANNER CALLBACK -> Dalawang Timpla card
      [
        [tMemoryOut, [3.2, 2.1, -1.2], actor('lead', [0, 1.2, 0.4]), 50, 0.0],
        [80.2, [2.2, 1.65, -1.6], [0.2, 1.3, -4.4], 48, 0.0],
        [84.2, [1.9, 1.6, -2.0], [0.1, 1.25, -4.6], 46, 0.0],
        [86.4, [1.5, 1.55, -2.2], actor('lead', [0, 1.22, 0]), 44, 0.0],
        [87.2, [0.0, 2.95, 2.1], anchor('chooksSign', [0, -0.25, 0]), 54, 0.0],
        [90.2, [0.0, 2.95, 2.1], anchor('chooksSign', [0, -0.25, 0]), 54, 0.0],
        // Visual Dalawang Timpla (NO text card!): swing to Andok's classic golden sauce cup -> swoop to Chooks pre-marinated glow!
        [91.4, [0.6, 1.95, 1.6], [-0.4, 1.45, 5.6], 52, 0.0],
        [94.4, [-1.2, 1.9, 1.7], [-0.45, 1.42, 5.6], 52, 0.0],
        // Hero focus on golden chicken hovering ABOVE Lead while seasonings spiral inward into the meat!
        [95.8, [0.45, 2.15, -1.2], [0.0, 2.08, -4.65], 48, 0.0],
        [99.4, [-0.45, 2.08, -1.3], [0.0, 2.08, -4.65], 48, 0.0],
        [tHome2In - 0.02, [0.0, 2.1, -1.6], [0, 1.6, -5.2], 50, 0.0],
      ],
      // Seg 5 (100.32 -> 109.15s): Home Kitchen late afternoon (Lead walks to sink & inspects lid!)
      [
        [tHome2In, [-0.5, 1.9, 1.8], [0.4, 1.05, -1.6], 48, 0.0],
        [104.8, [1.0, 1.55, -0.1], anchor('sinkLid', [0, 0.02, 0]), 42, 0.0],
        [tHome2Out - 0.02, [1.25, 1.35, -0.75], anchor('sinkLid', [0, 0.01, 0]), 38, 0.0],
      ],
      // Seg 6 (109.15 -> 232.001s): Heatwave UBOS NA -> truck crates -> tolda rescue -> golden hour!
      [
        [tHome2Out, [2.8, 2.1, 1.2], [0, 1.5, 5.2], 50, 0.0],
        [114.2, [0.9, 1.75, 2.1], [0.2, 1.48, 5.6], 46, 0.0],
        // Wide clear establishing shot of the WHITE delivery truck parked right in front of Chooks-to-Go!
        [119.2, [2.6, 3.1, 5.4], [1.8, 1.55, -3.5], 62, 0.0],
        [122.4, [1.8, 3.0, 5.2], [1.6, 1.55, -3.5], 62, 0.0],
        [124.2, [1.8, 1.6, 2.1], actor('tatay', [0, 1.02, 0]), 46, 0.0],
        [130.0, [1.9, 1.55, -2.2], actor('lead', [0, 1.28, 0]), 44, 0.0],
        // Zoomed-out elevated wide view showing ALL stages unobstructed: oven <- crew/crates <- coop/chickens <- feed sack <- white truck!
        [132.2, [2.8, 5.2, 4.4], [2.4, 1.15, -4.5], 62, 0.0],
        [137.0, [2.4, 5.1, 4.2], [2.2, 1.15, -4.5], 62, 0.0],
        [141.7, [1.6, 2.15, -1.8], [0.0, 1.65, -5.4], 48, 0.0],
        [143.5, [2.8, 2.2, -1.5], actor('lead', [0, 1.25, 0]), 48, 0.0],
        [149.8, [1.8, 1.65, -2.1], actor('lead', [0, 1.2, 0]), 44, 0.0],
        [152.0, [2.1, 1.65, 2.0], actor('tatay', [0, 1.2, 0]), 46, 0.0],
        [162.4, [1.7, 1.9, 1.8], actor('tatay', [0, 1.65, 0.2]), 48, 0.0],
        [165.4, [1.5, 1.45, 2.1], actor('tatay', [0, 0.85, 0]), 44, 0.0],
        [167.0, [3.2, 1.95, -2.2], actor('lead', [0, 1.15, 0.8]), 50, 0.02],
        [169.3, [2.6, 1.65, 2.2], actor('tatay', [0, 1.0, 0]), 48, 0.0],
        [173.8, [2.2, 1.8, 1.9], actor('tatay', [-0.3, 1.35, 0]), 48, 0.0],
        [175.6, [3.6, 2.4, 1.2], [0, 1.35, 5.2], 50, 0.0],
        [179.0, [0.4, 1.5, 1.6], [0.0, 1.0, 5.2], 46, 0.0],
        [185.0, [0.9, 1.4, 2.0], actor('tatay', [-0.15, 1.02, 0]), 46, 0.0],
        [194.2, [-1.2, 1.38, 1.9], actor('lead', [0.08, 1.02, 0]), 46, 0.0],
        [201.0, [-1.0, 1.38, 1.9], actor('lead', [0.18, 1.0, 0]), 46, 0.0],
        [207.2, [0.0, 1.52, 1.25], [0.0, 1.02, 5.18], 52, 0.0],
        [213.5, [0.18, 1.52, 1.15], [0.0, 1.04, 5.18], 52, 0.0],
        [218.5, [4.6, 3.0, 0.2], [0, 1.6, 2.0], 54, 0.0],
        [222.0, [-0.6, 1.85, 1.2], [-0.4, 1.25, 4.6], 52, 0.0],
        // Grand golden-hour finale smoothly tracking BOTH smiling arm-in-arm silhouettes right in center frame!
        [tEnd, [-4.1, 2.25, -0.4], [-4.1, 1.38, 4.6], 56, 0.0],
      ],
    ],
  });

  function showSet(mode) {
    const isHome = mode === 'home';
    const isMem = mode === 'memory';
    highway.group.visible = !isHome && !isMem;
    home.group.visible = isHome;
    memory.group.visible = isMem;

    hHemi.visible = !isHome && !isMem;
    hSun.visible = !isHome && !isMem;
    hRim.visible = !isHome && !isMem;

    kHemi.visible = isHome;
    kLight.visible = isHome;

    mHemi.visible = isMem;
    mGlow.visible = isMem;

    scene.fog = isHome ? kFog : isMem ? mFog : hFog;
    scene.background = isHome
      ? new THREE.Color(0xd8ccb8)
      : isMem
        ? new THREE.Color(0x9a6b3e)
        : hFog.color;
  }

  function place(rig, ao, pos, ry = 0, visible = true) {
    rig.root.visible = visible;
    ao.visible = visible;
    if (visible) {
      rig.root.position.set(pos[0], pos[1], pos[2]);
      rig.root.rotation.y = ry;
      ao.position.set(pos[0], 0.016, pos[2]);
    }
  }

  function draw(tRaw) {
    const t = Math.max(0, Math.min(tEnd, tRaw));
    const inHome1 = t >= tHome1In && t < tHome1Out;
    const inHome2 = t >= tHome2In && t < tHome2Out;
    const inMemory = t >= tMemoryIn && t < tMemoryOut;
    const inHome = inHome1 || inHome2;

    if (inHome) showSet('home');
    else if (inMemory) showSet('memory');
    else showSet('highway');

    home.winMat.color.setHex(inHome2 ? 0xffcb8a : 0xbde0ff);
    home.sauceLid.visible = inHome2;

    const sunsetBlend = smoothstep(tGoldenStart - 1.8, tGoldenStart + 4.5, t);
    const smokeDriftNorth = t >= tAct2 && t < tHome2In;
    const ubosVisible = t >= tUbosStart && t < tAct4;
    const truckVisible = t >= tTruckIn && t < tAct4;
    const truckArriveX = lerp(13.5, 2.0, smoothstep(tTruckIn - 0.2, tTruckIn + 1.85, t));
    const truckX =
      t < tVerticalOn - 0.4
        ? truckArriveX
        : lerp(2.0, 6.2, smoothstep(tVerticalOn - 0.4, tVerticalOn + 1.0, t));
    const heavyVisible = t >= tHeavyCarry && t < tSitShade;
    const heavyLiftY =
      t >= tHeavyCarry && t < tToldaPull
        ? 0.42 + Math.sin((t - tHeavyCarry) * 4.5) * 0.1
        : 0;

    // 1. 20-year Andok's history timelapse (12.92-15.76s): smooth 0.25s scale bounce + warm flash puff on each era swap!
    let andoksEra = 3;
    let sepiaBlend = 0;
    let eraBounce = 1.0;
    let eraFlashAlpha = 0.0;
    if (t >= 12.92 && t < 13.95) {
      andoksEra = 1;
      sepiaBlend = smoothstep(12.92, 13.15, t);
      const u = clamp01((t - 12.92) / 0.28);
      eraBounce = 0.85 + 0.15 * u + Math.sin(u * Math.PI) * 0.08;
      eraFlashAlpha = (1 - u) * 0.85;
    } else if (t >= 13.95 && t < 14.95) {
      andoksEra = 2;
      sepiaBlend = 0.45 * (1 - smoothstep(13.95, 14.95, t));
      const u = clamp01((t - 13.95) / 0.28);
      eraBounce = 0.85 + 0.15 * u + Math.sin(u * Math.PI) * 0.08;
      eraFlashAlpha = (1 - u) * 0.85;
    } else if (t >= 14.95 && t < 15.8) {
      andoksEra = 3;
      sepiaBlend = 0;
      const u = clamp01((t - 14.95) / 0.28);
      eraBounce = 0.88 + 0.12 * u + Math.sin(u * Math.PI) * 0.06;
      eraFlashAlpha = (1 - u) * 0.75;
    }
    const toldaJamBurst =
      t >= tTatayFall - 0.15 && t < tTatayFall + 0.65
        ? clamp01(1 - (t - (tTatayFall - 0.15)) / 0.8)
        : 0;

    // 2. Wrapping roasted chicken into box/wrapper (20.06-22.84s)
    const wrapProgress =
      t >= tAvertWrap && t < tColdHurt ? clamp01((t - tAvertWrap) / 2.65) : -1;

    let toldaTilt = 0;
    let toldaPitch = 0.35;
    if (t >= tToldaPull && t < tToldaDown) {
      const tug = smoothstep(tToldaPull, tTatayFall, t);
      toldaTilt = -0.22 * tug + Math.sin(t * 9.0) * 0.025 * (1 - tug);
      toldaPitch = 0.25 + 0.28 * tug;
    } else if (t >= tToldaDown) {
      const fix = smoothstep(tToldaDown, tToldaDown + 1.6, t);
      toldaTilt = lerp(-0.22, 0.0, fix);
      toldaPitch = lerp(0.53, 0.38, fix);
    }

    highway.update(t, {
      sunsetBlend,
      smokeDriftNorth,
      carsActive:
        !(t >= tSprintStart - 0.5 && t < tToldaDown + 0.8) &&
        !(t >= tTruckIn && t < tVerticalOff + 0.3),
      toldaTilt,
      toldaPitch,
      ubosVisible,
      truckVisible,
      truckX,
      heavyVisible,
      heavyLiftY,
      ovenOn: t < tHoldBag,
      andoksDim: t >= tUbosStart && t < tAct4 ? 0.82 : 1.0,
      chooksDim: 1.0,
      showSauceCompare: t >= tFlavorOn && t < 95.0,
      showMarinadeGlow: t >= 94.8 && t < tFlavorOff,
      showCratePipeline: t >= tVerticalOn && t < tVerticalOff,
      showDelayClock: t >= tMemoryOut && t < tBannerRecall,
      wrapProgress,
      andoksEra,
      eraBounce,
      eraFlashAlpha,
      toldaJamBurst,
      sepiaBlend,
      showEmptyApron: t >= tAct4 && t < tSitShade,
      showMenuSpread: t >= tHeavyCarry && t < tSitShade,
      showShareTray: t >= tShareChicken && t < tWalkHome,
    });

    [cast.lead, cast.tatay, cast.nanay, cast.customer, cast.crew, cast.childLead, cast.sibling].forEach((r) =>
      resetPose(r),
    );
    cast.extras.forEach((e) => {
      resetPose(e.rig);
      e.rig.root.visible = false;
      e.ao.visible = false;
    });
    cast.umbrella.visible = false;
    cast.chickenBag.visible = false;
    cast.receipt.visible = false;
    cast.sauceCup.visible = false;
    cast.brownBag.visible = false;
    cast.leadTears.forEach((tr) => { tr.visible = false; });
    cast.tataySweat.visible = false;
    cast.carriedTray.visible = false;
    cast.leadShareDrum.visible = false;
    cast.tatayShareDrum.visible = false;
    cast.childDrum.visible = false;
    cast.sibDrum.visible = false;

    if (inHome1) {
      const lp = leadPosAt(t);
      const tp = tatayPosAt(t);
      place(cast.lead, cast.leadAO, lp, 0.92, true);
      place(cast.tatay, cast.tatayAO, tp, -0.92, true);
      place(cast.nanay, cast.nanayAO, [Math.sin(t * 0.6) * 0.35, 0, -1.35], Math.sin(t * 0.6) * 0.2, true);
      place(cast.customer, cast.customerAO, [99, 0, 99], 0, false);
      place(cast.crew, cast.crewAO, [99, 0, 99], 0, false);
      place(cast.childLead, cast.childLeadAO, [99, 0, 99], 0, false);
      place(cast.sibling, cast.siblingAO, [99, 0, 99], 0, false);
      poseSit(cast.lead, 0.44);
      poseSit(cast.tatay, 0.44);
      if (t >= 35.9 && t < 43.25) {
        // Subtle emotional hesitation: Lead pulls contract hand back gently while Tatay lowers head gripping coffee mug
        const hes = smoothstep(35.9, 38.5, t);
        cast.lead.joints.rightArm.shoulder.rotation.set(-0.92 + hes * 0.42, 0, 0.16);
        cast.tatay.joints.spine.rotation.x = 0.14 * hes;
        cast.tatay.joints.headGroup.rotation.x = 0.22 * hes;
        cast.tatay.joints.leftArm.shoulder.rotation.set(-0.78, 0.18, -0.22);
      } else {
        poseOffer(cast.lead, 'right'); // sliding promotion contract / coffee moment
        poseBreathing(cast.tatay, t, 1.4);
      }
      // Nanay drifts slightly toward Tatay's chair in silent comfort
      place(cast.nanay, cast.nanayAO, [0.45 * smoothstep(36.0, 41.0, t), 0, -1.25], -0.2 * smoothstep(36.0, 41.0, t), true);
      poseBreathing(cast.nanay, t, 0.8);
      cast.lead.applyExpression('neutral', t, { lookX: 0.25, lookY: t >= 39.8 ? -0.2 : 0 });
      cast.tatay.applyExpression(t >= 39.8 ? 'talk' : 'neutral', t, { lookX: -0.2, lookY: t >= 35.9 ? -0.25 : 0 });
      cast.nanay.applyExpression('neutral', t);
    } else if (inHome2) {
      const walking = t < tHome2In + 3.2;
      place(cast.lead, cast.leadAO, leadPosAt(t), walking ? 1.15 : 0.35, true);
      place(cast.tatay, cast.tatayAO, [99, 0, 99], 0, false);
      place(cast.nanay, cast.nanayAO, [99, 0, 99], 0, false);
      place(cast.customer, cast.customerAO, [99, 0, 99], 0, false);
      place(cast.crew, cast.crewAO, [99, 0, 99], 0, false);
      place(cast.childLead, cast.childLeadAO, [99, 0, 99], 0, false);
      place(cast.sibling, cast.siblingAO, [99, 0, 99], 0, false);
      if (walking) poseWalk(cast.lead, t, 6.2, 0.45);
      else poseOffer(cast.lead, 'right');
      cast.lead.applyExpression('skeptical', t, { lookY: -0.35 });
    } else if (inMemory) {
      // Childhood sauce memory: kids holding golden drumsticks dipping into steaming bowl + smiling Tatay behind!
      place(cast.lead, cast.leadAO, [99, 0, 99], 0, false);
      place(cast.tatay, cast.tatayAO, [0.0, 0, -1.65], 0, true);
      place(cast.nanay, cast.nanayAO, [99, 0, 99], 0, false);
      place(cast.customer, cast.customerAO, [99, 0, 99], 0, false);
      place(cast.crew, cast.crewAO, [99, 0, 99], 0, false);
      place(cast.childLead, cast.childLeadAO, [-0.36, 0, -0.35], 0.32, true);
      place(cast.sibling, cast.siblingAO, [0.38, 0, -0.35], -0.32, true);
      cast.childDrum.visible = true;
      cast.sibDrum.visible = true;
      poseDipAndLaugh(cast.childLead, t);
      poseDipAndLaugh(cast.sibling, t + 1.0);
      poseOffer(cast.tatay, 'right');
      cast.brownBag.visible = true;
      cast.tatay.applyExpression('happy', t);
      cast.childLead.applyExpression('joyClosed', t);
      cast.sibling.applyExpression('happy', t);
      memory.memSteam.forEach((sp, i) => {
        const life = (t * 0.72 + i / memory.memSteam.length) % 1;
        sp.position.set(Math.sin(t * 2.0 + i) * 0.04, 0.2 + life * 0.34, -0.2);
        sp.material.opacity = (1 - life) * 0.44;
      });
    } else {
      place(cast.nanay, cast.nanayAO, [99, 0, 99], 0, false);
      place(cast.childLead, cast.childLeadAO, [99, 0, 99], 0, false);
      place(cast.sibling, cast.siblingAO, [99, 0, 99], 0, false);

      const lp = leadPosAt(t);
      const tp = tatayPosAt(t);
      let leadRot = 0;
      let tatayRot = Math.PI;

      if (t >= tWalkHome) {
        leadRot = -Math.PI / 2;
        tatayRot = -Math.PI / 2;
      } else if (t >= tHeavyCarry && t < tToldaPull) {
        // Face actual sidewalk walking direction instead of crab-walking sideways!
        const vx = tatayPosAt(t + 0.04)[0] - tp[0];
        tatayRot = vx >= 0 ? Math.PI / 2 : -Math.PI / 2;
      } else if (t >= tSitShade - 0.6) {
        leadRot = Math.PI;
        tatayRot = Math.PI;
      } else if (t >= tSprintEnd && t < tSitShade - 0.6) {
        leadRot = Math.PI * 0.85;
      }

      place(cast.lead, cast.leadAO, lp, leadRot, true);
      place(cast.tatay, cast.tatayAO, tp, tatayRot, true);

      // Lead continuous physical choreography
      if (t >= tOpen && t < 8.5) {
        poseWipeCounter(cast.lead, t);
        cast.lead.applyExpression('happy', t);
      } else if (t >= tWaveStart && t < tColdHurt) {
        if (t < tWaveStart + 0.85) poseWalk(cast.lead, t, 9.5, 0.52);
        else if (t < tAvertWrap) poseWave(cast.lead, t, 'right');
        else poseBreathing(cast.lead, t, 0);
        cast.lead.applyExpression(t >= tEyesMeet && t < tAvertWrap ? 'happy' : 'neutral', t);
      } else if (t >= tColdHurt && t < tHome1In) {
        poseWalk(cast.lead, t, 3.2, 0.25);
        cast.lead.applyExpression('surprised', t, { lookY: -0.25 });
      } else if (t >= tBannerSnap && t < tBannerHoldEnd) {
        // Physically hanging/securing the full "MASARAP KAHIT / WALANG SAUCE!" banner
        poseHangBanner(cast.lead, t);
        cast.lead.applyExpression('determined', t);
      } else if (t >= tMemoryOut && t < tBowReceipt) {
        // Scurrying back and forth juggling rushed orders
        poseWalk(cast.lead, t, 9.2, 0.48);
        cast.lead.applyExpression('surprised', t);
      } else if (t >= tBowReceipt && t < tBannerRecall) {
        poseBow(cast.lead, 0.42);
        cast.receipt.visible = true;
        cast.lead.applyExpression('neutral', t, { lookY: -0.35 });
      } else if (t >= tHoldBag && t < tSprintStart) {
        poseWalk(cast.lead, t, 5.2, 0.36);
        cast.chickenBag.visible = true;
        cast.lead.applyExpression('neutral', t, { lookX: 0.15 });
      } else if (t >= tSprintStart && t < tSprintEnd) {
        poseWalk(cast.lead, t, 14.5, 0.78);
        cast.umbrella.visible = true;
        poseHoldUmbrella(cast.lead, t);
        cast.lead.applyExpression('determined', t);
      } else if (t >= tSprintEnd && t < tSitShade - 0.6) {
        cast.umbrella.visible = true;
        poseHoldUmbrella(cast.lead, t);
        if (t >= tToldaDown) poseOffer(cast.lead, 'left');
        cast.lead.applyExpression(t >= tShoutTay && t < tShoutTay + 1.2 ? 'determined' : 'surprised', t);
      } else if (t >= tSitShade - 0.6 && t < tWalkHome) {
        poseSit(cast.lead, 0.44);
        if (t >= tShareChicken && t < tDipLaugh) {
          cast.chickenBag.visible = true;
          poseOffer(cast.lead, 'right');
          cast.lead.applyExpression('happy', t);
        } else if (t >= tDipLaugh) {
          cast.leadShareDrum.visible = true;
          poseDipAndLaugh(cast.lead, t);
          cast.lead.applyExpression('joyClosed', t);
        } else if (t >= tTears && t < tShareChicken) {
          poseWipeTears(cast.lead, t);
          // Visible sliding tear drops on cheeks during "Tumulo ang luha mo"
          const tp = ((t - tTears) * 0.65) % 1;
          cast.leadTears.forEach((tr) => {
            tr.visible = true;
            tr.position.y = -0.02 - tp * 0.14;
            tr.material.opacity = (1 - tp * 0.5) * 0.9;
          });
          cast.lead.applyExpression(t >= tApology ? 'talk' : 'neutral', t, { lookY: -0.25 });
        } else {
          poseBreathing(cast.lead, t, 0);
          cast.lead.applyExpression('neutral', t);
        }
      } else if (t >= tWalkHome) {
        poseWalk(cast.lead, t, 5.2, 0.44);
        cast.lead.applyExpression('happy', t);
      } else {
        poseWipeCounter(cast.lead, t * 0.7);
        cast.lead.applyExpression('happy', t);
      }

      // Tatay continuous physical choreography
      if (t >= tOpen && t < tAvertWrap) {
        poseFanCoals(cast.tatay, t);
        cast.tatay.applyExpression(t >= tEyesMeet && t < tAvertWrap ? 'neutral' : 'happy', t);
      } else if (t >= tAvertWrap && t < tColdHurt) {
        // Turn 3/4 toward counter box (hurt averted away from crosswalk!) & track hands smoothly down as chicken lowers + sigh slump on seal
        const wp = clamp01((t - tAvertWrap) / 2.65);
        cast.tatay.root.rotation.y = 0.88;
        poseAvertWrap(cast.tatay, t);
        const dropTrack = smoothstep(0.15, 0.65, wp);
        const sealSlump = smoothstep(0.82, 1.0, wp);
        const armX = -0.82 - dropTrack * 0.28 + sealSlump * 0.22;
        cast.tatay.joints.leftArm.shoulder.rotation.set(armX, 0.16, -0.18);
        cast.tatay.joints.rightArm.shoulder.rotation.set(armX, -0.16, 0.18);
        cast.tatay.joints.spine.rotation.x = 0.12 + sealSlump * 0.14;
        cast.tatay.joints.headGroup.rotation.set(0.28 + sealSlump * 0.12, 0.18, 0.04);
        cast.tatay.applyExpression('neutral', t, { lookX: 0.45, lookY: -0.35 });
      } else if (t >= tUbosStart && t < tTatayStool) {
        poseHangBanner(cast.tatay, t);
        cast.tatay.applyExpression('neutral', t);
      } else if (t >= tTatayStool && t < tAct4) {
        poseSlump(cast.tatay, t);
        poseWipeSweat(cast.tatay, t);
        // Animated sweat drop flicking off forehead during scorching Act 3!
        const sw = (t * 0.85) % 1;
        cast.tataySweat.visible = true;
        cast.tataySweat.position.set(0.16 + sw * 0.08, 0.14 - sw * 0.22, 0.21);
        cast.tataySweat.material.opacity = (1 - sw) * 0.9;
        cast.tatay.applyExpression('neutral', t, { lookY: -0.3 });
      } else if (t >= tHeavyCarry && t < tToldaPull) {
        poseCarryCrate(cast.tatay, t);
        cast.carriedTray.visible = true;
        cast.carriedTray.position.y = 0.94 + Math.abs(Math.sin(t * 8.8)) * 0.04;
        const sw = (t * 1.1) % 1;
        cast.tataySweat.visible = true;
        cast.tataySweat.position.set(0.16 + sw * 0.08, 0.14 - sw * 0.22, 0.21);
        cast.tataySweat.material.opacity = (1 - sw) * 0.9;
        cast.tatay.applyExpression('determined', t);
      } else if (t >= tToldaPull && t < tTatayFall) {
        posePullShutter(cast.tatay, t);
        cast.tatay.applyExpression('determined', t);
      } else if (t >= tTatayFall && t < tSitShade - 0.6) {
        // Smooth knee buckle transition instead of instant snap!
        const ku = smoothstep(tTatayFall, tTatayFall + 0.55, t);
        poseKneel(cast.tatay);
        cast.tatay.joints.hips.position.y = lerp(cast.tatay.hipHeight, 0.38, ku);
        cast.tatay.joints.spine.rotation.x = lerp(0.08, 0.38, ku);
        cast.tatay.applyExpression('surprised', t);
      } else if (t >= tSitShade - 0.6 && t < tWalkHome) {
        poseSit(cast.tatay, 0.44);
        if (t >= tSauceOut && t < tShareChicken) {
          cast.sauceCup.visible = true;
          cast.sauceSteam.forEach((sp, i) => {
            const life = (t * 0.7 + i / cast.sauceSteam.length) % 1;
            sp.position.set(Math.sin(t * 2.2 + i) * 0.03, 0.09 + life * 0.22, 0);
            sp.material.opacity = (1 - life) * 0.42;
          });
        }
        if (t >= tDipLaugh) {
          cast.tatayShareDrum.visible = true;
          poseDipAndLaugh(cast.tatay, t + 0.6);
          cast.tatay.applyExpression('joyClosed', t);
        } else if (t >= tApology && t < tShareChicken) {
          // Comforting hand resting toward Lead's shoulder during apology!
          poseOffer(cast.tatay, 'left');
          cast.tatay.applyExpression('happy', t, { lookX: -0.35 });
        } else if (t >= tSauceOut && t < tTears) {
          poseOffer(cast.tatay, 'right');
          cast.tatay.applyExpression('talk', t);
        } else {
          poseBreathing(cast.tatay, t, 1.2);
          cast.tatay.applyExpression('happy', t);
        }
      } else if (t >= tWalkHome) {
        // Warm arm-around-shoulder buddy lean as they walk home together!
        poseWalk(cast.lead, t, 5.2, 0.42);
        poseWalk(cast.tatay, t + 0.4, 5.2, 0.40);
        cast.tatay.joints.leftArm.shoulder.rotation.set(-0.35, 0, -0.82);
        cast.lead.joints.rightArm.shoulder.rotation.set(-0.35, 0, 0.72);
        cast.tatay.applyExpression('happy', t);
      } else {
        poseGrillWork(cast.tatay, t);
        cast.tatay.applyExpression('happy', t);
      }

      // Angry customer outburst (Act 2 queue) — physically marches across crosswalk toward Andok's!
      const showCust = t >= tMemoryOut && t < tBannerRecall;
      if (showCust) {
        if (t >= 81.46 && t < tBowReceipt) {
          const walkU = smoothstep(81.46, 84.1, t);
          place(cast.customer, cast.customerAO, [0.55, 0, lerp(-4.25, 3.85, walkU)], 0.0, true);
          poseWalk(cast.customer, t, 9.0, 0.56);
          cast.customer.applyExpression('determined', t);
        } else {
          place(cast.customer, cast.customerAO, [0.55, 0, -4.25], Math.PI, true);
          if (t >= tQueueYell && t < 81.46) {
            poseYell(cast.customer, t);
            cast.customer.applyExpression('determined', t);
          } else {
            poseCheckWatch(cast.customer, t);
            cast.customer.applyExpression('skeptical', t);
          }
        }
      } else {
        place(cast.customer, cast.customerAO, [99, 0, 99], 0, false);
      }

      // Delivery crew actively running back & forth unloading crates (Act 3)
      const showCrew = t >= tTruckParked && t < tAct4;
      if (showCrew) {
        const cx = lerp(3.8, 1.5, Math.abs(Math.sin((t - tTruckParked) * 0.9)));
        place(cast.crew, cast.crewAO, [cx, 0, -4.35], cx > 2.6 ? -Math.PI * 0.5 : Math.PI * 0.5, true);
        poseCarryCrate(cast.crew, t);
        cast.crew.applyExpression('happy', t);
      } else {
        place(cast.crew, cast.crewAO, [99, 0, 99], 0, false);
      }

      // Living crowd extras: shuffling queue during lunch rush, otherwise strolling sidewalk commuters!
      if (t >= tMemoryOut && t < tBannerRecall) {
        cast.extras.forEach((e, idx) => {
          const sway = Math.sin(t * 2.2 + idx * 1.4) * 0.14;
          place(e.rig, e.ao, [-1.35 + idx * 0.72 + sway, 0, -3.75 - (idx % 2) * 0.55], Math.PI, true);
          poseCheckWatch(e.rig, t + idx * 0.8);
          e.rig.applyExpression('skeptical', t);
        });
      } else if (t >= tUbosStart && t < tUbosStart + 5.0) {
        // Shoppers peek at "UBOS NA", shrug, and cross the street toward Chooks-to-Go!
        cast.extras.slice(0, 2).forEach((e, idx) => {
          const u = smoothstep(tUbosStart + idx * 0.9, tUbosStart + 4.4 + idx * 0.5, t);
          place(e.rig, e.ao, [-0.5 + idx * 0.95, 0, lerp(4.15, -3.95, u)], Math.PI, true);
          poseWalk(e.rig, t + idx * 0.5, 6.4, 0.46);
          e.rig.applyExpression('skeptical', t);
        });
      } else if (!(t >= tSprintStart && t < tSitShade)) {
        // Continuous sidewalk pedestrians strolling past both shops so street always feels alive!
        cast.extras.forEach((e, idx) => {
          const dir = idx % 2 === 0 ? 1 : -1;
          const sideZ = idx < 2 ? -4.75 : 4.75;
          const span = 26;
          const px = (((idx * 6.8 + t * (1.3 + idx * 0.18) * dir) % span) + span) % span - span / 2;
          // Keep sidewalk pedestrians clear of hero positions
          if (Math.abs(px) < 2.2 && (sideZ < 0 ? t < tAct4 : t >= tAct3)) {
            place(e.rig, e.ao, [99, 0, 99], 0, false);
          } else {
            place(e.rig, e.ao, [px, 0, sideZ], dir > 0 ? Math.PI / 2 : -Math.PI / 2, true);
            poseWalk(e.rig, t + idx * 0.9, 5.8, 0.44);
            e.rig.applyExpression('happy', t);
          }
        });
      }

      // (No floating text explainer boards — explanations are told visually inside the 3D scene!)
    }

    applyCamera(camera, track.camAt(t));
  }

  return { scene, camera, renderAt: draw };
}

export function createFilm(canvas, starts, logos) {
  return mountStorybookScene(canvas, createEpisodeScene, { starts, logos, exposure: 1.05 });
}
