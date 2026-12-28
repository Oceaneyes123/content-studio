/**
 * Storybook Toon Stickman — Reusable 3D Environment Preset Library.
 * Exports 3 lush, deterministic, engine-agnostic Three.js worlds:
 *   1. `makulay-day`    — Sunlit storybook village with feathered path, cottages, windmill & wildflowers
 *   2. `malambot-night` — Cozy snowy fairy-lit village with moon, snow caps, icicles, snowman & falling snow
 *   3. `sunset-fiesta`  — Golden-hour village street with catenary banderitas, glowing streetlamps & embers
 *
 * Contract: createStorybookEnvironment(THREE, { preset }) -> { preset, group, lighting, update(t), applyToScene(scene, heroRig) }
 */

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
// Procedural Canvas Textures (all deterministic / seeded)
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
    // Crisp snow sparkle specks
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
    for (let i = 0; i < 1400; i++) {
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
          ? 'rgba(54, 108, 32, 0.38)'
          : pick < 0.70
          ? 'rgba(98, 166, 54, 0.32)'
          : 'rgba(136, 192, 70, 0.24)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 1700; i++) {
      const x = rand() * s;
      const y = rand() * s;
      ctx.strokeStyle = rand() > 0.45 ? '#6BB242' : '#316220';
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

  for (let i = 0; i < 380; i++) {
    const x = rand() * s;
    const y = rand() * s;
    const r = 1.2 + rand() * 3.4;
    ctx.fillStyle =
      palette === 'night'
        ? rand() > 0.5 ? '#B8CBE4' : '#6A7B99'
        : rand() > 0.5 ? '#967A5C' : '#E0CAA8';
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

/** Soft feathered alpha mask for organic dirt path edges (eliminates harsh geometric borders). */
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

  // Horizontal soft feathered gradient
  const grad = ctx.createLinearGradient(0, 0, w, 0);
  grad.addColorStop(0.0, '#000000');
  grad.addColorStop(0.16, '#888888');
  grad.addColorStop(0.28, '#FFFFFF');
  grad.addColorStop(0.72, '#FFFFFF');
  grad.addColorStop(0.84, '#888888');
  grad.addColorStop(1.0, '#000000');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle organic bumpy verge breakup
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

function makeWoodPlankTexture(THREE, tint = '#6A4428') {
  const s = 256;
  const canvas = document.createElement('canvas');
  canvas.width = s;
  canvas.height = s;
  const ctx = canvas.getContext('2d');
  const rand = mulberry32(6611);

  ctx.fillStyle = tint;
  ctx.fillRect(0, 0, s, s);
  for (let i = 0; i < 90; i++) {
    const y = rand() * s;
    ctx.strokeStyle = rand() > 0.5 ? 'rgba(38, 22, 10, 0.24)' : 'rgba(156, 110, 68, 0.16)';
    ctx.lineWidth = 1 + rand() * 2.4;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(s * 0.33, y + (rand() - 0.5) * 8, s * 0.66, y + (rand() - 0.5) * 8, s, y);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

function makeRoofTileTexture(THREE) {
  const s = 512;
  const canvas = document.createElement('canvas');
  canvas.width = s;
  canvas.height = s;
  const ctx = canvas.getContext('2d');
  const rand = mulberry32(3197);

  ctx.fillStyle = '#B84B28';
  ctx.fillRect(0, 0, s, s);

  const cols = 12;
  const rows = 10;
  const cw = s / cols;
  const rh = s / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = c * cw + (r % 2 === 0 ? 0 : cw * 0.5 - cw);
      const y = r * rh;
      const tint = (rand() - 0.5) * 28;
      const red = Math.min(255, Math.max(0, 202 + tint));
      const grn = Math.min(255, Math.max(0, 90 + tint * 0.55));
      const blu = Math.min(255, Math.max(0, 48 + tint * 0.35));

      const g = ctx.createLinearGradient(x, y, x + cw, y);
      g.addColorStop(0.0, `rgb(${red - 35}, ${grn - 18}, ${blu - 12})`);
      g.addColorStop(0.38, `rgb(${Math.min(255, red + 22)}, ${Math.min(255, grn + 14)}, ${Math.min(255, blu + 8)})`);
      g.addColorStop(0.8, `rgb(${red - 10}, ${grn - 6}, ${blu - 4})`);
      g.addColorStop(1.0, `rgb(${red - 48}, ${grn - 24}, ${blu - 16})`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.roundRect(x, y, cw, rh - 1, [0, 0, 12, 12]);
      ctx.fill();

      ctx.fillStyle = 'rgba(55, 18, 8, 0.42)';
      ctx.beginPath();
      ctx.arc(x + cw / 2, y + rh - 12, cw * 0.48, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.strokeStyle = 'rgba(42, 14, 6, 0.5)';
      ctx.lineWidth = 4;
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2.2, 1.5);
  tex.needsUpdate = true;
  return tex;
}

function makeStoneWallTexture(THREE) {
  const s = 512;
  const canvas = document.createElement('canvas');
  canvas.width = s;
  canvas.height = s;
  const ctx = canvas.getContext('2d');
  const rand = mulberry32(7731);

  ctx.fillStyle = '#534E47';
  ctx.fillRect(0, 0, s, s);

  const rows = 8;
  const rh = s / rows;
  for (let r = 0; r < rows; r++) {
    let x = r % 2 === 0 ? 0 : -28;
    while (x < s) {
      const w = 48 + rand() * 54;
      const shade = 114 + (rand() - 0.5) * 44;
      const warm = (rand() - 0.4) * 18;
      ctx.fillStyle = `rgb(${shade + warm}, ${shade + warm * 0.45}, ${shade - warm * 0.2})`;
      ctx.beginPath();
      ctx.roundRect(x + 3, r * rh + 3, w - 6, rh - 6, 8);
      ctx.fill();
      // Subtle top stone highlight
      ctx.fillStyle = 'rgba(255, 248, 234, 0.12)';
      ctx.fillRect(x + 6, r * rh + 5, w - 12, 4);
      x += w;
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  tex.needsUpdate = true;
  return tex;
}

function makeStuccoTexture(THREE, base = '#EFE5D1') {
  const s = 256;
  const canvas = document.createElement('canvas');
  canvas.width = s;
  canvas.height = s;
  const ctx = canvas.getContext('2d');
  const rand = mulberry32(1909);

  ctx.fillStyle = base;
  ctx.fillRect(0, 0, s, s);
  for (let i = 0; i < 420; i++) {
    const x = rand() * s;
    const y = rand() * s;
    const r = 3 + rand() * 14;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(182, 166, 140, 0.18)' : 'rgba(255, 250, 240, 0.20)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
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
// Sky Domes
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
    roughness: 0.92,
    metalness: 0.0,
    emissive,
    emissiveIntensity,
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
// Architecture & Storytelling Props
// ---------------------------------------------------------------------------

function buildCottage(THREE, opts) {
  const {
    stoneTex,
    stuccoTex,
    roofTex,
    woodTex,
    shutterColor,
    scale = 1,
    preset = 'makulay-day',
  } = opts;
  const isNight = preset === 'malambot-night';
  const isSunset = preset === 'sunset-fiesta';
  const g = new THREE.Group();

  const stoneMat = new THREE.MeshStandardMaterial({
    map: stoneTex,
    color: isNight ? 0x99a9c9 : isSunset ? 0xcab09e : 0xffffff,
    roughness: 0.88,
  });
  const stuccoMat = new THREE.MeshStandardMaterial({
    map: stuccoTex,
    color: isNight ? 0xaab4cf : isSunset ? 0xf2d1b5 : 0xffffff,
    roughness: 0.84,
  });
  const timberMat = new THREE.MeshStandardMaterial({
    map: woodTex,
    color: isNight ? 0x45353c : 0x4f3224,
    roughness: 0.78,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    map: roofTex,
    color: isNight ? 0x6f6880 : isSunset ? 0xd98456 : 0xffffff,
    roughness: 0.72,
  });
  const snowMat = new THREE.MeshStandardMaterial({
    color: 0xe6effc,
    roughness: 0.85,
    emissive: 0x3b4d74,
    emissiveIntensity: 0.25,
  });
  const icicleMat = new THREE.MeshStandardMaterial({
    color: 0xbce6ff,
    roughness: 0.15,
    metalness: 0.1,
    transparent: true,
    opacity: 0.86,
    emissive: 0x5aa4e0,
    emissiveIntensity: 0.35,
  });
  const shutterMat = new THREE.MeshStandardMaterial({ color: shutterColor, roughness: 0.65 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: isNight || isSunset ? 0xffd17a : 0x3c2b1e,
    emissive: isNight ? 0xffb347 : isSunset ? 0xff9e38 : 0xffb85c,
    emissiveIntensity: isNight ? 1.85 : isSunset ? 1.45 : 0.45,
    roughness: 0.2,
  });
  const flowerColors = [0xe54b4b, 0xf4c430, 0xf270a1, 0xff8a2b];
  const brickMat = new THREE.MeshStandardMaterial({
    color: isNight ? 0x66434b : 0x9b4528,
    roughness: 0.85,
  });
  const vineMat = new THREE.MeshStandardMaterial({ color: 0x2f7529, roughness: 0.85 });

  const w = 3.2;
  const d = 2.6;
  const stoneH = 1.15;
  const stuccoH = 1.55;

  // Stone foundation plinth + lower floor
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.18, 0.24, d + 0.18), stoneMat);
  plinth.position.y = 0.12;
  plinth.receiveShadow = true;
  g.add(plinth);

  const base = new THREE.Mesh(new THREE.BoxGeometry(w, stoneH, d), stoneMat);
  base.position.y = stoneH / 2;
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  // Cantilevered upper half-timbered floor
  const upper = new THREE.Mesh(new THREE.BoxGeometry(w + 0.18, stuccoH, d + 0.18), stuccoMat);
  upper.position.y = stoneH + stuccoH / 2;
  upper.castShadow = true;
  upper.receiveShadow = true;
  g.add(upper);

  // Framing beams on front face
  const beamZ = (d + 0.18) / 2 + 0.03;
  function addBeam(bx, by, bw, bh, rotZ = 0) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 0.085), timberMat);
    b.position.set(bx, by, beamZ);
    b.rotation.z = rotZ;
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

  // Mullioned window + shutters + sill + overflowing flowerbox
  function addWindow(wx, wy, wz, withFlowers = true) {
    const wg = new THREE.Group();
    wg.position.set(wx, wy, wz);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.76, 0.08), timberMat);
    wg.add(frame);
    const pane = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.64, 0.095), glassMat);
    wg.add(pane);
    const mullionV = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.66, 0.115), timberMat);
    const mullionH = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.048, 0.115), timberMat);
    wg.add(mullionV, mullionH);

    // Sill ledge
    const sill = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.07, 0.18), timberMat);
    sill.position.set(0, -0.39, 0.06);
    wg.add(sill);

    // Shutters
    const sL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.74, 0.05), shutterMat);
    sL.position.set(-0.44, 0, 0.025);
    const sR = sL.clone();
    sR.position.x = 0.44;
    wg.add(sL, sR);

    if (withFlowers && !isNight) {
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.15, 0.22), timberMat);
      box.position.set(0, -0.46, 0.11);
      wg.add(box);
      // Leafy bed
      for (let i = 0; i < 4; i++) {
        const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.09, 7, 6), vineMat);
        leaf.position.set(-0.22 + i * 0.15, -0.38, 0.13 + (i % 2) * 0.03);
        wg.add(leaf);
      }
      // Colorful overflowing blossoms
      for (let i = 0; i < 5; i++) {
        const flMat = new THREE.MeshStandardMaterial({
          color: flowerColors[i % flowerColors.length],
          roughness: 0.55,
        });
        const fl = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 7), flMat);
        fl.position.set(-0.24 + i * 0.12, -0.31 + (i % 2) * 0.04, 0.16);
        wg.add(fl);
      }
    } else if (isNight) {
      // Cozy snow pile on window sill
      const sillSnow = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.08, 0.19), snowMat);
      sillSnow.position.set(0, -0.33, 0.07);
      wg.add(sillSnow);
    }
    g.add(wg);
  }

  addWindow(0.0, stoneH + stuccoH * 0.56, beamZ, true);
  addWindow(0.82, stoneH * 0.56, d / 2 + 0.05, true);

  // Wooden door + small brass knob + entry stone step
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.98, 0.12), timberMat);
  door.position.set(-0.82, 0.50, d / 2 + 0.05);
  g.add(door);
  const knob = new THREE.Mesh(
    new THREE.SphereGeometry(0.038, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0xe8b931, metalness: 0.72, roughness: 0.3 })
  );
  knob.position.set(-0.56, 0.48, d / 2 + 0.12);
  g.add(knob);
  const step = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.12, 0.36), stoneMat);
  step.position.set(-0.82, 0.06, d / 2 + 0.2);
  g.add(step);

  // Overhanging pitched gable roof with visible rafter tails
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

  // Rafter tails peeking under front eaves
  for (let rx = -w / 2 - 0.18; rx <= w / 2 + 0.18; rx += 0.48) {
    const rafter = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, 0.32), timberMat);
    rafter.position.set(rx, topY - 0.08, (d + overhang * 2) / 2 - 0.1);
    rafter.rotation.x = slopeAng;
    g.add(rafter);
  }

  // Sculpted 3D snow blanket & crystalline icicles for winter night preset!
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

    // Thick rounded snow lip along front eave
    const lip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, w + overhang * 2.08, 12),
      snowMat
    );
    lip.rotation.z = Math.PI / 2;
    lip.position.set(0, topY + 0.03, (d + overhang * 2) / 2 + 0.03);
    g.add(lip);

    // Hanging crystalline icicles along front eave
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

  // Ridge beam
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

  // Brick chimney
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.4, 0.5), brickMat);
  chimney.position.set(0.95, topY + roofH - 0.14, -0.35);
  chimney.castShadow = true;
  g.add(chimney);
  const chimCap = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.14, 0.64), isNight ? snowMat : stoneMat);
  chimCap.position.set(0.95, topY + roofH + 0.58, -0.35);
  g.add(chimCap);

  g.scale.setScalar(scale);
  return g;
}

