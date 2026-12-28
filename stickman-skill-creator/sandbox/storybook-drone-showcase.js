/**
 * Storybook Toon Stickman — Continuous 12-Second Single-Take Drone Showcase.
 *
 * Demonstrates:
 *   - One unbroken continuous drone flight (ZERO cuts across the entire 12.0s take!)
 *   - Expanded continuous ~34m x 44m Storybook Village Valley (zero void edges):
 *       Zone 1 (z ~ -18): High hilltop stone windmill with spinning latticed sails
 *       Zone 2 (z ~ -10 .. -2): Upper winding path, twin cottages, fences, wildflowers
 *       Zone 3 (z ~ 0 .. +14): Cobblestone village square, 2 flanking cottages,
 *                              market stall, stone well, lanterns, benches & meadow
 *   - Hero walking seamlessly along pathCenterX(z) from z = -2.6 to z = +4.2
 *     with deterministic FK walk cycle, grounded soles & moving contact AO
 *   - Dynamic actor() & anchor() tokens with centripetal Catmull-Rom spline camera
 *   - Built-in audit() using auditCameraTrack() to verify zero clipping & clean framing
 *
 * Contract: export createScene({ THREE, width, height }) -> { scene, camera, renderAt, getCaptionAt, audit, meta }
 */

import {
  createStorybookStickman,
  createStorybookEnvironment,
  createGroundContactAO,
  groundHeight,
  pathCenterX,
  mulberry32,
} from './storybook-toon-stickman.js';
import { evaluateExpressionTimeline } from '../skills/storybook-toon-stickman/lib/expressions.js';
import {
  actor,
  anchor,
  createCameraTrack,
  applyCamera,
  auditCameraTrack,
} from '../skills/storybook-toon-stickman/lib/camera.js';

const DURATION = 12.0;

// ---------------------------------------------------------------------------
// Deterministic Hero Path & Facing
// ---------------------------------------------------------------------------

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function smoothstep01(u) {
  const c = clamp01(u);
  return c * c * (3 - 2 * c);
}

function lerp(a, b, u) {
  return a + (b - a) * u;
}

function heroZAt(t) {
  if (t <= 2.2) return -2.6;
  if (t <= 7.8) {
    // Gentle ease-in at start of walk, brisk steady middle, smooth deceleration into square
    const u = (t - 2.2) / 5.6;
    const eased = lerp(u, smoothstep01(u), 0.35);
    return lerp(-2.6, 3.55, eased);
  }
  if (t <= 8.8) {
    const u = (t - 7.8) / 1.0;
    const settle = 1 - Math.pow(1 - clamp01(u), 2.2);
    return lerp(3.55, 4.15, settle);
  }
  return 4.15;
}

function heroSpeedAt(t) {
  const eps = 0.02;
  const a = heroZAt(Math.max(0, t - eps));
  const b = heroZAt(Math.min(DURATION, t + eps));
  const dt = Math.min(DURATION, t + eps) - Math.max(0, t - eps);
  if (dt <= 0) return 0;
  const xA = pathCenterX(a);
  const xB = pathCenterX(b);
  return Math.hypot(xB - xA, b - a) / dt;
}

function heroPosAt(t) {
  const z = heroZAt(t);
  const x = pathCenterX(z);
  return [x, 0, z];
}

function heroYawAt(t, camPos) {
  const z = heroZAt(t);
  const x = pathCenterX(z);
  // Path tangent yaw while walking forward (+Z)
  const zNext = z + 0.25;
  const pathYaw = Math.atan2(pathCenterX(zNext) - x, 0.25);

  if (!camPos) return pathYaw;
  const toCamYaw = Math.atan2(camPos[0] - x, camPos[2] - z);

  // During the sunlit orbit and finale, blend hero facing smoothly toward the viewer
  // so every expression (talk, wink, joyClosed, surprised, determined) reads clearly.
  let faceWeight = 0.0;
  if (t < 2.2) {
    faceWeight = 0.2;
  } else if (t < 4.5) {
    faceWeight = 0.2 + 0.35 * smoothstep01((t - 2.2) / 2.3);
  } else if (t < 7.6) {
    // Softly track camera across the 180° parallax orbit (subtle max blend so walk still reads!)
    faceWeight = 0.55;
  } else {
    faceWeight = lerp(0.55, 0.92, smoothstep01((t - 7.6) / 1.2));
  }

  let diff = toCamYaw - pathYaw;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return pathYaw + diff * faceWeight;
}

// ---------------------------------------------------------------------------
// Expanded Zone 3 Textures & Storytelling Props
// ---------------------------------------------------------------------------

