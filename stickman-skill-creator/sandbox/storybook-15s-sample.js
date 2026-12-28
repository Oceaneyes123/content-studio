/**
 * Storybook Toon Stickman — 15-Second Vertical Sample Showcase (9:16, 30 fps)
 * Demonstrates:
 *   Beat 1 (0.0–4.0s):  Daylight ("Makulay") establishing swoop -> hero intro wave
 *   Beat 2 (4.0–8.5s):  Grounded FK walk along dirt path, animated talk & signature wink
 *   Beat 3 (8.5–13.0s): Magical transition flash -> Cozy Snowy Night ("Malambot ang Ilaw")
 *                       with draped warm fairy lights, falling snow, amber windows & cyan rim
 *   Beat 4 (13.0–15.0s): Finale hero lockup with "STORYBOOK 3D" title banner
 *
 * Contract: export createScene({ THREE, width, height }) ->
 *   { scene, camera, renderAt, getCaptionAt, meta: { duration, fps, width, height } }
 * Determinism: pure function of `t` (seconds), seeded PRNG only, zero rAF/Date.now().
 */

import {
  mulberry32,
  createStorybookStickman,
  pathCenterX,
  groundHeight,
  buildSkyDome,
  buildCloudCluster,
  buildCottage,
  buildWindmill,
  buildTree,
  buildFenceRun,
  makeGrassTexture,
  makeDirtTexture,
  makeRoofTileTexture,
  makeStoneWallTexture,
  makeStuccoTexture,
} from './storybook-toon-stickman.js';

const DURATION = 15.0;
const FPS = 30;
const TRANSITION_T = 8.5;

// ---------------------------------------------------------------------------
// Deterministic Easing & Helpers
// ---------------------------------------------------------------------------

function clamp01(x) {
  return Math.max(0, Math.min(1, x));
}

function lerp(a, b, u) {
  return a + (b - a) * u;
}

function lerpVec3(out, a, b, u) {
  out[0] = lerp(a[0], b[0], u);
  out[1] = lerp(a[1], b[1], u);
  out[2] = lerp(a[2], b[2], u);
  return out;
}

function easeInOutCubic(x) {
  const u = clamp01(x);
  return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
}

function easeOutCubic(x) {
  const u = clamp01(x);
  return 1 - Math.pow(1 - u, 3);
}

function popScale(elapsed, dur = 0.12) {
  if (elapsed < 0) return 0.85;
  if (elapsed >= dur) return 1.0;
  const u = elapsed / dur;
  // Crisp bounce: 0.85 -> 1.08 (at 60%) -> 1.0
  if (u < 0.6) {
    const k = easeOutCubic(u / 0.6);
    return lerp(0.85, 1.08, k);
  }
  const k = easeInOutCubic((u - 0.6) / 0.4);
  return lerp(1.08, 1.0, k);
}