function buildWindmill(THREE, stoneTex, stuccoTex, woodTex, preset = 'makulay-day') {
  const isNight = preset === 'malambot-night';
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    map: stoneTex,
    color: isNight ? 0x99a9c9 : 0xffffff,
    roughness: 0.9,
  });
  const stuccoMat = new THREE.MeshStandardMaterial({
    map: stuccoTex,
    color: isNight ? 0xa9b4cf : 0xffffff,
    roughness: 0.86,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    map: woodTex,
    color: isNight ? 0x45353c : 0x5c3a22,
    roughness: 0.8,
  });
  const sailMat = new THREE.MeshStandardMaterial({
    color: isNight ? 0xd0dced : 0xf6eedb,
    roughness: 0.72,
    side: THREE.DoubleSide,
  });
  const stripeMat = new THREE.MeshStandardMaterial({
    color: isNight ? 0x8b3a42 : 0xc23e2b,
    roughness: 0.68,
    side: THREE.DoubleSide,
  });
  const snowMat = new THREE.MeshStandardMaterial({
    color: 0xe6effc,
    roughness: 0.85,
  });

  // Tapered masonry base
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.46, 1.88, 2.25, 14), stoneMat);
  base.position.y = 1.12;
  base.castShadow = true;
  g.add(base);

  // Arched wooden front door
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.1, 0.14), woodMat);
  door.position.set(0, 0.6, 1.72);
  g.add(door);
  const doorArch = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.14, 12), woodMat);
  doorArch.rotation.x = Math.PI / 2;
  doorArch.position.set(0, 1.15, 1.70);
  g.add(doorArch);

  // Tapered upper stucco tower
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 1.44, 3.65, 14), stuccoMat);
  tower.position.y = 4.05;
  tower.castShadow = true;
  g.add(tower);

  // Conical roof cap (+ snow cap at night)
  const cap = new THREE.Mesh(new THREE.ConeGeometry(1.22, 1.65, 14), woodMat);
  cap.position.y = 6.65;
  g.add(cap);
  if (isNight) {
    const capSnow = new THREE.Mesh(new THREE.ConeGeometry(1.28, 1.05, 14), snowMat);
    capSnow.position.y = 7.05;
    g.add(capSnow);
  }

  // Timber wrap-around balcony deck + support struts + railing posts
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

  // Detailed latticed wood-and-cloth rotating sails
  const rotor = new THREE.Group();
  rotor.position.set(0, 5.48, 1.18);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.58, 12), woodMat);
  hub.rotation.x = Math.PI / 2;
  rotor.add(hub);

  for (let i = 0; i < 4; i++) {
    const blade = new THREE.Group();
    blade.rotation.z = (i * Math.PI) / 2 + 0.42;

    const spar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.9, 0.12), woodMat);
    spar.position.y = 1.95;
    blade.add(spar);

    // Lattice crossbars
    for (let ry = 1.0; ry <= 3.7; ry += 0.45) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.05, 0.06), woodMat);
      bar.position.set(0.38, ry, 0.02);
      blade.add(bar);
    }
    const edgeBar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.9, 0.06), woodMat);
    edgeBar.position.set(0.78, 2.35, 0.02);
    blade.add(edgeBar);

    const cloth = new THREE.Mesh(new THREE.BoxGeometry(0.72, 2.75, 0.03), sailMat);
    cloth.position.set(0.38, 2.32, 0.04);
    blade.add(cloth);

    const redStripe = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.34, 0.045), stripeMat);
    redStripe.position.set(0.38, 3.22, 0.05);
    blade.add(redStripe);

    rotor.add(blade);
  }
  g.add(rotor);

  return { group: g, rotor };
}