function makeCobblestoneTexture(THREE) {
  const s = 512;
  const canvas = document.createElement('canvas');
  canvas.width = s;
  canvas.height = s;
  const ctx = canvas.getContext('2d');
  const rand = mulberry32(4409);

  ctx.fillStyle = '#9D8E78';
  ctx.fillRect(0, 0, s, s);

  const cx = s / 2;
  const cy = s / 2;
  // Concentric warm village square flagstones radiating outward
  for (let ring = 1; ring <= 11; ring++) {
    const rad = ring * 21.5;
    const count = Math.max(6, Math.round((2 * Math.PI * rad) / 34));
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + (ring % 2) * (Math.PI / count);
      const px = cx + Math.cos(a) * rad;
      const py = cy + Math.sin(a) * rad;
      const shade = 166 + (rand() - 0.5) * 42;
      const warm = (rand() - 0.35) * 20;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(a + Math.PI / 2);
      ctx.fillStyle = `rgb(${shade + warm}, ${shade + warm * 0.45}, ${shade - warm * 0.2})`;
      ctx.beginPath();
      ctx.roundRect(-14, -8.5, 28, 17, 5);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 250, 236, 0.16)';
      ctx.fillRect(-10, -6.5, 20, 3.5);
      ctx.restore();
    }
  }
  // Center medallion stone
  ctx.fillStyle = '#C9BBA3';
  ctx.beginPath();
  ctx.arc(cx, cy, 18, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeRadialFeatherAlpha(THREE, seed = 8812) {
  const s = 256;
  const canvas = document.createElement('canvas');
  canvas.width = s;
  canvas.height = s;
  const ctx = canvas.getContext('2d');
  const rand = mulberry32(seed);

  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, s, s);
  const g = ctx.createRadialGradient(s / 2, s / 2, s * 0.22, s / 2, s / 2, s * 0.49);
  g.addColorStop(0.0, '#FFFFFF');
  g.addColorStop(0.68, '#FFFFFF');
  g.addColorStop(0.86, '#777777');
  g.addColorStop(1.0, '#000000');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);

  for (let i = 0; i < 160; i++) {
    const a = rand() * Math.PI * 2;
    const r = s * (0.34 + rand() * 0.13);
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.42)' : 'rgba(0,0,0,0.48)';
    ctx.beginPath();
    ctx.arc(s / 2 + Math.cos(a) * r, s / 2 + Math.sin(a) * r, 5 + rand() * 9, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function buildMarketStall(THREE, matLib, awningColorA = 0xc93b3b, awningColorB = 0xf7eedc) {
  const g = new THREE.Group();
  const woodMat = matLib.materials.weatheredWood;
  const darkWoodMat = matLib.materials.darkTimber;
  const ironMat = matLib.materials.brushedIron;

  // Counter base
  const counter = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.86, 1.05), woodMat);
  counter.position.y = 0.43;
  counter.castShadow = true;
  counter.receiveShadow = true;
  g.add(counter);

  const top = new THREE.Mesh(new THREE.BoxGeometry(2.78, 0.09, 1.24), darkWoodMat);
  top.position.y = 0.89;
  top.castShadow = true;
  g.add(top);

  // Corner posts + iron bracket bands
  for (const px of [-1.22, 1.22]) {
    for (const pz of [-0.46, 0.46]) {
      const h = pz > 0 ? 2.15 : 2.55;
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.11, h, 0.11), darkWoodMat);
      post.position.set(px, h / 2, pz);
      post.castShadow = true;
      g.add(post);
      const collar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.14), ironMat);
      collar.position.set(px, 0.94, pz);
      g.add(collar);
    }
  }

  // Striped woven-cloth fabric awning + fluttering front fringe!
  const stripeCount = 8;
  const sw = 2.95 / stripeCount;
  const matA = matLib.makeWovenClothMaterial(awningColorA, { side: THREE.DoubleSide });
  const matB = matLib.makeWovenClothMaterial(awningColorB, { side: THREE.DoubleSide });
  const fringePivots = [];
  for (let i = 0; i < stripeCount; i++) {
    const mat = i % 2 === 0 ? matA : matB;
    const x = -1.475 + sw * (i + 0.5);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(sw, 0.04, 1.56), mat);
    strip.position.set(x, 2.38, 0.08);
    strip.rotation.x = 0.28;
    strip.castShadow = true;
    g.add(strip);

    const fp = new THREE.Group();
    fp.position.set(x, 2.15, 0.82);
    const flap = new THREE.Mesh(new THREE.BoxGeometry(sw - 0.01, 0.22, 0.025), mat);
    flap.position.y = -0.11;
    fp.add(flap);
    g.add(fp);
    fringePivots.push({ pivot: fp, phase: i * 0.65 });
  }

  // Wooden crates with glossy shiny apples, oranges, lemons & pears!
  const fruitColors = [0xd62828, 0xf27f21, 0xf4c430, 0x5ca638];
  for (let i = 0; i < 4; i++) {
    const bx = -0.88 + i * 0.58;
    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.42), woodMat);
    crate.position.set(bx, 1.00, 0.08);
    crate.castShadow = true;
    g.add(crate);
    const fMat = matLib.makeGlossyProduceMaterial(fruitColors[i], { roughness: 0.16 });
    for (let k = 0; k < 5; k++) {
      const fruit = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 10), fMat);
      fruit.position.set(
        bx + ((k % 3) - 1) * 0.11,
        1.10 + (k >= 3 ? 0.07 : 0),
        0.04 + (k >= 3 ? 0.06 : -0.06)
      );
      fruit.castShadow = true;
      g.add(fruit);
    }
  }
  g.userData.fringePivots = fringePivots;
  return g;
}

