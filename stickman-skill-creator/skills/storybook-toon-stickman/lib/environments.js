/**
 * Storybook Toon Stickman — Reusable 3D Environment Preset Library (v1.3 PBR Living World).
 * Exports 3 lush, deterministic, engine-agnostic Three.js worlds:
 *   1. `makulay-day`    — Sunlit storybook village with PBR cottages, branching oaks, curved grass, butterflies & smoke
 *   2. `malambot-night` — Cozy snowy fairy-lit village with moon, snow caps, icicles, snowman & falling snow
 *   3. `sunset-fiesta`  — Golden-hour village street with catenary banderitas, glowing streetlamps & embers
 *
 * Contract: createStorybookEnvironment(THREE, { preset }) -> { preset, group, lighting, update(t), applyToScene(scene, heroRig), builders }
 */

import { createStorybookMaterialLibrary } from './materials.js';

export const ENVIRONMENT_PRESETS = ['makulay-day', 'malambot-night', 'sunset-fiesta'];

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function rand() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pathCenterX(z) {
  return Math.sin(z * 0.18) * 0.65 - Math.max(0, -z) * 0.06;
}

export function groundHeight(x, z) {
  const cx = pathCenterX(z);
  const distToPath = Math.abs(x - cx);
  // Flat hero stage around (0, 0) for rock-solid foot grounding at y = 0
  if (Math.hypot(x, z) < 1.55) return 0;
  const pathFlat = Math.max(0, Math.min(1, (distToPath - 0.85) / 1.4));
  const hillBack = Math.max(0, (-z - 3.5) * 0.09);
  const rolling =
    Math.sin(x * 0.28 + 0.4) * Math.cos(z * 0.22) * 0.35 +
    Math.sin(x * 0.14 - z * 0.16) * 0.45;
  return Math.max(0, (rolling * 0.65 + hillBack) * pathFlat);
}

// ---------------------------------------------------------------------------
// Ground, Path & Sprite Textures (deterministic / seeded)
// ---------------------------------------------------------------------------

function makeGrassTexture(THREE, palette = 'day') {
  const s = 512;
  const canvas = document.createElement('canvas');
  canvas.width = s;
  canvas.height = s;
  const ctx = canvas.getContext('2d');
  const rand = mulberry32(palette === 'night' ? 9201 : palette === 'sunset' ? 5201 : 4201);

  if (palette === 'night') {
    ctx.fillStyle = '#CFE0F5';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 650; i++) {
      const x = rand() * s;
      const y = rand() * s;
      const r = 10 + rand() * 34;
      ctx.fillStyle =
        rand() > 0.45 ? 'rgba(155, 182, 224, 0.30)' : 'rgba(242, 248, 255, 0.38)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 240; i++) {
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.fillRect(rand() * s, rand() * s, 2.2, 2.2);
    }
  } else if (palette === 'sunset') {
    ctx.fillStyle = '#5B6A2E';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 850; i++) {
      const x = rand() * s;
      const y = rand() * s;
      const r = 6 + rand() * 22;
      const pick = rand();
      ctx.fillStyle =
        pick < 0.35
          ? 'rgba(62, 68, 30, 0.40)'
          : pick < 0.72
          ? 'rgba(116, 118, 42, 0.32)'
          : 'rgba(176, 128, 52, 0.22)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 1500; i++) {
      const x = rand() * s;
      const y = rand() * s;
      ctx.strokeStyle = rand() > 0.48 ? '#8C8B38' : '#404820';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (rand() - 0.5) * 4, y - (4 + rand() * 10));
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = '#4B8A30';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 950; i++) {
      const x = rand() * s;
      const y = rand() * s;
      const r = 6 + rand() * 22;
      const pick = rand();
      ctx.fillStyle =
        pick < 0.34
          ? 'rgba(52, 104, 30, 0.40)'
          : pick < 0.70
          ? 'rgba(98, 166, 54, 0.34)'
          : 'rgba(140, 196, 72, 0.26)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 1800; i++) {
      const x = rand() * s;
      const y = rand() * s;
      ctx.strokeStyle = rand() > 0.45 ? '#6BB242' : '#2E5E1D';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (rand() - 0.5) * 4, y - (4 + rand() * 10));
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  tex.needsUpdate = true;
  return tex;
}

function makeDirtTexture(THREE, palette = 'day') {
  const s = 512;
  const canvas = document.createElement('canvas');
  canvas.width = s;
  canvas.height = s;
  const ctx = canvas.getContext('2d');
  const rand = mulberry32(palette === 'night' ? 8823 : 8123);

  const base = palette === 'night' ? '#8A98B0' : palette === 'sunset' ? '#AD8258' : '#C8A67C';
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, s, s);

  for (let i = 0; i < 650; i++) {
    const x = rand() * s;
    const y = rand() * s;
    const r = 6 + rand() * 24;
    if (palette === 'night') {
      ctx.fillStyle = rand() > 0.42 ? 'rgba(205, 222, 245, 0.36)' : 'rgba(98, 114, 146, 0.30)';
    } else if (palette === 'sunset') {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(138, 92, 54, 0.35)' : 'rgba(218, 170, 114, 0.28)';
    } else {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(164, 128, 88, 0.34)' : 'rgba(222, 198, 160, 0.30)';
    }
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let i = 0; i < 420; i++) {
    const x = rand() * s;
    const y = rand() * s;
    const r = 1.2 + rand() * 3.6;
    ctx.fillStyle =
      palette === 'night'
        ? rand() > 0.5 ? '#B8CBE4' : '#6A7B99'
        : rand() > 0.5 ? '#8E7052' : '#E2CCA8';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 5);
  tex.needsUpdate = true;
  return tex;
}

function makePathAlphaTexture(THREE) {
  const w = 256;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const rand = mulberry32(5519);

  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, w, h);

  const grad = ctx.createLinearGradient(0, 0, w, 0);
  grad.addColorStop(0.0, '#000000');
  grad.addColorStop(0.16, '#888888');
  grad.addColorStop(0.28, '#FFFFFF');
  grad.addColorStop(0.72, '#FFFFFF');
  grad.addColorStop(0.84, '#888888');
  grad.addColorStop(1.0, '#000000');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  for (let i = 0; i < 240; i++) {
    const side = rand() > 0.5 ? 1 : 0;
    const x = side ? w * (0.76 + rand() * 0.22) : w * (0.02 + rand() * 0.22);
    const y = rand() * h;
    const r = 6 + rand() * 14;
    ctx.fillStyle = rand() > 0.45 ? 'rgba(255,255,255,0.45)' : 'rgba(0,0,0,0.48)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 3.5);
  tex.needsUpdate = true;
  return tex;
}