function smoothstep(edge0, edge1, x) {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

// ---------------------------------------------------------------------------
// Word-Pop Caption & Banner Timeline
// ---------------------------------------------------------------------------

const WORD_CUES = [
  // Beat 1 — Daylight Hero Intro
  { start: 0.3, end: 1.1, text: 'Meet' },
  { start: 1.1, end: 1.8, text: 'your' },
  { start: 1.8, end: 2.6, text: '3D' },
  { start: 2.6, end: 3.8, text: 'Stickman!' },
  // Beat 2 — Walk, Talk & Signature Wink
  { start: 4.1, end: 5.0, text: 'Crisp' },
  { start: 5.0, end: 5.9, text: 'outlines,' },
  { start: 5.9, end: 6.8, text: 'smooth' },
  { start: 6.8, end: 7.6, text: '3D' },
  { start: 7.6, end: 8.4, text: 'motion!' },
  // Beat 3 — Cozy Snowy Night
  { start: 8.8, end: 9.7, text: 'Daylight' },
  { start: 9.7, end: 10.5, text: 'to' },
  { start: 10.5, end: 11.4, text: 'cozy' },
  { start: 11.4, end: 12.2, text: 'night' },
  { start: 12.2, end: 12.9, text: 'magic!' },
];

function getCaptionAt(t) {
  if (t >= 13.0) {
    const el = t - 13.0;
    const titleScale = popScale(el, 0.24);
    const subScale = popScale(Math.max(0, el - 0.14), 0.22);
    return {
      type: 'banner',
      title: 'STORYBOOK\n3D',
      subtitle: 'BUILT WITH CODE',
      elapsed: el,
      scale: titleScale,
      subtitleScale: el < 0.14 ? 0.01 : subScale,
    };
  }
  for (const cue of WORD_CUES) {
    if (t >= cue.start && t < cue.end) {
      const elapsed = t - cue.start;
      return {
        type: 'word',
        text: cue.text,
        start: cue.start,
        end: cue.end,
        elapsed,
        scale: popScale(elapsed, 0.12),
      };
    }
  }
  return null;
}

// ---------------------------------------------------------------------------
// Night Mode Procedural Textures (Snow, Path, Glow Sprites)
// ---------------------------------------------------------------------------

function makeSnowTexture(THREE) {
  const s = 512;
  const canvas = document.createElement('canvas');
  canvas.width = s;
  canvas.height = s;
  const ctx = canvas.getContext('2d');
  const rand = mulberry32(9901);

  ctx.fillStyle = '#CFE1F6';
  ctx.fillRect(0, 0, s, s);

  for (let i = 0; i < 620; i++) {
    const x = rand() * s;
    const y = rand() * s;
    const r = 10 + rand() * 34;
    const pick = rand();
    ctx.fillStyle =
      pick < 0.42
        ? 'rgba(148, 178, 218, 0.26)'
        : pick < 0.8
        ? 'rgba(232, 243, 255, 0.34)'
        : 'rgba(182, 206, 238, 0.24)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Tiny soft snow sparkle grains
  for (let i = 0; i < 420; i++) {
    const x = rand() * s;
    const y = rand() * s;
    ctx.fillStyle = rand() > 0.3 ? 'rgba(255,255,255,0.62)' : 'rgba(170,205,255,0.5)';
    ctx.fillRect(x, y, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  tex.needsUpdate = true;
  return tex;
}

function makeSnowPathTexture(THREE) {
  const s = 512;
  const canvas = document.createElement('canvas');
  canvas.width = s;
  canvas.height = s;
  const ctx = canvas.getContext('2d');
  const rand = mulberry32(4417);

  ctx.fillStyle = '#9FB6D4';
  ctx.fillRect(0, 0, s, s);

  for (let i = 0; i < 480; i++) {
    const x = rand() * s;
    const y = rand() * s;
    const r = 8 + rand() * 24;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(130, 152, 186, 0.32)' : 'rgba(210, 226, 246, 0.26)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let i = 0; i < 200; i++) {
    const x = rand() * s;
    const y = rand() * s;
    const r = 1.4 + rand() * 3.0;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(110, 128, 160, 0.55)' : 'rgba(225, 238, 255, 0.48)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 8);
  tex.needsUpdate = true;
  return tex;
}

function makeRadialGlowTexture(THREE, innerRgba, midRgba, outerRgba = 'rgba(0,0,0,0)') {
  const s = 128;
  const canvas = document.createElement('canvas');
  canvas.width = s;
  canvas.height = s;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(s / 2, s / 2, 1, s / 2, s / 2, s / 2);
  g.addColorStop(0.0, innerRgba);
  g.addColorStop(0.32, midRgba);
  g.addColorStop(1.0, outerRgba);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeMoonTexture(THREE) {
  const s = 256;
  const canvas = document.createElement('canvas');
  canvas.width = s;
  canvas.height = s;
  const ctx = canvas.getContext('2d');
  const cx = s / 2;
  const cy = s / 2;

  // Soft atmospheric halo
  const halo = ctx.createRadialGradient(cx, cy, s * 0.16, cx, cy, s * 0.49);
  halo.addColorStop(0.0, 'rgba(225, 240, 255, 0.95)');
  halo.addColorStop(0.42, 'rgba(170, 205, 255, 0.34)');
  halo.addColorStop(1.0, 'rgba(110, 150, 230, 0.0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, s, s);

  // Crisp luminous disc
  ctx.fillStyle = '#EEF5FF';
  ctx.beginPath();
  ctx.arc(cx, cy, s * 0.21, 0, Math.PI * 2);
  ctx.fill();

  // Gentle crater tint
  ctx.fillStyle = 'rgba(162, 185, 224, 0.35)';
  ctx.beginPath();
  ctx.arc(cx - 12, cy - 8, 12, 0, Math.PI * 2);
  ctx.arc(cx + 15, cy + 11, 8, 0, Math.PI * 2);
  ctx.arc(cx + 6, cy - 16, 6, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// ---------------------------------------------------------------------------
// Fairy Lights, Stars, Snow & Sparkle Burst
// ---------------------------------------------------------------------------

function buildFairyLightStrings(THREE) {
  const group = new THREE.Group();
  const wireMat = new THREE.MeshBasicMaterial({ color: 0x1a1e2e });
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x3b271e, roughness: 0.85 });
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfff5d4 });
  const glowTex = makeRadialGlowTexture(
    THREE,
    'rgba(255, 244, 200, 0.95)',
    'rgba(255, 198, 92, 0.48)',
    'rgba(255, 165, 50, 0.0)'
  );
  const glowMat = new THREE.SpriteMaterial({
    map: glowTex,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const bulbGeo = new THREE.SphereGeometry(0.052, 10, 8);
  const bulbs = [];

  const strands = [
    // Strand 1 frames right above the hero cleanly in Beats 3 & 4
    { a: [-2.25, 2.86, -0.55], b: [2.25, 2.86, -0.55], sag: 0.42, count: 13, posts: true },
    // Strand 2 arcs midground across the village path
    { a: [-2.75, 3.25, -3.55], b: [2.75, 3.25, -3.55], sag: 0.52, count: 14, posts: true },
    // Strand 3 drapes directly between the two glowing storybook cottages
    { a: [-2.25, 3.15, -7.2], b: [2.15, 3.15, -7.2], sag: 0.50, count: 13, posts: false },
  ];

  for (let si = 0; si < strands.length; si++) {
    const s = strands[si];
    const p0 = new THREE.Vector3(...s.a);
    const p2 = new THREE.Vector3(...s.b);
    const p1 = p0.clone().add(p2).multiplyScalar(0.5);
    p1.y -= s.sag;
    const curve = new THREE.QuadraticBezierCurve3(p0, p1, p2);

    const wireGeo = new THREE.TubeGeometry(curve, 24, 0.014, 6, false);
    const wire = new THREE.Mesh(wireGeo, wireMat);
    group.add(wire);

    if (s.posts) {
      for (const end of [p0, p2]) {
        const gy = groundHeight(end.x, end.z);
        const h = end.y - gy + 0.14;
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.068, h, 8), poleMat);
        post.position.set(end.x, gy + h / 2 - 0.06, end.z);
        group.add(post);
      }
    }

    for (let i = 1; i < s.count; i++) {
      const u = i / s.count;
      const pt = curve.getPoint(u);
      const bulb = new THREE.Mesh(bulbGeo, bulbMat);
      bulb.position.set(pt.x, pt.y - 0.045, pt.z);
      group.add(bulb);

      const halo = new THREE.Sprite(glowMat.clone());
      halo.position.set(pt.x, pt.y - 0.045, pt.z);
      halo.scale.set(0.56, 0.56, 1);
      group.add(halo);
      bulbs.push({ halo, phase: si * 1.9 + i * 0.72, baseScale: 0.54 + (i % 3) * 0.05 });
    }
  }

  // Two subtle warm PointLights for cozy amber window/fairy bounce on hero & snow
  const nearLight = new THREE.PointLight(0xffbe68, 0.0, 12, 1.5);
  nearLight.position.set(0, 2.5, -0.5);
  group.add(nearLight);

  const midLight = new THREE.PointLight(0xffaa4c, 0.0, 16, 1.4);
  midLight.position.set(0, 2.7, -5.2);
  group.add(midLight);

  group.visible = false;
  return { group, bulbs, nearLight, midLight };
}

function buildStarfield(THREE) {
  const rand = mulberry32(771122);
  const count = 260;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const theta = rand() * Math.PI * 2;
    const phi = Math.acos(0.18 + rand() * 0.80); // upper dome
    const r = 52;
    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.cos(phi);
    positions[i * 3 + 2] = -Math.abs(r * Math.sin(phi) * Math.sin(theta)) - 4;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const starTex = makeRadialGlowTexture(
    THREE,
    'rgba(255, 255, 255, 1.0)',
    'rgba(210, 232, 255, 0.55)',
    'rgba(180, 210, 255, 0.0)'
  );
  const mat = new THREE.PointsMaterial({
    map: starTex,
    size: 0.72,
    sizeAttenuation: true,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    color: 0xeef5ff,
  });
  const stars = new THREE.Points(geo, mat);
  stars.visible = false;
  return { stars, mat };
}

function buildSnowSystem(THREE) {
  const rand = mulberry32(55102);
  const count = 240;
  const positions = new Float32Array(count * 3);
  const seeds = [];
  for (let i = 0; i < count; i++) {
    const x0 = (rand() - 0.5) * 14.0;
    const y0 = rand() * 8.5;
    const z0 = -10.5 + rand() * 15.8;
    const speed = 0.65 + rand() * 0.75;
    const swayFreq = 0.7 + rand() * 1.1;
    const swayPhase = rand() * Math.PI * 2;
    const swayAmp = 0.16 + rand() * 0.34;
    seeds.push({ x0, y0, z0, speed, swayFreq, swayPhase, swayAmp });
    positions[i * 3] = x0;
    positions[i * 3 + 1] = y0;
    positions[i * 3 + 2] = z0;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const flakeTex = makeRadialGlowTexture(
    THREE,
    'rgba(255, 255, 255, 0.95)',
    'rgba(220, 238, 255, 0.55)',
    'rgba(200, 225, 255, 0.0)'
  );
  const mat = new THREE.PointsMaterial({
    map: flakeTex,
    size: 0.145,
    sizeAttenuation: true,
    transparent: true,
    depthWrite: false,
    opacity: 0.88,
  });
  const points = new THREE.Points(geo, mat);
  points.visible = false;

  function update(t) {
    const pos = geo.attributes.position.array;
    const wrapH = 8.5;
    for (let i = 0; i < count; i++) {
      const s = seeds[i];
      const y = (((s.y0 - t * s.speed) % wrapH) + wrapH) % wrapH;
      pos[i * 3] = s.x0 + Math.sin(t * s.swayFreq + s.swayPhase) * s.swayAmp;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = s.z0 + Math.cos(t * s.swayFreq * 0.72 + s.swayPhase) * s.swayAmp * 0.5;
    }
    geo.attributes.position.needsUpdate = true;
  }

  return { points, update };
}

function buildSparkleBurst(THREE) {
  const rand = mulberry32(314159);
  const group = new THREE.Group();
  const geo = new THREE.OctahedronGeometry(0.064, 0);
  const goldMat = new THREE.MeshBasicMaterial({ color: 0xffe57f, transparent: true, depthWrite: false });
  const iceMat = new THREE.MeshBasicMaterial({ color: 0xaee4ff, transparent: true, depthWrite: false });
  const items = [];
  for (let i = 0; i < 26; i++) {
    const m = new THREE.Mesh(geo, i % 2 === 0 ? goldMat : iceMat);
    const ang = (i / 26) * Math.PI * 2 + (rand() - 0.5) * 0.25;
    const speed = 1.2 + rand() * 1.45;
    // Fan sparkles outward in a clean ring framing the hero (never blocking eyes/face)
    const dir = new THREE.Vector3(
      Math.cos(ang) * 1.05,
      Math.sin(ang) * 0.92 + 0.12,
      (rand() - 0.5) * 0.35 - 0.25
    ).normalize();
    group.add(m);
    items.push({ mesh: m, dir, speed, rotSpeed: 3.5 + rand() * 5.5, scaleBase: 0.72 + rand() * 0.78 });
  }
  group.visible = false;

  function update(t, heroPos) {
    const dt = t - (TRANSITION_T - 0.08);
    if (dt < 0 || dt > 0.68) {
      group.visible = false;
      return;
    }
    group.visible = true;
    group.position.set(heroPos.x, 1.08, heroPos.z);
    const u = dt / 0.68;
    const radiusMul = easeOutCubic(u);
    const fade = u < 0.22 ? u / 0.22 : 1.0 - smoothstep(0.22, 1.0, u);
    goldMat.opacity = fade;
    iceMat.opacity = fade;
    for (const it of items) {
      it.mesh.position.copy(it.dir).multiplyScalar(0.58 + radiusMul * it.speed);
      it.mesh.rotation.set(dt * it.rotSpeed, dt * it.rotSpeed * 1.3, 0);
      it.mesh.scale.setScalar(it.scaleBase * (0.35 + fade * 0.9));
    }
  }

  return { group, update };
}

// ---------------------------------------------------------------------------
// Build Full Toggleable Storybook Village Environment
// ---------------------------------------------------------------------------

function buildVillage(THREE) {
  const env = new THREE.Group();
  const rand = mulberry32(202604);

  const grassTex = makeGrassTexture(THREE);
  const snowTex = makeSnowTexture(THREE);
  const dirtTex = makeDirtTexture(THREE);
  const snowPathTex = makeSnowPathTexture(THREE);
  const roofTex = makeRoofTileTexture(THREE);
  const stoneTex = makeStoneWallTexture(THREE);
  const stuccoTex = makeStuccoTexture(THREE);

  const skyDome = buildSkyDome(THREE);
  env.add(skyDome);

  // Soft glowing full moon for Night mood
  const moonSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: makeMoonTexture(THREE),
      transparent: true,
      depthWrite: false,
    })
  );
  moonSprite.position.set(-2.2, 8.6, -28);
  moonSprite.scale.set(4.8, 4.8, 1);
  moonSprite.visible = false;
  env.add(moonSprite);

  const { stars, mat: starMat } = buildStarfield(THREE);
  env.add(stars);

  // Fluffy drifting clouds (daylight only — indigo dusk sky showcases stars & moon)
  const clouds = [];
  const cloudSpots = [
    [-6.5, 11.5, -24, 1.35],
    [5.8, 12.6, -26, 1.5],
    [-1.2, 13.8, -32, 1.2],
    [11.5, 10.5, -22, 1.1],
  ];
  for (const [cx, cy, cz, cs] of cloudSpots) {
    const cloud = buildCloudCluster(THREE, rand, cs);
    cloud.position.set(cx, cy, cz);
    env.add(cloud);
    clouds.push({ cloud, baseX: cx, speed: 0.14 + rand() * 0.12 });
  }

  // Terrain (swap day grass <-> night snow)
  const terrainGeo = new THREE.PlaneGeometry(46, 46, 68, 68);
  terrainGeo.rotateX(-Math.PI / 2);
  const posAttr = terrainGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    posAttr.setY(i, groundHeight(x, z));
  }
  terrainGeo.computeVertexNormals();
  const dayTerrainMat = new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.92, metalness: 0.0 });
  const nightTerrainMat = new THREE.MeshStandardMaterial({
    map: snowTex,
    color: 0x9eb8df,
    roughness: 0.88,
    metalness: 0.0,
    emissive: 0x16223e,
    emissiveIntensity: 0.24,
  });
  const terrain = new THREE.Mesh(terrainGeo, dayTerrainMat);
  terrain.receiveShadow = true;
  env.add(terrain);

  // Winding footpath directly under hero walk path
  const pathPts = [];
  for (let z = 6.5; z >= -16.5; z -= 0.75) {
    const x = pathCenterX(z);
    pathPts.push(new THREE.Vector3(x, groundHeight(x, z) + 0.014, z));
  }
  const pathWidth = 1.18;
  const pathVerts = [];
  const pathUVs = [];
  const pathIdx = [];
  for (let i = 0; i < pathPts.length; i++) {
    const p = pathPts[i];
    const next = pathPts[Math.min(i + 1, pathPts.length - 1)];
    const prev = pathPts[Math.max(i - 1, 0)];
    const dir = next.clone().sub(prev).normalize();
    const perp = new THREE.Vector3(-dir.z, 0, dir.x);
    const taper = i > pathPts.length - 6 ? 0.85 : 1.0;
    const hw = pathWidth * 0.5 * taper;
    const left = p.clone().addScaledVector(perp, -hw);
    const right = p.clone().addScaledVector(perp, hw);
    pathVerts.push(left.x, left.y, left.z, right.x, right.y, right.z);
    const v = i / (pathPts.length - 1);
    pathUVs.push(0, v * 3.5, 1, v * 3.5);
    if (i < pathPts.length - 1) {
      const a = i * 2;
      pathIdx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const pathGeo = new THREE.BufferGeometry();
  pathGeo.setAttribute('position', new THREE.Float32BufferAttribute(pathVerts, 3));
  pathGeo.setAttribute('uv', new THREE.Float32BufferAttribute(pathUVs, 2));
  pathGeo.setIndex(pathIdx);
  pathGeo.computeVertexNormals();
  const dayPathMat = new THREE.MeshStandardMaterial({ map: dirtTex, roughness: 0.94, metalness: 0.0 });
  const nightPathMat = new THREE.MeshStandardMaterial({
    map: snowPathTex,
    color: 0x7b93b8,
    roughness: 0.90,
    metalness: 0.0,
    emissive: 0x141d34,
    emissiveIntensity: 0.16,
  });
  const dirtPath = new THREE.Mesh(pathGeo, dayPathMat);
  dirtPath.receiveShadow = true;
  env.add(dirtPath);

  // Pebbles along dirt path
  const pebbleGeo = new THREE.DodecahedronGeometry(0.055, 0);
  const pebbleMat = new THREE.MeshStandardMaterial({ color: 0x9b8970, roughness: 0.92 });
  for (let i = 0; i < 28; i++) {
    const z = -10 + rand() * 14;
    const side = rand() > 0.5 ? 1 : -1;
    const x = pathCenterX(z) + side * (0.48 + rand() * 0.25);
    const peb = new THREE.Mesh(pebbleGeo, pebbleMat);
    peb.scale.set(0.8 + rand() * 1.1, 0.4 + rand() * 0.3, 0.8 + rand() * 0.9);
    peb.position.set(x, groundHeight(x, z) + 0.015, z);
    peb.rotation.y = rand() * Math.PI * 2;
    peb.receiveShadow = true;
    env.add(peb);
  }

  // Rustic wooden fences
  env.add(
    buildFenceRun(THREE, [
      [-1.32, 3.0, -0.05],
      [-1.18, 1.75, 0.03],
      [-1.08, 0.55, -0.02],
      [-1.05, -0.85, 0.04],
      [-1.20, -2.35, -0.03],
      [-1.42, -3.95, 0.02],
    ])
  );
  env.add(
    buildFenceRun(THREE, [
      [1.22, -1.8, 0.03],
      [1.08, -3.3, -0.04],
      [0.92, -4.85, 0.02],
    ])
  );

  const dummy = new THREE.Object3D();

  // Daylight foliage group (grass blades + colorful wildflowers — hidden under winter snow!)
  const dayFloraGroup = new THREE.Group();
  const tuftCount = 380;
  const bladeGeo = new THREE.ConeGeometry(0.014, 0.125, 4);
  bladeGeo.translate(0, 0.06, 0);
  const bladeMat = new THREE.MeshStandardMaterial({ roughness: 0.9 });
  const grassTufts = new THREE.InstancedMesh(bladeGeo, bladeMat, tuftCount);
  const tuftColors = [
    new THREE.Color(0x4b8f2e),
    new THREE.Color(0x5ba339),
    new THREE.Color(0x6db542),
  ];
  let gIdx = 0;
  for (let i = 0; i < tuftCount; i++) {
    const z = -9.5 + rand() * 14.5;
    const side = rand() > 0.5 ? 1 : -1;
    const x = pathCenterX(z) + side * (0.64 + Math.pow(rand(), 1.55) * 3.2);
    if (Math.hypot(x, z) < 0.68) continue;
    const y = groundHeight(x, z);
    dummy.position.set(x, y, z);
    dummy.rotation.set((rand() - 0.5) * 0.45, rand() * Math.PI * 2, (rand() - 0.5) * 0.45);
    dummy.scale.set(0.85 + rand() * 0.6, 0.7 + rand() * 0.85, 0.85 + rand() * 0.6);
    dummy.updateMatrix();
    grassTufts.setMatrixAt(gIdx, dummy.matrix);
    grassTufts.setColorAt(gIdx, tuftColors[Math.floor(rand() * tuftColors.length)]);
    gIdx++;
  }
  grassTufts.count = gIdx;
  grassTufts.instanceMatrix.needsUpdate = true;
  if (grassTufts.instanceColor) grassTufts.instanceColor.needsUpdate = true;
  dayFloraGroup.add(grassTufts);

  const flowerCount = 190;
  const stemGeo = new THREE.CylinderGeometry(0.008, 0.011, 0.14, 5);
  stemGeo.translate(0, 0.07, 0);
  const stemMat = new THREE.MeshStandardMaterial({ color: 0x2f6b22, roughness: 0.85 });
  const stems = new THREE.InstancedMesh(stemGeo, stemMat, flowerCount);
  const petalGeo = new THREE.SphereGeometry(0.028, 7, 5);
  petalGeo.scale(1.15, 0.42, 0.82);
  const petalMat = new THREE.MeshStandardMaterial({ roughness: 0.5 });
  const petals = new THREE.InstancedMesh(petalGeo, petalMat, flowerCount * 5);
  const centerGeo = new THREE.SphereGeometry(0.02, 7, 6);
  centerGeo.scale(1, 0.55, 1);
  const centerMat = new THREE.MeshStandardMaterial({ color: 0xf7cf3c, roughness: 0.5 });
  const centers = new THREE.InstancedMesh(centerGeo, centerMat, flowerCount);

  const flowerColors = [
    new THREE.Color(0xe54b4b),
    new THREE.Color(0xf4c430),
    new THREE.Color(0x9b5de5),
    new THREE.Color(0xf2842d),
    new THREE.Color(0xf270a1),
    new THREE.Color(0xfff7e6),
  ];

  let fIdx = 0;
  let pIdx = 0;
  for (let attempt = 0; attempt < 950 && fIdx < flowerCount; attempt++) {
    const z = -9.5 + rand() * 13.8;
    const side = rand() > 0.48 ? 1 : -1;
    const x = pathCenterX(z) + side * (0.66 + Math.pow(rand(), 1.35) * 3.8);
    if (Math.hypot(x, z) < 0.72) continue;
    const y = groundHeight(x, z);
    const s = 0.72 + rand() * 0.65;
    const tiltX = (rand() - 0.5) * 0.28;
    const tiltZ = (rand() - 0.5) * 0.28;
    const yaw = rand() * Math.PI * 2;
    const col = flowerColors[Math.floor(rand() * flowerColors.length)];

    dummy.position.set(x, y, z);
    dummy.rotation.set(tiltX * 0.5, yaw, tiltZ * 0.5);
    dummy.scale.setScalar(s);
    dummy.updateMatrix();
    stems.setMatrixAt(fIdx, dummy.matrix);

    const headY = y + 0.145 * s;
    dummy.position.set(x, headY, z);
    dummy.rotation.set(tiltX, yaw, tiltZ);
    dummy.scale.setScalar(s);
    dummy.updateMatrix();
    centers.setMatrixAt(fIdx, dummy.matrix);

    for (let k = 0; k < 5; k++) {
      const ang = yaw + (k * Math.PI * 2) / 5;
      const pr = 0.032 * s;
      dummy.position.set(x + Math.cos(ang) * pr, headY - 0.004 * s, z + Math.sin(ang) * pr);
      dummy.rotation.set(tiltX * 0.4, -ang, tiltZ * 0.4);
      dummy.scale.setScalar(s);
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
  dayFloraGroup.add(stems, petals, centers);
  env.add(dayFloraGroup);

  // Two half-timbered cottages framing the winding path
  const leftCottage = buildCottage(THREE, {
    stoneTex,
    stuccoTex,
    roofTex,
    shutterColor: 0x1e4631,
    scale: 0.90,
  });
  leftCottage.position.set(-2.95, groundHeight(-2.95, -9.2) - 0.14, -9.2);
  leftCottage.rotation.y = 0.34;
  env.add(leftCottage);

  const rightCottage = buildCottage(THREE, {
    stoneTex,
    stuccoTex,
    roofTex,
    shutterColor: 0x4a2545,
    scale: 0.88,
  });
  rightCottage.position.set(2.75, groundHeight(2.75, -10.2) - 0.14, -10.2);
  rightCottage.rotation.y = -0.32;
  env.add(rightCottage);

  // Collect roof & window glass meshes for Day <-> Night material swap
  const dayRoofMat = new THREE.MeshStandardMaterial({ map: roofTex, roughness: 0.72 });
  const snowRoofMat = new THREE.MeshStandardMaterial({
    color: 0xb7cde8,
    roughness: 0.84,
    emissive: 0x1f2e4e,
    emissiveIntensity: 0.22,
  });
  const dayGlassMat = new THREE.MeshStandardMaterial({
    color: 0x3c2b1e,
    emissive: 0xffb85c,
    emissiveIntensity: 0.55,
    roughness: 0.25,
  });
  const nightGlassMat = new THREE.MeshStandardMaterial({
    color: 0xffd27a,
    emissive: 0xffba5a,
    emissiveIntensity: 2.05,
    roughness: 0.18,
  });

  const roofMeshes = [];
  const glassMeshes = [];
  for (const c of [leftCottage, rightCottage]) {
    c.traverse((obj) => {
      if (obj.isMesh && obj.userData.role === 'roof') roofMeshes.push(obj);
      if (obj.isMesh && obj.userData.role === 'glass') glassMeshes.push(obj);
    });
  }

  // Soft warm window glow halos on front cottage faces (visible at night!)
  const nightWindowHalos = new THREE.Group();
  const winHaloTex = makeRadialGlowTexture(
    THREE,
    'rgba(255, 200, 108, 0.52)',
    'rgba(255, 165, 62, 0.18)',
    'rgba(255, 130, 40, 0.0)'
  );
  const winHaloMat = new THREE.SpriteMaterial({
    map: winHaloTex,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  for (const [hx, hy, hz, hs] of [
    [-2.55, 2.0, -7.8, 2.8],
    [-1.95, 0.85, -7.6, 2.1],
    [2.35, 1.95, -8.85, 2.8],
    [1.85, 0.85, -8.7, 2.1],
  ]) {
    const sp = new THREE.Sprite(winHaloMat);
    sp.position.set(hx, hy, hz);
    sp.scale.set(hs, hs, 1);
    nightWindowHalos.add(sp);
  }
  nightWindowHalos.visible = false;
  env.add(nightWindowHalos);

  // Windmill rising between cottages
  const windmill = buildWindmill(THREE, stoneTex, stuccoTex);
  windmill.group.position.set(-0.35, groundHeight(-0.35, -16.8) + 0.1, -16.8);
  windmill.group.rotation.y = 0.12;
  windmill.group.scale.setScalar(1.06);
  env.add(windmill.group);

  // Golden haystack mound (tinted frosty blue-white at night!)
  const dayHayMat = new THREE.MeshStandardMaterial({ color: 0xc99c2e, roughness: 0.92 });
  const nightHayMat = new THREE.MeshStandardMaterial({ color: 0xa0b9d9, roughness: 0.88, emissive: 0x1b2944, emissiveIntensity: 0.18 });
  const hay = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.45, 14), dayHayMat);
  hay.position.set(3.2, groundHeight(3.2, -3.5) + 0.65, -3.5);
  hay.castShadow = true;
  env.add(hay);

  // Trees with removable snow-caps on top for cozy snowy night
  const treeSnowCaps = new THREE.Group();
  const snowCapMat = new THREE.MeshStandardMaterial({
    color: 0xb6cde8,
    roughness: 0.86,
    emissive: 0x1a2946,
    emissiveIntensity: 0.18,
  });
  const treeSpots = [
    [-4.9, -4.8, 1.15],
    [4.4, -6.2, 1.25],
    [-4.5, -11.5, 1.4],
    [0.2, -13.5, 1.32],
    [4.8, -11.8, 1.38],
    [-6.8, -13.8, 1.55],
    [6.5, -14.2, 1.45],
    [2.6, -16.8, 1.65],
    [-3.8, -17.5, 1.7],
  ];
  for (const [tx, tz, ts] of treeSpots) {
    const ty = groundHeight(tx, tz) - 0.12;
    const tree = buildTree(THREE, rand, ts);
    tree.position.set(tx, ty, tz);
    env.add(tree);

    const cap = new THREE.Mesh(new THREE.DodecahedronGeometry(0.76 * ts, 1), snowCapMat);
    cap.scale.set(1.22, 0.42, 1.12);
    cap.position.set(tx, ty + 2.86 * ts, tz + 0.08 * ts);
    treeSnowCaps.add(cap);
  }
  treeSnowCaps.visible = false;
  env.add(treeSnowCaps);

  // Distant rolling hills & mountain peaks
  const hillMat = new THREE.MeshStandardMaterial({ color: 0x457c49, roughness: 0.95 });
  const ridgeMat = new THREE.MeshStandardMaterial({ color: 0x8fa9c9, roughness: 0.96 });
  for (let i = 0; i < 6; i++) {
    const hx = -18 + i * 7.2;
    const hz = -25 - rand() * 4;
    const hr = 6.5 + rand() * 3.5;
    const hill = new THREE.Mesh(new THREE.SphereGeometry(hr, 18, 14), hillMat);
    hill.scale.set(1.5, 0.52, 0.75);
    hill.position.set(hx, hr * 0.18, hz);
    env.add(hill);
  }
  for (let i = 0; i < 5; i++) {
    const mx = -22 + i * 11;
    const mz = -39;
    const peak = new THREE.Mesh(new THREE.ConeGeometry(8.5 + rand() * 3, 14 + rand() * 5, 6), ridgeMat);
    peak.position.set(mx, 5.2, mz);
    peak.rotation.y = rand() * Math.PI;
    env.add(peak);
  }

  const fairy = buildFairyLightStrings(THREE);
  env.add(fairy.group);

  const snow = buildSnowSystem(THREE);
  env.add(snow.points);

  // Cute glowing snowman beside the right fence for extra cozy snowy night charm!
  const snowman = new THREE.Group();
  const sBallMat = new THREE.MeshStandardMaterial({ color: 0xc2d6ee, roughness: 0.82, emissive: 0x1c2b48, emissiveIntensity: 0.18 });
  const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 14), sBallMat);
  b1.position.y = 0.26;
  const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 14), sBallMat);
  b2.position.y = 0.68;
  const b3 = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 14), sBallMat);
  b3.position.y = 1.0;
  const carrot = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.18, 8), new THREE.MeshStandardMaterial({ color: 0xf27d24, roughness: 0.6 }));
  carrot.rotation.x = Math.PI / 2;
  carrot.position.set(0, 0.99, 0.2);
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.036, 8, 18), new THREE.MeshStandardMaterial({ color: 0xd93838, roughness: 0.7 }));
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 0.85;
  snowman.add(b1, b2, b3, carrot, scarf);
  snowman.position.set(1.52, groundHeight(1.52, -1.65), -1.65);
  snowman.rotation.y = -0.35;
  snowman.visible = false;
  env.add(snowman);

  let appliedNight = null;
  function setMood(isNight, t) {
    if (appliedNight !== isNight) {
      appliedNight = isNight;
      const u = skyDome.material.uniforms;
      if (isNight) {
        u.uZenith.value.set(0x161b3c);
        u.uMid.value.set(0x402f5e);
        u.uHorizon.value.set(0xc98068);
        terrain.material = nightTerrainMat;
        dirtPath.material = nightPathMat;
        hay.material = nightHayMat;
        pebbleMat.color.set(0x889ec0);
        hillMat.color.set(0x2d4368);
        ridgeMat.color.set(0x4b5580);
        for (const m of roofMeshes) m.material = snowRoofMat;
        for (const m of glassMeshes) m.material = nightGlassMat;
        dayFloraGroup.visible = false;
        treeSnowCaps.visible = true;
        nightWindowHalos.visible = true;
        fairy.group.visible = true;
        fairy.nearLight.intensity = 1.65;
        fairy.midLight.intensity = 1.85;
        snow.points.visible = true;
        stars.visible = true;
        moonSprite.visible = true;
        snowman.visible = true;
        for (const c of clouds) c.cloud.visible = false;
      } else {
        u.uZenith.value.set(0x2869cc);
        u.uMid.value.set(0x5da5f5);
        u.uHorizon.value.set(0xcce4ff);
        terrain.material = dayTerrainMat;
        dirtPath.material = dayPathMat;
        hay.material = dayHayMat;
        pebbleMat.color.set(0x9b8970);
        hillMat.color.set(0x457c49);
        ridgeMat.color.set(0x8fa9c9);
        for (const m of roofMeshes) m.material = dayRoofMat;
        for (const m of glassMeshes) m.material = dayGlassMat;
        dayFloraGroup.visible = true;
        treeSnowCaps.visible = false;
        nightWindowHalos.visible = false;
        fairy.group.visible = false;
        fairy.nearLight.intensity = 0.0;
        fairy.midLight.intensity = 0.0;
        snow.points.visible = false;
        stars.visible = false;
        moonSprite.visible = false;
        snowman.visible = false;
        for (const c of clouds) c.cloud.visible = true;
      }
    }

    // Continuous living motion
    if (isNight) {
      snow.update(t);
      starMat.opacity = 0.78 + Math.sin(t * 2.2) * 0.16;
      for (const b of fairy.bulbs) {
        const twinkle = 0.92 + Math.sin(t * 3.8 + b.phase) * 0.14;
        b.halo.scale.set(b.baseScale * twinkle, b.baseScale * twinkle, 1);
      }
    }
  }

  return { env, windmill, clouds, setMood };
}