function buildOakTree(THREE, rand, scale = 1, preset = 'makulay-day') {
  const isSunset = preset === 'sunset-fiesta';
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x563820, roughness: 0.9 });
  const greens = isSunset
    ? [0x364d28, 0x4f682e, 0x768536, 0x999238]
    : [0x265e2a, 0x377e32, 0x4fa23e, 0x73bf4b];

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 1.85, 8), trunkMat);
  trunk.position.y = 0.92;
  trunk.castShadow = true;
  g.add(trunk);

  // Multi-tier clustered foliage: darker cool undersides -> sunlit bright top crowns
  const puffs = [
    [-0.58, 1.72, 0.22, 0.68, 0],
    [0.62, 1.78, -0.18, 0.72, 0],
    [0.0, 2.08, 0.0, 0.95, 1],
    [-0.36, 2.36, -0.32, 0.68, 2],
    [0.42, 2.38, 0.26, 0.65, 2],
    [0.08, 2.74, 0.14, 0.70, 3],
  ];
  for (const [px, py, pz, r, tier] of puffs) {
    const leafMat = new THREE.MeshStandardMaterial({ color: greens[tier], roughness: 0.85 });
    const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(r * (0.9 + rand() * 0.18), 1), leafMat);
    puff.position.set(px, py, pz);
    puff.castShadow = true;
    puff.receiveShadow = true;
    g.add(puff);
  }
  g.scale.setScalar(scale);
  return g;
}