function buildStoneWell(THREE, matLib) {
  const g = new THREE.Group();
  const stoneMat = matLib.materials.roughStone;
  const woodMat = matLib.materials.darkTimber;
  const roofMat = matLib.materials.terracottaTile;
  const ironMat = matLib.materials.brushedIron;
  const brassMat = matLib.materials.polishedBrass;
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x248bc2,
    roughness: 0.08,
    metalness: 0.18,
    envMapIntensity: 1.6,
  });

  const wall = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.94, 0.78, 18), stoneMat);
  wall.position.y = 0.39;
  wall.castShadow = true;
  wall.receiveShadow = true;
  g.add(wall);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.10, 10, 24), stoneMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.78;
  g.add(rim);

  const water = new THREE.Mesh(new THREE.CircleGeometry(0.76, 18), waterMat);
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0.62;
  g.add(water);

  for (const sx of [-0.74, 0.74]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.75, 0.11), woodMat);
    post.position.set(sx, 1.56, 0);
    post.castShadow = true;
    g.add(post);
  }
  const spindle = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.55, 10), woodMat);
  spindle.rotation.z = Math.PI / 2;
  spindle.position.y = 1.66;
  g.add(spindle);
  // Brushed iron crank handle
  const crank = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.28, 0.04), ironMat);
  crank.position.set(0.86, 1.54, 0);
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.14, 8), brassMat);
  handle.rotation.z = Math.PI / 2;
  handle.position.set(0.93, 1.42, 0);
  g.add(crank, handle);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.28, 0.92, 4), roofMat);
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 2.66;
  roof.castShadow = true;
  g.add(roof);

  return g;
}

function buildBench(THREE, matLib) {
  const g = new THREE.Group();
  const woodMat = matLib.materials.weatheredWood;
  const ironMat = matLib.materials.brushedIron;
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.07, 0.44), woodMat);
  seat.position.y = 0.44;
  seat.castShadow = true;
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.36, 0.06), woodMat);
  back.position.set(0, 0.72, -0.19);
  back.rotation.x = -0.14;
  back.castShadow = true;
  g.add(seat, back);
  for (const lx of [-0.58, 0.58]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.44, 0.40), ironMat);
    leg.position.set(lx, 0.22, 0);
    g.add(leg);
  }
  return g;
}

// ---------------------------------------------------------------------------
// Scene Factory
// ---------------------------------------------------------------------------

