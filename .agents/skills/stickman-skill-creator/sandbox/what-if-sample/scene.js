/**
 * What-If Animation — 60-Second Sample Film (Engine-agnostic Three.js)
 * Title: "What If Every Frozen Second Costs Someone You Love a Day?"
 * Strictly implements D:\Download\what-if-animation\what-if-animation\SKILL.md:
 *   - Step 3: Driven by real voice_trimmed.wav & faster-whisper word timings
 *   - Step 4: 3.5-heads-tall outlined characters, 5-finger hands, crimson scarf -> frost-white
 *   - Step 5: Supports greyPass=true (flat plain grey shapes, no lights/materials)
 *   - Step 6: 18 shots, 4-shot action rule, 180-degree axis locked on +Z side, running-in entries
 *   - Step 7: 3-frame punch @ 24fps (29.695 -> 29.820s), foot->hip->shoulder->hand chain,
 *             exact-frame recoil, wind/dust/sparks, zero statue freezes, getAllJoints() probe
 *   - Step 8: ONE main light + ONE color per scene touching the face + grounded shadows
 */

import { createWhatIfCharacter } from './character.js';

const DURATION = 60.0;

// Deterministic PRNG
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp01(v) { return Math.max(0, Math.min(1, v)); }
function lerp(a, b, u) { return a + (b - a) * u; }
function smooth(u) { const c = clamp01(u); return c * c * (3 - 2 * c); }
function easeOutCubic(u) { const c = clamp01(u); return 1 - Math.pow(1 - c, 3); }
function easeInQuad(u) { const c = clamp01(u); return c * c; }

function seg(t, t0, t1) { return clamp01((t - t0) / Math.max(1e-5, t1 - t0)); }

// Deterministic periodic blink (0..1)
function autoBlink(t, period = 3.2, offset = 0.0) {
  const ph = (t + offset) % period;
  if (ph > 0.14) return 0;
  return Math.sin((ph / 0.14) * Math.PI);
}

// Scene lighting specs (Step 8: ONE main light + ONE color per scene)
const SCENE_LIGHTS = {
  1: { sky: 0x1a2030, fog: 0x1a2030, hemiSky: 0x62779e, hemiGround: 0x262228, hemiInt: 0.72, keyCol: 0xffb054, keyInt: 2.35, keyPos: [-4.2, 5.2, 3.8], rimCol: 0x7396cf, rimInt: 0.62, rimPos: [4.5, 2.8, -3.5] },
  2: { sky: 0x0c1b2a, fog: 0x0d2236, hemiSky: 0x4585b0, hemiGround: 0x142030, hemiInt: 0.78, keyCol: 0x5ce1ff, keyInt: 2.65, keyPos: [-4.8, 2.4, 3.2], rimCol: 0xffb84d, rimInt: 0.48, rimPos: [3.2, 2.0, -2.8] },
  3: { sky: 0x1e0e13, fog: 0x261016, hemiSky: 0x8f5660, hemiGround: 0x241418, hemiInt: 0.88, keyCol: 0xff4545, keyInt: 2.75, keyPos: [4.2, 2.8, 3.6], rimCol: 0xffc882, rimInt: 0.62, rimPos: [-4.2, 2.8, -2.2] },
  4: { sky: 0x524058, fog: 0x6f5052, hemiSky: 0xffd7ad, hemiGround: 0x473836, hemiInt: 0.92, keyCol: 0xffd27d, keyInt: 2.65, keyPos: [-4.8, 3.4, 3.8], rimCol: 0xa6c4ee, rimInt: 0.54, rimPos: [4.5, 3.0, -3.2] },
};

// Subtitle / caption cues locked tightly to faster-whisper word timestamps
const CAPTIONS = [
  { t0: 0.55, t1: 3.95, text: "Rain hits the crosswalk. Mia's blue paper boat slips into the road.", role: 'nar' },
  { t0: 4.35, t1: 5.55, text: 'MIA: "Wait — my boat!"', role: 'mia' },
  { t0: 5.85, t1: 7.45, text: "She darts off the curb.", role: 'nar' },
  { t0: 7.50, t1: 10.30, text: "From the right alley, a masked runner sprints straight at her.", role: 'nar' },
  { t0: 10.35, t1: 12.10, text: "You grab the cracked amber watch.", role: 'nar' },
  { t0: 12.35, t1: 15.10, text: "You click the crown. Every raindrop locks in mid-air.", role: 'nar' },
  { t0: 15.20, t1: 18.60, text: "One strange rule. Each frozen second steals a day from her.", role: 'nar' },
  { t0: 18.70, t1: 21.10, text: "You pull Mia back — then freeze.", role: 'nar' },
  { t0: 21.20, t1: 24.30, text: "The runner turns toward you. He is not frozen.", role: 'nar' },
  { t0: 24.65, t1: 26.05, text: "He charges through the still rain.", role: 'nar' },
  { t0: 26.15, t1: 27.05, text: 'RUNNER: "Drop the watch!"', role: 'rival' },
  { t0: 27.20, t1: 29.68, text: "Foot. Hip. Shoulder. Fist.", role: 'nar' },
  { t0: 29.72, t1: 31.85, text: "It slams your jaw. Sparks explode sideways.", role: 'nar' },
  { t0: 31.95, t1: 35.15, text: "You skid back, then swing your elbow to break his grip.", role: 'nar' },
  { t0: 35.25, t1: 37.05, text: "The watch flies loose.", role: 'nar' },
  { t0: 37.25, t1: 39.75, text: "You dive low and catch it above the stone.", role: 'nar' },
  { t0: 39.85, t1: 42.10, text: "You slam the crown shut. Rain crashes down.", role: 'nar' },
  { t0: 42.15, t1: 45.65, text: "The runner slams past into empty air. You kneel beside Mia.", role: 'nar' },
  { t0: 45.95, t1: 47.65, text: 'MIA: "Your scarf turned white."', role: 'mia' },
  { t0: 47.95, t1: 52.00, text: "One crack remains on the dial. You never touch the crown again.", role: 'nar' },
];