function buildPineTree(THREE, scale = 1, snowy = false) {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x472f1d, roughness: 0.92 });
  const leafMat = new THREE.MeshStandardMaterial({
    color: snowy ? 0x26484e : 0x265934,
    roughness: 0.88,
  });
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xe6effc, roughness: 0.85 });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.17, 1.1, 7), trunkMat);
  trunk.position.y = 0.55;
  g.add(trunk);

  const tiers = [
    [1.35, 1.05, 1.35],
    [2.15, 0.82, 1.2],
    [2.85, 0.58, 1.05],
  ];
  for (const [y, r, h] of tiers) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 8), leafMat);
    cone.position.y = y;
    cone.castShadow = true;
    g.add(cone);
    if (snowy) {
      const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.82, h * 0.48, 8), snowMat);
      cap.position.y = y + h * 0.28;
      g.add(cap);
    }
  }
  g.scale.setScalar(scale);
  return g;
}

function buildFenceRun(THREE, points, woodTex, snowy = false) {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({
    map: woodTex,
    color: snowy ? 0x604c47 : 0x6e4729,
    roughness: 0.86,
  });
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xe6effc, roughness: 0.86 });
  const postGeo = new THREE.CylinderGeometry(0.056, 0.070, 0.72, 7);

  for (let i = 0; i < points.length; i++) {
    const [px, pz, tilt = 0] = points[i];
    const py = groundHeight(px, pz);
    const post = new THREE.Mesh(postGeo, woodMat);
    post.position.set(px, py + 0.32, pz);
    post.rotation.z = tilt;
    post.castShadow = true;
    post.receiveShadow = true;
    g.add(post);

    if (snowy) {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.072, 8, 6), snowMat);
      cap.scale.set(1.05, 0.58, 1.05);
      cap.position.set(px, py + 0.69, pz);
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

function buildBarrel(THREE, woodTex) {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, color: 0x7b4c26, roughness: 0.78 });
  const hoopMat = new THREE.MeshStandardMaterial({ color: 0x2c303a, metalness: 0.55, roughness: 0.45 });
  const pts = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.18, 0.02),
    new THREE.Vector2(0.22, 0.24),
    new THREE.Vector2(0.18, 0.48),
    new THREE.Vector2(0.01, 0.50),
  ];
  const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 16), woodMat);
  body.castShadow = true;
  g.add(body);
  for (const hy of [0.10, 0.39]) {
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.205, 0.012, 6, 18), hoopMat);
    hoop.rotation.x = Math.PI / 2;
    hoop.position.y = hy;
    g.add(hoop);
  }
  return g;
}