function makeGlowSpriteTexture(THREE, innerHex = '#FFE6A8', midHex = '#FFAE42') {
  const s = 128;
  const canvas = document.createElement('canvas');
  canvas.width = s;
  canvas.height = s;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(s / 2, s / 2, 2, s / 2, s / 2, s / 2);
  g.addColorStop(0.0, innerHex);
  g.addColorStop(0.28, midHex + 'CC');
  g.addColorStop(0.65, midHex + '33');
  g.addColorStop(1.0, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// ---------------------------------------------------------------------------
// Organic Displaced Geometry Helpers
// ---------------------------------------------------------------------------

/** Build a plush, smooth-shaded bumpy foliage cluster (never a plain sphere or flat-faceted icosahedron). */
function createOrganicLeafClusterGeo(THREE, radius, seed = 1, flattenY = 0.80, detail = 2) {
  const segW = detail >= 2 ? 18 : 12;
  const segH = detail >= 2 ? 14 : 10;
  const geo = new THREE.SphereGeometry(radius, segW, segH);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const len = Math.hypot(vx, vy, vz) || 1;
    const nx = vx / len;
    const ny = vy / len;
    const nz = vz / len;
    const lump =
      1.0 +
      0.16 * Math.sin(nx * 4.5 + seed * 1.7) * Math.cos(nz * 4.2 - seed * 0.9) +
      0.10 * Math.sin(ny * 5.2 + nx * 3.1 + seed * 2.3) +
      0.05 * Math.cos(nz * 6.8 - ny * 4.0 + seed);
    const bottomFlat = ny < -0.25 ? 0.88 : 1.0;
    pos.setXYZ(i, vx * lump, vy * lump * flattenY * bottomFlat, vz * lump);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Build a scalloped, drooping pine branch whorl (never a plain smooth cone). */
function createPineWhorlGeo(THREE, radius, height, lobes = 9, seed = 1) {
  const geo = new THREE.ConeGeometry(radius, height, lobes * 4, 4, false);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const hNorm = Math.max(0, Math.min(1, (vy + height * 0.5) / height)); // 0 bottom, 1 tip
    const ang = Math.atan2(vz, vx);
    const r = Math.hypot(vx, vz);
    if (r > 0.001) {
      const scallop = 0.80 + 0.24 * Math.pow(Math.abs(Math.cos(ang * lobes * 0.5 + seed)), 0.72);
      const flare = 1.0 + (1.0 - hNorm) * 0.14;
      const newR = r * scallop * flare;
      const droop = -(1.0 - hNorm) * 0.12 * height * (scallop - 0.75);
      pos.setXYZ(i, Math.cos(ang) * newR, vy + droop, Math.sin(ang) * newR);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

/** Build a curved, tapering 3-blade grass tuft geometry with vertex color root-to-tip gradient. */
function createCurvedGrassTuftGeo(THREE) {
  const positions = [];
  const uvs = [];
  const colors = [];
  const indices = [];

  const bladeConfigs = [
    { yaw: 0.0, lean: 0.095, h: 0.25, w: 0.032, ox: -0.015, oz: 0.0 },
    { yaw: 2.15, lean: 0.112, h: 0.21, w: 0.029, ox: 0.015, oz: 0.010 },
    { yaw: 4.25, lean: 0.102, h: 0.23, w: 0.030, ox: 0.0, oz: -0.015 },
    { yaw: 1.05, lean: 0.072, h: 0.16, w: 0.025, ox: 0.008, oz: -0.008 },
  ];

  const segs = 3;
  let vBase = 0;
  for (const cfg of bladeConfigs) {
    const cosY = Math.cos(cfg.yaw);
    const sinY = Math.sin(cfg.yaw);
    for (let s = 0; s <= segs; s++) {
      const u = s / segs; // 0 root -> 1 tip
      const halfW = cfg.w * (1.0 - u * 0.92);
      const bend = u * u * cfg.lean;
      const y = u * cfg.h - u * u * 0.024;
      const shade = 0.56 + 0.54 * u; // Grounded dark AO at root -> bright sunlit tips

      const lx = -halfW;
      const rx = halfW;
      // Rotate local blade into tuft space
      const pLx = cfg.ox + lx * cosY + bend * sinY;
      const pLz = cfg.oz - lx * sinY + bend * cosY;
      const pRx = cfg.ox + rx * cosY + bend * sinY;
      const pRz = cfg.oz - rx * sinY + bend * cosY;

      positions.push(pLx, y, pLz, pRx, y, pRz);
      uvs.push(0, u, 1, u);
      colors.push(shade * 0.90, shade * 1.0, shade * 0.80);
      colors.push(shade * 0.90, shade * 1.0, shade * 0.80);

      if (s < segs) {
        const a = vBase + s * 2;
        indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
    vBase += (segs + 1) * 2;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Patch a MeshStandardMaterial with a deterministic travelling wind-wave vertex sway. */
function attachWindSway(material, windUniforms, { refHeight = 0.22, ampX = 0.068, ampZ = 0.032, key = 'grass' } = {}) {
  material.customProgramCacheKey = () => `storybook-wind-${key}`;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uWindTime = windUniforms.uWindTime;
    shader.vertexShader = shader.vertexShader.replace(
      '#include <common>',
      `#include <common>
      uniform float uWindTime;`
    );
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec4 _sbBase = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
      #else
        vec4 _sbBase = modelMatrix * vec4(0.0, 0.0, 0.0, 1.0);
      #endif
      float _sbMask = clamp(position.y / ${refHeight.toFixed(3)}, 0.0, 1.0);
      _sbMask = _sbMask * _sbMask;
      float _sbGust = sin(uWindTime * 2.2 + _sbBase.x * 0.45 + _sbBase.z * 0.35)
                    + 0.38 * sin(uWindTime * 3.8 + _sbBase.x * 0.92 - _sbBase.z * 0.64);
      transformed.x += _sbGust * ${ampX.toFixed(4)} * _sbMask;
      transformed.z += _sbGust * ${ampZ.toFixed(4)} * _sbMask;`
    );
  };
}

// ---------------------------------------------------------------------------
// Sky Domes & Clouds
// ---------------------------------------------------------------------------

function buildSkyDome(THREE, preset) {
  const palettes = {
    'makulay-day': {
      zenith: 0x1f5ec2,
      upper: 0x4b96f2,
      mid: 0x7cb8fa,
      horizon: 0xd4eaff,
    },
    'malambot-night': {
      zenith: 0x0e142f,
      upper: 0x1f244e,
      mid: 0x4e3b68,
      horizon: 0xc2806e,
    },
    'sunset-fiesta': {
      zenith: 0x2d1646,
      upper: 0x762b5c,
      mid: 0xc95b48,
      horizon: 0xf8ba68,
    },
  };
  const p = palettes[preset] || palettes['makulay-day'];

  const skyGeo = new THREE.SphereGeometry(62, 32, 22);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uZenith: { value: new THREE.Color(p.zenith) },
      uUpper: { value: new THREE.Color(p.upper) },
      uMid: { value: new THREE.Color(p.mid) },
      uHorizon: { value: new THREE.Color(p.horizon) },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uZenith;
      uniform vec3 uUpper;
      uniform vec3 uMid;
      uniform vec3 uHorizon;
      varying vec3 vWorldPos;
      void main() {
        float h = clamp(normalize(vWorldPos).y, 0.0, 1.0);
        vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.16, h));
        col = mix(col, uUpper, smoothstep(0.14, 0.42, h));
        col = mix(col, uZenith, smoothstep(0.38, 0.88, h));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  return new THREE.Mesh(skyGeo, skyMat);
}

function buildCloudCluster(THREE, rand, scale = 1, tint = 0xffffff, emissive = 0xdbeafe, emissiveIntensity = 0.32) {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: tint,
    roughness: 0.94,
    metalness: 0.0,
    emissive,
    emissiveIntensity,
    envMapIntensity: 0.12,
  });
  const count = 5 + Math.floor(rand() * 3);
  for (let i = 0; i < count; i++) {
    const r = (1.1 + rand() * 0.95) * scale;
    const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 12), mat);
    puff.position.set(
      (i - count / 2) * 1.15 * scale,
      (rand() - 0.3) * 0.52 * scale,
      (rand() - 0.5) * 0.7 * scale
    );
    puff.scale.set(1.28, 0.72, 0.86);
    group.add(puff);
  }
  return group;
}

// ---------------------------------------------------------------------------
// Chimney Smoke Puff System (pure modulo function of t)
// ---------------------------------------------------------------------------

function buildChimneySmoke(THREE, origin, smokeTex, seed = 1) {
  const g = new THREE.Group();
  g.position.copy(origin);
  const rand = mulberry32(seed);
  const puffs = [];
  const count = 6;
  for (let i = 0; i < count; i++) {
    const mat = new THREE.SpriteMaterial({
      map: smokeTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.55,
      color: 0xfffdf8,
    });
    const sp = new THREE.Sprite(mat);
    g.add(sp);
    puffs.push({
      sprite: sp,
      offset: i / count,
      driftPhase: rand() * Math.PI * 2,
      driftAmp: 0.08 + rand() * 0.08,
    });
  }
  return { group: g, puffs, period: 4.8 };
}

// ---------------------------------------------------------------------------
// Architecture & Storytelling Props (Object-by-Object PBR Contrast!)
// ---------------------------------------------------------------------------

function buildCottage(THREE, opts) {
  const {
    matLib,
    shutterColor,
    scale = 1,
    preset = 'makulay-day',
    smokeSystems = null,
    flickerGlassMats = null,
    seed = 1,
  } = opts;
  const isNight = preset === 'malambot-night';
  const isSunset = preset === 'sunset-fiesta';
  const g = new THREE.Group();

  const stoneMat = matLib.materials.roughStone;
  const stuccoMat = matLib.materials.matteStucco;
  const timberMat = matLib.materials.darkTimber;
  const roofMat = matLib.materials.terracottaTile;
  const ironMat = matLib.materials.brushedIron;
  const brassMat = matLib.materials.polishedBrass;
  const glazedPotMat = matLib.materials.glazedTerracotta;

  // Per-cottage glass mat so warm candle flicker can be subtly phase-shifted
  const glassMat = matLib.materials.glossyGlass.clone();
  if (flickerGlassMats) {
    flickerGlassMats.push({
      mat: glassMat,
      baseIntensity: glassMat.emissiveIntensity,
      phase: seed * 1.7,
    });
  }

  const shutterMat = matLib.makePaintedWoodMaterial(shutterColor, { roughness: 0.54 });
  const doorMat = matLib.makePaintedWoodMaterial(isNight ? 0x4b2f24 : 0x6b3e24, { roughness: 0.56 });

  const snowMat = new THREE.MeshStandardMaterial({
    color: 0xe6effc,
    roughness: 0.88,
    emissive: 0x3b4d74,
    emissiveIntensity: 0.25,
    envMapIntensity: 0.28,
  });
  const icicleMat = new THREE.MeshStandardMaterial({
    color: 0xc8ebff,
    roughness: 0.10,
    metalness: 0.12,
    transparent: true,
    opacity: 0.86,
    emissive: 0x5aa4e0,
    emissiveIntensity: 0.35,
    envMapIntensity: 1.5,
  });
  const flowerColors = [0xe54b4b, 0xf4c430, 0xf270a1, 0xff8a2b];
  const brickMat = new THREE.MeshStandardMaterial({
    color: isNight ? 0x66434b : 0x9b4528,
    bumpMap: matLib.textures.roughStone.bumpMap,
    bumpScale: 0.032,
    roughness: 0.90,
    metalness: 0.0,
    envMapIntensity: 0.24,
  });
  const vineMat = matLib.makeOakLeafMaterial(0x3a8430);

  const w = 3.2;
  const d = 2.6;
  const stoneH = 1.15;
  const stuccoH = 1.55;

  // Stone foundation plinth + lower floor
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.20, 0.26, d + 0.20), stoneMat);
  plinth.position.y = 0.13;
  plinth.receiveShadow = true;
  g.add(plinth);

  const base = new THREE.Mesh(new THREE.BoxGeometry(w, stoneH, d), stoneMat);
  base.position.y = stoneH / 2;
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  // Cantilevered upper half-timbered matte stucco floor
  const upper = new THREE.Mesh(new THREE.BoxGeometry(w + 0.18, stuccoH, d + 0.18), stuccoMat);
  upper.position.y = stoneH + stuccoH / 2;
  upper.castShadow = true;
  upper.receiveShadow = true;
  g.add(upper);

  // Framing weathered timber beams on front face
  const beamZ = (d + 0.18) / 2 + 0.03;
  function addBeam(bx, by, bw, bh, rotZ = 0) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 0.085), timberMat);
    b.position.set(bx, by, beamZ);
    b.rotation.z = rotZ;
    b.castShadow = true;
    g.add(b);
  }
  const topY = stoneH + stuccoH;
  addBeam(0, stoneH + 0.05, w + 0.26, 0.12);
  addBeam(0, topY - 0.05, w + 0.26, 0.12);
  addBeam(0, stoneH + stuccoH * 0.52, w + 0.22, 0.09);
  for (const px of [-w / 2 - 0.04, -0.58, 0.58, w / 2 + 0.04]) {
    addBeam(px, stoneH + stuccoH / 2, 0.12, stuccoH + 0.04);
  }
  // X-braces
  addBeam(-1.1, stoneH + stuccoH * 0.77, 1.15, 0.075, 0.58);
  addBeam(-1.1, stoneH + stuccoH * 0.77, 1.15, 0.075, -0.58);
  addBeam(1.1, stoneH + stuccoH * 0.77, 1.15, 0.075, 0.58);
  addBeam(1.1, stoneH + stuccoH * 0.77, 1.15, 0.075, -0.58);

  // Mullioned glossy glass window + painted shutters + iron hinges + overflowing flowerbox
  function addWindow(wx, wy, wz, withFlowers = true) {
    const wg = new THREE.Group();
    wg.position.set(wx, wy, wz);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.76, 0.08), timberMat);
    wg.add(frame);
    const pane = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.64, 0.095), glassMat);
    wg.add(pane);
    const mullionV = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.66, 0.118), timberMat);
    const mullionH = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.048, 0.118), timberMat);
    wg.add(mullionV, mullionH);

    // Sill ledge
    const sill = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.07, 0.19), timberMat);
    sill.position.set(0, -0.39, 0.065);
    sill.castShadow = true;
    wg.add(sill);

    // Painted wood shutters with tiny brushed iron hinge straps
    for (const side of [-1, 1]) {
      const sh = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.74, 0.05), shutterMat);
      sh.position.set(side * 0.44, 0, 0.025);
      sh.castShadow = true;
      wg.add(sh);
      for (const hy of [-0.22, 0.22]) {
        const hinge = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.026, 0.06), ironMat);
        hinge.position.set(side * 0.37, hy, 0.032);
        wg.add(hinge);
      }
    }

    if (withFlowers && !isNight) {
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.15, 0.22), matLib.materials.weatheredWood);
      box.position.set(0, -0.46, 0.115);
      box.castShadow = true;
      wg.add(box);
      // Leafy bed using organic clusters
      for (let i = 0; i < 4; i++) {
        const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(0.095, 1), vineMat);
        leaf.position.set(-0.22 + i * 0.15, -0.37, 0.135 + (i % 2) * 0.03);
        leaf.scale.set(1.15, 0.82, 0.95);
        wg.add(leaf);
      }
      // Colorful overflowing glossy-petal blossoms
      for (let i = 0; i < 6; i++) {
        const flMat = matLib.makeGlossyProduceMaterial(flowerColors[i % flowerColors.length], { roughness: 0.34 });
        const fl = new THREE.Mesh(new THREE.SphereGeometry(0.062, 8, 7), flMat);
        fl.position.set(-0.26 + i * 0.105, -0.29 + (i % 2) * 0.045, 0.165);
        wg.add(fl);
      }
    } else if (isNight) {
      const sillSnow = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.08, 0.19), snowMat);
      sillSnow.position.set(0, -0.33, 0.07);
      wg.add(sillSnow);
    }
    g.add(wg);
  }

  addWindow(0.0, stoneH + stuccoH * 0.56, beamZ, true);
  addWindow(0.82, stoneH * 0.56, d / 2 + 0.05, true);

  // Painted wooden door + recessed trim + brushed iron hinge straps + polished brass knob + glazed terracotta pot
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.84, 1.06, 0.10), timberMat);
  doorFrame.position.set(-0.82, 0.53, d / 2 + 0.025);
  g.add(doorFrame);
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.96, 0.12), doorMat);
  door.position.set(-0.82, 0.50, d / 2 + 0.05);
  g.add(door);
  // Iron strap hinges on door
  for (const hy of [0.24, 0.76]) {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.042, 0.03), ironMat);
    strap.position.set(-1.01, hy, d / 2 + 0.12);
    g.add(strap);
  }
  // Shiny polished brass backplate & doorknob!
  const escutcheon = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.016, 12), brassMat);
  escutcheon.rotation.x = Math.PI / 2;
  escutcheon.position.set(-0.56, 0.48, d / 2 + 0.112);
  g.add(escutcheon);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.042, 14, 10), brassMat);
  knob.position.set(-0.56, 0.48, d / 2 + 0.135);
  g.add(knob);

  const step = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.13, 0.38), stoneMat);
  step.position.set(-0.82, 0.065, d / 2 + 0.21);
  step.receiveShadow = true;
  g.add(step);

  // Glazed shiny terracotta pot beside the door step!
  if (!isNight) {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.095, 0.22, 14), glazedPotMat);
    pot.position.set(-0.24, 0.11, d / 2 + 0.24);
    pot.castShadow = true;
    g.add(pot);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.022, 8, 16), glazedPotMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(-0.24, 0.21, d / 2 + 0.24);
    g.add(rim);
    const bushTop = new THREE.Mesh(new THREE.IcosahedronGeometry(0.135, 1), vineMat);
    bushTop.position.set(-0.24, 0.30, d / 2 + 0.24);
    g.add(bushTop);
    const bloom = new THREE.Mesh(
      new THREE.SphereGeometry(0.048, 8, 7),
      matLib.makeGlossyProduceMaterial(0xf2524c, { roughness: 0.24 })
    );
    bloom.position.set(-0.21, 0.39, d / 2 + 0.28);
    g.add(bloom);
  }

  // Overhanging pitched terracotta gable roof with visible rafter tails
  const roofH = 1.92;
  const overhang = 0.44;
  const slopeLen = Math.hypot((d + overhang * 2) / 2, roofH);
  const slopeAng = Math.atan2(roofH, (d + overhang * 2) / 2);

  const roofSlopeGeo = new THREE.BoxGeometry(w + overhang * 2, 0.16, slopeLen);
  const roofFront = new THREE.Mesh(roofSlopeGeo, roofMat);
  roofFront.position.set(0, topY + roofH / 2 - 0.04, (d + overhang * 2) / 4);
  roofFront.rotation.x = slopeAng;
  roofFront.castShadow = true;
  roofFront.receiveShadow = true;
  g.add(roofFront);

  const roofBack = new THREE.Mesh(roofSlopeGeo, roofMat);
  roofBack.position.set(0, topY + roofH / 2 - 0.04, -(d + overhang * 2) / 4);
  roofBack.rotation.x = -slopeAng;
  g.add(roofBack);

  for (let rx = -w / 2 - 0.18; rx <= w / 2 + 0.18; rx += 0.48) {
    const rafter = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, 0.32), timberMat);
    rafter.position.set(rx, topY - 0.08, (d + overhang * 2) / 2 - 0.1);
    rafter.rotation.x = slopeAng;
    g.add(rafter);
  }

  if (isNight) {
    const snowSlabGeo = new THREE.BoxGeometry(w + overhang * 2.04, 0.20, slopeLen + 0.08);
    const sf = new THREE.Mesh(snowSlabGeo, snowMat);
    sf.position.set(0, topY + roofH / 2 + 0.10, (d + overhang * 2) / 4 + 0.05);
    sf.rotation.x = slopeAng;
    g.add(sf);

    const sb = new THREE.Mesh(snowSlabGeo, snowMat);
    sb.position.set(0, topY + roofH / 2 + 0.10, -(d + overhang * 2) / 4 - 0.05);
    sb.rotation.x = -slopeAng;
    g.add(sb);

    const lip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, w + overhang * 2.08, 12),
      snowMat
    );
    lip.rotation.z = Math.PI / 2;
    lip.position.set(0, topY + 0.03, (d + overhang * 2) / 2 + 0.03);
    g.add(lip);

    const randIce = mulberry32(Math.round((shutterColor & 0xff) * 31 + 17));
    for (let ix = -w / 2 - 0.28; ix <= w / 2 + 0.28; ix += 0.26) {
      if (randIce() < 0.22) continue;
      const len = 0.22 + randIce() * 0.26;
      const icicle = new THREE.Mesh(new THREE.ConeGeometry(0.032, len, 6), icicleMat);
      icicle.rotation.x = Math.PI;
      icicle.position.set(ix, topY - 0.08 - len / 2, (d + overhang * 2) / 2 + 0.06);
      g.add(icicle);
    }
  }

  const ridge = new THREE.Mesh(new THREE.BoxGeometry(w + overhang * 2.1, 0.18, 0.22), isNight ? snowMat : brickMat);
  ridge.position.set(0, topY + roofH - 0.02, 0);
  g.add(ridge);

  // Gable end triangles
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-d / 2 - 0.09, 0);
  gableShape.lineTo(d / 2 + 0.09, 0);
  gableShape.lineTo(0, roofH - 0.06);
  gableShape.closePath();
  const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: w + 0.18, bevelEnabled: false });
  gableGeo.rotateY(Math.PI / 2);
  const gable = new THREE.Mesh(gableGeo, stuccoMat);
  gable.position.set(-(w + 0.18) / 2, topY - 0.02, 0);
  g.add(gable);

  // Dormer window
  const dormer = new THREE.Group();
  dormer.position.set(-0.35, topY + 0.85, 0.92);
  dormer.add(new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.85, 0.9), stuccoMat));
  const dormRoofGeo = new THREE.ConeGeometry(0.78, 0.68, 4);
  dormRoofGeo.rotateY(Math.PI / 4);
  dormRoofGeo.scale(1.1, 1, 1.25);
  const dormRoof = new THREE.Mesh(dormRoofGeo, isNight ? snowMat : roofMat);
  dormRoof.position.y = 0.69;
  dormer.add(dormRoof);
  const dormFrame = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.54, 0.06), timberMat);
  dormFrame.position.set(0, 0.02, 0.44);
  const dormWin = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.48, 0.08), glassMat);
  dormWin.position.set(0, 0.02, 0.45);
  const dormMulV = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.5, 0.1), timberMat);
  dormMulV.position.set(0, 0.02, 0.46);
  const dormMulH = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.04, 0.1), timberMat);
  dormMulH.position.set(0, 0.02, 0.46);
  dormer.add(dormFrame, dormWin, dormMulV, dormMulH);
  g.add(dormer);

  // Brick chimney + rising deterministic smoke puffs!
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.4, 0.5), brickMat);
  chimney.position.set(0.95, topY + roofH - 0.14, -0.35);
  chimney.castShadow = true;
  g.add(chimney);
  const chimCap = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.14, 0.64), isNight ? snowMat : stoneMat);
  chimCap.position.set(0.95, topY + roofH + 0.58, -0.35);
  g.add(chimCap);

  if (smokeSystems) {
    const smoke = buildChimneySmoke(
      THREE,
      new THREE.Vector3(0.95, topY + roofH + 0.72, -0.35),
      matLib.textures.smoke,
      seed + 501
    );
    g.add(smoke.group);
    smokeSystems.push(smoke);
  }

  g.scale.setScalar(scale);
  return g;
}

function buildWindmill(THREE, matLib, preset = 'makulay-day') {
  const isNight = preset === 'malambot-night';
  const g = new THREE.Group();
  const stoneMat = matLib.materials.roughStone;
  const stuccoMat = matLib.materials.matteStucco;
  const woodMat = matLib.materials.darkTimber;
  const ironMat = matLib.materials.brushedIron;
  const brassMat = matLib.materials.polishedBrass;
  const sailMat = matLib.materials.windmillSailCloth;
  const stripeMat = matLib.materials.windmillSailStripe;
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xe6effc, roughness: 0.88 });

  // Tapered masonry base
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.46, 1.88, 2.25, 14), stoneMat);
  base.position.y = 1.12;
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  // Arched wooden front door + brushed iron hinges + brass handle
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.1, 0.14), woodMat);
  door.position.set(0, 0.6, 1.72);
  g.add(door);
  const doorArch = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.14, 12), woodMat);
  doorArch.rotation.x = Math.PI / 2;
  doorArch.position.set(0, 1.15, 1.70);
  g.add(doorArch);
  const doorKnob = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), brassMat);
  doorKnob.position.set(0.22, 0.58, 1.81);
  g.add(doorKnob);

  // Tapered upper stucco tower
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 1.44, 3.65, 14), stuccoMat);
  tower.position.y = 4.05;
  tower.castShadow = true;
  g.add(tower);

  // Small upper arched window with glossy glass
  const winPane = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.54, 0.12), matLib.materials.glossyGlass);
  winPane.position.set(0, 4.15, 1.24);
  g.add(winPane);
  const winFrame = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.62, 0.08), woodMat);
  winFrame.position.set(0, 4.15, 1.21);
  g.add(winFrame);

  // Conical roof cap (+ iron weathervane finial!)
  const cap = new THREE.Mesh(new THREE.ConeGeometry(1.22, 1.65, 14), woodMat);
  cap.position.y = 6.65;
  g.add(cap);
  const finial = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.055, 0.42, 8), brassMat);
  finial.position.y = 7.62;
  g.add(finial);
  if (isNight) {
    const capSnow = new THREE.Mesh(new THREE.ConeGeometry(1.28, 1.05, 14), snowMat);
    capSnow.position.y = 7.05;
    g.add(capSnow);
  }

  // Timber wrap-around balcony deck + iron corner brackets + railing
  const deck = new THREE.Mesh(new THREE.TorusGeometry(1.62, 0.16, 6, 20), woodMat);
  deck.rotation.x = Math.PI / 2;
  deck.position.y = 2.24;
  g.add(deck);
  const rail = new THREE.Mesh(new THREE.TorusGeometry(1.88, 0.065, 8, 24), isNight ? snowMat : woodMat);
  rail.rotation.x = Math.PI / 2;
  rail.position.y = 2.74;
  g.add(rail);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.54, 0.08), woodMat);
    post.position.set(Math.cos(a) * 1.86, 2.48, Math.sin(a) * 1.86);
    g.add(post);
    if (i % 2 === 0) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.72, 0.08), woodMat);
      strut.position.set(Math.cos(a) * 1.62, 1.92, Math.sin(a) * 1.62);
      strut.lookAt(0, 2.6, 0);
      g.add(strut);
    }
  }

  // Detailed latticed wood-and-woven-cloth sails + brushed iron center hub & bolts!
  const rotor = new THREE.Group();
  rotor.position.set(0, 5.48, 1.18);

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.58, 16), ironMat);
  hub.rotation.x = Math.PI / 2;
  rotor.add(hub);

  const hubPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.08, 16), ironMat);
  hubPlate.rotation.x = Math.PI / 2;
  hubPlate.position.z = 0.30;
  rotor.add(hubPlate);

  const centerBoss = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10), brassMat);
  centerBoss.scale.set(1, 1, 0.65);
  centerBoss.position.z = 0.35;
  rotor.add(centerBoss);

  // 8 shiny metallic bolts around the brushed iron flange
  const boltGeo = new THREE.CylinderGeometry(0.024, 0.024, 0.06, 6);
  boltGeo.rotateX(Math.PI / 2);
  for (let b = 0; b < 8; b++) {
    const ba = (b / 8) * Math.PI * 2;
    const bolt = new THREE.Mesh(boltGeo, brassMat);
    bolt.position.set(Math.cos(ba) * 0.19, Math.sin(ba) * 0.19, 0.34);
    rotor.add(bolt);
  }

  const sailCloths = [];
  for (let i = 0; i < 4; i++) {
    const blade = new THREE.Group();
    blade.rotation.z = (i * Math.PI) / 2 + 0.42;

    const spar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.9, 0.12), woodMat);
    spar.position.y = 1.95;
    spar.castShadow = true;
    blade.add(spar);

    // Iron clamp band near hub
    const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.14, 0.16), ironMat);
    clamp.position.y = 0.42;
    blade.add(clamp);

    // Lattice crossbars in front of sail cloth for crisp carpentry depth
    for (let ry = 1.0; ry <= 3.7; ry += 0.45) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.055, 0.055), woodMat);
      bar.position.set(0.41, ry, 0.045);
      blade.add(bar);
    }
    const edgeBar = new THREE.Mesh(new THREE.BoxGeometry(0.055, 2.86, 0.055), woodMat);
    edgeBar.position.set(0.81, 2.35, 0.045);
    blade.add(edgeBar);

    // Woven cloth sail neatly anchored along spar behind lattice bars
    const clothPivot = new THREE.Group();
    clothPivot.position.set(0.06, 2.34, 0.015);
    const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.74, 2.74, 4, 8), sailMat);
    cloth.position.x = 0.37;
    cloth.castShadow = true;
    clothPivot.add(cloth);

    const redStripe = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.38, 4, 1), stripeMat);
    redStripe.position.set(0.37, 0.88, 0.008);
    clothPivot.add(redStripe);

    blade.add(clothPivot);
    sailCloths.push({ pivot: clothPivot, phase: i * 1.57 });
    rotor.add(blade);
  }
  g.add(rotor);

  return { group: g, rotor, sailCloths };
}

/** Hero-grade branching oak tree with flared rough-bark trunk, forked limbs & 16-cluster volumetric canopy. */
function buildOakTree(THREE, rand, matLib, scale = 1, preset = 'makulay-day') {
  const isSunset = preset === 'sunset-fiesta';
  const g = new THREE.Group();
  const barkMat = matLib.materials.roughBark;

  const greens = isSunset
    ? [0x2f4620, 0x4b652a, 0x728430, 0x9ca436]
    : [0x245824, 0x347d2f, 0x4ea638, 0x82cc44];
  const leafMats = greens.map((c) => matLib.makeOakLeafMaterial(c));

  // Tapered organic trunk with wide root flare
  const trunkPts = [
    new THREE.Vector2(0.01, -0.05),
    new THREE.Vector2(0.36, 0.0),
    new THREE.Vector2(0.28, 0.22),
    new THREE.Vector2(0.22, 0.65),
    new THREE.Vector2(0.18, 1.35),
    new THREE.Vector2(0.15, 1.85),
    new THREE.Vector2(0.09, 2.12),
    new THREE.Vector2(0.01, 2.15),
  ];
  const trunkGeo = new THREE.LatheGeometry(trunkPts, 10);
  const trunk = new THREE.Mesh(trunkGeo, barkMat);
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);

  // Subtle surface buttress roots gripping the earth
  for (let r = 0; r < 4; r++) {
    const ra = (r / 4) * Math.PI * 2 + rand() * 0.4;
    const rootGeo = new THREE.CylinderGeometry(0.055, 0.11, 0.56, 7);
    const root = new THREE.Mesh(rootGeo, barkMat);
    root.position.set(Math.cos(ra) * 0.24, 0.12, Math.sin(ra) * 0.24);
    root.rotation.set(Math.sin(ra) * 0.72, 0, -Math.cos(ra) * 0.72);
    root.castShadow = true;
    g.add(root);
  }

  // 4 visible angled main limbs reaching outward into the crown + secondary twigs
  const limbAngles = [0.25, 1.82, 3.45, 5.02];
  for (let i = 0; i < limbAngles.length; i++) {
    const a = limbAngles[i] + (rand() - 0.5) * 0.35;
    const limbLen = 0.88 + rand() * 0.28;
    const limb = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.105, limbLen, 7), barkMat);
    const tilt = 0.62 + rand() * 0.22;
    const startY = 1.25 + (i % 2) * 0.22;
    limb.position.set(
      Math.cos(a) * Math.sin(tilt) * (limbLen * 0.48),
      startY + Math.cos(tilt) * (limbLen * 0.44),
      Math.sin(a) * Math.sin(tilt) * (limbLen * 0.48)
    );
    limb.rotation.set(Math.sin(a) * tilt, 0, -Math.cos(a) * tilt);
    limb.castShadow = true;
    g.add(limb);

    // Forked secondary twig
    const twig = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.048, 0.52, 6), barkMat);
    const ta = a + (i % 2 === 0 ? 0.55 : -0.55);
    twig.position.set(
      Math.cos(a) * 0.42 + Math.cos(ta) * 0.16,
      startY + 0.56,
      Math.sin(a) * 0.42 + Math.sin(ta) * 0.16
    );
    twig.rotation.set(Math.sin(ta) * 0.52, 0, -Math.cos(ta) * 0.52);
    g.add(twig);
  }

  // Rich sculpted 16-cluster multi-layered volumetric canopy
  const canopy = new THREE.Group();
  canopy.position.y = 2.02;
  const clusters = [
    // Deep shadow underside skirt (tier 0)
    [-0.78, -0.18, 0.34, 0.56, 0],
    [0.82, -0.14, -0.26, 0.58, 0],
    [0.14, -0.22, -0.78, 0.54, 0],
    [-0.24, -0.20, 0.72, 0.52, 0],
    // Rich emerald mid-canopy (tier 1)
    [-0.92, 0.22, -0.12, 0.62, 1],
    [0.88, 0.26, 0.30, 0.60, 1],
    [0.02, 0.16, 0.02, 0.78, 1],
    [0.44, 0.28, -0.72, 0.56, 1],
    [-0.46, 0.24, 0.68, 0.56, 1],
    // Vibrant upper crown lobes (tier 2)
    [-0.56, 0.64, 0.22, 0.58, 2],
    [0.54, 0.68, -0.18, 0.58, 2],
    [0.10, 0.62, 0.56, 0.52, 2],
    [-0.12, 0.68, -0.54, 0.52, 2],
    // Sunlit chartreuse top crown highlights (tier 3)
    [-0.26, 1.02, 0.16, 0.50, 3],
    [0.28, 1.04, -0.12, 0.48, 3],
    [0.02, 1.24, 0.04, 0.46, 3],
  ];

  for (let i = 0; i < clusters.length; i++) {
    const [px, py, pz, r, tier] = clusters[i];
    const geo = createOrganicLeafClusterGeo(THREE, r * (0.94 + rand() * 0.16), i * 1.3 + rand() * 4, 0.76 + rand() * 0.12, 2);
    const puff = new THREE.Mesh(geo, leafMats[tier]);
    puff.position.set(px, py, pz);
    puff.rotation.set((rand() - 0.5) * 0.4, rand() * Math.PI * 2, (rand() - 0.5) * 0.4);
    puff.castShadow = true;
    puff.receiveShadow = true;
    canopy.add(puff);
  }
  g.add(canopy);
  g.userData.canopy = canopy;
  g.userData.swayPhase = rand() * Math.PI * 2;
  g.scale.setScalar(scale);
  return g;
}

/** Hero-grade multi-tiered pine tree with 6 scalloped drooping whorls + rough-bark flared trunk. */
function buildPineTree(THREE, matLib, scale = 1, snowy = false, seed = 1) {
  const g = new THREE.Group();
  const rand = mulberry32(seed);
  const barkMat = matLib.materials.roughBark;
  const leafDark = matLib.makePineNeedleMaterial(snowy ? 0x3b636a : 0x3a7a48);
  const leafMid = matLib.makePineNeedleMaterial(snowy ? 0x4b777f : 0x4d9954);
  const leafTip = matLib.makePineNeedleMaterial(snowy ? 0x5c8b94 : 0x67b85e);
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xe6effc, roughness: 0.88, envMapIntensity: 0.30 });

  // Visible rough-bark flared trunk
  const trunkPts = [
    new THREE.Vector2(0.01, -0.04),
    new THREE.Vector2(0.24, 0.0),
    new THREE.Vector2(0.16, 0.36),
    new THREE.Vector2(0.12, 1.45),
    new THREE.Vector2(0.05, 3.2),
    new THREE.Vector2(0.01, 3.5),
  ];
  const trunk = new THREE.Mesh(new THREE.LatheGeometry(trunkPts, 9), barkMat);
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);

  const canopy = new THREE.Group();
  const whorls = [
    [1.02, 1.18, 0.96, 10, leafDark],
    [1.56, 1.04, 0.92, 9, leafDark],
    [2.08, 0.88, 0.88, 9, leafMid],
    [2.56, 0.72, 0.82, 8, leafMid],
    [3.00, 0.54, 0.76, 8, leafTip],
    [3.42, 0.34, 0.68, 7, leafTip],
  ];
  for (let i = 0; i < whorls.length; i++) {
    const [y, r, h, lobes, mat] = whorls[i];
    const whorlGeo = createPineWhorlGeo(THREE, r, h, lobes, i * 0.73 + rand() * 3);
    const tier = new THREE.Mesh(whorlGeo, mat);
    tier.position.y = y;
    tier.rotation.y = i * 0.42 + rand() * 0.3;
    tier.castShadow = true;
    tier.receiveShadow = true;
    canopy.add(tier);

    if (snowy) {
      const capGeo = createPineWhorlGeo(THREE, r * 0.78, h * 0.46, lobes, i * 0.73 + rand() * 3);
      const cap = new THREE.Mesh(capGeo, snowMat);
      cap.position.y = y + h * 0.28;
      cap.rotation.y = tier.rotation.y;
      canopy.add(cap);
    }
  }
  g.add(canopy);
  g.userData.canopy = canopy;
  g.userData.swayPhase = rand() * Math.PI * 2;
  g.scale.setScalar(scale);
  return g;
}

/** Leafy foundation shrub/bush hugging cottage bases, boulders, and fence corners. */
function buildShrub(THREE, rand, matLib, scale = 1, { withBerries = true, preset = 'makulay-day' } = {}) {
  const g = new THREE.Group();
  const isSunset = preset === 'sunset-fiesta';
  const cols = isSunset ? [0x344a22, 0x4f682b, 0x6f8030] : [0x265926, 0x3b7f30, 0x5ba33c];
  const mats = cols.map((c) => matLib.makeOakLeafMaterial(c));

  const puffs = [
    [-0.24, 0.16, 0.10, 0.24, 0],
    [0.24, 0.14, -0.06, 0.22, 0],
    [0.0, 0.22, 0.0, 0.29, 1],
    [-0.12, 0.30, -0.10, 0.20, 2],
    [0.14, 0.28, 0.14, 0.19, 2],
  ];
  for (let i = 0; i < puffs.length; i++) {
    const [px, py, pz, r, t] = puffs[i];
    const m = new THREE.Mesh(createOrganicLeafClusterGeo(THREE, r, i * 2.1 + rand() * 5, 0.78, 1), mats[t]);
    m.position.set(px, py, pz);
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
  }
  if (withBerries) {
    const bColors = [0xe54b4b, 0xf4c430, 0xf270a1];
    const bMat = matLib.makeGlossyProduceMaterial(bColors[Math.floor(rand() * bColors.length)], { roughness: 0.26 });
    for (let i = 0; i < 4; i++) {
      const a = rand() * Math.PI * 2;
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.036, 7, 6), bMat);
      b.position.set(Math.cos(a) * 0.24, 0.22 + rand() * 0.14, Math.sin(a) * 0.22);
      g.add(b);
    }
  }
  g.userData.swayPhase = rand() * Math.PI * 2;
  g.scale.setScalar(scale);
  return g;
}

function buildFenceRun(THREE, points, matLib, snowy = false) {
  const g = new THREE.Group();
  const woodMat = matLib.materials.weatheredWood;
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xe6effc, roughness: 0.88 });
  const postGeo = new THREE.CylinderGeometry(0.056, 0.072, 0.74, 8);

  for (let i = 0; i < points.length; i++) {
    const [px, pz, tilt = 0] = points[i];
    const py = groundHeight(px, pz);
    const post = new THREE.Mesh(postGeo, woodMat);
    post.position.set(px, py + 0.33, pz);
    post.rotation.z = tilt;
    post.castShadow = true;
    post.receiveShadow = true;
    g.add(post);

    if (snowy) {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.072, 8, 6), snowMat);
      cap.scale.set(1.05, 0.58, 1.05);
      cap.position.set(px, py + 0.70, pz);
      g.add(cap);
    }

    if (i < points.length - 1) {
      const [nx, nz] = points[i + 1];
      const ny = groundHeight(nx, nz);
      const v1 = new THREE.Vector3(px, py, pz);
      const v2 = new THREE.Vector3(nx, ny, nz);
      const len = v1.distanceTo(v2);
      const mid = v1.clone().add(v2).multiplyScalar(0.5);
      const yaw = Math.atan2(v2.x - v1.x, v2.z - v1.z);

      for (const railY of [0.24, 0.51]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.068, len + 0.06), woodMat);
        rail.position.set(mid.x, mid.y + railY, mid.z);
        rail.rotation.y = yaw;
        rail.castShadow = true;
        g.add(rail);
        if (snowy && railY > 0.4) {
          const sRail = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.036, len + 0.02), snowMat);
          sRail.position.set(mid.x, mid.y + railY + 0.044, mid.z);
          sRail.rotation.y = yaw;
          g.add(sRail);
        }
      }
    }
  }
  return g;
}

function buildBarrel(THREE, matLib) {
  const g = new THREE.Group();
  const woodMat = matLib.materials.weatheredWood;
  const hoopMat = matLib.materials.brushedIron;
  const brassMat = matLib.materials.polishedBrass;

  const pts = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.18, 0.02),
    new THREE.Vector2(0.225, 0.24),
    new THREE.Vector2(0.18, 0.48),
    new THREE.Vector2(0.01, 0.50),
  ];
  const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 20), woodMat);
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Shiny brushed-iron hoops + rivets
  for (const [hy, hr] of [[0.09, 0.198], [0.24, 0.228], [0.40, 0.198]]) {
    const hoop = new THREE.Mesh(new THREE.CylinderGeometry(hr, hr, 0.034, 22, 1, true), hoopMat);
    hoop.position.y = hy;
    // Give solid rim feel with a subtle torus lip
    const lip = new THREE.Mesh(new THREE.TorusGeometry(hr, 0.011, 8, 22), hoopMat);
    lip.rotation.x = Math.PI / 2;
    lip.position.y = hy;
    g.add(hoop, lip);

    // Subtle brass rivets around top & bottom hoops
    if (hy !== 0.24) {
      for (let r = 0; r < 6; r++) {
        const a = (r / 6) * Math.PI * 2;
        const rivet = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 6, 6), brassMat);
        rivet.position.set(Math.cos(a) * (hr + 0.01), hy, Math.sin(a) * (hr + 0.01));
        g.add(rivet);
      }
    }
  }
  return g;
}

function buildFirewoodStack(THREE, matLib, snowy = false) {
  const g = new THREE.Group();
  const barkMat = matLib.materials.roughBark;
  const endMat = new THREE.MeshStandardMaterial({
    color: 0xc8a06c,
    bumpMap: matLib.textures.weatheredWood.bumpMap,
    bumpScale: 0.02,
    roughness: 0.88,
  });
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xe6effc, roughness: 0.88 });
  const rows = [
    [-0.16, 0.06], [0, 0.06], [0.16, 0.06],
    [-0.08, 0.17], [0.08, 0.17],
    [0, 0.28],
  ];
  const logGeo = new THREE.CylinderGeometry(0.065, 0.068, 0.42, 8);
  logGeo.rotateX(Math.PI / 2);
  for (const [lx, ly] of rows) {
    const log = new THREE.Mesh(logGeo, [barkMat, endMat, endMat]);
    log.position.set(lx, ly, 0);
    log.castShadow = true;
    g.add(log);
  }
  if (snowy) {
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 0.44), snowMat);
    cap.position.set(0, 0.33, 0);
    g.add(cap);
  }
  return g;
}

function buildSnowman(THREE, matLib) {
  const g = new THREE.Group();
  const snowMat = new THREE.MeshStandardMaterial({
    color: 0xf0f6ff,
    roughness: 0.84,
    emissive: 0x2a3b5c,
    emissiveIntensity: 0.18,
    envMapIntensity: 0.32,
  });
  const coalMat = new THREE.MeshStandardMaterial({ color: 0x161922, roughness: 0.72 });
  const carrotMat = matLib.makeGlossyProduceMaterial(0xf07121, { roughness: 0.34 });
  const scarfMat = matLib.makeWovenClothMaterial(0xc42833, { side: THREE.DoubleSide });
  const goldTrimMat = matLib.makeWovenClothMaterial(0xf4c430, { side: THREE.DoubleSide });
  const hatMat = matLib.makeWovenClothMaterial(0x222638);
  const stickMat = matLib.materials.roughBark;

  const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.36, 18, 14), snowMat);
  b1.position.y = 0.30;
  b1.castShadow = true;
  const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.25, 18, 14), snowMat);
  b2.position.y = 0.78;
  b2.castShadow = true;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 18, 14), snowMat);
  head.position.y = 1.15;
  head.castShadow = true;
  g.add(b1, b2, head);

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.16, 8), carrotMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 1.15, 0.22);
  g.add(nose);
  for (const ex of [-0.065, 0.065]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), coalMat);
    eye.position.set(ex, 1.21, 0.155);
    g.add(eye);
  }
  for (const by of [0.85, 0.74, 0.62]) {
    const btn = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), coalMat);
    btn.position.set(0, by, by > 0.65 ? 0.24 : 0.31);
    g.add(btn);
  }

  // Woven knit scarf with fluttering tail pivot
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.045, 10, 22), scarfMat);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 0.99;
  g.add(scarf);

  const tailPivot = new THREE.Group();
  tailPivot.position.set(0.14, 0.99, 0.15);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.28, 0.035), scarfMat);
  tail.position.set(0, -0.14, 0);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.084, 0.042, 0.04), goldTrimMat);
  stripe.position.set(0, -0.23, 0.002);
  tailPivot.add(tail, stripe);
  tailPivot.rotation.z = 0.22;
  g.add(tailPivot);

  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.20, 0.035, 16), hatMat);
  brim.position.y = 1.31;
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.22, 16), hatMat);
  top.position.y = 1.43;
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.136, 0.136, 0.045, 16), scarfMat);
  band.position.y = 1.35;
  g.add(brim, top, band);

  for (const s of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.02, 0.44, 6), stickMat);
    arm.position.set(s * 0.36, 0.88, 0);
    arm.rotation.z = s * -1.05;
    g.add(arm);
  }
  return { group: g, scarfTail: tailPivot };
}

function buildStreetlamp(THREE, matLib, glowTex) {
  const g = new THREE.Group();
  const ironMat = matLib.materials.brushedIron;
  const brassMat = matLib.materials.polishedBrass;
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xffe4a0,
    emissive: 0xffc85c,
    emissiveIntensity: 1.8,
    roughness: 0.08,
    metalness: 0.14,
    envMapIntensity: 1.6,
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.15, 0.36, 10), ironMat);
  base.position.y = 0.18;
  const baseRing = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.02, 8, 14), brassMat);
  baseRing.rotation.x = Math.PI / 2;
  baseRing.position.y = 0.36;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.056, 2.35, 10), ironMat);
  pole.position.y = 1.38;
  pole.castShadow = true;
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.075, 0.09, 10), brassMat);
  collar.position.y = 2.48;
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.19, 6), ironMat);
  cap.position.y = 2.86;
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 10), brassMat);
  finial.position.y = 2.98;
  const cage = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.28, 6), glassMat);
  cage.position.y = 2.66;
  g.add(base, baseRing, pole, collar, cap, finial, cage);

  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: 0.82,
    })
  );
  halo.position.y = 2.66;
  halo.scale.set(1.5, 1.5, 1);
  g.add(halo);

  return { group: g, halo, glassMat };
}

function buildCatenaryFairyLights(THREE, pStart, pEnd, sag, bulbCount, glowTex) {
  const g = new THREE.Group();
  const mid = pStart.clone().lerp(pEnd, 0.5);
  mid.y -= sag;
  const curve = new THREE.QuadraticBezierCurve3(pStart, mid, pEnd);

  const cord = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 20, 0.016, 6, false),
    new THREE.MeshBasicMaterial({ color: 0x1c1d26 })
  );
  g.add(cord);

  const bulbs = [];
  const bulbGeo = new THREE.SphereGeometry(0.06, 10, 8);
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffe8b0 });

  for (let i = 1; i < bulbCount; i++) {
    const u = i / bulbCount;
    const pos = curve.getPoint(u);
    const bulb = new THREE.Mesh(bulbGeo, bulbMat);
    bulb.position.copy(pos);
    bulb.position.y -= 0.04;
    g.add(bulb);

    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        opacity: 0.72,
      })
    );
    halo.position.copy(bulb.position);
    halo.scale.set(0.55, 0.55, 1);
    g.add(halo);
    bulbs.push({ halo, phase: i * 0.9 });
  }
  return { group: g, bulbs };
}

function buildCatenaryBanderitas(THREE, matLib, pStart, pEnd, sag, flagCount, seed = 1) {
  const g = new THREE.Group();
  const rand = mulberry32(seed);
  const mid = pStart.clone().lerp(pEnd, 0.5);
  mid.y -= sag;
  const curve = new THREE.QuadraticBezierCurve3(pStart, mid, pEnd);

  const cord = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 22, 0.014, 5, false),
    new THREE.MeshBasicMaterial({ color: 0x261a24 })
  );
  g.add(cord);

  const palette = [0xe63946, 0xf7b801, 0x06a77d, 0x7b2cbf, 0xff7b00];
  const clothMats = palette.map((c) =>
    matLib.makeWovenClothMaterial(c, {
      side: THREE.DoubleSide,
      emissive: c,
      emissiveIntensity: 0.14,
    })
  );
  const triGeo = new THREE.BufferGeometry();
  triGeo.setAttribute(
    'position',
    new THREE.Float32BufferAttribute([-0.14, 0, 0, 0.14, 0, 0, 0, -0.34, 0], 3)
  );
  triGeo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 0.5, 0], 2));
  triGeo.computeVertexNormals();

  const flags = [];
  for (let i = 1; i < flagCount; i++) {
    const u = i / flagCount;
    const pos = curve.getPoint(u);
    const flag = new THREE.Mesh(triGeo, clothMats[i % clothMats.length]);
    flag.position.copy(pos);
    flag.rotation.y = Math.atan2(pEnd.x - pStart.x, pEnd.z - pStart.z) + Math.PI / 2;
    g.add(flag);
    flags.push({ flag, phase: rand() * Math.PI * 2 });
  }
  return { group: g, flags };
}

/** Colorful flapping-wing butterfly tracing smooth Lissajous paths over wildflowers. */
function buildButterfly(THREE, wingColor, accentColor, seed = 1) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.008, 0.038, 4, 6),
    new THREE.MeshBasicMaterial({ color: 0x1b1620 })
  );
  body.rotation.x = Math.PI / 2;
  g.add(body);

  const wingGeo = new THREE.ShapeGeometry(
    (() => {
      const sh = new THREE.Shape();
      sh.moveTo(0, 0);
      sh.bezierCurveTo(0.04, 0.04, 0.08, 0.03, 0.068, -0.01);
      sh.bezierCurveTo(0.06, -0.045, 0.025, -0.055, 0, -0.028);
      sh.closePath();
      return sh;
    })(),
    8
  );
  wingGeo.rotateX(-Math.PI / 2);

  const wingMat = new THREE.MeshBasicMaterial({ color: wingColor, side: THREE.DoubleSide });
  const tipMat = new THREE.MeshBasicMaterial({ color: accentColor, side: THREE.DoubleSide });

  const wingL = new THREE.Group();
  const mL = new THREE.Mesh(wingGeo, wingMat);
  const dL = new THREE.Mesh(new THREE.CircleGeometry(0.014, 7), tipMat);
  dL.rotation.x = -Math.PI / 2;
  dL.position.set(0.04, 0.002, -0.01);
  wingL.add(mL, dL);

  const wingR = new THREE.Group();
  const mR = mL.clone();
  mR.scale.x = -1;
  const dR = dL.clone();
  dR.position.x = -0.04;
  wingR.add(mR, dR);

  g.add(wingL, wingR);
  const rand = mulberry32(seed);
  return {
    group: g,
    wingL,
    wingR,
    center: new THREE.Vector3((rand() - 0.5) * 3.0, 0.8 + rand() * 0.65, -2.5 + (rand() - 0.5) * 3.0),
    ampX: 0.75 + rand() * 0.55,
    ampY: 0.16 + rand() * 0.14,
    ampZ: 0.65 + rand() * 0.45,
    speed: 0.65 + rand() * 0.35,
    flapSpeed: 18 + rand() * 6,
    phase: rand() * Math.PI * 2,
  };
}

function buildParticleField(THREE, count, seed, { color, size, spreadX, spreadZ, minY, maxY, opacity = 0.85, glowTex = null }) {
  const rand = mulberry32(seed);
  const positions = new Float32Array(count * 3);
  const baseData = [];
  for (let i = 0; i < count; i++) {
    const x = (rand() - 0.5) * spreadX;
    const y = minY + rand() * (maxY - minY);
    const z = -12 + rand() * spreadZ;
    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;
    baseData.push({
      x,
      y,
      z,
      speedY: 0.35 + rand() * 0.55,
      swayAmp: 0.18 + rand() * 0.32,
      swayFreq: 0.6 + rand() * 1.1,
      phase: rand() * Math.PI * 2,
    });
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({
    color,
    size,
    map: glowTex || undefined,
    transparent: true,
    opacity,
    depthWrite: false,
    blending: glowTex ? THREE.AdditiveBlending : THREE.NormalBlending,
  });
  const points = new THREE.Points(geo, mat);
  return { points, geo, baseData, minY, maxY };
}

// ---------------------------------------------------------------------------
// Preset Lighting Configurations
// ---------------------------------------------------------------------------

function buildLightingSpec(preset) {
  if (preset === 'malambot-night') {
    return {
      background: 0x161c3d,
      fogColor: 0x383a66,
      fogNear: 15,
      fogFar: 46,
      hemiSky: 0x8bb8f8,
      hemiGround: 0x2d3556,
      hemiIntensity: 0.92,
      keyColor: 0xaad4ff,
      keyIntensity: 1.45,
      keyPos: [-3.8, 8.0, 4.5],
      fillColor: 0xffb35a,
      fillIntensity: 1.15,
      fillPos: [4.2, 3.2, 3.8],
      rimColor: 0x9bd6ff,
      rimIntensity: 2.8,
      rimPos: [0.0, 4.5, -4.5],
      heroRimColor: 0x9bd6ff,
      heroRimPower: 2.1,
      heroRimStrength: 1.05,
      hatRimColor: 0xc2e6ff,
    };
  }
  if (preset === 'sunset-fiesta') {
    return {
      background: 0x4f2448,
      fogColor: 0xc26e58,
      fogNear: 15,
      fogFar: 48,
      hemiSky: 0xffc098,
      hemiGround: 0x5c3a50,
      hemiIntensity: 1.24,
      keyColor: 0xffd299,
      keyIntensity: 2.55,
      keyPos: [-3.2, 6.0, 5.8],
      fillColor: 0xa474c9,
      fillIntensity: 0.92,
      fillPos: [4.6, 3.6, 4.2],
      rimColor: 0xff8a2b,
      rimIntensity: 3.4,
      rimPos: [-0.8, 3.8, -4.8],
      heroRimColor: 0xff9b42,
      heroRimPower: 1.95,
      heroRimStrength: 1.1,
      hatRimColor: 0xffc870,
    };
  }
  // makulay-day
  return {
    background: 0x6daef5,
    fogColor: 0xb5d8fc,
    fogNear: 18,
    fogFar: 52,
    hemiSky: 0xbbe0ff,
    hemiGround: 0xa89b78,
    hemiIntensity: 1.15,
    keyColor: 0xfff2d6,
    keyIntensity: 2.6,
    keyPos: [4.5, 8.5, 5.5],
    fillColor: 0x7db9ff,
    fillIntensity: 0.62,
    fillPos: [-4.2, 3.8, 3.0],
    rimColor: 0xffcf70,
    rimIntensity: 3.1,
    rimPos: [-3.2, 4.2, -3.5],
    heroRimColor: 0xffdc88,
    heroRimPower: 2.15,
    heroRimStrength: 0.95,
    hatRimColor: 0xffe59e,
  };
}

// ---------------------------------------------------------------------------
// Public Factory
// ---------------------------------------------------------------------------

export function createStorybookEnvironment(THREE, { preset = 'makulay-day' } = {}) {
  const activePreset = ENVIRONMENT_PRESETS.includes(preset) ? preset : 'makulay-day';
  const isNight = activePreset === 'malambot-night';
  const isSunset = activePreset === 'sunset-fiesta';
  const group = new THREE.Group();
  const seedBase = isNight ? 202609 : isSunset ? 202606 : 202604;
  const rand = mulberry32(seedBase);

  const matLib = createStorybookMaterialLibrary(THREE, { preset: activePreset, seed: seedBase });
  const windUniforms = { uWindTime: { value: 0 } };

  const grassPalette = isNight ? 'night' : isSunset ? 'sunset' : 'day';
  const grassTex = makeGrassTexture(THREE, grassPalette);
  const dirtTex = makeDirtTexture(THREE, grassPalette);
  const pathAlphaTex = makePathAlphaTexture(THREE);
  const warmGlowTex = makeGlowSpriteTexture(THREE, '#FFF0C2', '#FFAE42');
  const softPollenTex = makeGlowSpriteTexture(THREE, '#FFF8DC', '#FFD978');

  const smokeSystems = [];
  const flickerGlassMats = [];
  const swayCanopies = [];
  const animatedLights = [];
  const animatedFlags = [];
  const animatedHalos = [];
  const extraLights = [];
  const animatedPointLights = [];
  const butterflies = [];
  let snowmanRef = null;

  // 1. Sky dome + celestial elements
  group.add(buildSkyDome(THREE, activePreset));

  if (isNight) {
    const starPositions = new Float32Array(260 * 3);
    for (let i = 0; i < 260; i++) {
      const theta = rand() * Math.PI * 2;
      const phi = 0.08 + rand() * 0.44 * Math.PI;
      const r = 54;
      starPositions[i * 3] = Math.cos(theta) * Math.cos(phi) * r;
      starPositions[i * 3 + 1] = Math.sin(phi) * r;
      starPositions[i * 3 + 2] = Math.sin(theta) * Math.cos(phi) * r;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    group.add(
      new THREE.Points(
        starGeo,
        new THREE.PointsMaterial({ color: 0xf4f8ff, size: 0.42, transparent: true, opacity: 0.9 })
      )
    );

    const moon = new THREE.Mesh(
      new THREE.SphereGeometry(2.3, 24, 18),
      new THREE.MeshBasicMaterial({ color: 0xfaf2d8 })
    );
    moon.position.set(6.8, 13.8, -32);
    group.add(moon);
    const moonHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: makeGlowSpriteTexture(THREE, '#EEF6FF', '#99C2FF'),
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        opacity: 0.65,
      })
    );
    moonHalo.position.copy(moon.position);
    moonHalo.scale.set(13, 13, 1);
    group.add(moonHalo);
  } else if (isSunset) {
    const sunDisc = new THREE.Mesh(
      new THREE.CircleGeometry(3.4, 32),
      new THREE.MeshBasicMaterial({ color: 0xffe49c })
    );
    sunDisc.position.set(-1.6, 5.2, -38);
    group.add(sunDisc);
    const sunHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: makeGlowSpriteTexture(THREE, '#FFECC2', '#FF8E3C'),
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        opacity: 0.85,
      })
    );
    sunHalo.position.set(-1.6, 5.2, -37.8);
    sunHalo.scale.set(22, 22, 1);
    group.add(sunHalo);
  } else {
    const dayGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: makeGlowSpriteTexture(THREE, '#FFFFFF', '#FFE8A8'),
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        opacity: 0.55,
      })
    );
    dayGlow.position.set(-9, 18, -38);
    dayGlow.scale.set(18, 18, 1);
    group.add(dayGlow);
  }

  // Drifting stylized clouds
  const clouds = [];
  const cloudSpots = [
    [-6.8, 11.4, -24, 1.38],
    [6.2, 12.6, -26, 1.52],
    [-1.0, 14.0, -32, 1.24],
    [11.8, 10.6, -22, 1.15],
  ];
  const cloudTint = isNight ? 0x3b4166 : isSunset ? 0xf59d78 : 0xffffff;
  const cloudEmissive = isNight ? 0x2a2f54 : isSunset ? 0xd96854 : 0xdbeafe;
  for (const [cx, cy, cz, cs] of cloudSpots) {
    const cloud = buildCloudCluster(THREE, rand, cs, cloudTint, cloudEmissive, isNight ? 0.35 : 0.30);
    cloud.position.set(cx, cy, cz);
    group.add(cloud);
    clouds.push({ cloud, baseX: cx, speed: 0.14 + rand() * 0.12 });
  }

  // 2. Rolling terrain
  const terrainGeo = new THREE.PlaneGeometry(50, 50, 72, 72);
  terrainGeo.rotateX(-Math.PI / 2);
  const posAttr = terrainGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    posAttr.setY(i, groundHeight(posAttr.getX(i), posAttr.getZ(i)));
  }
  terrainGeo.computeVertexNormals();
  const terrain = new THREE.Mesh(
    terrainGeo,
    new THREE.MeshStandardMaterial({
      map: grassTex,
      roughness: isNight ? 0.86 : 0.94,
      metalness: 0.0,
      envMapIntensity: 0.20,
    })
  );
  terrain.receiveShadow = true;
  group.add(terrain);

  // 3. Organic feathered dirt/cobble footpath running cleanly under hero at (0, 0, 0)
  const pathPts = [];
  for (let z = 6.5; z >= -16.5; z -= 0.72) {
    const x = pathCenterX(z);
    pathPts.push(new THREE.Vector3(x, groundHeight(x, z) + 0.014, z));
  }
  const pathWidth = 1.62;
  const pathVerts = [];
  const pathUVs = [];
  const pathIdx = [];
  for (let i = 0; i < pathPts.length; i++) {
    const p = pathPts[i];
    const next = pathPts[Math.min(i + 1, pathPts.length - 1)];
    const prev = pathPts[Math.max(i - 1, 0)];
    const dir = next.clone().sub(prev).normalize();
    const perp = new THREE.Vector3(-dir.z, 0, dir.x);
    const taper = i > pathPts.length - 6 ? 0.84 : 1.0;
    const hw = pathWidth * 0.5 * taper;
    const left = p.clone().addScaledVector(perp, -hw);
    const right = p.clone().addScaledVector(perp, hw);
    pathVerts.push(left.x, left.y, left.z, right.x, right.y, right.z);
    const v = i / (pathPts.length - 1);
    pathUVs.push(0, v, 1, v);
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
  const dirtPath = new THREE.Mesh(
    pathGeo,
    new THREE.MeshStandardMaterial({
      map: dirtTex,
      bumpMap: matLib.textures.roughStone.bumpMap,
      bumpScale: 0.014,
      alphaMap: pathAlphaTex,
      transparent: true,
      roughness: 0.94,
      metalness: 0.0,
      envMapIntensity: 0.18,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  dirtPath.receiveShadow = true;
  group.add(dirtPath);

  // Grounded stepping stones along the path beyond hero stage (roughStone PBR)
  const stoneStepMat = matLib.materials.roughStone;
  for (let z = -1.6; z >= -9.0; z -= 1.05) {
    const sx = pathCenterX(z) + Math.sin(z * 1.9) * 0.22;
    const stone = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, 0.04, 8), stoneStepMat);
    stone.scale.set(1.25, 1, 0.85);
    stone.position.set(sx, groundHeight(sx, z) + 0.014, z);
    stone.rotation.y = rand() * Math.PI;
    stone.receiveShadow = true;
    group.add(stone);
  }

  // Mossy boulders & verge pebbles
  const pebbleGeo = new THREE.DodecahedronGeometry(0.06, 0);
  for (let i = 0; i < 34; i++) {
    const z = -10 + rand() * 14;
    const side = rand() > 0.5 ? 1 : -1;
    const x = pathCenterX(z) + side * (0.58 + rand() * 0.34);
    const peb = new THREE.Mesh(pebbleGeo, stoneStepMat);
    peb.scale.set(0.8 + rand() * 1.1, 0.4 + rand() * 0.3, 0.8 + rand() * 0.9);
    peb.position.set(x, groundHeight(x, z) + 0.015, z);
    peb.rotation.y = rand() * Math.PI * 2;
    group.add(peb);
  }

  const mossMat = matLib.makeOakLeafMaterial(isNight ? 0x486475 : isSunset ? 0x5c6d2c : 0x4d8a30);
  const boulderSpots = [
    [-2.4, -2.5, 0.42],
    [2.3, -4.6, 0.36],
    [-3.1, -6.4, 0.48],
    [1.68, -1.85, 0.28], // Foreground close-up mossy rock
  ];
  for (const [bx, bz, br] of boulderSpots) {
    const rock = new THREE.Group();
    const b = new THREE.Mesh(createOrganicLeafClusterGeo(THREE, br, bx * 7, 0.72, 1), stoneStepMat);
    b.scale.set(1.25, 0.92, 1.05);
    b.castShadow = true;
    b.receiveShadow = true;
    rock.add(b);
    if (!isNight) {
      // Soft mossy patch crowning the boulder
      const moss = new THREE.Mesh(createOrganicLeafClusterGeo(THREE, br * 0.62, bz * 5, 0.34, 1), mossMat);
      moss.position.set(br * 0.08, br * 0.42, br * 0.06);
      rock.add(moss);
    }
    rock.position.set(bx, groundHeight(bx, bz) + br * 0.22, bz);
    rock.rotation.y = rand() * Math.PI;
    group.add(rock);
  }

  // 4. Rustic weathered-wood fences framing the path
  group.add(
    buildFenceRun(
      THREE,
      [
        [-1.32, 3.0, -0.05],
        [-1.18, 1.75, 0.03],
        [-1.08, 0.55, -0.02],
        [-1.05, -0.85, 0.04],
        [-1.20, -2.35, -0.03],
        [-1.42, -3.95, 0.02],
      ],
      matLib,
      isNight
    )
  );
  group.add(
    buildFenceRun(
      THREE,
      [
        [1.22, -1.8, 0.03],
        [1.08, -3.3, -0.04],
        [0.92, -4.85, 0.02],
      ],
      matLib,
      isNight
    )
  );

  // 5. Dense curved multi-blade grass tufts + richer wildflowers + lavender sprigs (with travelling wind wave!)
  const dummy = new THREE.Object3D();
  if (!isNight) {
    const tuftCount = 1350;
    const tuftGeo = createCurvedGrassTuftGeo(THREE);
    const tuftMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.88,
      metalness: 0.0,
      side: THREE.DoubleSide,
      envMapIntensity: 0.24,
    });
    attachWindSway(tuftMat, windUniforms, { refHeight: 0.24, ampX: 0.072, ampZ: 0.034, key: 'grass' });
    const grassTufts = new THREE.InstancedMesh(tuftGeo, tuftMat, tuftCount);
    const tuftColors = isSunset
      ? [new THREE.Color(0x5f6e2e), new THREE.Color(0x7c8034), new THREE.Color(0xa6943c), new THREE.Color(0x4c5824)]
      : [new THREE.Color(0x448e2a), new THREE.Color(0x5eb238), new THREE.Color(0x82c946), new THREE.Color(0x367422)];

    let gIdx = 0;
    for (let i = 0; i < tuftCount; i++) {
      const z = -10.5 + rand() * 16.0;
      const side = rand() > 0.5 ? 1 : -1;
      const x = pathCenterX(z) + side * (0.54 + Math.pow(rand(), 1.25) * 4.5);
      if (Math.hypot(x, z) < 0.72) continue;
      const y = groundHeight(x, z);
      dummy.position.set(x, y - 0.01, z);
      dummy.rotation.set((rand() - 0.5) * 0.16, rand() * Math.PI * 2, (rand() - 0.5) * 0.16);
      const sx = 0.88 + rand() * 0.65;
      const sy = 0.75 + rand() * 0.92;
      dummy.scale.set(sx, sy, sx);
      dummy.updateMatrix();
      grassTufts.setMatrixAt(gIdx, dummy.matrix);
      grassTufts.setColorAt(gIdx, tuftColors[Math.floor(rand() * tuftColors.length)]);
      gIdx++;
    }
    grassTufts.count = gIdx;
    grassTufts.instanceMatrix.needsUpdate = true;
    if (grassTufts.instanceColor) grassTufts.instanceColor.needsUpdate = true;
    group.add(grassTufts);

    // Daisies & poppies with curved stems and wind sway
    const flowerCount = isSunset ? 160 : 240;
    const stemGeo = new THREE.CylinderGeometry(0.008, 0.012, 0.19, 5);
    // Slight organic stem bow
    const sPos = stemGeo.attributes.position;
    for (let i = 0; i < sPos.count; i++) {
      const hy = sPos.getY(i) + 0.095;
      const bend = (hy / 0.19) * (hy / 0.19) * 0.025;
      sPos.setXYZ(i, sPos.getX(i) + bend, hy, sPos.getZ(i));
    }
    stemGeo.computeVertexNormals();
    const stemMat = new THREE.MeshStandardMaterial({ color: isSunset ? 0x3f5422 : 0x2f6b22, roughness: 0.86, envMapIntensity: 0.20 });
    attachWindSway(stemMat, windUniforms, { refHeight: 0.20, ampX: 0.056, ampZ: 0.028, key: 'flower' });
    const stems = new THREE.InstancedMesh(stemGeo, stemMat, flowerCount);

    const petalGeo = new THREE.SphereGeometry(0.031, 7, 5);
    petalGeo.scale(1.18, 0.38, 0.82);
    petalGeo.translate(0, 0.19, 0);
    const petalMat = new THREE.MeshStandardMaterial({ roughness: 0.44, envMapIntensity: 0.42 });
    attachWindSway(petalMat, windUniforms, { refHeight: 0.20, ampX: 0.056, ampZ: 0.028, key: 'petal' });
    const petals = new THREE.InstancedMesh(petalGeo, petalMat, flowerCount * 5);

    const centerGeo = new THREE.SphereGeometry(0.022, 7, 6);
    centerGeo.scale(1, 0.55, 1);
    centerGeo.translate(0, 0.19, 0);
    const centerMat = new THREE.MeshStandardMaterial({ color: 0xf7cf3c, roughness: 0.48 });
    attachWindSway(centerMat, windUniforms, { refHeight: 0.20, ampX: 0.056, ampZ: 0.028, key: 'center' });
    const centers = new THREE.InstancedMesh(centerGeo, centerMat, flowerCount);

    const flowerColors = [
      new THREE.Color(0xe54b4b), // Poppy red
      new THREE.Color(0xf4c430), // Buttercup gold
      new THREE.Color(0x9b5de5), // Meadow violet
      new THREE.Color(0xf2842d), // Marigold orange
      new THREE.Color(0xf270a1), // Pink cosmos
      new THREE.Color(0xfff9ee), // Crisp daisy white
    ];

    let fIdx = 0;
    let pIdx = 0;
    for (let attempt = 0; attempt < 1100 && fIdx < flowerCount; attempt++) {
      const z = -9.5 + rand() * 14.5;
      const side = rand() > 0.48 ? 1 : -1;
      const x = pathCenterX(z) + side * (0.62 + Math.pow(rand(), 1.32) * 3.9);
      if (Math.hypot(x, z) < 0.76) continue;
      const y = groundHeight(x, z);
      const s = 0.78 + rand() * 0.65;
      const tiltX = (rand() - 0.5) * 0.18;
      const tiltZ = (rand() - 0.5) * 0.18;
      const yaw = rand() * Math.PI * 2;
      const col = flowerColors[Math.floor(rand() * flowerColors.length)];

      dummy.position.set(x, y, z);
      dummy.rotation.set(tiltX, yaw, tiltZ);
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      stems.setMatrixAt(fIdx, dummy.matrix);

      // Tip offset matches curved stem top (local +0.025 in X rotated by yaw)
      const tipX = x + Math.cos(yaw) * 0.025 * s;
      const tipZ = z - Math.sin(yaw) * 0.025 * s;
      dummy.position.set(tipX, y, tipZ);
      dummy.rotation.set(tiltX, yaw, tiltZ);
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      centers.setMatrixAt(fIdx, dummy.matrix);

      for (let k = 0; k < 5; k++) {
        const ang = yaw + (k * Math.PI * 2) / 5;
        const pr = 0.036 * s;
        dummy.position.set(tipX + Math.cos(ang) * pr, y - 0.004 * s, tipZ + Math.sin(ang) * pr);
        dummy.rotation.set(tiltX * 0.5, -ang, tiltZ * 0.5);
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
    group.add(stems, petals, centers);

    // Tall lavender sprigs hugging the path verge
    const lavCount = 42;
    const lavStemGeo = new THREE.CylinderGeometry(0.008, 0.011, 0.30, 5);
    lavStemGeo.translate(0, 0.15, 0);
    const lavHeadGeo = new THREE.ConeGeometry(0.026, 0.14, 6);
    lavHeadGeo.translate(0, 0.28, 0);
    const lavStemMat = new THREE.MeshStandardMaterial({ color: 0x3b6e34, roughness: 0.88 });
    const lavHeadMat = new THREE.MeshStandardMaterial({ color: 0x8b5ad9, roughness: 0.72 });
    attachWindSway(lavStemMat, windUniforms, { refHeight: 0.32, ampX: 0.068, ampZ: 0.034, key: 'lav-stem' });
    attachWindSway(lavHeadMat, windUniforms, { refHeight: 0.32, ampX: 0.068, ampZ: 0.034, key: 'lav-head' });
    const lavStems = new THREE.InstancedMesh(lavStemGeo, lavStemMat, lavCount);
    const lavHeads = new THREE.InstancedMesh(lavHeadGeo, lavHeadMat, lavCount);
    for (let i = 0; i < lavCount; i++) {
      const z = -6.5 + rand() * 10.0;
      const side = i % 2 === 0 ? 1 : -1;
      const x = pathCenterX(z) + side * (0.78 + rand() * 1.15);
      if (Math.hypot(x, z) < 0.85) {
        dummy.scale.setScalar(0.001);
        dummy.updateMatrix();
      } else {
        const y = groundHeight(x, z);
        const s = 0.82 + rand() * 0.45;
        dummy.position.set(x, y, z);
        dummy.rotation.set((rand() - 0.5) * 0.22, rand() * Math.PI * 2, (rand() - 0.5) * 0.22);
        dummy.scale.setScalar(s);
        dummy.updateMatrix();
      }
      lavStems.setMatrixAt(i, dummy.matrix);
      lavHeads.setMatrixAt(i, dummy.matrix);
    }
    lavStems.instanceMatrix.needsUpdate = true;
    lavHeads.instanceMatrix.needsUpdate = true;
    group.add(lavStems, lavHeads);
  }

  // 6. Half-timbered storybook cottages with PBR contrast & chimney smoke
  const leftCottage = buildCottage(THREE, {
    matLib,
    shutterColor: 0x1e4631,
    scale: 0.92,
    preset: activePreset,
    smokeSystems,
    flickerGlassMats,
    seed: 11,
  });
  leftCottage.position.set(-2.95, groundHeight(-2.95, -9.2) - 0.14, -9.2);
  leftCottage.rotation.y = 0.34;
  group.add(leftCottage);

  const rightCottage = buildCottage(THREE, {
    matLib,
    shutterColor: 0x4a2545,
    scale: 0.90,
    preset: activePreset,
    smokeSystems,
    flickerGlassMats,
    seed: 29,
  });
  rightCottage.position.set(2.75, groundHeight(2.75, -10.2) - 0.14, -10.2);
  rightCottage.rotation.y = -0.32;
  group.add(rightCottage);

  // Foundation shrubs hugging cottages & fence corners
  if (!isNight) {
    const shrubSpots = [
      [-1.75, -7.8, 0.95],
      [-3.85, -7.4, 1.05],
      [1.85, -8.8, 0.92],
      [3.65, -8.6, 1.02],
      [-1.45, -1.65, 0.72],
      [1.48, -2.15, 0.76],
      [-1.58, 1.15, 0.68],
    ];
    for (const [sx, sz, ss] of shrubSpots) {
      const sh = buildShrub(THREE, rand, matLib, ss, { preset: activePreset });
      sh.position.set(sx, groundHeight(sx, sz) - 0.04, sz);
      group.add(sh);
      swayCanopies.push({ obj: sh, phase: sh.userData.swayPhase, amp: 0.022, speed: 1.8 });
    }
  }

  // Grounded storytelling props beside cottages (weathered wood + brushed iron hoops!)
  const leftLogs = buildFirewoodStack(THREE, matLib, isNight);
  leftLogs.position.set(-1.95, groundHeight(-1.95, -7.2) - 0.02, -7.2);
  leftLogs.rotation.y = 0.35;
  group.add(leftLogs);

  const barrel1 = buildBarrel(THREE, matLib);
  barrel1.position.set(-1.62, groundHeight(-1.62, -6.4) - 0.01, -6.4);
  group.add(barrel1);

  const barrel2 = buildBarrel(THREE, matLib);
  barrel2.position.set(1.75, groundHeight(1.75, -7.6) - 0.01, -7.6);
  group.add(barrel2);

  // 7. Upgraded Stone Windmill with woven cloth sails & brushed iron hub
  const windmill = buildWindmill(THREE, matLib, activePreset);
  windmill.group.position.set(-0.35, groundHeight(-0.35, -16.8) + 0.08, -16.8);
  windmill.group.rotation.y = 0.12;
  windmill.group.scale.setScalar(1.06);
  group.add(windmill.group);

  // 8. Preset-specific Hero Props & Living Particles
  let particles = null;

  if (isNight) {
    snowmanRef = buildSnowman(THREE, matLib);
    snowmanRef.group.position.set(1.18, groundHeight(1.18, -3.5) - 0.02, -3.5);
    snowmanRef.group.rotation.y = -0.35;
    group.add(snowmanRef.group);

    const fl1 = buildCatenaryFairyLights(
      THREE,
      new THREE.Vector3(-2.6, 3.85, -7.2),
      new THREE.Vector3(2.45, 3.75, -8.0),
      0.72,
      12,
      warmGlowTex
    );
    const fl2 = buildCatenaryFairyLights(
      THREE,
      new THREE.Vector3(-2.5, 4.35, -5.0),
      new THREE.Vector3(2.55, 4.25, -5.4),
      0.84,
      11,
      warmGlowTex
    );
    group.add(fl1.group, fl2.group);
    animatedLights.push(...fl1.bulbs, ...fl2.bulbs);

    for (const [lx, ly, lz, ph] of [[-1.9, 1.8, -6.8, 0.4], [1.9, 1.8, -7.8, 2.3]]) {
      const pt = new THREE.PointLight(0xffb452, 6.2, 9.5, 1.6);
      pt.position.set(lx, ly, lz);
      extraLights.push(pt);
      animatedPointLights.push({ light: pt, base: 6.2, phase: ph });
    }

    particles = buildParticleField(THREE, 240, 9913, {
      color: 0xf4f9ff,
      size: 0.085,
      spreadX: 16,
      spreadZ: 20,
      minY: 0,
      maxY: 9.5,
      opacity: 0.88,
    });
    group.add(particles.points);
  } else if (isSunset) {
    const b1 = buildCatenaryBanderitas(THREE, matLib, new THREE.Vector3(-3.0, 4.1, -3.5), new THREE.Vector3(3.0, 4.0, -4.0), 0.68, 14, 401);
    const b2 = buildCatenaryBanderitas(THREE, matLib, new THREE.Vector3(-2.8, 3.8, -6.5), new THREE.Vector3(2.8, 3.7, -7.0), 0.72, 14, 402);
    const b3 = buildCatenaryBanderitas(THREE, matLib, new THREE.Vector3(-2.6, 4.5, -9.0), new THREE.Vector3(2.6, 4.35, -9.6), 0.65, 13, 403);
    group.add(b1.group, b2.group, b3.group);
    animatedFlags.push(...b1.flags, ...b2.flags, ...b3.flags);

    const lampSpots = [
      [-1.55, -2.6],
      [1.62, -4.3],
      [-1.75, -6.5],
    ];
    for (let i = 0; i < lampSpots.length; i++) {
      const [lx, lz] = lampSpots[i];
      const lamp = buildStreetlamp(THREE, matLib, warmGlowTex);
      lamp.group.position.set(lx, groundHeight(lx, lz) - 0.02, lz);
      group.add(lamp.group);
      animatedHalos.push(lamp.halo);
      flickerGlassMats.push({ mat: lamp.glassMat, baseIntensity: 1.8, phase: i * 2.1 });

      const pt = new THREE.PointLight(0xffa642, 4.2, 7.5, 1.7);
      pt.position.set(lx, groundHeight(lx, lz) + 2.6, lz);
      extraLights.push(pt);
      animatedPointLights.push({ light: pt, base: 4.2, phase: i * 1.9 });
    }

    particles = buildParticleField(THREE, 120, 7741, {
      color: 0xffd07a,
      size: 0.14,
      spreadX: 12,
      spreadZ: 16,
      minY: 0.2,
      maxY: 6.2,
      opacity: 0.72,
      glowTex: softPollenTex,
    });
    group.add(particles.points);
  } else {
    // Daytime golden haystack mound on far right meadow
    const hayMat = matLib.makeWovenClothMaterial(0xd1a334);
    const hay = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.45, 14), hayMat);
    hay.position.set(3.2, groundHeight(3.2, -3.5) + 0.65, -3.5);
    hay.castShadow = true;
    group.add(hay);

    // 3 fluttering colorful butterflies dancing over the meadow wildflowers!
    const bConfigs = [
      [0xff9e2c, 0xfff5c0, 811],
      [0x5cc8ff, 0x1e4a8a, 822],
      [0xf270a1, 0xffe47a, 833],
    ];
    for (const [wc, ac, bs] of bConfigs) {
      const bf = buildButterfly(THREE, wc, ac, bs);
      group.add(bf.group);
      butterflies.push(bf);
    }

    // Floating sunlit pollen motes
    particles = buildParticleField(THREE, 85, 3311, {
      color: 0xfff5c0,
      size: 0.11,
      spreadX: 11,
      spreadZ: 15,
      minY: 0.3,
      maxY: 5.5,
      opacity: 0.52,
      glowTex: softPollenTex,
    });
    group.add(particles.points);
  }

  // 9. Hero-Grade Branching Oak & Multi-Tiered Pine Trees
  const oakSpots = [
    [-4.9, -4.8, 1.15],
    [4.4, -6.2, 1.25],
    [-4.6, -11.5, 1.42],
    [4.8, -11.8, 1.38],
  ];
  for (let i = 0; i < oakSpots.length; i++) {
    const [tx, tz, ts] = oakSpots[i];
    const tObj = isNight
      ? buildPineTree(THREE, matLib, ts * 1.1, true, 900 + i)
      : buildOakTree(THREE, rand, matLib, ts, activePreset);
    tObj.position.set(tx, groundHeight(tx, tz) - 0.12, tz);
    group.add(tObj);
    if (tObj.userData.canopy) {
      swayCanopies.push({ obj: tObj.userData.canopy, phase: tObj.userData.swayPhase, amp: 0.026, speed: 1.25 + (i % 3) * 0.18 });
    }
  }
  const pineSpots = [
    [0.4, -13.8, 1.3],
    [-6.8, -13.8, 1.55],
    [6.5, -14.2, 1.45],
    [2.8, -16.8, 1.65],
    [-3.8, -17.5, 1.72],
  ];
  for (let i = 0; i < pineSpots.length; i++) {
    const [px, pz, ps] = pineSpots[i];
    const pine = buildPineTree(THREE, matLib, ps, isNight, 1200 + i);
    pine.position.set(px, groundHeight(px, pz) - 0.12, pz);
    group.add(pine);
    if (pine.userData.canopy) {
      swayCanopies.push({ obj: pine.userData.canopy, phase: pine.userData.swayPhase, amp: 0.020, speed: 1.05 + (i % 3) * 0.15 });
    }
  }

  // 10. Distant rolling hills & misty snow-capped alpine mountains
  const hillColor = isNight ? 0x3b4d78 : isSunset ? 0x5c3852 : 0x457c49;
  const hillMat = new THREE.MeshStandardMaterial({ color: hillColor, roughness: 0.96, envMapIntensity: 0.14 });
  const ridgeColor = isNight ? 0x4d5b8c : isSunset ? 0x7b4266 : 0x7a9ac2;
  const ridgeMat = new THREE.MeshStandardMaterial({ color: ridgeColor, roughness: 0.96, envMapIntensity: 0.14 });
  const capMat = new THREE.MeshStandardMaterial({
    color: isNight ? 0xcad8f5 : isSunset ? 0xf5be8e : 0xf2f7ff,
    roughness: 0.92,
    envMapIntensity: 0.22,
  });

  for (let i = 0; i < 6; i++) {
    const hx = -18 + i * 7.2;
    const hz = -25 - rand() * 4;
    const hr = 6.5 + rand() * 3.5;
    const hill = new THREE.Mesh(new THREE.SphereGeometry(hr, 18, 14), hillMat);
    hill.scale.set(1.5, 0.52, 0.75);
    hill.position.set(hx, hr * 0.18, hz);
    group.add(hill);
  }
  for (let i = 0; i < 5; i++) {
    const mx = -22 + i * 11;
    const mz = -39;
    const mh = 14 + rand() * 5;
    const mr = 8.5 + rand() * 3;
    const peak = new THREE.Mesh(new THREE.ConeGeometry(mr, mh, 6), ridgeMat);
    peak.position.set(mx, 5.2, mz);
    peak.rotation.y = rand() * Math.PI;
    group.add(peak);

    const snowCap = new THREE.Mesh(new THREE.ConeGeometry(mr * 0.36, mh * 0.34, 6), capMat);
    snowCap.position.set(mx, 5.2 + mh * 0.335, mz);
    snowCap.rotation.y = peak.rotation.y;
    group.add(snowCap);
  }

  const lighting = buildLightingSpec(activePreset);
  let activeLightGroup = null;

  function update(t = 0) {
    // 1. Travelling wind wave on instanced curved grass & wildflowers
    windUniforms.uWindTime.value = t;

    // 2. Windmill sails spin + subtle woven cloth flutter behind lattice bars
    windmill.rotor.rotation.z = -t * (isNight ? 0.18 : 0.28) - 0.35;
    for (const sc of windmill.sailCloths) {
      sc.pivot.rotation.y = -0.025 + Math.sin(t * 3.6 + sc.phase) * 0.028;
    }

    // 3. Tree canopy & foundation shrub gentle breeze sway
    for (const sc of swayCanopies) {
      sc.obj.rotation.z = Math.sin(t * sc.speed + sc.phase) * sc.amp;
      sc.obj.rotation.x = Math.cos(t * sc.speed * 0.78 + sc.phase) * (sc.amp * 0.6);
    }

    // 4. Gentle cloud drift
    for (const c of clouds) {
      c.cloud.position.x = c.baseX + Math.sin(t * c.speed) * 0.45 + t * 0.08;
    }

    // 5. Rising cottage chimney smoke puffs (pure modulo of t)
    for (const sys of smokeSystems) {
      for (const p of sys.puffs) {
        const life = (((t / sys.period) + p.offset) % 1 + 1) % 1; // [0..1)
        const rise = life * 3.1;
        const driftX = life * 1.15 + Math.sin(t * 1.4 + p.driftPhase) * p.driftAmp * life;
        const driftZ = Math.cos(t * 1.1 + p.driftPhase) * p.driftAmp * 0.6 * life;
        const scale = 0.42 + life * 1.25;
        const alpha = Math.sin(Math.min(1, life) * Math.PI) * 0.80 * (1.0 - life * 0.20);
        p.sprite.position.set(driftX, rise, driftZ);
        p.sprite.scale.set(scale, scale, 1);
        p.sprite.material.opacity = Math.max(0, alpha);
      }
    }

    // 6. Warm window & lantern organic candle flicker (±7%)
    for (const fm of flickerGlassMats) {
      const wave = 1.0 + 0.065 * Math.sin(t * 4.7 + fm.phase) + 0.03 * Math.sin(t * 9.3 + fm.phase * 1.7);
      fm.mat.emissiveIntensity = fm.baseIntensity * wave;
    }
    for (const ap of animatedPointLights) {
      const wave = 1.0 + 0.07 * Math.sin(t * 4.5 + ap.phase) + 0.03 * Math.cos(t * 8.1 + ap.phase);
      ap.light.intensity = ap.base * wave;
    }

    // 7. Fairy lights, fiesta banderitas, snowman scarf, streetlamp halos
    for (const b of animatedLights) {
      b.halo.material.opacity = 0.58 + 0.24 * Math.sin(t * 2.6 + b.phase);
    }
    for (const f of animatedFlags) {
      f.flag.rotation.x = Math.sin(t * 2.8 + f.phase) * 0.20;
    }
    for (const h of animatedHalos) {
      h.material.opacity = 0.74 + 0.12 * Math.sin(t * 3.1);
    }
    if (snowmanRef?.scarfTail) {
      snowmanRef.scarfTail.rotation.z = 0.22 + Math.sin(t * 2.9) * 0.14;
      snowmanRef.scarfTail.rotation.x = Math.sin(t * 2.1 + 0.8) * 0.10;
    }

    // 8. Flapping-wing butterflies along smooth Lissajous paths
    for (const bf of butterflies) {
      const u = t * bf.speed + bf.phase;
      const nx = bf.center.x + Math.sin(u) * bf.ampX;
      const ny = bf.center.y + Math.sin(u * 2.1) * bf.ampY;
      const nz = bf.center.z + Math.sin(u * 0.7 + 0.6) * bf.ampZ;
      const dx = Math.cos(u) * bf.ampX * bf.speed;
      const dz = Math.cos(u * 0.7 + 0.6) * bf.ampZ * 0.7 * bf.speed;
      bf.group.position.set(nx, ny, nz);
      bf.group.rotation.y = Math.atan2(dx, dz);
      const flap = Math.sin(t * bf.flapSpeed + bf.phase) * 0.92;
      bf.wingL.rotation.z = flap;
      bf.wingR.rotation.z = -flap;
    }

    // 9. Atmospheric particles (snow / sunlit pollen / golden embers)
    if (particles) {
      const attr = particles.geo.attributes.position;
      const spanY = particles.maxY - particles.minY;
      for (let i = 0; i < particles.baseData.length; i++) {
        const d = particles.baseData[i];
        let y;
        if (isNight) {
          const offset = (d.y - t * d.speedY) % spanY;
          y = particles.minY + ((offset + spanY) % spanY);
        } else {
          const offset = (d.y + t * d.speedY * 0.32) % spanY;
          y = particles.minY + ((offset + spanY) % spanY);
        }
        const x = d.x + Math.sin(t * d.swayFreq + d.phase) * d.swayAmp;
        const z = d.z + Math.cos(t * d.swayFreq * 0.8 + d.phase) * (d.swayAmp * 0.7);
        attr.setXYZ(i, x, y, z);
      }
      attr.needsUpdate = true;
    }
  }

  function applyToScene(scene, heroRig = null) {
    if (activeLightGroup && activeLightGroup.parent) {
      activeLightGroup.parent.remove(activeLightGroup);
    }
    scene.background = new THREE.Color(lighting.background);
    scene.fog = new THREE.Fog(lighting.fogColor, lighting.fogNear, lighting.fogFar);
    // Procedural equirectangular sky/sun/ground reflection map makes metals, glass & produce gleam!
    scene.environment = matLib.envMap;

    const lg = new THREE.Group();
    lg.userData.isStorybookLighting = true;

    const hemi = new THREE.HemisphereLight(lighting.hemiSky, lighting.hemiGround, lighting.hemiIntensity);
    lg.add(hemi);

    const key = new THREE.DirectionalLight(lighting.keyColor, lighting.keyIntensity);
    key.position.set(...lighting.keyPos);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 28;
    key.shadow.camera.left = -8;
    key.shadow.camera.right = 8;
    key.shadow.camera.top = 8;
    key.shadow.camera.bottom = -8;
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.025;
    lg.add(key);

    const fill = new THREE.DirectionalLight(lighting.fillColor, lighting.fillIntensity);
    fill.position.set(...lighting.fillPos);
    lg.add(fill);

    const rim = new THREE.DirectionalLight(lighting.rimColor, lighting.rimIntensity);
    rim.position.set(...lighting.rimPos);
    lg.add(rim);

    for (const pt of extraLights) {
      lg.add(pt);
    }

    const prev = scene.children.filter((c) => c.userData && c.userData.isStorybookLighting);
    for (const old of prev) scene.remove(old);

    scene.add(lg);
    activeLightGroup = lg;

    if (heroRig) {
      if (heroRig.rimMat?.uniforms) {
        heroRig.rimMat.uniforms.uColor.value.setHex(lighting.heroRimColor);
        heroRig.rimMat.uniforms.uPower.value = lighting.heroRimPower;
        heroRig.rimMat.uniforms.uStrength.value = lighting.heroRimStrength;
      }
      if (heroRig.hatRimMat?.uniforms) {
        heroRig.hatRimMat.uniforms.uColor.value.setHex(lighting.hatRimColor);
        heroRig.hatRimMat.uniforms.uPower.value = lighting.heroRimPower - 0.1;
        heroRig.hatRimMat.uniforms.uStrength.value = lighting.heroRimStrength * 0.94;
      }
    }
  }

  return {
    preset: activePreset,
    group,
    lighting,
    matLib,
    update,
    applyToScene,
    builders: {
      windmill: windmill.group,
      leftCottage,
      rightCottage,
      matLib,
      windUniforms,
      textures: {
        grassTex,
        dirtTex,
        pathAlphaTex,
        roofTex: matLib.textures.terracottaTile.map,
        stoneTex: matLib.textures.roughStone.map,
        stuccoTex: matLib.textures.matteStucco.map,
        woodTex: matLib.textures.weatheredWood.map,
        warmGlowTex,
      },
      createCottage: (opts = {}) =>
        buildCottage(THREE, {
          matLib,
          shutterColor: 0x1e4631,
          scale: 0.92,
          preset: activePreset,
          smokeSystems,
          flickerGlassMats,
          seed: Math.round((opts.shutterColor || 1) % 997),
          ...opts,
        }),
      createOakTree: (seed = 1, scale = 1.0) => {
        const tree = buildOakTree(THREE, mulberry32(seed), matLib, scale, activePreset);
        if (tree.userData.canopy) {
          swayCanopies.push({ obj: tree.userData.canopy, phase: tree.userData.swayPhase, amp: 0.025, speed: 1.25 });
        }
        return tree;
      },
      createPineTree: (scale = 1.0, seed = 101) => {
        const pine = buildPineTree(THREE, matLib, scale, isNight, seed);
        if (pine.userData.canopy) {
          swayCanopies.push({ obj: pine.userData.canopy, phase: pine.userData.swayPhase, amp: 0.020, speed: 1.05 });
        }
        return pine;
      },
      createShrub: (seed = 1, scale = 1.0) =>
        buildShrub(THREE, mulberry32(seed), matLib, scale, { preset: activePreset }),
      createFenceRun: (points) => buildFenceRun(THREE, points, matLib, isNight),
      createBarrel: () => buildBarrel(THREE, matLib),
      createFirewoodStack: () => buildFirewoodStack(THREE, matLib, isNight),
      createStreetlamp: () => buildStreetlamp(THREE, matLib, warmGlowTex),
    },
  };
}