export function createScene({ THREE, width, height }) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 140);

  // Base sunlit Storybook Village (Zones 1 & 2)
  const env = createStorybookEnvironment(THREE, { preset: 'makulay-day' });
  scene.add(env.group);
  const { textures, matLib } = env.builders;

  // Expanded Valley Group (seamless outer meadow + lower lane + Zone 3 village square)
  const valley = new THREE.Group();
  valley.name = 'expanded-village-valley';
  scene.add(valley);

  // Seamless wide grassy horizon skirt so high crane rises NEVER reveal void edges
  const outerGroundMat = new THREE.MeshStandardMaterial({
    color: 0x4b8732,
    roughness: 0.94,
    metalness: 0.0,
  });
  const outerSkirt = new THREE.Mesh(new THREE.CircleGeometry(61, 48), outerGroundMat);
  outerSkirt.rotation.x = -Math.PI / 2;
  outerSkirt.position.y = -0.025;
  outerSkirt.receiveShadow = true;
  valley.add(outerSkirt);

  // Extended winding dirt footpath continuing past base env (z = 4.5 .. +20.0)
  const extPts = [];
  for (let z = 4.5; z <= 20.5; z += 0.8) {
    const x = pathCenterX(z);
    extPts.push(new THREE.Vector3(x, groundHeight(x, z) + 0.012, z));
  }
  const pVerts = [];
  const pUVs = [];
  const extPathIdx = [];
  const extWidth = 1.66;
  for (let i = 0; i < extPts.length; i++) {
    const p = extPts[i];
    const next = extPts[Math.min(i + 1, extPts.length - 1)];
    const prev = extPts[Math.max(i - 1, 0)];
    const dir = next.clone().sub(prev).normalize();
    const perp = new THREE.Vector3(-dir.z, 0, dir.x);
    const l = p.clone().addScaledVector(perp, -extWidth * 0.5);
    const r = p.clone().addScaledVector(perp, extWidth * 0.5);
    pVerts.push(l.x, l.y, l.z, r.x, r.y, r.z);
    const v = i / (extPts.length - 1);
    pUVs.push(0, v, 1, v);
    if (i < extPts.length - 1) {
      const a = i * 2;
      extPathIdx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const extPathGeo = new THREE.BufferGeometry();
  extPathGeo.setAttribute('position', new THREE.Float32BufferAttribute(pVerts, 3));
  extPathGeo.setAttribute('uv', new THREE.Float32BufferAttribute(pUVs, 2));
  extPathGeo.setIndex(extPathIdx);
  extPathGeo.computeVertexNormals();
  const extPath = new THREE.Mesh(
    extPathGeo,
    new THREE.MeshStandardMaterial({
      map: textures.dirtTex,
      alphaMap: textures.pathAlphaTex,
      transparent: true,
      roughness: 0.94,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  extPath.receiveShadow = true;
  valley.add(extPath);

  // Zone 1 Hilltop Ridge Fences & Pines framing the spinning stone windmill
  valley.add(
    env.builders.createFenceRun([
      [-4.6, -15.8, -0.02],
      [-3.2, -16.4, 0.03],
      [-2.1, -16.8, -0.01],
    ])
  );
  valley.add(
    env.builders.createFenceRun([
      [1.8, -16.8, 0.02],
      [3.1, -16.4, -0.03],
      [4.6, -15.8, 0.02],
    ])
  );
  for (const [px, pz, ps] of [
    [-6.6, -18.8, 1.8],
    [5.8, -18.4, 1.72],
    [1.1, -20.8, 1.95],
    [-2.4, -21.2, 1.82],
  ]) {
    const pine = env.builders.createPineTree(ps);
    pine.position.set(px, groundHeight(px, pz) - 0.14, pz);
    valley.add(pine);
  }

  // Zone 3: Cobblestone Village Square Plaza with damp-crevice PBR contrast!
  const cobbleAlpha = makeRadialFeatherAlpha(THREE, 8812);
  const plazaMat = matLib.materials.cobblestone.clone();
  plazaMat.alphaMap = cobbleAlpha;
  plazaMat.transparent = true;
  plazaMat.polygonOffset = true;
  plazaMat.polygonOffsetFactor = -1;
  plazaMat.polygonOffsetUnits = -1;
  const plaza = new THREE.Mesh(new THREE.CircleGeometry(4.45, 36), plazaMat);
  plaza.rotation.x = -Math.PI / 2;
  plaza.scale.set(1.06, 0.94, 1);
  plaza.position.set(0.45, 0.015, 4.6);
  plaza.receiveShadow = true;
  valley.add(plaza);

  // Two additional half-timbered cottages framing Zone 3 wide outside the drone orbit corridor
  const occluders = [env.builders.windmill, env.builders.leftCottage, env.builders.rightCottage];

  const sqCottageL = env.builders.createCottage({ shutterColor: 0x24426e, scale: 0.96 });
  sqCottageL.name = 'square-cottage-left';
  sqCottageL.position.set(-7.6, groundHeight(-7.6, 4.6) - 0.12, 4.6);
  sqCottageL.rotation.y = 1.28;
  valley.add(sqCottageL);
  occluders.push(sqCottageL);

  const sqCottageR = env.builders.createCottage({ shutterColor: 0x7d3228, scale: 0.94 });
  sqCottageR.name = 'square-cottage-right';
  sqCottageR.position.set(7.9, groundHeight(7.9, 3.8) - 0.12, 3.8);
  sqCottageR.rotation.y = -1.24;
  valley.add(sqCottageR);
  occluders.push(sqCottageR);

  // Colorful market stall flanking lower-left square (woven cloth awning + glossy fruit!)
  const stall = buildMarketStall(THREE, matLib);
  stall.name = 'village-market-stall';
  stall.position.set(-4.9, groundHeight(-4.9, 8.6) - 0.02, 8.6);
  stall.rotation.y = 0.72;
  valley.add(stall);
  occluders.push(stall);

  // Storybook stone well flanking right side of square
  const well = buildStoneWell(THREE, matLib);
  well.name = 'village-stone-well';
  well.position.set(5.3, groundHeight(5.3, 1.3) - 0.02, 1.3);
  valley.add(well);
  occluders.push(well);

  // Village wooden bench & clustered props
  const bench = buildBench(THREE, matLib);
  bench.position.set(4.1, groundHeight(4.1, 7.6), 7.6);
  bench.rotation.y = -0.68;
  valley.add(bench);

  const barrelL = env.builders.createBarrel();
  barrelL.position.set(-5.6, groundHeight(-5.6, 5.9), 5.9);
  valley.add(barrelL);

  const logsR = env.builders.createFirewoodStack();
  logsR.position.set(5.8, groundHeight(5.8, 5.2), 5.2);
  logsR.rotation.y = -0.4;
  valley.add(logsR);

  // Vintage glowing lantern posts around square perimeter (wide clear of flight path)
  for (const [lx, lz] of [
    [-3.7, 2.5],
    [4.4, 6.2],
    [-3.4, 7.7],
    [3.8, 9.8],
  ]) {
    const lamp = env.builders.createStreetlamp();
    lamp.group.position.set(lx, groundHeight(lx, lz) - 0.02, lz);
    lamp.halo.material.opacity = 0.28; // Subtle daytime shimmer
    valley.add(lamp.group);
  }

  // Enclosing oak & pine ring along sides + south valley perimeter (zero void edges!)
  const valleyOaks = [
    [-9.6, 0.2, 1.38, 101],
    [9.8, -0.4, 1.44, 102],
    [-10.4, 9.2, 1.50, 103],
    [9.6, 8.6, 1.46, 104],
    [-8.2, -5.8, 1.35, 105],
    [8.4, -6.8, 1.42, 106],
    [-6.6, 13.8, 1.55, 107],
    [7.2, 13.4, 1.52, 108],
  ];
  for (const [tx, tz, ts, seed] of valleyOaks) {
    const oak = env.builders.createOakTree(seed, ts);
    oak.position.set(tx, groundHeight(tx, tz) - 0.14, tz);
    valley.add(oak);
  }
  for (const [px, pz, ps] of [
    [-13.5, -10.2, 1.65],
    [13.2, -10.8, 1.72],
    [-13.2, 4.2, 1.62],
    [13.8, 3.8, 1.68],
    [-11.8, -2.8, 1.55],
    [11.6, -3.5, 1.52],
  ]) {
    const pine = env.builders.createPineTree(ps);
    pine.position.set(px, groundHeight(px, pz) - 0.14, pz);
    valley.add(pine);
  }

  // Extra Zone 3 wildflowers flanking the lower meadow & square edges
  const randFl = mulberry32(6012);
  const flCount = 180;
  const dummy = new THREE.Object3D();
  const stemGeo = new THREE.CylinderGeometry(0.009, 0.012, 0.16, 5);
  stemGeo.translate(0, 0.08, 0);
  const stems = new THREE.InstancedMesh(
    stemGeo,
    new THREE.MeshStandardMaterial({ color: 0x2f6b22, roughness: 0.85 }),
    flCount
  );
  const petalGeo = new THREE.SphereGeometry(0.032, 7, 5);
  petalGeo.scale(1.15, 0.42, 0.82);
  const petals = new THREE.InstancedMesh(
    petalGeo,
    new THREE.MeshStandardMaterial({ roughness: 0.5 }),
    flCount * 5
  );
  const centerGeo = new THREE.SphereGeometry(0.022, 6, 5);
  centerGeo.scale(1, 0.55, 1);
  const centers = new THREE.InstancedMesh(
    centerGeo,
    new THREE.MeshStandardMaterial({ color: 0xf7cf3c, roughness: 0.5 }),
    flCount
  );
  const flPalette = [
    new THREE.Color(0xe54b4b),
    new THREE.Color(0xf4c430),
    new THREE.Color(0x9b5de5),
    new THREE.Color(0xf2842d),
    new THREE.Color(0xf270a1),
    new THREE.Color(0xfff7e6),
  ];
  let fIdx = 0;
  let pIdx = 0;
  for (let i = 0; i < 650 && fIdx < flCount; i++) {
    const z = 1.6 + randFl() * 11.5;
    const x = (randFl() - 0.5) * 14.0;
    // Keep cobblestones and walking lane clean
    if (Math.hypot((x - 0.45) / 4.2, (z - 4.6) / 3.7) < 0.88) continue;
    if (Math.abs(x - pathCenterX(z)) < 1.15) continue;
    const y = groundHeight(x, z);
    const s = 0.78 + randFl() * 0.65;
    const yaw = randFl() * Math.PI * 2;
    const col = flPalette[Math.floor(randFl() * flPalette.length)];
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, yaw, 0);
    dummy.scale.setScalar(s);
    dummy.updateMatrix();
    stems.setMatrixAt(fIdx, dummy.matrix);
    const hy = y + 0.165 * s;
    dummy.position.set(x, hy, z);
    dummy.updateMatrix();
    centers.setMatrixAt(fIdx, dummy.matrix);
    for (let k = 0; k < 5; k++) {
      const ang = yaw + (k * Math.PI * 2) / 5;
      dummy.position.set(x + Math.cos(ang) * 0.036 * s, hy - 0.004 * s, z + Math.sin(ang) * 0.036 * s);
      dummy.rotation.set(0, -ang, 0);
      dummy.updateMatrix();
      petals.setMatrixAt(pIdx, dummy.matrix);
      petals.setColorAt(pIdx, col);
      pIdx++;
    }
    fIdx++;
  }
  stems.count = fIdx;
  centers.count = fIdx;
  petals.count = pIdx;
  stems.instanceMatrix.needsUpdate = true;
  centers.instanceMatrix.needsUpdate = true;
  petals.instanceMatrix.needsUpdate = true;
  if (petals.instanceColor) petals.instanceColor.needsUpdate = true;
  valley.add(stems, petals, centers);

  // Hero + Moving Contact Shadow attached beneath his soles (lifted cleanly above cobblestones)
  const hero = createStorybookStickman(THREE);
  const contactAO = createGroundContactAO(THREE, 0.022);
  contactAO.scale.set(1.18, 1.0, 1.18);
  hero.root.add(contactAO);
  scene.add(hero.root);

  env.applyToScene(scene, hero);

  // Widen sun shadow frustum slightly to embrace the expanded village square
  const lightGroup = scene.children.find((c) => c.userData?.isStorybookLighting);
  if (lightGroup) {
    for (const l of lightGroup.children) {
      if (l.isDirectionalLight && l.castShadow) {
        l.position.set(7.5, 13.5, 9.0);
        l.shadow.camera.left = -15;
        l.shadow.camera.right = 15;
        l.shadow.camera.top = 15;
        l.shadow.camera.bottom = -15;
        l.shadow.camera.far = 42;
        l.shadow.camera.updateProjectionMatrix();
      }
    }
  }

  // Hero expression timeline synchronized to drone beats
  const exprTimeline = [
    { t: 0.0, expr: 'happy', blend: 0.0 },
    { t: 4.5, expr: 'talk', blend: 0.22 },
    { t: 5.75, expr: 'wink', blend: 0.18 },
    { t: 6.7, expr: 'joyClosed', blend: 0.20 },
    { t: 7.75, expr: 'surprised', blend: 0.18 },
    { t: 8.55, expr: 'determined', blend: 0.20 },
    { t: 9.65, expr: 'happy', blend: 0.24 },
    { t: 10.6, expr: 'joyClosed', blend: 0.28 },
  ];

  // Single Unbroken 12.0s Continuous Drone Track (ZERO CUTS!)
  const cameraTrack = createCameraTrack({
    actors: {
      hero: (t) => heroPosAt(t),
    },
    anchors: {
      windmill: [-0.35, 0.08, -16.8],
      square: [0.45, 0.0, 4.6],
      cottageL: [-2.95, 0.0, -9.2],
      cottageR: [2.75, 0.0, -10.2],
    },
    segments: [
      {
        name: 'storybook-village-oner',
        keys: [
          // Beat 1 (0.0 - 2.0s): High Windmill Sail Reveal -> Cottages & Valley Pullback
          [0.0, anchor('windmill', [2.85, 6.25, 8.8]), anchor('windmill', [-0.25, 4.95, 0.45]), 50, 0.0],
          [0.9, anchor('windmill', [2.25, 6.05, 10.6]), anchor('windmill', [-0.15, 3.85, 3.8]), 52, 0.014],
          [1.55, [1.65, 5.15, -4.4], [-0.1, 2.35, -12.6], 52, 0.022],

          // Beat 2 (2.0 - 4.5s): Banked Sweep Around Meadow onto Walking Hero (Windmill Behind!)
          [2.4, [2.45, 4.25, -0.9], actor('hero', [0, 1.18, -0.35]), 50, -0.026],
          [3.15, [2.95, 2.35, 1.85], actor('hero', [0, 1.18, -0.25]), 48, -0.024],
          [4.5, actor('hero', [2.65, 1.62, 2.85]), actor('hero', [0, 1.14, 0.0]), 46, -0.012],

          // Beat 3 (4.5 - 7.5s): Lead-Follow & Fence-Free 180° Orbit (Right -> Front -> Left)
          [5.35, actor('hero', [1.45, 1.44, 3.75]), actor('hero', [0, 1.14, 0.0]), 46, -0.004],
          [6.15, actor('hero', [-0.25, 1.38, 3.95]), actor('hero', [0, 1.14, 0.0]), 46, 0.006],
          [6.9, actor('hero', [-2.15, 1.44, 3.35]), actor('hero', [0, 1.15, 0.0]), 46, 0.016],
          [7.55, actor('hero', [-3.15, 1.38, 2.25]), actor('hero', [0, 1.15, 0.0]), 46, 0.018],

          // Beat 4 (7.5 - 9.8s): Low-Angle Dynamic Push-In Above Wildflowers
          [8.35, actor('hero', [-1.25, 0.96, 3.65]), actor('hero', [0, 1.16, 0.0]), 44, 0.014],
          [9.05, actor('hero', [-0.18, 0.94, 3.55]), actor('hero', [0, 1.18, 0.0]), 44, 0.0],
          [9.65, actor('hero', [0.22, 1.08, 3.85]), actor('hero', [0, 1.16, -0.8]), 45, -0.010],

          // Beat 5 (9.8 - 12.0s): Epic Finale Crane Rise Revealing Entire Valley
          [10.75, actor('hero', [0.85, 3.95, 7.8]), [0.05, 1.68, -4.0], 50, -0.014],
          [12.0, actor('hero', [0.55, 9.25, 13.8]), [0.0, 2.15, -6.5], 56, 0.0],
        ],
      },
    ],
  });

  function renderAt(t = 0) {
    const clampedT = Math.max(0, Math.min(DURATION, Number(t) || 0));
    env.update(clampedT);
    if (stall.userData.fringePivots) {
      for (const fp of stall.userData.fringePivots) {
        fp.pivot.rotation.x = Math.sin(clampedT * 3.1 + fp.phase) * 0.14;
      }
    }

    // Evaluate continuous drone camera first so hero face subtly tracks viewer in key beats
    const camState = applyCamera(camera, cameraTrack.camAt(clampedT));

    const [hx, hy, hz] = heroPosAt(clampedT);
    const walkSpeed = heroSpeedAt(clampedT);
    const walkBlend = clamp01(walkSpeed / 0.85);
    const stridePhase = clampedT * 7.8;

    hero.root.position.set(hx, hy, hz);
    hero.root.rotation.y = heroYawAt(clampedT, camState.pos);

    const { hips, spine, neck, headGroup, leftArm, rightArm, leftLeg, rightLeg } = hero.joints;

    // Reset FK pose cleanly for pure deterministic evaluation
    hips.position.y = hero.hipHeight + Math.abs(Math.sin(stridePhase)) * 0.042 * walkBlend;
    hips.rotation.set(0, Math.sin(stridePhase) * 0.08 * walkBlend, Math.sin(stridePhase) * 0.03 * walkBlend);
    spine.rotation.set(0.03 * walkBlend + Math.sin(clampedT * 2.4) * 0.015, -Math.sin(stridePhase) * 0.09 * walkBlend, 0);
    neck.rotation.set(0, 0, 0);
    headGroup.rotation.set(0, 0, 0);
    headGroup.scale.set(1, 1, 1);

    // Leg FK walk cycle (grounded stance + snappy lifted swing)
    const lSwing = Math.sin(stridePhase) * 0.52 * walkBlend;
    const rSwing = -Math.sin(stridePhase) * 0.52 * walkBlend;
    const lKnee = Math.max(0, -Math.cos(stridePhase)) * 0.56 * walkBlend;
    const rKnee = Math.max(0, Math.cos(stridePhase)) * 0.56 * walkBlend;

    leftLeg.hip.rotation.set(lSwing, 0, 0);
    rightLeg.hip.rotation.set(rSwing, 0, 0);
    leftLeg.knee.rotation.set(lKnee, 0, 0);
    rightLeg.knee.rotation.set(rKnee, 0, 0);

    // Arm choreography matched to camera story beats
    if (clampedT < 4.5) {
      // Cheerful wave greeting the descending drone!
      const wave = Math.sin(clampedT * 8.2) * 0.22;
      rightArm.shoulder.rotation.set(-0.18, 0, 1.48 + wave);
      rightArm.elbow.rotation.set(-0.18, 0, 0.94 + wave * 0.35);
      leftArm.shoulder.rotation.set(-lSwing * 0.85, 0, -0.34 - 0.1 * Math.abs(Math.sin(stridePhase)) * walkBlend);
      leftArm.elbow.rotation.set(-0.24 - 0.25 * walkBlend, 0, -0.18);
    } else if (clampedT < 7.6) {
      // Expressive storytelling stroll across the village orbit
      const talkGest = Math.sin(clampedT * 6.5) * 0.18;
      rightArm.shoulder.rotation.set(-0.34 + talkGest * 0.4, 0, 1.05 + talkGest);
      rightArm.elbow.rotation.set(-0.30, 0, 0.92);
      leftArm.shoulder.rotation.set(rSwing * 0.75, 0, -0.52);
      leftArm.elbow.rotation.set(-0.28, 0, -0.45);
    } else if (clampedT < 8.55) {
      // Low-angle surprised beat!
      rightArm.shoulder.rotation.set(-0.22, 0, 1.38);
      rightArm.elbow.rotation.set(-0.24, 0, 1.05);
      leftArm.shoulder.rotation.set(-0.22, 0, -1.38);
      leftArm.elbow.rotation.set(-0.24, 0, -1.05);
    } else if (clampedT < 9.65) {
      // Playful determined flourish
      rightArm.shoulder.rotation.set(-0.42, 0, 1.18);
      rightArm.elbow.rotation.set(-0.35, 0, 0.86);
      leftArm.shoulder.rotation.set(-0.22, 0, -0.78);
      leftArm.elbow.rotation.set(-0.26, 0, -0.82);
    } else {
      // Epic finale two-handed wave up to rising crane drone!
      const wave = Math.sin(clampedT * 9.0) * 0.24;
      rightArm.shoulder.rotation.set(-0.20, 0, 1.56 + wave);
      rightArm.elbow.rotation.set(-0.16, 0, 0.92);
      leftArm.shoulder.rotation.set(-0.20, 0, -1.56 - wave);
      leftArm.elbow.rotation.set(-0.16, 0, -0.92);
    }

    // Expression & gaze timeline
    const exprState = evaluateExpressionTimeline(exprTimeline, clampedT);
    hero.applyExpression(exprState, clampedT, { applyHeadMotion: true });

    // Subtle lift toward rising drone during finale
    if (clampedT > 9.8) {
      headGroup.rotation.x -= 0.14 * smoothstep01((clampedT - 9.8) / 1.4);
    }

    return camState;
  }

  function getCaptionAt(t = 0) {
    let label = '';
    if (t < 2.2) label = 'HILLTOP WINDMILL';
    else if (t < 4.5) label = 'DRONE DESCENT';
    else if (t < 7.5) label = '180° VILLAGE ORBIT';
    else if (t < 9.8) label = 'LOW-ANGLE PUSH';
    else label = 'VALLEY CRANE RISE';

    return {
      type: 'banner',
      title: '',
      subtitle: label,
      subtitleScale: 0.68,
    };
  }

  function audit(times = null) {
    const sampleTimes = times || [0, 0.9, 1.5, 2.4, 3.15, 4.5, 5.35, 6.15, 6.9, 7.55, 8.35, 9.05, 9.65, 10.75, 11.5, 12];
    const windmillSamples = sampleTimes.filter((t) => t < 2.0);
    const heroSamples = sampleTimes.filter((t) => t >= 2.0);

    const a1 = windmillSamples.length
      ? auditCameraTrack({
          track: cameraTrack,
          scene,
          THREE,
          camera,
          subjectAt: () => ({ base: [-0.35, 2.2, -16.8], height: 5.5 }),
          times: windmillSamples,
          occluders: occluders.filter((o) => o !== env.builders.windmill),
          groundHeightFn: groundHeight,
          minClearance: 0.35,
          minSubjectHeightRatio: 0.06,
          maxSubjectHeightRatio: 0.95,
        })
      : { ok: true, samples: [], issues: [], summary: { minClearance: Infinity, maxSpeed: 0 } };

    const a2 = heroSamples.length
      ? auditCameraTrack({
          track: cameraTrack,
          scene,
          THREE,
          camera,
          subjectAt: (t) => ({ base: heroPosAt(t), height: 1.85 }),
          times: heroSamples,
          occluders,
          groundHeightFn: groundHeight,
          minClearance: 0.35,
          minSubjectHeightRatio: 0.06,
          maxSubjectHeightRatio: 0.92,
        })
      : { ok: true, samples: [], issues: [], summary: { minClearance: Infinity, maxSpeed: 0 } };

    const issues = [...a1.issues, ...a2.issues];
    return {
      ok: issues.length === 0,
      summary: {
        sampleCount: a1.samples.length + a2.samples.length,
        issueCount: issues.length,
        segmentCount: cameraTrack.segments.length,
        minClearance: Number(Math.min(a1.summary.minClearance, a2.summary.minClearance).toFixed(3)),
        maxSpeed: Number(Math.max(a1.summary.maxSpeed, a2.summary.maxSpeed).toFixed(3)),
      },
      samples: [...a1.samples, ...a2.samples],
      issues,
    };
  }

  return {
    scene,
    camera,
    renderAt,
    getCaptionAt,
    audit,
    meta: {
      duration: DURATION,
      fps: 30,
      width,
      height,
      style: 'storybook-toon-stickman-drone-showcase',
      cuts: 0,
    },
  };
}