function buildFirewoodStack(THREE, woodTex, snowy = false) {
  const g = new THREE.Group();
  const barkMat = new THREE.MeshStandardMaterial({ map: woodTex, color: 0x52341f, roughness: 0.9 });
  const endMat = new THREE.MeshStandardMaterial({ color: 0xc29b68, roughness: 0.85 });
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xe6effc, roughness: 0.86 });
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

function buildSnowman(THREE) {
  const g = new THREE.Group();
  const snowMat = new THREE.MeshStandardMaterial({
    color: 0xf0f6ff,
    roughness: 0.78,
    emissive: 0x2a3b5c,
    emissiveIntensity: 0.18,
  });
  const coalMat = new THREE.MeshBasicMaterial({ color: 0x161922 });
  const carrotMat = new THREE.MeshStandardMaterial({ color: 0xf07121, roughness: 0.5 });
  const scarfMat = new THREE.MeshStandardMaterial({ color: 0xc42833, roughness: 0.72 });
  const goldTrimMat = new THREE.MeshStandardMaterial({ color: 0xf4c430, roughness: 0.55 });
  const hatMat = new THREE.MeshStandardMaterial({ color: 0x222638, roughness: 0.6 });
  const stickMat = new THREE.MeshStandardMaterial({ color: 0x4d311e, roughness: 0.9 });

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

  // Carrot nose + coal eyes + smile + buttons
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

  // Warm red-and-gold knit scarf
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.045, 8, 20), scarfMat);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 0.99;
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.28, 0.035), scarfMat);
  tail.position.set(0.14, 0.87, 0.16);
  tail.rotation.z = 0.22;
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.084, 0.04, 0.04), goldTrimMat);
  stripe.position.set(0.16, 0.77, 0.165);
  stripe.rotation.z = 0.22;
  g.add(scarf, tail, stripe);

  // Cute top hat
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.20, 0.035, 16), hatMat);
  brim.position.y = 1.31;
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.22, 16), hatMat);
  top.position.y = 1.43;
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.136, 0.136, 0.045, 16), scarfMat);
  band.position.y = 1.35;
  g.add(brim, top, band);

  // Stick arms
  for (const s of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.02, 0.44, 6), stickMat);
    arm.position.set(s * 0.36, 0.88, 0);
    arm.rotation.z = s * -1.05;
    g.add(arm);
  }
  return g;
}

function buildStreetlamp(THREE, glowTex) {
  const g = new THREE.Group();
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x242834, metalness: 0.65, roughness: 0.42 });
  const glassMat = new THREE.MeshBasicMaterial({ color: 0xffe49e });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.14, 0.36, 8), ironMat);
  base.position.y = 0.18;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.056, 2.35, 8), ironMat);
  pole.position.y = 1.38;
  pole.castShadow = true;
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.08, 8), ironMat);
  collar.position.y = 2.48;
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.18, 6), ironMat);
  cap.position.y = 2.86;
  const cage = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.28, 6), glassMat);
  cage.position.y = 2.66;
  g.add(base, pole, collar, cap, cage);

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

  return { group: g, halo };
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