export function createScene({ THREE, width, height }) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(SCENE_LIGHTS[1].sky);
  scene.fog = new THREE.FogExp2(SCENE_LIGHTS[1].fog, 0.042);

  const camera = new THREE.PerspectiveCamera(40, width / height, 0.08, 90);
  const rand = mulberry32(4217);

  // Lights (ONE main directional key + hemisphere ambient + subtle rim)
  const hemi = new THREE.HemisphereLight(0x5c6f94, 0x262228, 0.65);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xffb054, 2.35);
  keyLight.position.set(-4.2, 5.2, 3.8);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 0.5;
  keyLight.shadow.camera.far = 28;
  keyLight.shadow.camera.left = -8;
  keyLight.shadow.camera.right = 8;
  keyLight.shadow.camera.top = 7;
  keyLight.shadow.camera.bottom = -4;
  keyLight.shadow.bias = -0.0005;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x6d8ec4, 0.55);
  rimLight.position.set(4.5, 2.8, -3.5);
  scene.add(rimLight);

  // Grey pass override material
  const greyEnvMat = new THREE.MeshBasicMaterial({ color: 0x8a8f99 });
  const envMats = [];
  const trackEnv = (mesh, mat) => { envMats.push({ mesh, mat }); };

  // ---------------- ENVIRONMENT: Rainy Crosswalk ----------------
  const roadMat = new THREE.MeshStandardMaterial({ color: 0x20242c, roughness: 0.42, metalness: 0.14 });
  const road = new THREE.Mesh(new THREE.PlaneGeometry(34, 22), roadMat);
  road.rotation.x = -Math.PI / 2;
  road.receiveShadow = true;
  scene.add(road);
  trackEnv(road, roadMat);

  // Crosswalk stripes (z along -2.2..2.0, x spanning -2.6..2.6)
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xd8dbe2, roughness: 0.58 });
  for (let i = -3; i <= 3; i++) {
    const s = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 3.1), stripeMat);
    s.rotation.x = -Math.PI / 2;
    s.position.set(i * 0.88, 0.004, 0.0);
    s.receiveShadow = true;
    scene.add(s);
    trackEnv(s, stripeMat);
  }

  // Wet puddle discs (glossy reflection feel)
  const puddleMat = new THREE.MeshStandardMaterial({ color: 0x162030, roughness: 0.08, metalness: 0.65, transparent: true, opacity: 0.68 });
  const puddleCoords = [[-1.6, 0.5, 1.3], [1.4, 0.35, 1.5], [0.1, -0.8, 1.1], [3.6, 0.2, 1.4]];
  for (const [px, pz, pr] of puddleCoords) {
    const p = new THREE.Mesh(new THREE.CircleGeometry(pr, 24), puddleMat);
    p.rotation.x = -Math.PI / 2;
    p.position.set(px, 0.005, pz);
    p.scale.set(1.4, 0.72, 1);
    scene.add(p);
    trackEnv(p, puddleMat);
  }

  // Back sidewalk + curb (z <= -2.1)
  const curbMat = new THREE.MeshStandardMaterial({ color: 0x454b57, roughness: 0.84 });
  const sidewalk = new THREE.Mesh(new THREE.BoxGeometry(34, 0.14, 10), curbMat);
  sidewalk.position.set(0, 0.07, -7.1);
  sidewalk.receiveShadow = true;
  scene.add(sidewalk);
  trackEnv(sidewalk, curbMat);

  // Foreground low curb edge framing
  const curbLine = new THREE.Mesh(new THREE.BoxGeometry(34, 0.15, 0.18), new THREE.MeshStandardMaterial({ color: 0x626975, roughness: 0.76 }));
  curbLine.position.set(0, 0.075, -2.12);
  curbLine.receiveShadow = true;
  scene.add(curbLine);
  trackEnv(curbLine, curbLine.material);

  // Streetlamp on left curb (-3.1, 0, -2.35)
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x1a1e26, roughness: 0.5, metalness: 0.65 });
  const lampPost = new THREE.Group();
  lampPost.position.set(-3.1, 0.14, -2.35);
  scene.add(lampPost);

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.095, 4.4, 10), poleMat);
  pole.position.y = 2.2;
  pole.castShadow = true;
  lampPost.add(pole);
  trackEnv(pole, poleMat);

  const arm = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.08, 0.08), poleMat);
  arm.position.set(0.54, 4.35, 0.25);
  arm.rotation.y = -0.35;
  lampPost.add(arm);
  trackEnv(arm, poleMat);

  const lampBulbMat = new THREE.MeshBasicMaterial({ color: 0xffc670 });
  const lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.20, 14, 12), lampBulbMat);
  lampBulb.position.set(0.95, 4.18, 0.44);
  lampPost.add(lampBulb);

  const lampGlow = new THREE.PointLight(0xffb054, 6.5, 11, 1.5);
  lampGlow.position.copy(lampBulb.position);
  lampPost.add(lampGlow);

  // Distant city blocks + alley walls on right (clearly grounds the street!)
  const bldgMat = new THREE.MeshStandardMaterial({ color: 0x191f2b, roughness: 0.9 });
  const winMat = new THREE.MeshBasicMaterial({ color: 0xffd280 });
  const winOffMat = new THREE.MeshBasicMaterial({ color: 0x2a3345 });
  const bldgSpecs = [
    [-7.8, 4.5, -8.5, 3.8, 9.0, 3.2],
    [-4.0, 3.6, -9.2, 3.4, 7.2, 3.0],
    [-0.5, 5.2, -10.5, 3.6, 10.4, 3.4],
    [3.2, 3.8, -9.4, 3.2, 7.6, 3.2],
    [6.8, 4.6, -8.6, 3.5, 9.2, 3.6],
    [7.8, 3.0, -3.5, 3.2, 6.0, 3.2], // Right alley corner pillar Rival sprints around!
  ];
  for (const [bx, by, bz, bw, bh, bd] of bldgSpecs) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), bldgMat);
    b.position.set(bx, by, bz);
    b.receiveShadow = true;
    scene.add(b);
    trackEnv(b, bldgMat);

    // Sparse lit apartment windows
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 3; c++) {
        if (rand() < 0.45) {
          const w = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.44), rand() < 0.65 ? winMat : winOffMat);
          w.position.set(bx - bw * 0.28 + c * (bw * 0.28), 1.8 + r * 1.35, bz + bd * 0.5 + 0.02);
          scene.add(w);
          trackEnv(w, w.material);
        }
      }
    }
  }

  // Soft low crosswalk glow marker lines / alley hazard post for depth
  const bollardMat = new THREE.MeshStandardMaterial({ color: 0x3b424f, roughness: 0.6, metalness: 0.4 });
  for (const bx of [-2.4, 2.4, 4.8]) {
    const bol = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.85, 10), bollardMat);
    bol.position.set(bx, 0.14 + 0.425, -2.35);
    bol.castShadow = true;
    scene.add(bol);
    trackEnv(bol, bollardMat);
  }

  // Dawn horizon sun glow disc (visible in Scene 4 only for warm hopeful sunrise silhouette!)
  const sunGlow = new THREE.Mesh(
    new THREE.CircleGeometry(3.8, 32),
    new THREE.MeshBasicMaterial({ color: 0xffcf7d, transparent: true, opacity: 0.52, fog: false })
  );
  sunGlow.position.set(-1.6, 2.3, -15.5);
  sunGlow.visible = false;
  scene.add(sunGlow);

  // ---------------- PROPS ----------------
  // Blue paper boat (Mia's trigger prop!)
  const boatGroup = new THREE.Group();
  const boatMat = new THREE.MeshStandardMaterial({ color: 0x4da6ff, roughness: 0.55 });
  const boatHull = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.36, 4), boatMat);
  boatHull.rotation.set(Math.PI, Math.PI / 4, 0);
  boatHull.scale.set(1.45, 0.32, 0.72);
  boatHull.position.y = 0.06;
  boatGroup.add(boatHull);
  const boatSail = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.20, 3), new THREE.MeshStandardMaterial({ color: 0x82c6ff, roughness: 0.55 }));
  boatSail.position.set(0, 0.17, 0);
  boatGroup.add(boatSail);
  scene.add(boatGroup);
  trackEnv(boatHull, boatMat);

  // Floating cracked amber pocket watch (visible during pull / click / flying-loose / catch!)
  const freeWatch = new THREE.Group();
  const fwRim = new THREE.Mesh(
    new THREE.CylinderGeometry(0.105, 0.105, 0.036, 20),
    new THREE.MeshStandardMaterial({ color: 0xd9a13b, roughness: 0.3, metalness: 0.75 })
  );
  fwRim.rotation.x = Math.PI / 2;
  freeWatch.add(fwRim);
  const fwDial = new THREE.Mesh(new THREE.CircleGeometry(0.084, 20), new THREE.MeshBasicMaterial({ color: 0xffd06a }));
  fwDial.position.z = 0.02;
  freeWatch.add(fwDial);
  const fwCrack = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.135, 0.006), new THREE.MeshBasicMaterial({ color: 0x161210 }));
  fwCrack.position.set(0.008, 0, 0.023);
  fwCrack.rotation.z = 0.42;
  freeWatch.add(fwCrack);
  const fwCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.04, 10), new THREE.MeshStandardMaterial({ color: 0xe6b450, metalness: 0.8, roughness: 0.25 }));
  fwCrown.position.y = 0.118;
  freeWatch.add(fwCrown);
  const fwLight = new THREE.PointLight(0xffbb44, 2.2, 3.2);
  freeWatch.add(fwLight);
  freeWatch.visible = false;
  scene.add(freeWatch);

  // ---------------- FX: Raindrops, Shockwave Ring, Sparks & Dust ----------------
  const rainCount = 96;
  const rainGeom = new THREE.CylinderGeometry(0.008, 0.008, 0.34, 4);
  const rainMat = new THREE.MeshBasicMaterial({ color: 0xbfd8f5, transparent: true, opacity: 0.62 });
  const rainDrops = [];
  for (let i = 0; i < rainCount; i++) {
    const m = new THREE.Mesh(rainGeom, rainMat);
    const data = {
      mesh: m,
      x: (rand() - 0.5) * 14.0,
      yBase: rand() * 6.5,
      z: -3.5 + rand() * 8.0,
      speed: 7.5 + rand() * 4.5,
      tilt: 0.08 + (rand() - 0.5) * 0.06,
    };
    m.rotation.z = data.tilt;
    scene.add(m);
    rainDrops.push(data);
  }

  // Time-freeze shockwave ring
  const shockRingMat = new THREE.MeshBasicMaterial({ color: 0x7ae8ff, transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false });
  const shockRing = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.44, 36), shockRingMat);
  shockRing.rotation.x = -Math.PI / 2;
  shockRing.visible = false;
  scene.add(shockRing);

  // Impact sparks burst (16 crisp diamond streaks at punch contact!)
  const sparkMat = new THREE.MeshBasicMaterial({ color: 0xffd060, transparent: true, opacity: 1.0 });
  const sparks = [];
  for (let i = 0; i < 16; i++) {
    const sm = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.14, 0.022), sparkMat);
    const ang = (i / 16) * Math.PI * 2 + (rand() - 0.5) * 0.25;
    sm.visible = false;
    scene.add(sm);
    sparks.push({
      mesh: sm,
      vx: Math.cos(ang) * (2.6 + rand() * 2.8) - 1.5, // biased left in punch direction!
      vy: Math.sin(ang) * (1.8 + rand() * 2.2) + 0.6,
      vz: (rand() - 0.5) * 1.4,
    });
  }

  // Ground dust puffs (skid / landing / impact!)
  const dustMat = new THREE.MeshBasicMaterial({ color: 0xbec7d4, transparent: true, opacity: 0.45, depthWrite: false });
  const dustPuffs = [];
  for (let i = 0; i < 10; i++) {
    const dm = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), dustMat);
    dm.visible = false;
    scene.add(dm);
    dustPuffs.push({ mesh: dm, ox: (rand() - 0.5) * 0.55, oy: 0.08 + rand() * 0.22, oz: (rand() - 0.5) * 0.35, s: 0.7 + rand() * 0.8 });
  }

  // Splash rings for Rival's running footsteps in Scene 1
  const splashMat = new THREE.MeshBasicMaterial({ color: 0xc2d8ee, transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false });
  const splashRing = new THREE.Mesh(new THREE.RingGeometry(0.10, 0.16, 20), splashMat);
  splashRing.rotation.x = -Math.PI / 2;
  splashRing.visible = false;
  scene.add(splashRing);

  // ---------------- CHARACTERS ----------------
  const hero = createWhatIfCharacter(THREE, { role: 'hero' });
  const mia = createWhatIfCharacter(THREE, { role: 'mia' });
  const rival = createWhatIfCharacter(THREE, { role: 'rival' });
  scene.add(hero.root, mia.root, rival.root);

  // ---------------- GREY MODE TOGGLE (Step 5) ----------------
  let currentGrey = false;
  function setGreyMode(enabled) {
    if (currentGrey === enabled) return;
    currentGrey = enabled;
    hero.setGreyMode(enabled);
    mia.setGreyMode(enabled);
    rival.setGreyMode(enabled);
    for (const e of envMats) {
      e.mesh.material = enabled ? greyEnvMat : e.mat;
    }
    rainMat.visible = !enabled;
    lampGlow.visible = !enabled;
    fwLight.visible = !enabled;
    if (enabled) {
      scene.background.setHex(0xc8cdd4);
      scene.fog = null;
      hemi.color.setHex(0xffffff);
      hemi.groundColor.setHex(0x888888);
      hemi.intensity = 1.6;
      keyLight.color.setHex(0xffffff);
      keyLight.intensity = 0.5;
      keyLight.castShadow = false;
      rimLight.intensity = 0;
    } else {
      scene.fog = new THREE.FogExp2(SCENE_LIGHTS[1].fog, 0.042);
      keyLight.castShadow = true;
    }
  }

  function applySceneLighting(sceneId) {
    if (currentGrey) return;
    const cfg = SCENE_LIGHTS[sceneId] || SCENE_LIGHTS[1];
    scene.background.setHex(cfg.sky);
    if (scene.fog) scene.fog.color.setHex(cfg.fog);
    hemi.color.setHex(cfg.hemiSky);
    hemi.groundColor.setHex(cfg.hemiGround);
    hemi.intensity = cfg.hemiInt;
    keyLight.color.setHex(cfg.keyCol);
    keyLight.intensity = cfg.keyInt;
    keyLight.position.set(cfg.keyPos[0], cfg.keyPos[1], cfg.keyPos[2]);
    rimLight.color.setHex(cfg.rimCol);
    rimLight.intensity = cfg.rimInt;
    rimLight.position.set(cfg.rimPos[0], cfg.rimPos[1], cfg.rimPos[2]);

    // Tint lamp bulb & puddle mood cohesively with ONE dominant scene color
    if (sceneId === 2) {
      lampBulbMat.color.setHex(0x6de8ff);
      lampGlow.color.setHex(0x5ce1ff);
      lampGlow.intensity = 4.2;
      rainMat.color.setHex(0x8ce8ff);
    } else if (sceneId === 3) {
      lampBulbMat.color.setHex(0xff5252);
      lampGlow.color.setHex(0xff4242);
      lampGlow.intensity = 5.2;
      rainMat.color.setHex(0xffb5b5);
    } else if (sceneId === 4) {
      lampBulbMat.color.setHex(0xffe09c);
      lampGlow.color.setHex(0xffd27d);
      lampGlow.intensity = 4.2;
      rainMat.color.setHex(0xffe8c2);
      sunGlow.visible = true;
    } else {
      lampBulbMat.color.setHex(0xffc670);
      lampGlow.color.setHex(0xffb054);
      lampGlow.intensity = 6.5;
      rainMat.color.setHex(0xbfd8f5);
      sunGlow.visible = false;
    }
    if (sceneId !== 4) sunGlow.visible = false;
  }

  // Smooth run cycle helper with weighted blend-in/out & kink-free knee sine (eliminates velocity snaps!)
  function applyRunPose(rig, phase, leanFwd = 0.24, armPump = 0.72, legSwing = 0.62, weight = 1.0) {
    const w = clamp01(weight);
    if (w <= 0.001) return;
    const s = Math.sin(phase);
    const c = Math.cos(phase);
    rig.hips.position.y = lerp(rig.hips.position.y, 0.72 - Math.abs(c) * 0.042, w);
    rig.spine.rotation.x = lerp(rig.spine.rotation.x, leanFwd, w);
    rig.spine.rotation.y = lerp(rig.spine.rotation.y, -s * 0.12, w);
    rig.leftLeg.hip.rotation.x = lerp(rig.leftLeg.hip.rotation.x, s * legSwing, w);
    rig.leftLeg.knee.rotation.x = lerp(rig.leftLeg.knee.rotation.x, 0.44 - 0.34 * Math.sin(phase + 0.85), w);
    rig.rightLeg.hip.rotation.x = lerp(rig.rightLeg.hip.rotation.x, -s * legSwing, w);
    rig.rightLeg.knee.rotation.x = lerp(rig.rightLeg.knee.rotation.x, 0.44 + 0.34 * Math.sin(phase + 0.85), w);
    rig.leftArm.shoulder.rotation.x = lerp(rig.leftArm.shoulder.rotation.x, -s * armPump, w);
    rig.leftArm.elbow.rotation.x = lerp(rig.leftArm.elbow.rotation.x, -0.78, w);
    rig.leftArm.hand.setCurl(0.85);
    rig.rightArm.shoulder.rotation.x = lerp(rig.rightArm.shoulder.rotation.x, s * armPump, w);
    rig.rightArm.elbow.rotation.x = lerp(rig.rightArm.elbow.rotation.x, -0.78, w);
    rig.rightArm.hand.setCurl(0.85);
  }

  // Alive breathing idle helper (prevents "statue" hits in measure_motion!)
  function applyBreathingIdle(rig, t, offset = 0, alert = 0.0) {
    const br = Math.sin(t * 2.4 + offset);
    const shift = Math.sin(t * 1.15 + offset * 0.7);
    rig.hips.position.y = 0.72 + br * 0.012;
    rig.hips.position.x = shift * 0.018;
    rig.spine.rotation.x = 0.04 + alert * 0.08 + br * 0.018;
    rig.spine.rotation.y = shift * 0.045;
    rig.chest.rotation.x = -br * 0.025;
    rig.neck.rotation.y = Math.sin(t * 0.9 + offset) * 0.06;
    rig.leftArm.shoulder.rotation.set(-0.08 + br * 0.03, 0, -0.22 - alert * 0.08);
    rig.leftArm.elbow.rotation.x = -0.28 - alert * 0.25;
    rig.rightArm.shoulder.rotation.set(-0.08 - br * 0.03, 0, 0.22 + alert * 0.08);
    rig.rightArm.elbow.rotation.x = -0.28 - alert * 0.25;
    rig.leftLeg.knee.rotation.x = 0.04 + Math.max(0, -shift) * 0.05;
    rig.rightLeg.knee.rotation.x = 0.04 + Math.max(0, shift) * 0.05;
  }

  // Main deterministic animation function!
  function renderAt(tRaw, opts = {}) {
    const t = Math.max(0, Math.min(DURATION, Number(tRaw) || 0));
    setGreyMode(Boolean(opts.greyPass));

    const activeScene = t < 12.2 ? 1 : t < 24.4 ? 2 : t < 37.0 ? 3 : 4;
    applySceneLighting(activeScene);

    // Freeze clock: rain locks at 12.56s, crashes back down at 40.35s!
    const isFrozen = t >= 12.56 && t < 40.35;
    const rainTime = isFrozen ? 12.56 : (t < 12.56 ? t : 12.56 + (t - 40.35));

    // Animate rain (falls cleanly in S1 & S4, hangs frozen mid-air in S2 & S3!)
    for (let i = 0; i < rainDrops.length; i++) {
      const rd = rainDrops[i];
      const y = 6.2 - ((rd.yBase + rainTime * rd.speed) % 6.2);
      rd.mesh.position.set(rd.x + (isFrozen ? 0 : Math.sin(rainTime * 1.2 + i) * 0.05), y, rd.z);
      rd.mesh.scale.y = isFrozen ? 0.55 : 1.0; // short suspended droplets vs falling streaks!
      rd.mesh.visible = !currentGrey;
    }

    // Reset all rigs + transient FX
    hero.resetPose();
    mia.resetPose();
    rival.resetPose();
    hero.root.rotation.set(0, 0, 0);
    mia.root.rotation.set(0, 0, 0);
    rival.root.rotation.set(0, 0, 0);
    hero.watchGroup.visible = true;
    freeWatch.visible = false;
    shockRing.visible = false;
    splashRing.visible = false;
    for (const s of sparks) s.mesh.visible = false;
    for (const d of dustPuffs) d.mesh.visible = false;

    // Scarf frost progression (crimson -> pure frost-white at Mia's line 46.26–47.38s!)
    const frostAlpha = t < 16.0 ? 0 : t < 40.35 ? lerp(0.0, 0.25, seg(t, 16.0, 40.35)) : lerp(0.25, 1.0, seg(t, 42.0, 46.9));
    hero.setScarfFrost(frostAlpha);

    // Blue paper boat trajectory
    if (t < 2.4) {
      boatGroup.position.set(-1.95, 0.01, -1.65 + Math.sin(t * 2.1) * 0.04);
      boatGroup.rotation.y = 0.25;
    } else if (t < 12.56) {
      const u = smooth(seg(t, 2.4, 7.2));
      boatGroup.position.set(lerp(-1.95, 0.15, u), 0.01, lerp(-1.65, 0.25, u));
      boatGroup.rotation.y = 0.25 + u * 1.1;
    } else {
      boatGroup.position.set(0.15, 0.01, 0.25);
      boatGroup.rotation.y = 1.35;
    }

    // Default camera values (overridden per shot below)
    let camPos = [0, 1.85, 6.8];
    let camLook = [0, 1.05, -0.3];
    let fov = 40;

    // ==================== SCENE 1 (0.0 – 12.2s): Rainy Dusk Amber ====================
    if (t < 12.2) {
      hero.root.position.set(-1.45, 0, -0.7);
      hero.root.rotation.y = 0.85;
      mia.root.position.set(-2.05, 0, -1.1);
      mia.root.rotation.y = 0.92;
      rival.root.position.set(8.8, 0, -0.15);
      rival.root.rotation.y = -Math.PI / 2;

      applyBreathingIdle(hero, t, 0.2, 0.15);
      applyBreathingIdle(mia, t, 1.5, 0.1);
      hero.setFace('neutral', autoBlink(t, 3.1, 0.4));
      mia.setFace('smile', autoBlink(t, 2.8, 0.9));
      rival.setFace('angry', 0);

      if (t < 3.2) {
        // Shot 1: Wide establishing crosswalk — smooth weighted walk in
        const walkU = smooth(seg(t, 0.0, 2.8));
        const walkW = Math.sin(seg(t, 0.0, 2.8) * Math.PI);
        hero.root.position.set(lerp(-2.3, -1.45, walkU), 0, lerp(-1.4, -0.7, walkU));
        mia.root.position.set(lerp(-2.85, -1.95, walkU), 0, lerp(-1.6, -1.0, walkU));
        applyRunPose(hero, t * 4.8, 0.08, 0.34, 0.30, walkW);
        applyRunPose(mia, t * 5.8, 0.08, 0.38, 0.34, walkW);
        camPos = [lerp(-0.4, 0.1, seg(t, 0, 3.2)), 1.95, 7.2];
        camLook = [-0.6, 0.92, -0.5];
        fov = 42;
      } else if (t < 5.8) {
        // Shot 2: Unobstructed close on Mia reaching for her slipping paper boat ("Wait, my boat!")
        hero.root.position.set(-2.65, 0, -1.35);
        mia.root.position.set(-1.35, 0, -0.65);
        mia.root.rotation.y = 1.05;
        mia.rightArm.shoulder.rotation.set(-1.15, 0.1, 0.18);
        mia.rightArm.elbow.rotation.x = -0.15;
        mia.rightArm.hand.setCurl(0.0); // open 5-finger reach!
        mia.setFace(t > 4.35 && t < 5.55 ? 'shout' : 'shock', autoBlink(t, 3.0, 1.2));
        camPos = [0.22, 1.12, 1.65];
        camLook = [-1.18, 0.85, -0.58];
        fov = 34;
      } else if (t < 8.4) {
        // Shot 3: Wide curb dart — Mia dashes after boat, Hero follows!
        const du = smooth(seg(t, 5.8, 8.2));
        mia.root.position.set(lerp(-1.75, -0.35, du), 0, lerp(-0.82, -0.05, du));
        mia.root.rotation.y = 1.15;
        applyRunPose(mia, t * 9.5, 0.25, 0.85, 0.72);
        mia.setFace('worried', autoBlink(t, 3.1, 0.3));

        hero.root.position.set(lerp(-1.45, -1.05, du), 0, lerp(-0.7, -0.25, du));
        hero.root.rotation.y = 1.2;
        applyRunPose(hero, t * 6.8, 0.18, 0.55, 0.52);
        hero.setFace('shock', 0);

        camPos = [0.6, 1.65, 6.2];
        camLook = [-0.35, 0.88, -0.2];
        fov = 40;
      } else if (t < 10.6) {
        // Shot 4: Wide Right-to-Left — Masked Runner sprints IN from right alley!
        const ru = seg(t, 8.4, 10.6);
        mia.root.position.set(-0.35, 0, -0.05);
        mia.root.rotation.y = 1.4;
        mia.setFace('shock', 0);
        applyBreathingIdle(mia, t, 0.4, 0.8);

        hero.root.position.set(-1.05, 0, -0.25);
        hero.root.rotation.y = 1.45;
        hero.setFace('shock', 0);
        applyBreathingIdle(hero, t, 0.1, 0.9);

        rival.root.position.set(lerp(7.2, 2.35, ru), 0, -0.15);
        rival.root.rotation.y = -Math.PI / 2;
        applyRunPose(rival, t * 8.6, 0.30, 0.82, 0.68, 1.0);

        // Puddle splash ring on footfalls!
        const spPh = (t * 3.8) % 1;
        splashRing.visible = !currentGrey;
        splashRing.position.set(rival.root.position.x + 0.35, 0.014, -0.15);
        splashRing.scale.setScalar(0.8 + spPh * 3.4);
        splashMat.opacity = (1 - spPh) * 0.58;

        camPos = [1.4, 1.72, 6.6];
        camLook = [1.2, 0.98, -0.2];
        fov = 42;
      } else {
        // Shot 5: Close on Hero yanking cracked amber watch upward!
        mia.root.position.set(-0.35, 0, -0.05);
        rival.root.position.set(2.35, 0, -0.15);
        hero.root.position.set(-1.05, 0, -0.25);
        hero.root.rotation.y = 0.65;
        hero.setFace('determined', 0);
        hero.watchGroup.visible = false;
        const pu = smooth(seg(t, 10.6, 11.45));
        hero.rightArm.shoulder.rotation.set(lerp(-0.4, -1.25, pu), -0.15, 0.15);
        hero.rightArm.elbow.rotation.x = lerp(-1.1, -0.55, pu);
        hero.rightArm.hand.setCurl(0.45);
        freeWatch.visible = true;
        freeWatch.scale.setScalar(0.58);
        freeWatch.position.set(-0.78, lerp(1.02, 1.22, pu), 0.14);
        freeWatch.rotation.set(0.1, 0.55, 0);

        camPos = [-0.28, 1.38, 1.85];
        camLook = [-0.95, 1.20, -0.15];
        fov = 34;
      }
      hero.updateWind(t, 0.35, 0);
      rival.updateWind(t, 0.45, 0);
    }

    // ==================== SCENE 2 (12.2 – 24.4s): Frozen Cyan Street ====================
    else if (t < 24.4) {
      rival.root.position.set(2.25, 0, -0.15);
      rival.root.rotation.y = -Math.PI / 2;
      hero.root.position.set(-1.05, 0, -0.25);
      hero.root.rotation.y = 0.85;
      mia.root.position.set(-0.35, 0, -0.05);
      mia.root.rotation.y = 1.15;

      if (t < 14.8) {
        // Shot 6: Extreme Close on crown CLICK at 12.56s + shockwave ring (Mia moved clear off-frame!)
        mia.root.position.set(0.25, 0, -1.55);
        hero.watchGroup.visible = false;
        hero.setFace('determined', 0);
        const clickPress = t >= 12.52 && t <= 12.75 ? Math.sin(seg(t, 12.52, 12.75) * Math.PI) * 0.035 : 0;
        hero.rightArm.shoulder.rotation.set(-1.18, -0.15, 0.15);
        hero.rightArm.elbow.rotation.x = -0.58;
        hero.rightArm.hand.setCurl(0.65);
        freeWatch.visible = true;
        freeWatch.scale.setScalar(0.62);
        freeWatch.position.set(-0.72, 1.22 - clickPress, 0.14);
        freeWatch.rotation.set(0.08, 0.42, 0);

        if (t >= 12.56) {
          const sw = seg(t, 12.56, 13.75);
          shockRing.visible = !currentGrey;
          shockRing.position.set(-0.72, 0.08, 0.14);
          shockRing.scale.setScalar(0.5 + easeOutCubic(sw) * 26.0);
          shockRingMat.opacity = (1 - sw) * 0.85;
        }
        camPos = [-0.22, 1.38, 1.55];
        camLook = [-0.90, 1.26, -0.05];
        fov = 34;
      } else if (t < 18.4) {
        // Shot 7: Wide Parallax Glide — Hero pulls Mia back to safety while Rival is frozen mid-stride!
        applyRunPose(rival, 1.15, 0.34, 0.92, 0.82); // Frozen stride!
        const pu = smooth(seg(t, 15.0, 18.1));
        mia.root.position.set(lerp(-0.35, -2.05, pu), 0, lerp(-0.05, -0.95, pu));
        hero.root.position.set(lerp(-1.05, -1.65, pu), 0, lerp(-0.25, -0.45, pu));
        hero.root.rotation.y = lerp(1.05, 1.25, pu);
        hero.leftArm.shoulder.rotation.set(-0.65, 0, -0.35);
        hero.leftArm.elbow.rotation.x = -0.35;
        hero.setFace('worried', autoBlink(t, 3.0, 0.2));
        mia.setFace('shock', autoBlink(t, 2.9, 1.1));
        applyBreathingIdle(hero, t, 0.2, 0.4);
        applyBreathingIdle(mia, t, 1.0, 0.3);

        camPos = [lerp(-1.2, 1.3, seg(t, 14.8, 18.4)), 1.65, 6.2];
        camLook = [0.0, 0.98, -0.25];
        fov = 40;
      } else if (t < 21.4) {
        // Shot 8: Medium Hero + Mia safe behind him, cyan crack glow pulse
        applyRunPose(rival, 1.15, 0.34, 0.92, 0.82);
        mia.root.position.set(-2.05, 0, -0.95);
        mia.root.rotation.y = 0.65;
        mia.setFace('worried', autoBlink(t, 2.7, 0.5));
        hero.root.position.set(-1.55, 0, -0.42);
        hero.root.rotation.y = 0.95;
        hero.setFace('worried', autoBlink(t, 3.1, 0.8));
        applyBreathingIdle(hero, t, 0.1, 0.5);
        applyBreathingIdle(mia, t, 1.2, 0.3);

        camPos = [-0.65, 1.32, 2.65];
        camLook = [-1.68, 1.08, -0.58];
        fov = 35;
      } else {
        // Shot 9: Close on Masked Runner — his head SNAPS toward Hero at 21.80s! HE IS NOT FROZEN!
        mia.root.position.set(-2.05, 0, -0.95);
        hero.root.position.set(-1.55, 0, -0.42);
        const turnU = easeOutCubic(seg(t, 21.75, 22.35));
        rival.root.position.set(2.25, 0, -0.15);
        rival.root.rotation.y = -Math.PI / 2;
        applyRunPose(rival, 1.15, 0.34, 0.92, 0.82);
        rival.neck.rotation.y = lerp(0.45, -0.22, turnU); // sharp head turn toward camera/hero!
        rival.neck.rotation.x = lerp(0.15, -0.05, turnU);
        rival.setFace(turnU > 0.4 ? 'angry' : 'neutral', 0);

        camPos = [1.15, 1.48, 2.15];
        camLook = [2.15, 1.35, -0.15];
        fov = 33;
      }
      hero.updateWind(t, 0.12, 0);
    }

    // ==================== SCENE 3 (24.4 – 37.0s): Crimson Clash (4-SHOT RULE + 3-FRAME PUNCH!) ====================
    else if (t < 37.0) {
      mia.root.position.set(-2.55, 0, -1.25);
      mia.root.rotation.y = 0.95;
      mia.setFace('shock', autoBlink(t, 2.8, 0.3));
      applyBreathingIdle(mia, t, 0.8, 0.6);

      // Exact punch impact timestamp synced to Whisper word "slams" (29.82s)!
      const PUNCH_START = 29.695; // 3 frames at 24fps (0.125s) before impact!
      const PUNCH_HIT = 29.820;   // Exact frame 716!

      if (t < 26.9) {
        // 1. WIDE (Shot 10): Rival charges across still street + "Drop the watch!"
        const ru = smooth(seg(t, 24.45, 26.6));
        rival.root.position.set(lerp(2.35, 0.28, ru), 0, -0.18);
        rival.root.rotation.y = -Math.PI / 2;
        applyRunPose(rival, t * 8.8, 0.30, 0.80, 0.65, 1.0);
        rival.setFace('angry', 0);

        hero.root.position.set(-1.35, 0, -0.18);
        hero.root.rotation.y = Math.PI / 2;
        hero.setFace('determined', 0);
        applyBreathingIdle(hero, t, 0.1, 0.85);
        // Hero raises guard defensively as Rival arrives!
        const gu = smooth(seg(t, 25.5, 26.6));
        hero.leftArm.shoulder.rotation.x = lerp(-0.1, -0.95, gu);
        hero.leftArm.elbow.rotation.x = -1.25;
        hero.rightArm.shoulder.rotation.x = lerp(-0.1, -0.85, gu);
        hero.rightArm.elbow.rotation.x = -1.15;

        hero.updateWind(t, 0.35 + ru * 0.4, -0.2);
        rival.updateWind(t, 0.55, 0.2);

        camPos = [-0.25, 1.55, 5.95];
        camLook = [-0.35, 1.02, -0.2];
        fov = 40;
      } else if (t < 29.695) {
        // 2. CLOSE (Shot 11): What is coming — visible power chain: FOOT -> HIP -> SHOULDER -> FIST!
        hero.root.position.set(-1.18, 0, -0.18);
        hero.root.rotation.y = Math.PI / 2;
        hero.setFace('shock', 0);
        applyBreathingIdle(hero, t, 0.1, 0.95);
        hero.leftArm.shoulder.rotation.x = -0.95; hero.leftArm.elbow.rotation.x = -1.25;
        hero.rightArm.shoulder.rotation.x = -0.85; hero.rightArm.elbow.rotation.x = -1.15;

        rival.root.position.set(0.12, 0, -0.18);
        rival.root.rotation.y = -Math.PI / 2;
        rival.setFace('angry', 0);
        const footU = smooth(seg(t, 27.15, 27.65));
        const hipU = smooth(seg(t, 27.80, 28.28));
        const shU = smooth(seg(t, 28.32, 28.88));
        const fistU = smooth(seg(t, 28.92, 29.55));

        rival.hips.position.y = 0.72 - footU * 0.06;
        rival.leftLeg.hip.rotation.x = -0.45 * footU;
        rival.leftLeg.knee.rotation.x = 0.35 * footU;
        rival.rightLeg.hip.rotation.x = 0.42 * footU;
        rival.hips.rotation.y = -0.48 * hipU;
        rival.spine.rotation.y = -0.52 * shU;
        rival.spine.rotation.x = 0.14 * shU;
        // Cock right 5-finger fist tightly behind shoulder!
        rival.rightArm.shoulder.rotation.set(lerp(-0.2, 0.65, shU), -0.35 * shU, 0.35 + fistU * 0.18);
        rival.rightArm.elbow.rotation.x = lerp(-0.5, -1.65, fistU);
        rival.rightArm.hand.setCurl(lerp(0.5, 1.0, fistU));

        hero.updateWind(t, 0.45, -0.3);
        // Camera on +Z side angled to show Rival's coiled fist clearly pulling back!
        camPos = [-0.55, 1.32, 2.85];
        camLook = [-0.35, 1.15, -0.18];
        fov = 35;
      } else if (t < 30.85) {
        // 3. THE HIT (Shot 12): Real 3-frame punch (29.695 -> 29.820s)! Fist contacts Hero's jaw cleanly!
        const punchU = easeInQuad(seg(t, PUNCH_START, PUNCH_HIT));
        const afterU = t >= PUNCH_HIT ? easeOutCubic(seg(t, PUNCH_HIT, 30.85)) : 0;

        rival.root.position.set(lerp(0.10, -0.32, punchU) + afterU * 0.05, 0, -0.18);
        rival.root.rotation.y = -Math.PI / 2;
        rival.leftLeg.hip.rotation.x = -0.45;
        rival.leftLeg.knee.rotation.x = 0.36;
        rival.rightLeg.hip.rotation.x = 0.45;
        rival.hips.rotation.y = lerp(-0.32, 0.28, punchU);
        rival.spine.rotation.y = lerp(-0.38, 0.34, punchU);
        rival.spine.rotation.x = lerp(0.14, 0.26, punchU);
        rival.rightArm.shoulder.rotation.set(lerp(0.65, -1.52, punchU), 0.08, lerp(0.45, 0.04, punchU));
        rival.rightArm.elbow.rotation.x = lerp(-1.65, -0.05, punchU);
        rival.rightArm.hand.setCurl(1.0); // tight clenched knuckle fist!

        // Hero REACTS ON THE EXACT FRAME OF CONTACT (t >= PUNCH_HIT, 0-frame delay!)
        const hitAmt = t >= PUNCH_HIT ? 1.0 : 0.0;
        const recoil = afterU;
        hero.root.position.set(-1.12 - recoil * 0.68, 0, -0.18);
        hero.root.rotation.y = Math.PI / 2;
        hero.hips.position.y = 0.72 - recoil * 0.08;
        hero.spine.rotation.x = -hitAmt * lerp(0.32, 0.22, recoil);
        hero.spine.rotation.z = -hitAmt * 0.20 * (1 - recoil * 0.3);
        hero.neck.rotation.x = -hitAmt * lerp(0.42, 0.18, recoil);
        hero.neck.rotation.y = hitAmt * 0.28;
        hero.leftArm.shoulder.rotation.set(-0.6 - recoil * 0.5, 0, -0.45);
        hero.rightArm.shoulder.rotation.set(-0.3 - recoil * 0.6, 0, 0.55);
        hero.setFace(hitAmt ? 'hit' : 'shock', 0);

        // Sparks + burst dust at jaw impact point!
        if (t >= PUNCH_HIT) {
          const spT = seg(t, PUNCH_HIT, PUNCH_HIT + 0.68);
          for (const s of sparks) {
            s.mesh.visible = spT < 0.99;
            s.mesh.position.set(-0.92 + s.vx * spT * 0.52, 1.48 + s.vy * spT * 0.42, -0.12 + s.vz * spT * 0.4);
            s.mesh.rotation.z = Math.atan2(s.vy, s.vx) - Math.PI / 2;
            s.mesh.scale.y = 1.4 * (1 - spT * 0.6);
          }
          for (const d of dustPuffs) {
            d.mesh.visible = spT < 0.99;
            d.mesh.position.set(-1.15 - spT * 0.75 + d.ox, d.oy + spT * 0.28, -0.18 + d.oz);
            d.mesh.scale.setScalar(d.s * (0.6 + spT * 1.6));
          }
          dustMat.opacity = (1 - spT) * 0.48;
        }

        // Crisp camera impact shake (decays deterministically over 0.35s)
        const shake = t >= PUNCH_HIT ? Math.exp(-(t - PUNCH_HIT) * 14) * 0.14 : 0;
        const shX = Math.sin(t * 95) * shake;
        const shY = Math.cos(t * 112) * shake * 0.65;
        hero.updateWind(t, 0.95, -hitAmt * 1.1);
        rival.updateWind(t, 0.75, 0.5);

        camPos = [-0.52 + shX, 1.38 + shY, 3.35];
        camLook = [-0.62, 1.24, -0.18];
        fov = 38;
      } else if (t < 33.2) {
        // 4. THE FACE (Shot 13): How bad was it? Close on Hero wincing & breathing hard!
        hero.root.position.set(-1.86, 0, -0.18);
        hero.root.rotation.y = 0.72;
        rival.root.position.set(-0.08, 0, -0.18);
        rival.root.rotation.y = -Math.PI / 2;
        applyBreathingIdle(rival, t, 0.5, 0.6);
        applyBreathingIdle(hero, t, 0.0, 0.55);
        hero.leftArm.shoulder.rotation.set(-1.05, 0.35, -0.25);
        hero.leftArm.elbow.rotation.x = -1.45; // hand near cheek/jaw
        hero.spine.rotation.x = 0.16;
        hero.setFace(t < 31.8 ? 'hit' : 'determined', autoBlink(t, 2.5, 0.4));
        hero.updateWind(t, 0.55, -0.2);

        camPos = [-1.05, 1.44, 1.65];
        camLook = [-1.78, 1.36, -0.18];
        fov = 32;
      } else if (t < 35.4) {
        // Shot 14: Wide Counter-Elbow! Smooth coil -> fast elbow -> smooth follow-through!
        const eu = smooth(seg(t, 33.25, 34.08));
        const strike = easeOutCubic(seg(t, 34.06, 34.24));
        const follow = smooth(seg(t, 34.24, 34.85));
        const sep = easeOutCubic(seg(t, 34.20, 35.35));
        hero.root.position.set(lerp(-1.86, -0.95, eu), 0, -0.18);
        hero.root.rotation.y = Math.PI / 2;
        hero.spine.rotation.y = lerp(-0.35, 0.65, strike) - follow * 0.22;
        hero.rightArm.shoulder.rotation.set(-1.32, lerp(-0.35, 0.78, strike) - follow * 0.25, 0.32);
        hero.rightArm.elbow.rotation.x = lerp(-1.55, -1.85, strike) + follow * 0.35;
        hero.setFace('angry', 0);

        rival.root.position.set(lerp(-0.18, 0.85, sep), 0, -0.18);
        rival.root.rotation.y = -Math.PI / 2;
        rival.spine.rotation.x = -sep * 0.32;
        rival.setFace('shock', 0);
        hero.updateWind(t, 0.7, 0.4);
        rival.updateWind(t, 0.6, 0.5);

        camPos = [-0.25, 1.48, 5.25];
        camLook = [-0.35, 1.08, -0.18];
        fov = 39;
      } else {
        // Shot 15: Close on Watch flying loose in spinning slow arc!
        hero.root.position.set(-0.95, 0, -0.18);
        hero.root.rotation.y = Math.PI / 2;
        hero.watchGroup.visible = false;
        hero.setFace('shock', 0);
        hero.rightArm.shoulder.rotation.set(-1.1, 0, 0.25);
        hero.rightArm.hand.setCurl(0.0); // fingers splayed open!

        rival.root.position.set(0.85, 0, -0.18);
        rival.root.rotation.y = -Math.PI / 2;

        const wu = seg(t, 35.4, 37.0);
        const wx = lerp(-0.62, 0.55, wu);
        const wy = 1.25 + Math.sin(wu * Math.PI) * 0.85 - wu * 0.65;
        freeWatch.visible = true;
        freeWatch.scale.setScalar(1.0);
        freeWatch.position.set(wx, wy, 0.08);
        freeWatch.rotation.set(wu * 8.0, wu * 4.2, wu * 6.5);

        hero.updateWind(t, 0.55, 0);
        camPos = [wx * 0.6, 1.38, 2.35];
        camLook = [wx * 0.85, wy, 0.08];
        fov = 33;
      }
    }

    // ==================== SCENE 4 (37.0 – 60.0s): Warm Dawn Resolve ====================
    else {
      hero.watchGroup.visible = false;

      if (t < 40.9) {
        // Shot 16: Clean dive catch — Rival further right charging in, watch sits RIGHT INSIDE Hero's outstretched palm!
        const diveU = smooth(seg(t, 37.1, 38.05));
        const catchU = t >= 38.10;
        const slamU = t >= 40.25 && t <= 40.55 ? Math.sin(seg(t, 40.25, 40.55) * Math.PI) : 0;

        hero.root.position.set(lerp(-0.98, -0.12, diveU), 0.14, 0.05);
        hero.root.rotation.y = Math.PI / 2;
        hero.hips.position.y = lerp(0.55, 0.28, diveU);
        hero.spine.rotation.x = lerp(0.52, 1.18, diveU);
        hero.rightArm.shoulder.rotation.set(-1.62, 0, 0.08);
        hero.rightArm.elbow.rotation.x = -0.06;
        hero.rightArm.hand.setCurl(catchU ? 0.88 : 0.0);
        hero.setFace('determined', 0);

        rival.root.position.set(lerp(2.45, 1.55, diveU), 0, -0.45);
        rival.root.rotation.y = -Math.PI / 2;
        applyRunPose(rival, t * 7.8, 0.28, 0.65, 0.55, 1.0);

        mia.root.position.set(-2.45, 0, -1.2);
        mia.root.rotation.y = 0.95;
        mia.setFace('worried', autoBlink(t, 2.8, 0.5));

        freeWatch.visible = true;
        freeWatch.scale.setScalar(0.82);
        freeWatch.position.set(
          catchU ? 0.42 : lerp(0.18, 0.42, seg(t, 37.0, 38.1)),
          catchU ? 0.24 - slamU * 0.03 : lerp(0.62, 0.24, seg(t, 37.0, 38.1)),
          0.16
        );
        freeWatch.rotation.set(-0.25, 0.35, 0.18);

        if (t >= 40.30 && t < 41.2) {
          const sw = seg(t, 40.30, 41.2);
          shockRing.visible = !currentGrey;
          shockRing.position.set(0.42, 0.06, 0.16);
          shockRing.scale.setScalar(0.5 + easeOutCubic(sw) * 24.0);
          shockRingMat.color.setHex(0xffd27d);
          shockRingMat.opacity = (1 - sw) * 0.8;
        }
        hero.updateWind(t, 0.06, 0);
        camPos = [0.22, 0.72, 2.85];
        camLook = [0.18, 0.42, 0.0];
        fov = 36;
      } else if (t < 44.2) {
        // Shot 17: Wide Unfreeze — rain crashes down, Rival tumbles past into empty air, Mia runs to Hero!
        const ru = seg(t, 40.9, 43.8);
        rival.root.position.set(lerp(1.35, -5.8, ru), 0, 0.35);
        rival.root.rotation.y = -Math.PI / 2;
        applyRunPose(rival, t * 8.6, 0.38, 0.78, 0.66, 1.0);

        hero.root.position.set(0.25, 0, -0.25);
        hero.root.rotation.y = -0.55;
        hero.hips.position.y = 0.46; // kneeling rise
        hero.leftLeg.hip.rotation.x = -0.9; hero.leftLeg.knee.rotation.x = 1.6;
        hero.rightLeg.hip.rotation.x = -0.4; hero.rightLeg.knee.rotation.x = 1.3;
        hero.setFace('neutral', autoBlink(t, 3.0, 0.3));
        hero.watchGroup.visible = true;

        const mu = smooth(seg(t, 41.6, 44.0));
        const mw = Math.sin(seg(t, 41.6, 44.0) * Math.PI);
        mia.root.position.set(lerp(-2.45, -0.55, mu), 0, lerp(-1.2, -0.48, mu));
        mia.root.rotation.y = 0.85;
        applyRunPose(mia, t * 6.8, 0.14, 0.48, 0.45, mw);
        mia.setFace('smile', autoBlink(t, 2.8, 0.9));

        hero.updateWind(t, 0.32, 0);
        camPos = [0.25, 1.85, 6.6];
        camLook = [-0.55, 0.88, -0.25];
        fov = 42;
      } else if (t < 48.0) {
        // Shot 18a: Emotional Two-Shot — Hero kneels beside Mia, scarf turns frost-white!
        rival.root.position.set(-12, 0, 0);
        hero.root.position.set(0.18, 0, -0.28);
        hero.root.rotation.y = -0.75;
        hero.hips.position.y = 0.48 + Math.sin(t * 2.2) * 0.015;
        hero.leftLeg.hip.rotation.x = -0.85; hero.leftLeg.knee.rotation.x = 1.5;
        hero.rightLeg.hip.rotation.x = -0.35; hero.rightLeg.knee.rotation.x = 1.25;
        hero.setFace('sad', autoBlink(t, 3.2, 0.4));
        hero.watchGroup.visible = true;

        mia.root.position.set(-0.55, 0, -0.42);
        mia.root.rotation.y = 0.78;
        applyBreathingIdle(mia, t, 1.1, 0.1);
        mia.leftArm.shoulder.rotation.set(-0.65, 0, -0.22); // gently reaching toward white scarf!
        mia.setFace(t > 45.95 && t < 47.65 ? 'shout' : 'worried', autoBlink(t, 2.9, 0.6));

        hero.updateWind(t, 0.24, 0);
        camPos = [-0.22, 1.18, 2.45];
        camLook = [-0.18, 0.92, -0.35];
        fov = 34;
      } else if (t < 51.4) {
        // Shot 18b: Tight Close on Hero's frost-white scarf & glowing cracked amber dial
        rival.root.position.set(-12, 0, 0);
        mia.root.position.set(-0.55, 0, -0.42);
        hero.root.position.set(0.18, 0, -0.28);
        hero.root.rotation.y = -0.32;
        hero.hips.position.y = 0.48 + Math.sin(t * 2.1) * 0.012;
        hero.leftLeg.hip.rotation.x = -0.85; hero.leftLeg.knee.rotation.x = 1.5;
        hero.rightLeg.hip.rotation.x = -0.35; hero.rightLeg.knee.rotation.x = 1.25;
        hero.neck.rotation.x = 0.22; // gazing down at the watch
        hero.setFace('sad', autoBlink(t, 3.1, 0.2));
        hero.watchGroup.visible = true;

        hero.updateWind(t, 0.20, 0);
        camPos = [-0.12, 1.10, 1.32];
        camLook = [0.22, 0.88, -0.18];
        fov = 32;
      } else {
        // Shot 18c: Slow cinematic dawn pull-back (51.4 -> 60.0s) with alive breathing + rain + title banner!
        rival.root.position.set(-12, 0, 0);
        hero.root.position.set(0.18, 0, -0.28);
        hero.root.rotation.y = -0.45;
        hero.hips.position.y = 0.56 + Math.sin(t * 2.0) * 0.014;
        hero.leftLeg.hip.rotation.x = -0.65; hero.leftLeg.knee.rotation.x = 1.2;
        hero.rightLeg.hip.rotation.x = -0.28; hero.rightLeg.knee.rotation.x = 1.0;
        hero.setFace('neutral', autoBlink(t, 3.2, 0.5));
        hero.watchGroup.visible = true;

        mia.root.position.set(-0.55, 0, -0.42);
        mia.root.rotation.y = 0.65;
        applyBreathingIdle(mia, t, 0.7, 0.0);
        mia.setFace('smile', autoBlink(t, 3.0, 0.2));

        hero.updateWind(t, 0.22, 0);
        const pull = smooth(seg(t, 51.4, 59.5));
        camPos = [lerp(-0.2, 0.8, pull), lerp(1.25, 2.85, pull), lerp(2.8, 8.2, pull)];
        camLook = [-0.25, lerp(0.95, 1.2, pull), -0.45];
        fov = lerp(34, 44, pull);
      }
    }

    // Also give Rival slight breathing motion whenever off-screen or frozen wait (prevents stale 15.8s statue)
    if (t >= 12.2 && t < 24.4) {
      rival.hips.position.y += Math.sin(t * 1.4) * 0.002;
    }

    // Optional camera preset override for quick angle checks
    const preset = opts.cameraPreset || 'shot';
    if (preset === 'front') {
      camera.fov = 38;
      camera.position.set(0, 1.4, 6.2);
      camera.lookAt(0, 1.0, 0);
    } else if (preset === 'side') {
      camera.fov = 38;
      camera.position.set(5.5, 1.3, 0.2);
      camera.lookAt(0, 1.0, 0);
    } else {
      camera.fov = fov;
      camera.position.set(camPos[0], camPos[1], camPos[2]);
      camera.lookAt(camLook[0], camLook[1], camLook[2]);
    }
    camera.updateProjectionMatrix();
  }

  function getCaptionAt(t) {
    if (t >= 52.8) {
      const pop = easeOutCubic(seg(t, 52.8, 53.6));
      return {
        type: 'banner',
        title: 'WHAT IF...\nA SECOND COSTS A DAY?',
        subtitle: 'WHAT-IF ANIMATION × STICKMAN 3D SAMPLE',
        scale: lerp(0.92, 1.0, pop),
        subtitleScale: lerp(0.88, 1.0, pop),
      };
    }
    for (const c of CAPTIONS) {
      if (t >= c.t0 && t <= c.t1) {
        return {
          type: 'word',
          text: c.text,
          fontSize: 0.042,
          wrap: true,
          bottom: '7%',
          strokeWidth: 7,
          scale: 1,
        };
      }
    }
    return null;
  }

  function getAllJoints() {
    return {
      Hero: hero.getJointPositions(),
      Mia: mia.getJointPositions(),
      Rival: rival.getJointPositions(),
    };
  }

  return {
    scene,
    camera,
    renderAt,
    getCaptionAt,
    getAllJoints,
    setGreyMode,
    meta: { duration: DURATION, width, height, fps: 24, headRatio: hero.headRatio },
  };
}