// ---------------------------------------------------------------------------
// Public Engine-Agnostic Scene Export
// ---------------------------------------------------------------------------

export function createScene({ THREE, width, height }) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x6daef5);
  scene.fog = new THREE.Fog(0xb5d6fa, 18, 52);

  const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 120);

  // Lighting rig dynamically modulated for Makulay (Day) & Malambot ang Ilaw (Snowy Night)
  const hemi = new THREE.HemisphereLight(0xbbe0ff, 0xa89b78, 1.15);
  scene.add(hemi);

  const sunKey = new THREE.DirectionalLight(0xfff2d6, 2.55);
  sunKey.position.set(4.5, 8.5, 5.5);
  sunKey.castShadow = true;
  sunKey.shadow.mapSize.set(2048, 2048);
  sunKey.shadow.camera.near = 1;
  sunKey.shadow.camera.far = 28;
  sunKey.shadow.camera.left = -8;
  sunKey.shadow.camera.right = 8;
  sunKey.shadow.camera.top = 8;
  sunKey.shadow.camera.bottom = -8;
  sunKey.shadow.bias = -0.0004;
  sunKey.shadow.normalBias = 0.025;
  scene.add(sunKey);

  const skyFill = new THREE.DirectionalLight(0x7db9ff, 0.58);
  skyFill.position.set(-4.2, 3.8, 3.0);
  scene.add(skyFill);

  const rimLight = new THREE.DirectionalLight(0xffcf70, 3.05);
  rimLight.position.set(-3.2, 4.2, -3.5);
  scene.add(rimLight);

  const village = buildVillage(THREE);
  scene.add(village.env);

  const hero = createStorybookStickman(THREE);
  // Prevent flat-disc directional light specular blowout on eyes when head tilts up
  hero.joints.leftEye.scaleGroup.traverse((obj) => {
    if (obj.isMesh && obj.material && 'roughness' in obj.material) {
      obj.material.roughness = Math.max(obj.material.roughness, 0.72);
    }
  });
  hero.joints.rightEye.scaleGroup.traverse((obj) => {
    if (obj.isMesh && obj.material && 'roughness' in obj.material) {
      obj.material.roughness = Math.max(obj.material.roughness, 0.72);
    }
  });
  scene.add(hero.root);

  const sparkles = buildSparkleBurst(THREE);
  scene.add(sparkles.group);

  // Full-screen camera-attached transition flash quad (peaks bright at t = 8.5s)
  const flashMat = new THREE.MeshBasicMaterial({
    color: 0xfff8e6,
    transparent: true,
    opacity: 0.0,
    depthTest: false,
    depthWrite: false,
  });
  const flashQuad = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 4.0), flashMat);
  flashQuad.position.set(0, 0, -0.5);
  flashQuad.renderOrder = 999;
  flashQuad.visible = false;
  camera.add(flashQuad);
  scene.add(camera);

  // Soft radial grounding contact shadows that track the hero & each foot dynamically
  const aoCanvas = document.createElement('canvas');
  aoCanvas.width = 128;
  aoCanvas.height = 128;
  const aoCtx = aoCanvas.getContext('2d');
  const aoGrad = aoCtx.createRadialGradient(64, 64, 6, 64, 64, 62);
  aoGrad.addColorStop(0.0, 'rgba(28, 20, 12, 0.56)');
  aoGrad.addColorStop(0.48, 'rgba(28, 20, 12, 0.24)');
  aoGrad.addColorStop(1.0, 'rgba(28, 20, 12, 0.0)');
  aoCtx.fillStyle = aoGrad;
  aoCtx.fillRect(0, 0, 128, 128);
  const aoTex = new THREE.CanvasTexture(aoCanvas);
  const aoMat = new THREE.MeshBasicMaterial({
    map: aoTex,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  const baseAo = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.36), aoMat);
  baseAo.rotation.x = -Math.PI / 2;
  scene.add(baseAo);

  const leftFootAo = new THREE.Mesh(new THREE.PlaneGeometry(0.19, 0.21), aoMat);
  leftFootAo.rotation.x = -Math.PI / 2;
  scene.add(leftFootAo);

  const rightFootAo = new THREE.Mesh(new THREE.PlaneGeometry(0.19, 0.21), aoMat);
  rightFootAo.rotation.x = -Math.PI / 2;
  scene.add(rightFootAo);

  const tmpL = new THREE.Vector3();
  const tmpR = new THREE.Vector3();
  const camPos = [0, 1.05, 4.35];
  const camLook = [0, 1.05, 0];

  const LEG_UPPER = 0.325;
  const LEG_LOWER = 0.315;
  const REST_LEG_DROP = LEG_UPPER + LEG_LOWER;

  function applyLightingMood(isNight) {
    if (isNight) {
      scene.background.set(0x161b38);
      scene.fog.color.set(0x1f264b);
      scene.fog.near = 15;
      scene.fog.far = 48;
      hemi.color.set(0x6e98e8);
      hemi.groundColor.set(0x233052);
      hemi.intensity = 0.68;
      sunKey.color.set(0xffad52); // cozy warm window bounce key
      sunKey.intensity = 1.08;
      sunKey.position.set(3.8, 5.2, 4.8);
      skyFill.color.set(0x5584e8);
      skyFill.intensity = 0.52;
      rimLight.color.set(0x9bd6ff); // crisp cool cyan-ice rim!
      rimLight.intensity = 3.45;
      rimLight.position.set(-3.0, 3.8, -3.2);
      hero.rimMat.uniforms.uColor.value.set(0x9bd6ff);
      hero.rimMat.uniforms.uPower.value = 2.0;
      hero.rimMat.uniforms.uStrength.value = 1.15;
      hero.hatRimMat.uniforms.uColor.value.set(0x9bd6ff);
      hero.hatRimMat.uniforms.uPower.value = 2.0;
      hero.hatRimMat.uniforms.uStrength.value = 1.12;
      hero.headMat.emissive.set(0x232a42);
      hero.headMat.emissiveIntensity = 0.34;
      aoMat.opacity = 0.62;
    } else {
      scene.background.set(0x6daef5);
      scene.fog.color.set(0xb5d6fa);
      scene.fog.near = 18;
      scene.fog.far = 52;
      hemi.color.set(0xbbe0ff);
      hemi.groundColor.set(0xa89b78);
      hemi.intensity = 1.15;
      sunKey.color.set(0xfff2d6);
      sunKey.intensity = 2.55;
      sunKey.position.set(4.5, 8.5, 5.5);
      skyFill.color.set(0x7db9ff);
      skyFill.intensity = 0.58;
      rimLight.color.set(0xffcf70);
      rimLight.intensity = 3.05;
      rimLight.position.set(-3.2, 4.2, -3.5);
      hero.rimMat.uniforms.uColor.value.set(0xffdc88);
      hero.rimMat.uniforms.uPower.value = 2.15;
      hero.rimMat.uniforms.uStrength.value = 0.95;
      hero.hatRimMat.uniforms.uColor.value.set(0xffe59e);
      hero.hatRimMat.uniforms.uPower.value = 2.05;
      hero.hatRimMat.uniforms.uStrength.value = 0.92;
      hero.headMat.emissive.set(0x2e231d);
      hero.headMat.emissiveIntensity = 0.22;
      aoMat.opacity = 1.0;
    }
  }

  function renderAt(t = 0, opts = {}) {
    const preset = opts.cameraPreset || 'shot';
    const isNight = t >= TRANSITION_T;
    village.setMood(isNight, t);
    applyLightingMood(isNight);

    // Living world motion
    village.windmill.rotor.rotation.z = -t * 0.34 - 0.35;
    for (const c of village.clouds) {
      c.cloud.position.x = c.baseX + Math.sin(t * c.speed) * 0.45 + t * 0.08;
    }

    const { hips, spine, chest, neck, headGroup, leftArm, rightArm, leftLeg, rightLeg } = hero.joints;

    // Reset pose cleanly every frame (pure seek-safe function of t)
    hips.position.set(0, hero.hipHeight, 0);
    hips.rotation.set(0, 0, 0);
    spine.rotation.set(0, 0, 0);
    chest.rotation.set(0, 0, 0);
    neck.rotation.set(0, 0, 0);
    headGroup.rotation.set(0, 0, 0);
    leftLeg.hip.rotation.set(0, 0, 0);
    rightLeg.hip.rotation.set(0, 0, 0);
    leftLeg.knee.rotation.set(0, 0, 0);
    rightLeg.knee.rotation.set(0, 0, 0);
    leftLeg.footPivot.rotation.x = 0;
    rightLeg.footPivot.rotation.x = 0;

    // Optional manual turnaround presets
    if (preset === 'front' || preset === 'three-quarter' || preset === 'side') {
      hero.root.position.set(0, 0, 0);
      hero.setExpression('happy', 0);
      leftArm.shoulder.rotation.set(0, 0, -0.34);
      leftArm.elbow.rotation.set(-0.18, 0, 0.14);
      rightArm.shoulder.rotation.set(0, 0, 0.34);
      rightArm.elbow.rotation.set(-0.18, 0, -0.14);
      const pMap = {
        front: { p: [0, 1.08, 4.55], l: [0, 1.0, 0] },
        'three-quarter': { p: [2.35, 1.26, 3.8], l: [0, 1.0, 0] },
        side: { p: [4.3, 1.08, 0.05], l: [0, 1.0, 0] },
      };
      camera.position.set(...pMap[preset].p);
      camera.lookAt(...pMap[preset].l);
      flashQuad.visible = false;
      sparkles.group.visible = false;
      baseAo.position.set(0, 0.0165, 0.03);
      leftFootAo.position.set(-0.098, 0.0175, 0.032);
      rightFootAo.position.set(0.098, 0.0175, 0.032);
      return;
    }

    // -----------------------------------------------------------------------
    // 4-Beat Deterministic Choreography & Camera
    // -----------------------------------------------------------------------
    let heroZ = 0.0;
    let heroX = 0.0;
    let heroYaw = 0.0;

    if (t < 4.0) {
      // BEAT 1 (0.0–4.0s): Daylight Establishing Swoop -> Hero Intro
      heroZ = 0.0;
      heroX = pathCenterX(heroZ);
      hero.setExpression('happy', 0);

      const wave = Math.sin(t * 8.2) * 0.24;
      const singleBlend = smoothstep(1.9, 2.5, t);
      rightArm.shoulder.rotation.set(-0.18, 0, 1.48 + wave);
      rightArm.elbow.rotation.set(-0.18, 0, 0.96 + wave * 0.42);
      leftArm.shoulder.rotation.set(
        lerp(-0.14, 0.08, singleBlend),
        0,
        lerp(-1.42 - wave * 0.55, -0.44, singleBlend)
      );
      leftArm.elbow.rotation.set(-0.18, 0, lerp(-0.92, -0.58, singleBlend));
      spine.rotation.z = Math.sin(t * 2.2) * 0.032;
      headGroup.rotation.z = Math.sin(t * 2.8) * 0.06;
      hips.rotation.y = Math.sin(t * 1.4) * 0.06;

      // Smooth crane swoop: wide village establishing -> hero medium shot
      if (t < 2.5) {
        const u = easeInOutCubic(t / 2.5);
        lerpVec3(camPos, [0.35, 3.65, 8.65], [-0.22, 1.05, 4.48], u);
        lerpVec3(camLook, [-0.10, 1.38, -5.8], [0.0, 1.04, 0.0], u);
      } else {
        const u = easeInOutCubic((t - 2.5) / 1.5);
        lerpVec3(camPos, [-0.22, 1.05, 4.48], [-0.16, 1.04, 4.35], u);
        lerpVec3(camLook, [0.0, 1.04, 0.0], [0.0, 1.04, 0.0], u);
      }
    } else if (t < 8.5) {
      // BEAT 2 (4.0–8.5s): Grounded Walk (4.0–5.5) -> Talk (5.5–6.8) -> Wink (6.8–8.5)
      if (t < 5.5) {
        const u = (t - 4.0) / 1.5;
        heroZ = lerp(0.0, 0.90, easeInOutCubic(u));
        heroX = pathCenterX(heroZ);
        heroYaw = Math.atan2(pathCenterX(heroZ + 0.1) - heroX, 0.1) * 0.85;

        // Smooth gait envelope (ramps cleanly in & out so start/end feet land together at y=0)
        const env = Math.sin(u * Math.PI);
        const phase = u * Math.PI * 4.0; // 4 brisk playful steps!
        const lSwing = Math.sin(phase) * 0.44 * env;
        const rSwing = Math.sin(phase + Math.PI) * 0.44 * env;
        const lKnee = Math.max(0, Math.sin(phase - 0.85)) * 0.62 * env;
        const rKnee = Math.max(0, Math.sin(phase + Math.PI - 0.85)) * 0.62 * env;

        leftLeg.hip.rotation.x = lSwing;
        rightLeg.hip.rotation.x = rSwing;
        leftLeg.knee.rotation.x = lKnee;
        rightLeg.knee.rotation.x = rKnee;
        leftLeg.footPivot.rotation.x = -(lSwing + lKnee) * 0.78;
        rightLeg.footPivot.rotation.x = -(rSwing + rKnee) * 0.78;

        // Exact analytical grounding: keep the lowest foot strictly flush at y = 0!
        const lDrop = LEG_UPPER * Math.cos(lSwing) + LEG_LOWER * Math.cos(lSwing + lKnee);
        const rDrop = LEG_UPPER * Math.cos(rSwing) + LEG_LOWER * Math.cos(rSwing + rKnee);
        const maxDrop = Math.max(lDrop, rDrop);
        hips.position.y = hero.hipHeight - (REST_LEG_DROP - maxDrop);

        // Counter-swing arms & jaunty torso bob
        leftArm.shoulder.rotation.set(rSwing * 1.15, 0, -0.28);
        rightArm.shoulder.rotation.set(lSwing * 1.15, 0, 0.28);
        leftArm.elbow.rotation.set(-0.28 - Math.max(0, -rSwing) * 0.45, 0, -0.08);
        rightArm.elbow.rotation.set(-0.28 - Math.max(0, -lSwing) * 0.45, 0, 0.08);
        spine.rotation.z = Math.sin(phase) * 0.048 * env;
        spine.rotation.x = 0.055 * env;
        hips.rotation.y = Math.sin(phase) * 0.075 * env;
        headGroup.rotation.z = -Math.sin(phase) * 0.04 * env;
        hero.setExpression('happy', 0);

        const cu = easeInOutCubic(u);
        lerpVec3(camPos, [-0.16, 1.04, 4.35], [1.45, 1.14, 5.15], cu);
        lerpVec3(camLook, [0.0, 1.04, 0.0], [heroX, 1.02, heroZ], cu);
      } else if (t < 6.8) {
        // Animated Talk gesture
        heroZ = 0.90;
        heroX = pathCenterX(heroZ);
        const pulse = 0.55 + 0.45 * Math.abs(Math.sin((t - 5.5) * 14.0));
        hero.setExpression('talk', pulse);

        const g = Math.sin((t - 5.5) * 5.2);
        rightArm.shoulder.rotation.set(-0.34, 0, 1.02 + g * 0.22);
        rightArm.elbow.rotation.set(-0.30, 0, 0.92);
        leftArm.shoulder.rotation.set(-0.18, 0, -0.68 - g * 0.18);
        leftArm.elbow.rotation.set(-0.28, 0, -0.78);
        spine.rotation.z = Math.sin(t * 2.5) * 0.032;
        headGroup.rotation.x = -0.04 + pulse * 0.06;
        headGroup.rotation.y = Math.sin((t - 5.5) * 3.1) * 0.12;

        const cu = easeInOutCubic((t - 5.5) / 1.3);
        lerpVec3(camPos, [1.45, 1.14, 5.15], [1.18, 1.16, 4.92], cu);
        lerpVec3(camLook, [heroX, 1.02, heroZ], [heroX, 1.04, heroZ], cu);
      } else {
        // Signature playful curved-eyelid Wink + tilt!
        heroZ = 0.90;
        heroX = pathCenterX(heroZ);
        const wU = smoothstep(6.8, 7.05, t);
        hero.setExpression(t < 8.35 ? 'wink' : 'happy', 0);

        rightArm.shoulder.rotation.set(-0.22, 0, 1.46 + Math.sin(t * 5.5) * 0.12);
        rightArm.elbow.rotation.set(-0.20, 0, 0.98);
        leftArm.shoulder.rotation.set(0.12, 0, -0.58);
        leftArm.elbow.rotation.set(-0.22, 0, 0.80);
        headGroup.rotation.z = lerp(0, -0.11, wU);
        headGroup.rotation.y = lerp(0, 0.09, wU);
        spine.rotation.z = lerp(0, 0.035, wU);

        const cu = easeInOutCubic((t - 6.8) / 1.7);
        lerpVec3(camPos, [1.18, 1.16, 4.92], [0.42, 1.14, 4.65], cu);
        lerpVec3(camLook, [heroX, 1.04, heroZ], [heroX, 1.06, heroZ], cu);
      }
    } else if (t < 13.0) {
      // BEAT 3 (8.5–13.0s): Cozy Snowy Night Reaction (Surprised -> Delighted Double Wave)
      heroZ = 0.90;
      heroX = pathCenterX(heroZ);

      if (t < 10.2) {
        const u = smoothstep(8.5, 8.9, t);
        hero.setExpression('surprised', 0);
        rightArm.shoulder.rotation.set(-0.25, 0, lerp(0.5, 1.25, u) + Math.sin(t * 4.5) * 0.06);
        rightArm.elbow.rotation.set(-0.22, 0, 0.65);
        leftArm.shoulder.rotation.set(-0.25, 0, lerp(-0.5, -1.25, u) - Math.sin(t * 4.5) * 0.06);
        leftArm.elbow.rotation.set(-0.22, 0, -0.65);
        headGroup.rotation.x = lerp(0, -0.14, u);
        spine.rotation.x = lerp(0, -0.05, u);
        hips.position.y = hero.hipHeight + Math.sin(Math.min(1, (t - 8.5) / 0.35) * Math.PI) * 0.035;
      } else {
        hero.setExpression('happy', 0);
        const wave = Math.sin((t - 10.2) * 7.8) * 0.26;
        const bounce = Math.abs(Math.sin((t - 10.2) * 4.2)) * 0.022;
        hips.position.y = hero.hipHeight + bounce;
        rightArm.shoulder.rotation.set(-0.18, 0, 1.56 + wave);
        rightArm.elbow.rotation.set(-0.18, 0, 0.92 + wave * 0.4);
        leftArm.shoulder.rotation.set(-0.18, 0, -1.56 - wave * 0.85);
        leftArm.elbow.rotation.set(-0.18, 0, -0.92 - wave * 0.3);
        spine.rotation.z = Math.sin((t - 10.2) * 3.4) * 0.045;
        headGroup.rotation.z = Math.sin((t - 10.2) * 3.4) * 0.06;
      }

      // Frame fairy lights overhead + glowing snowy cottages behind hero
      const cu = easeInOutCubic((t - 8.5) / 4.5);
      lerpVec3(camPos, [-0.36, 1.14, 5.88], [0.16, 1.10, 5.38], cu);
      lerpVec3(camLook, [heroX, 1.18, heroZ], [heroX, 1.14, heroZ], cu);
    } else {
      // BEAT 4 (13.0–15.0s): Finale Hero Lockup under Fairy Lights
      heroZ = 0.90;
      heroX = pathCenterX(heroZ);
      hero.setExpression('happy', 0);

      const wave = Math.sin((t - 13.0) * 6.5) * 0.18;
      rightArm.shoulder.rotation.set(-0.16, 0, 1.48 + wave);
      rightArm.elbow.rotation.set(-0.16, 0, 0.94);
      leftArm.shoulder.rotation.set(0.08, 0, -0.48);
      leftArm.elbow.rotation.set(-0.22, 0, 0.72);
      spine.rotation.z = Math.sin(t * 2.2) * 0.025;
      headGroup.rotation.z = Math.sin(t * 2.4) * 0.035;

      const cu = easeOutCubic((t - 13.0) / 2.0);
      lerpVec3(camPos, [0.16, 1.10, 5.38], [0.0, 1.10, 5.18], cu);
      // Slight upward look puts hero cleanly between top title banner & bottom pill
      lerpVec3(camLook, [heroX, 1.14, heroZ], [heroX, 1.18, heroZ], cu);
    }

    hero.root.position.set(heroX, 0, heroZ);
    hero.root.rotation.y = heroYaw;
    camera.position.set(camPos[0], camPos[1], camPos[2]);
    camera.lookAt(camLook[0], camLook[1], camLook[2]);

    // Update dynamic contact shadow decals to stay glued under hero & feet
    hero.root.updateMatrixWorld(true);
    leftLeg.footPivot.getWorldPosition(tmpL);
    rightLeg.footPivot.getWorldPosition(tmpR);
    baseAo.position.set(heroX, 0.0165, heroZ + 0.02);
    leftFootAo.position.set(tmpL.x, 0.0175, tmpL.z);
    rightFootAo.position.set(tmpR.x, 0.0175, tmpR.z);

    // Magical transition flash & sparkle burst around t = 8.5s
    let flashOpacity = 0;
    if (t >= TRANSITION_T - 0.22 && t < TRANSITION_T) {
      flashOpacity = smoothstep(TRANSITION_T - 0.22, TRANSITION_T, t) * 0.90;
    } else if (t >= TRANSITION_T && t <= TRANSITION_T + 0.42) {
      flashOpacity = (1.0 - smoothstep(TRANSITION_T, TRANSITION_T + 0.42, t)) * 0.90;
    }
    flashQuad.visible = flashOpacity > 0.005;
    flashMat.opacity = flashOpacity;
    sparkles.update(t, hero.root.position);
  }

  return {
    scene,
    camera,
    renderAt,
    getCaptionAt,
    meta: {
      duration: DURATION,
      fps: FPS,
      width,
      height,
      style: 'storybook-toon-stickman',
      title: 'Storybook 3D 15s Sample',
    },
  };
}