function buildCatenaryBanderitas(THREE, pStart, pEnd, sag, flagCount, seed = 1) {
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
  const triGeo = new THREE.BufferGeometry();
  triGeo.setAttribute(
    'position',
    new THREE.Float32BufferAttribute([-0.14, 0, 0, 0.14, 0, 0, 0, -0.34, 0], 3)
  );
  triGeo.computeVertexNormals();

  const flags = [];
  for (let i = 1; i < flagCount; i++) {
    const u = i / flagCount;
    const pos = curve.getPoint(u);
    const mat = new THREE.MeshStandardMaterial({
      color: palette[i % palette.length],
      side: THREE.DoubleSide,
      roughness: 0.65,
      emissive: palette[i % palette.length],
      emissiveIntensity: 0.16,
    });
    const flag = new THREE.Mesh(triGeo, mat);
    flag.position.copy(pos);
    flag.rotation.y = Math.atan2(pEnd.x - pStart.x, pEnd.z - pStart.z) + Math.PI / 2;
    g.add(flag);
    flags.push({ flag, phase: rand() * Math.PI * 2 });
  }
  return { group: g, flags };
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
  const rand = mulberry32(isNight ? 202609 : isSunset ? 202606 : 202604);

  const grassPalette = isNight ? 'night' : isSunset ? 'sunset' : 'day';
  const grassTex = makeGrassTexture(THREE, grassPalette);
  const dirtTex = makeDirtTexture(THREE, grassPalette);
  const pathAlphaTex = makePathAlphaTexture(THREE);
  const roofTex = makeRoofTileTexture(THREE);
  const stoneTex = makeStoneWallTexture(THREE);
  const stuccoTex = makeStuccoTexture(THREE, isNight ? '#DCE4F2' : '#EFE5D1');
  const woodTex = makeWoodPlankTexture(THREE, '#6A4428');
  const warmGlowTex = makeGlowSpriteTexture(THREE, '#FFF0C2', '#FFAE42');
  const softPollenTex = makeGlowSpriteTexture(THREE, '#FFF8DC', '#FFD978');

  // 1. Sky dome + celestial elements
  group.add(buildSkyDome(THREE, activePreset));

  const stars = [];
  if (isNight) {
    // Twinkling starfield
    const starPositions = new Float32Array(260 * 3);
    for (let i = 0; i < 260; i++) {
      const theta = rand() * Math.PI * 2;
      const phi = 0.08 + rand() * 0.44 * Math.PI;
      const r = 54;
      starPositions[i * 3] = Math.cos(theta) * Math.cos(phi) * r;
      starPositions[i * 3 + 1] = Math.sin(phi) * r;
      starPositions[i * 3 + 2] = Math.sin(theta) * Math.cos(phi) * r;
      stars.push({ phase: rand() * Math.PI * 2 });
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const starPoints = new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({ color: 0xf4f8ff, size: 0.42, transparent: true, opacity: 0.9 })
    );
    group.add(starPoints);

    // Glowing moon + halo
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
    // Low golden backlit sun disc right behind ridge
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
    // Subtle soft sunlit glow high left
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
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    posAttr.setY(i, groundHeight(x, z));
  }
  terrainGeo.computeVertexNormals();
  const terrain = new THREE.Mesh(
    terrainGeo,
    new THREE.MeshStandardMaterial({ map: grassTex, roughness: isNight ? 0.85 : 0.92, metalness: 0.0 })
  );
  terrain.receiveShadow = true;
  group.add(terrain);

  // 3. Organic feathered dirt/cobble footpath running cleanly under hero at (0, 0, 0)
  const pathPts = [];
  for (let z = 6.5; z >= -16.5; z -= 0.72) {
    const x = pathCenterX(z);
    pathPts.push(new THREE.Vector3(x, groundHeight(x, z) + 0.014, z));
  }
  const pathWidth = 1.62; // Wider to accommodate soft feathered alpha verge edges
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
      alphaMap: pathAlphaTex,
      transparent: true,
      roughness: 0.94,
      metalness: 0.0,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  dirtPath.receiveShadow = true;
  group.add(dirtPath);

  // Subtle grounded stepping stones along the path beyond the hero stage
  const stoneStepMat = new THREE.MeshStandardMaterial({
    color: isNight ? 0x8d9cb8 : 0xa59680,
    roughness: 0.92,
  });
  for (let z = -1.6; z >= -9.0; z -= 1.05) {
    const sx = pathCenterX(z) + (Math.sin(z * 1.9) * 0.22);
    const stone = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, 0.04, 7), stoneStepMat);
    stone.scale.set(1.25, 1, 0.85);
    stone.position.set(sx, groundHeight(sx, z) + 0.014, z);
    stone.rotation.y = rand() * Math.PI;
    stone.receiveShadow = true;
    group.add(stone);
  }

  // Mossy boulders & pebbles framing the path verge
  const pebbleGeo = new THREE.DodecahedronGeometry(0.06, 0);
  const pebbleMat = new THREE.MeshStandardMaterial({
    color: isNight ? 0x7e8fb0 : 0x9b8970,
    roughness: 0.92,
  });
  for (let i = 0; i < 30; i++) {
    const z = -10 + rand() * 14;
    const side = rand() > 0.5 ? 1 : -1;
    const x = pathCenterX(z) + side * (0.58 + rand() * 0.3);
    const peb = new THREE.Mesh(pebbleGeo, pebbleMat);
    peb.scale.set(0.8 + rand() * 1.1, 0.4 + rand() * 0.3, 0.8 + rand() * 0.9);
    peb.position.set(x, groundHeight(x, z) + 0.015, z);
    peb.rotation.y = rand() * Math.PI * 2;
    group.add(peb);
  }
  const boulderSpots = [
    [-2.4, -2.5, 0.42],
    [2.3, -4.6, 0.36],
    [-3.1, -6.4, 0.48],
  ];
  for (const [bx, bz, br] of boulderSpots) {
    const b = new THREE.Mesh(new THREE.DodecahedronGeometry(br, 1), stoneStepMat);
    b.scale.set(1.3, 0.72, 1.05);
    b.position.set(bx, groundHeight(bx, bz) + br * 0.25, bz);
    b.rotation.y = rand() * Math.PI;
    b.castShadow = true;
    b.receiveShadow = true;
    group.add(b);
  }

  // 4. Rustic fences framing the path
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
      woodTex,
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
      woodTex,
      isNight
    )
  );

  // 5. Dense instanced grass tufts & 5-petal wildflowers (day & sunset)
  const dummy = new THREE.Object3D();
  if (!isNight) {
    const tuftCount = 460;
    const bladeGeo = new THREE.ConeGeometry(0.015, 0.14, 4);
    bladeGeo.translate(0, 0.065, 0);
    const bladeMat = new THREE.MeshStandardMaterial({ roughness: 0.9 });
    const grassTufts = new THREE.InstancedMesh(bladeGeo, bladeMat, tuftCount);
    const tuftColors = isSunset
      ? [new THREE.Color(0x55622a), new THREE.Color(0x707432), new THREE.Color(0x968538)]
      : [new THREE.Color(0x46892b), new THREE.Color(0x5ca638), new THREE.Color(0x74bc44)];
    let gIdx = 0;
    for (let i = 0; i < tuftCount; i++) {
      const z = -10 + rand() * 15;
      const side = rand() > 0.5 ? 1 : -1;
      const x = pathCenterX(z) + side * (0.58 + Math.pow(rand(), 1.45) * 3.6);
      if (Math.hypot(x, z) < 0.72) continue;
      const y = groundHeight(x, z);
      dummy.position.set(x, y, z);
      dummy.rotation.set((rand() - 0.5) * 0.45, rand() * Math.PI * 2, (rand() - 0.5) * 0.45);
      dummy.scale.set(0.85 + rand() * 0.65, 0.72 + rand() * 0.88, 0.85 + rand() * 0.65);
      dummy.updateMatrix();
      grassTufts.setMatrixAt(gIdx, dummy.matrix);
      grassTufts.setColorAt(gIdx, tuftColors[Math.floor(rand() * tuftColors.length)]);
      gIdx++;
    }
    grassTufts.count = gIdx;
    grassTufts.instanceMatrix.needsUpdate = true;
    if (grassTufts.instanceColor) grassTufts.instanceColor.needsUpdate = true;
    group.add(grassTufts);

    const flowerCount = isSunset ? 140 : 210;
    const stemGeo = new THREE.CylinderGeometry(0.008, 0.011, 0.14, 5);
    stemGeo.translate(0, 0.07, 0);
    const stemMat = new THREE.MeshStandardMaterial({ color: isSunset ? 0x3f5422 : 0x2f6b22, roughness: 0.85 });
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
      const z = -9.5 + rand() * 14.0;
      const side = rand() > 0.48 ? 1 : -1;
      const x = pathCenterX(z) + side * (0.64 + Math.pow(rand(), 1.35) * 3.8);
      if (Math.hypot(x, z) < 0.76) continue;
      const y = groundHeight(x, z);
      const s = 0.74 + rand() * 0.65;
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
    group.add(stems, petals, centers);
  }

  // 6. Half-timbered storybook cottages framing the village lane
  const leftCottage = buildCottage(THREE, {
    stoneTex,
    stuccoTex,
    roofTex,
    woodTex,
    shutterColor: 0x1e4631,
    scale: 0.92,
    preset: activePreset,
  });
  leftCottage.position.set(-2.95, groundHeight(-2.95, -9.2) - 0.14, -9.2);
  leftCottage.rotation.y = 0.34;
  group.add(leftCottage);

  const rightCottage = buildCottage(THREE, {
    stoneTex,
    stuccoTex,
    roofTex,
    woodTex,
    shutterColor: 0x4a2545,
    scale: 0.90,
    preset: activePreset,
  });
  rightCottage.position.set(2.75, groundHeight(2.75, -10.2) - 0.14, -10.2);
  rightCottage.rotation.y = -0.32;
  group.add(rightCottage);

  // Grounded storytelling props beside cottages
  const leftLogs = buildFirewoodStack(THREE, woodTex, isNight);
  leftLogs.position.set(-1.95, groundHeight(-1.95, -7.2) - 0.02, -7.2);
  leftLogs.rotation.y = 0.35;
  group.add(leftLogs);

  const barrel1 = buildBarrel(THREE, woodTex);
  barrel1.position.set(-1.62, groundHeight(-1.62, -6.4) - 0.01, -6.4);
  group.add(barrel1);

  const barrel2 = buildBarrel(THREE, woodTex);
  barrel2.position.set(1.75, groundHeight(1.75, -7.6) - 0.01, -7.6);
  group.add(barrel2);

  // 7. Upgraded Stone Windmill between the cottage roofs
  const windmill = buildWindmill(THREE, stoneTex, stuccoTex, woodTex, activePreset);
  windmill.group.position.set(-0.35, groundHeight(-0.35, -16.8) + 0.08, -16.8);
  windmill.group.rotation.y = 0.12;
  windmill.group.scale.setScalar(1.06);
  group.add(windmill.group);

  // 8. Preset-specific Hero Props & Festive Details
  const animatedLights = [];
  const animatedFlags = [];
  const animatedHalos = [];
  const extraLights = [];
  let particles = null;

  if (isNight) {
    // Charming snowman standing cheerfully on the snowy right foreground verge
    const snowman = buildSnowman(THREE);
    snowman.position.set(1.18, groundHeight(1.18, -3.5) - 0.02, -3.5);
    snowman.rotation.y = -0.35;
    group.add(snowman);

    // Overhead catenary fairy lights draped across village lane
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

    // Warm glowing window pool point lights spilling onto the snow
    for (const [lx, ly, lz] of [[-1.9, 1.8, -6.8], [1.9, 1.8, -7.8]]) {
      const pt = new THREE.PointLight(0xffb452, 6.2, 9.5, 1.6);
      pt.position.set(lx, ly, lz);
      extraLights.push(pt);
    }

    // Multi-depth falling snow particles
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
    // Colorful fiesta banderitas overhead across the sunset village street!
    const b1 = buildCatenaryBanderitas(
      THREE,
      new THREE.Vector3(-3.0, 4.1, -3.5),
      new THREE.Vector3(3.0, 4.0, -4.0),
      0.68,
      14,
      401
    );
    const b2 = buildCatenaryBanderitas(
      THREE,
      new THREE.Vector3(-2.8, 3.8, -6.5),
      new THREE.Vector3(2.8, 3.7, -7.0),
      0.72,
      14,
      402
    );
    const b3 = buildCatenaryBanderitas(
      THREE,
      new THREE.Vector3(-2.6, 4.5, -9.0),
      new THREE.Vector3(2.6, 4.35, -9.6),
      0.65,
      13,
      403
    );
    group.add(b1.group, b2.group, b3.group);
    animatedFlags.push(...b1.flags, ...b2.flags, ...b3.flags);

    // Vintage glowing streetlamps lining both sides of the lane
    const lampSpots = [
      [-1.55, -2.6],
      [1.62, -4.3],
      [-1.75, -6.5],
    ];
    for (const [lx, lz] of lampSpots) {
      const lamp = buildStreetlamp(THREE, warmGlowTex);
      lamp.group.position.set(lx, groundHeight(lx, lz) - 0.02, lz);
      group.add(lamp.group);
      animatedHalos.push(lamp.halo);

      const pt = new THREE.PointLight(0xffa642, 4.2, 7.5, 1.7);
      pt.position.set(lx, groundHeight(lx, lz) + 2.6, lz);
      extraLights.push(pt);
    }

    // Golden drifting dust / sunset ember motes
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
    const hayMat = new THREE.MeshStandardMaterial({ color: 0xc99c2e, roughness: 0.92 });
    const hay = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.45, 14), hayMat);
    hay.position.set(3.2, groundHeight(3.2, -3.5) + 0.65, -3.5);
    hay.castShadow = true;
    group.add(hay);

    // Subtle floating golden sunlit pollen motes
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

  // 9. Layered Oak & Pine Trees
  const oakSpots = [
    [-4.9, -4.8, 1.15],
    [4.4, -6.2, 1.25],
    [-4.6, -11.5, 1.42],
    [4.8, -11.8, 1.38],
  ];
  for (const [tx, tz, ts] of oakSpots) {
    const tObj = isNight ? buildPineTree(THREE, ts * 1.1, true) : buildOakTree(THREE, rand, ts, activePreset);
    tObj.position.set(tx, groundHeight(tx, tz) - 0.12, tz);
    group.add(tObj);
  }
  const pineSpots = [
    [0.4, -13.8, 1.3],
    [-6.8, -13.8, 1.55],
    [6.5, -14.2, 1.45],
    [2.8, -16.8, 1.65],
    [-3.8, -17.5, 1.72],
  ];
  for (const [px, pz, ps] of pineSpots) {
    const pine = buildPineTree(THREE, ps, isNight);
    pine.position.set(px, groundHeight(px, pz) - 0.12, pz);
    group.add(pine);
  }

  // 10. Distant rolling hills & misty snow-capped alpine mountains
  const hillColor = isNight ? 0x3b4d78 : isSunset ? 0x5c3852 : 0x457c49;
  const hillMat = new THREE.MeshStandardMaterial({ color: hillColor, roughness: 0.95 });
  const ridgeColor = isNight ? 0x4d5b8c : isSunset ? 0x7b4266 : 0x7a9ac2;
  const ridgeMat = new THREE.MeshStandardMaterial({ color: ridgeColor, roughness: 0.96 });
  const capMat = new THREE.MeshStandardMaterial({
    color: isNight ? 0xcad8f5 : isSunset ? 0xf5be8e : 0xf2f7ff,
    roughness: 0.92,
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

    // Snow cap on mountain peaks
    const snowCap = new THREE.Mesh(new THREE.ConeGeometry(mr * 0.36, mh * 0.34, 6), capMat);
    snowCap.position.set(mx, 5.2 + mh * 0.335, mz);
    snowCap.rotation.y = peak.rotation.y;
    group.add(snowCap);
  }

  // Lighting metadata & live Three.js lights created on applyToScene
  const lighting = buildLightingSpec(activePreset);
  let activeLightGroup = null;

  function update(t = 0) {
    // Windmill sails spin deterministically
    windmill.rotor.rotation.z = -t * (isNight ? 0.18 : 0.28) - 0.35;

    // Gentle cloud drift
    for (const c of clouds) {
      c.cloud.position.x = c.baseX + Math.sin(t * c.speed) * 0.45 + t * 0.08;
    }

    // Fairy light subtle twinkle
    for (const b of animatedLights) {
      b.halo.material.opacity = 0.58 + 0.24 * Math.sin(t * 2.6 + b.phase);
    }

    // Banderitas breeze sway
    for (const f of animatedFlags) {
      f.flag.rotation.x = Math.sin(t * 2.8 + f.phase) * 0.18;
    }

    // Streetlamp soft shimmer
    for (const h of animatedHalos) {
      h.material.opacity = 0.74 + 0.12 * Math.sin(t * 3.1);
    }

    // Particles (falling snow or floating golden dust/pollen)
    if (particles) {
      const attr = particles.geo.attributes.position;
      const spanY = particles.maxY - particles.minY;
      for (let i = 0; i < particles.baseData.length; i++) {
        const d = particles.baseData[i];
        let y;
        if (isNight) {
          // Falling snow wraps downward cleanly in [minY, maxY]
          const offset = (d.y - t * d.speedY) % spanY;
          y = particles.minY + ((offset + spanY) % spanY);
        } else {
          // Pollen / sunset embers gently rise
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

    // Remove any previously applied environment lighting group
    const prev = scene.children.filter((c) => c.userData && c.userData.isStorybookLighting);
    for (const old of prev) scene.remove(old);

    scene.add(lg);
    activeLightGroup = lg;

    // Retint hero Fresnel rim shaders to harmonize with environment mood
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
    update,
    applyToScene,
    builders: {
      windmill: windmill.group,
      leftCottage,
      rightCottage,
      textures: { grassTex, dirtTex, pathAlphaTex, roofTex, stoneTex, stuccoTex, woodTex, warmGlowTex },
      createCottage: (opts = {}) =>
        buildCottage(THREE, {
          stoneTex,
          stuccoTex,
          roofTex,
          woodTex,
          shutterColor: 0x1e4631,
          scale: 0.92,
          preset: activePreset,
          ...opts,
        }),
      createOakTree: (seed = 1, scale = 1.0) =>
        buildOakTree(THREE, mulberry32(seed), scale, activePreset),
      createPineTree: (scale = 1.0) => buildPineTree(THREE, scale, isNight),
      createFenceRun: (points) => buildFenceRun(THREE, points, woodTex, isNight),
      createBarrel: () => buildBarrel(THREE, woodTex),
      createFirewoodStack: () => buildFirewoodStack(THREE, woodTex, isNight),
      createStreetlamp: () => buildStreetlamp(THREE, warmGlowTex),
    },
  };
}
