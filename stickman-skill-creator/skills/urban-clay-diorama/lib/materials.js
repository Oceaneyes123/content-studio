/**
 * Urban Clay Diorama — Seeded Procedural PBR Material & Texture Library.
 * Produces Cycles-like soft-matte vinyl/clay materials (NO black ink outlines).
 * Purely deterministic via mulberry32(seed).
 */

export function mulberry32(seed = 1337) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function toTexture(THREE, canvas, { repeatX = 1, repeatY = 1, srgb = true, wrap = true } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  if (wrap) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  } else {
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
  }
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates an equirectangular procedural environment map for soft bounce reflections.
 */
export function createProceduralEnvMap(THREE, mood = 'afternoon-sun') {
  const c = makeCanvas(256, 128);
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 128);

  if (mood === 'diorama-night') {
    g.addColorStop(0.0, '#102442');
    g.addColorStop(0.45, '#1D3B63');
    g.addColorStop(0.55, '#2A435C');
    g.addColorStop(1.0, '#0E1C30');
  } else if (mood === 'home-warm') {
    g.addColorStop(0.0, '#FFE4B8');
    g.addColorStop(0.38, '#E0CFAF');
    g.addColorStop(0.6, '#7B8F85');
    g.addColorStop(1.0, '#594A3B');
  } else if (mood === 'studio-night') {
    g.addColorStop(0.0, '#1B2B34');
    g.addColorStop(0.42, '#2B424D');
    g.addColorStop(0.62, '#59412A');
    g.addColorStop(1.0, '#162028');
  } else {
    // afternoon-sun
    g.addColorStop(0.0, '#88B4DC');
    g.addColorStop(0.38, '#CFE0EC');
    g.addColorStop(0.54, '#F5E7CE');
    g.addColorStop(0.75, '#B89C7A');
    g.addColorStop(1.0, '#786852');
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 128);

  // Soft overhead light lobe
  const lx = mood === 'studio-night' ? 190 : 165;
  const ly = mood === 'home-warm' ? 22 : 34;
  const rad = ctx.createRadialGradient(lx, ly, 2, lx, ly, 42);
  rad.addColorStop(0, mood === 'afternoon-sun' ? 'rgba(255,244,214,0.95)' : 'rgba(255,222,165,0.75)');
  rad.addColorStop(1, 'rgba(255,240,210,0)');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, 256, 128);

  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function buildCourtTexture(THREE, rng) {
  const c = makeCanvas(1024, 512);
  const ctx = c.getContext('2d');

  // Blue outer apron border
  ctx.fillStyle = '#33658A';
  ctx.fillRect(0, 0, 1024, 512);

  // Teal inner playing surface
  const pad = 42;
  ctx.fillStyle = '#3D9478';
  ctx.fillRect(pad, pad, 1024 - pad * 2, 512 - pad * 2);

  // Subtle sun-faded weathering mottling
  for (let i = 0; i < 480; i++) {
    const x = pad + rng() * (1024 - pad * 2);
    const y = pad + rng() * (512 - pad * 2);
    const r = 8 + rng() * 34;
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.028)' : 'rgba(18,52,40,0.035)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fine scuff marks
  for (let i = 0; i < 65; i++) {
    const x = pad + 40 + rng() * (1024 - pad * 2 - 80);
    const y = pad + 40 + rng() * (512 - pad * 2 - 80);
    ctx.strokeStyle = 'rgba(20,38,32,0.09)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x, y, 8 + rng() * 16, rng() * Math.PI, rng() * Math.PI + 1.2);
    ctx.stroke();
  }

  // Rust keys on both ends
  ctx.fillStyle = '#B85542';
  const keyW = 164;
  const keyH = 148;
  ctx.fillRect(pad, 256 - keyH / 2, keyW, keyH);
  ctx.fillRect(1024 - pad - keyW, 256 - keyH / 2, keyW, keyH);

  // Crisp white court lines
  ctx.strokeStyle = '#F2F4F0';
  ctx.lineWidth = 7;
  ctx.strokeRect(pad, pad, 1024 - pad * 2, 512 - pad * 2);

  // Half-court line
  ctx.beginPath();
  ctx.moveTo(512, pad);
  ctx.lineTo(512, 512 - pad);
  ctx.stroke();

  // Center circle
  ctx.beginPath();
  ctx.arc(512, 256, 56, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(512, 256, 18, 0, Math.PI * 2);
  ctx.stroke();

  // Keys + free-throw circles + 3pt arcs
  ctx.strokeRect(pad, 256 - keyH / 2, keyW, keyH);
  ctx.beginPath();
  ctx.arc(pad + keyW, 256, keyH / 2, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(pad + 42, 256, 185, -1.24, 1.24);
  ctx.stroke();

  ctx.strokeRect(1024 - pad - keyW, 256 - keyH / 2, keyW, keyH);
  ctx.beginPath();
  ctx.arc(1024 - pad - keyW, 256, keyH / 2, Math.PI / 2, -Math.PI / 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(1024 - pad - 42, 256, 185, Math.PI - 1.24, Math.PI + 1.24);
  ctx.stroke();

  return toTexture(THREE, c, { wrap: false });
}

function buildBrickPaverTextures(THREE, rng) {
  const c = makeCanvas(512, 512);
  const bump = makeCanvas(512, 512);
  const ctx = c.getContext('2d');
  const bCtx = bump.getContext('2d');

  ctx.fillStyle = '#8F8476';
  ctx.fillRect(0, 0, 512, 512);
  bCtx.fillStyle = '#404040';
  bCtx.fillRect(0, 0, 512, 512);

  const brickW = 64;
  const brickH = 32;
  const palette = ['#CBC0AE', '#C4B7A4', '#D1C6B4', '#BDB09E'];

  for (let row = 0; row < 512 / brickH; row++) {
    const offset = (row % 2) * (brickW / 2);
    for (let col = -1; col < 512 / brickW + 1; col++) {
      const x = col * brickW + offset;
      const y = row * brickH;
      const shade = palette[Math.floor(rng() * palette.length)];
      ctx.fillStyle = shade;
      ctx.fillRect(x + 2.5, y + 2.5, brickW - 5, brickH - 5);

      bCtx.fillStyle = `rgb(${190 + Math.floor(rng() * 45)},${190 + Math.floor(rng() * 45)},${190 + Math.floor(rng() * 45)})`;
      bCtx.fillRect(x + 3, y + 3, brickW - 6, brickH - 6);

      // tiny speckles
      for (let s = 0; s < 5; s++) {
        ctx.fillStyle = 'rgba(70,60,48,0.12)';
        ctx.fillRect(x + 5 + rng() * (brickW - 10), y + 5 + rng() * (brickH - 10), 3, 2);
      }
    }
  }
  return {
    map: toTexture(THREE, c, { repeatX: 2.5, repeatY: 8 }),
    bumpMap: toTexture(THREE, bump, { repeatX: 2.5, repeatY: 8, srgb: false }),
  };
}

function buildAsphaltTextures(THREE, rng, dashed = false, yellowCenter = false) {
  const c = makeCanvas(512, 512);
  const bump = makeCanvas(512, 512);
  const ctx = c.getContext('2d');
  const bCtx = bump.getContext('2d');

  ctx.fillStyle = dashed ? '#575D64' : '#6A6E73';
  ctx.fillRect(0, 0, 512, 512);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 4800; i++) {
    const x = rng() * 512;
    const y = rng() * 512;
    const v = 65 + Math.floor(rng() * 55);
    ctx.fillStyle = `rgba(${v},${v},${v + 2},0.16)`;
    ctx.fillRect(x, y, 2, 2);
    const bv = 90 + Math.floor(rng() * 80);
    bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.fillRect(x, y, 2, 2);
  }

  for (let i = 0; i < 36; i++) {
    const x = rng() * 512;
    const y = rng() * 512;
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.03)' : 'rgba(20,24,28,0.06)';
    ctx.beginPath();
    ctx.arc(x, y, 16 + rng() * 48, 0, Math.PI * 2);
    ctx.fill();
  }

  if (dashed) {
    if (yellowCenter) {
      ctx.fillStyle = '#E6B942';
      ctx.fillRect(244, 0, 8, 512);
      ctx.fillRect(260, 0, 8, 512);
    } else {
      ctx.fillStyle = '#ECEEE9';
      for (let y = 24; y < 512; y += 128) {
        ctx.fillRect(248, y, 16, 68);
      }
    }
  }

  return {
    map: toTexture(THREE, c, { repeatX: 1, repeatY: 3 }),
    bumpMap: toTexture(THREE, bump, { repeatX: 1, repeatY: 3, srgb: false }),
  };
}

function buildCheckerTexture(THREE, colorA, colorB, cells = 8, repeatX = 1, repeatY = 1) {
  const size = 512;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  const cell = size / cells;
  for (let y = 0; y < cells; y++) {
    for (let x = 0; x < cells; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? colorA : colorB;
      ctx.fillRect(x * cell, y * cell, cell, cell);
    }
  }
  return toTexture(THREE, c, { repeatX, repeatY });
}

function buildSpongeTextures(THREE, rng) {
  const c = makeCanvas(512, 512);
  const bump = makeCanvas(512, 512);
  const ctx = c.getContext('2d');
  const bCtx = bump.getContext('2d');

  ctx.fillStyle = '#D7AE42';
  ctx.fillRect(0, 0, 512, 512);
  bCtx.fillStyle = '#EAEAEA';
  bCtx.fillRect(0, 0, 512, 512);

  // Subtle warm shading mottling
  for (let i = 0; i < 140; i++) {
    const x = rng() * 512;
    const y = rng() * 512;
    const r = 18 + rng() * 44;
    ctx.fillStyle = rng() > 0.45 ? 'rgba(244,210,104,0.16)' : 'rgba(138,94,25,0.14)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Distinct porous sponge cavities
  for (let i = 0; i < 240; i++) {
    const x = rng() * 512;
    const y = rng() * 512;
    const rx = 5 + rng() * 19;
    const ry = rx * (0.72 + rng() * 0.45);
    const rot = rng() * Math.PI;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = rng() > 0.35 ? '#8C6219' : '#6A470E';
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#A87A24';
    ctx.beginPath();
    ctx.ellipse(-rx * 0.14, -ry * 0.14, rx * 0.78, ry * 0.78, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    bCtx.save();
    bCtx.translate(x, y);
    bCtx.rotate(rot);
    bCtx.fillStyle = '#242424';
    bCtx.beginPath();
    bCtx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    bCtx.fill();
    bCtx.restore();
  }

  return {
    map: toTexture(THREE, c, { repeatX: 2, repeatY: 1 }),
    bumpMap: toTexture(THREE, bump, { repeatX: 2, repeatY: 1, srgb: false }),
  };
}

function buildSoilTexture(THREE, rng) {
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#7A5A3E';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1200; i++) {
    const x = rng() * 512;
    const y = rng() * 512;
    const r = 1.5 + rng() * 5.5;
    const colors = ['#5E432C', '#937050', '#B0A08A', '#4A3422', '#C4B39D'];
    ctx.fillStyle = colors[Math.floor(rng() * colors.length)];
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.75, rng() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  return toTexture(THREE, c, { repeatX: 2, repeatY: 1 });
}

function buildBasketballTextures(THREE, rng) {
  const c = makeCanvas(512, 256);
  const bump = makeCanvas(512, 256);
  const ctx = c.getContext('2d');
  const bCtx = bump.getContext('2d');

  ctx.fillStyle = '#E07822';
  ctx.fillRect(0, 0, 512, 256);
  bCtx.fillStyle = '#9A9A9A';
  bCtx.fillRect(0, 0, 512, 256);

  // Pebble grain
  for (let i = 0; i < 3600; i++) {
    const x = rng() * 512;
    const y = rng() * 256;
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255,165,92,0.18)' : 'rgba(130,58,8,0.18)';
    ctx.fillRect(x, y, 2, 2);
    bCtx.fillStyle = rng() > 0.5 ? '#D4D4D4' : '#585858';
    bCtx.fillRect(x, y, 2, 2);
  }

  // Crisp black basketball seams
  ctx.strokeStyle = '#1D1815';
  ctx.lineWidth = 6;
  bCtx.strokeStyle = '#202020';
  bCtx.lineWidth = 8;

  const drawSeams = (g) => {
    // Equator
    g.beginPath();
    g.moveTo(0, 128);
    g.lineTo(512, 128);
    g.stroke();
    // Vertical meridians
    g.beginPath();
    g.moveTo(128, 0);
    g.lineTo(128, 256);
    g.moveTo(384, 0);
    g.lineTo(384, 256);
    g.stroke();
    // Side curves
    g.beginPath();
    g.arc(0, 128, 92, -Math.PI / 2, Math.PI / 2);
    g.stroke();
    g.beginPath();
    g.arc(512, 128, 92, Math.PI / 2, (Math.PI * 3) / 2);
    g.stroke();
  };
  drawSeams(ctx);
  drawSeams(bCtx);

  return {
    map: toTexture(THREE, c, { wrap: false }),
    bumpMap: toTexture(THREE, bump, { wrap: false, srgb: false }),
  };
}

function buildWoodTexture(THREE, rng, baseHex = '#B87B3B', grainHex = '#8C5927') {
  const c = makeCanvas(512, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 90; i++) {
    const y = rng() * 256;
    ctx.strokeStyle = grainHex;
    ctx.globalAlpha = 0.08 + rng() * 0.14;
    ctx.lineWidth = 1 + rng() * 3.5;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(170, y + (rng() - 0.5) * 14, 340, y + (rng() - 0.5) * 14, 512, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  return toTexture(THREE, c, { repeatX: 1, repeatY: 1 });
}

function buildRibbonWindowTexture(THREE, bodyHex = '#C8CDD4') {
  const c = makeCanvas(256, 512);
  const ctx = c.getContext('2d');
  ctx.fillStyle = bodyHex;
  ctx.fillRect(0, 0, 256, 512);
  const floors = 9;
  const fh = 512 / floors;
  for (let f = 0; f < floors; f++) {
    const y = f * fh + fh * 0.28;
    ctx.fillStyle = '#3B4856';
    ctx.fillRect(10, y, 236, fh * 0.44);
    ctx.fillStyle = 'rgba(180,210,235,0.22)';
    ctx.fillRect(10, y, 236, fh * 0.12);
  }
  return toTexture(THREE, c, { wrap: false });
}

function buildNightWindowTextures(THREE, rng, wallHex = '#59504A') {
  const c = makeCanvas(256, 512);
  const em = makeCanvas(256, 512);
  const ctx = c.getContext('2d');
  const eCtx = em.getContext('2d');

  ctx.fillStyle = wallHex;
  ctx.fillRect(0, 0, 256, 512);
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, 256, 512);

  const cols = 4;
  const rows = 9;
  const cw = 256 / cols;
  const rh = 512 / rows;

  for (let r = 0; r < rows; r++) {
    // Horizontal concrete slab band
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fillRect(0, r * rh, 256, 5);
    for (let col = 0; col < cols; col++) {
      const lit = rng() > 0.46;
      const wx = col * cw + 10;
      const wy = r * rh + 14;
      const ww = cw - 20;
      const wh = rh - 26;
      if (lit) {
        const warm = rng() > 0.2;
        const winColor = warm ? '#FFE0A3' : '#A9CCE3';
        ctx.fillStyle = winColor;
        eCtx.fillStyle = warm ? '#FFD27A' : '#85B8D8';
        ctx.fillRect(wx, wy, ww, wh);
        eCtx.fillRect(wx, wy, ww, wh);
      } else {
        ctx.fillStyle = '#252B33';
        ctx.fillRect(wx, wy, ww, wh);
      }
    }
  }

  return {
    map: toTexture(THREE, c, { wrap: false }),
    emissiveMap: toTexture(THREE, em, { wrap: false }),
  };
}

function buildLeafClusterTexture(THREE, rng) {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);

  const palette = ['#4B7C33', '#5F923E', '#74A94B', '#3E6A2A', '#88BA58'];
  for (let i = 0; i < 36; i++) {
    const angle = rng() * Math.PI * 2;
    const dist = 12 + rng() * 78;
    const lx = 128 + Math.cos(angle) * dist;
    const ly = 128 + Math.sin(angle) * dist;
    const rx = 18 + rng() * 20;
    const ry = 10 + rng() * 11;
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(angle + (rng() - 0.5) * 0.8);
    ctx.fillStyle = palette[Math.floor(rng() * palette.length)];
    ctx.beginPath();
    ctx.moveTo(-rx, 0);
    ctx.quadraticCurveTo(0, -ry * 1.4, rx, 0);
    ctx.quadraticCurveTo(0, ry * 1.4, -rx, 0);
    ctx.fill();
    ctx.restore();
  }
  return toTexture(THREE, c, { wrap: false });
}

function buildChainLinkTexture(THREE) {
  const c = makeCanvas(128, 128);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 128, 128);
  ctx.strokeStyle = 'rgba(182,188,194,0.85)';
  ctx.lineWidth = 4;
  const step = 32;
  for (let i = -128; i < 256; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 128, 128);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(i + 128, 0);
    ctx.lineTo(i, 128);
    ctx.stroke();
  }
  return toTexture(THREE, c, { repeatX: 6, repeatY: 2.5 });
}

function buildBokehGlowTexture(THREE) {
  const c = makeCanvas(128, 128);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  g.addColorStop(0.0, 'rgba(255,244,205,1.0)');
  g.addColorStop(0.28, 'rgba(255,226,154,0.72)');
  g.addColorStop(0.62, 'rgba(255,205,112,0.18)');
  g.addColorStop(1.0, 'rgba(255,190,90,0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return toTexture(THREE, c, { wrap: false });
}

function buildContactShadowTexture(THREE) {
  const c = makeCanvas(128, 128);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  g.addColorStop(0.0, 'rgba(20,16,12,0.42)');
  g.addColorStop(0.55, 'rgba(20,16,12,0.18)');
  g.addColorStop(1.0, 'rgba(20,16,12,0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return toTexture(THREE, c, { wrap: false });
}

function buildDrainGrateTexture(THREE) {
  const c = makeCanvas(256, 128);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#6C7074';
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = '#22262A';
  for (let x = 14; x < 246; x += 28) {
    ctx.fillRect(x, 12, 16, 104);
  }
  return toTexture(THREE, c, { wrap: false });
}

function buildCorrugatedRoofTexture(THREE, baseHex) {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 16) {
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(x, 0, 6, 256);
    ctx.fillStyle = 'rgba(0,0,0,0.1)';
    ctx.fillRect(x + 8, 0, 6, 256);
  }
  return toTexture(THREE, c, { repeatX: 2, repeatY: 1 });
}

export function createUrbanClayMaterialLibrary(THREE, { mood = 'afternoon-sun', seed = 1042 } = {}) {
  const rng = mulberry32(seed);
  const courtMap = buildCourtTexture(THREE, rng);
  const brick = buildBrickPaverTextures(THREE, rng);
  const asphalt = buildAsphaltTextures(THREE, rng, false);
  const asphaltDashed = buildAsphaltTextures(THREE, rng, true, false);
  const asphaltDoubleYellow = buildAsphaltTextures(THREE, rng, true, true);
  const sponge = buildSpongeTextures(THREE, rng);
  const soilMap = buildSoilTexture(THREE, rng);
  const bball = buildBasketballTextures(THREE, rng);
  const leafMap = buildLeafClusterTexture(THREE, rng);
  const chainMap = buildChainLinkTexture(THREE);
  const shadowMap = buildContactShadowTexture(THREE);
  const bokehMap = buildBokehGlowTexture(THREE);
  const drainMap = buildDrainGrateTexture(THREE);

  return {
    rng,
    mood,
    envMap: createProceduralEnvMap(THREE, mood),
    // Shared clay & character helpers (low envMapIntensity on matte clay/fabric/hair for Cycles-like richness)
    makeClay: (color, roughness = 0.78, metalness = 0.0) =>
      new THREE.MeshStandardMaterial({
        color,
        roughness,
        metalness,
        envMapIntensity: metalness > 0.2 ? 0.85 : 0.28,
      }),
    makeSkin: (color = 0xd89a68) =>
      new THREE.MeshStandardMaterial({
        color,
        roughness: 0.68,
        metalness: 0.0,
        envMapIntensity: 0.28,
      }),
    makeFabric: (color) =>
      new THREE.MeshStandardMaterial({
        color,
        roughness: 0.92,
        metalness: 0.0,
        envMapIntensity: 0.22,
      }),
    eyeGloss: new THREE.MeshStandardMaterial({
      color: 0x1b1c22,
      roughness: 0.1,
      metalness: 0.08,
      envMapIntensity: 1.15,
    }),
    eyeCatchlight: new THREE.MeshBasicMaterial({ color: 0xffffff }),
    browMat: new THREE.MeshStandardMaterial({ color: 0x221712, roughness: 0.85, metalness: 0.0, envMapIntensity: 0.2 }),
    mouthDark: new THREE.MeshStandardMaterial({ color: 0x42211b, roughness: 0.78, metalness: 0.0, envMapIntensity: 0.18 }),
    teethMat: new THREE.MeshStandardMaterial({ color: 0xf7f7f5, roughness: 0.35, metalness: 0.0 }),
    tongueMat: new THREE.MeshStandardMaterial({ color: 0xd96b72, roughness: 0.62, metalness: 0.0 }),
    hairMat: (color = 0x241913) =>
      new THREE.MeshStandardMaterial({
        color,
        roughness: 0.98,
        metalness: 0.0,
        envMapIntensity: 0.08,
      }),
    bokehMap,
    towerRoofMat: new THREE.MeshStandardMaterial({ color: 0xc4c0b8, roughness: 0.9, metalness: 0.0, envMapIntensity: 0.22 }),
    nightRoofMat: new THREE.MeshStandardMaterial({ color: 0x3b3836, roughness: 0.92, metalness: 0.0, envMapIntensity: 0.18 }),
    silverMetal: new THREE.MeshStandardMaterial({ color: 0xc9cfd8, roughness: 0.26, metalness: 0.85, envMapIntensity: 1.0 }),

    // Environment materials
    courtMat: new THREE.MeshStandardMaterial({ map: courtMap, roughness: 0.78, metalness: 0.02 }),
    brickPaverMat: new THREE.MeshStandardMaterial({
      map: brick.map,
      bumpMap: brick.bumpMap,
      bumpScale: 0.022,
      roughness: 0.88,
      metalness: 0.0,
    }),
    asphaltMat: new THREE.MeshStandardMaterial({
      map: asphalt.map,
      bumpMap: asphalt.bumpMap,
      bumpScale: 0.014,
      roughness: 0.9,
      metalness: 0.02,
    }),
    asphaltDashedMat: new THREE.MeshStandardMaterial({
      map: asphaltDashed.map,
      bumpMap: asphaltDashed.bumpMap,
      bumpScale: 0.012,
      roughness: 0.88,
      metalness: 0.02,
    }),
    asphaltYellowMat: new THREE.MeshStandardMaterial({
      map: asphaltDoubleYellow.map,
      bumpMap: asphaltDoubleYellow.bumpMap,
      bumpScale: 0.012,
      roughness: 0.88,
      metalness: 0.02,
    }),
    concreteMat: new THREE.MeshStandardMaterial({ color: 0xbcb8ae, roughness: 0.9, metalness: 0.0 }),
    curbMat: new THREE.MeshStandardMaterial({ color: 0xaaa59a, roughness: 0.88, metalness: 0.0 }),
    drainGrateMat: new THREE.MeshStandardMaterial({ map: drainMap, roughness: 0.55, metalness: 0.45 }),
    blueSteelMat: new THREE.MeshStandardMaterial({ color: 0x2a547e, roughness: 0.45, metalness: 0.35 }),
    chainLinkMat: new THREE.MeshStandardMaterial({
      map: chainMap,
      transparent: true,
      alphaTest: 0.25,
      side: THREE.DoubleSide,
      roughness: 0.55,
      metalness: 0.5,
    }),
    checkerFloorMat: new THREE.MeshStandardMaterial({
      map: buildCheckerTexture(THREE, '#CCC7BA', '#AAA496', 6, 2, 2),
      roughness: 0.72,
      metalness: 0.04,
    }),
    tableclothMat: new THREE.MeshStandardMaterial({
      map: buildCheckerTexture(THREE, '#6A998E', '#E3DFD4', 8, 1, 1),
      roughness: 0.9,
      metalness: 0.0,
    }),
    spongeMat: new THREE.MeshStandardMaterial({
      map: sponge.map,
      bumpMap: sponge.bumpMap,
      bumpScale: 0.08,
      roughness: 0.92,
      metalness: 0.0,
    }),
    soilMat: new THREE.MeshStandardMaterial({ map: soilMap, roughness: 0.96, metalness: 0.0 }),
    waterMat: new THREE.MeshStandardMaterial({
      color: 0x4ba3e3,
      roughness: 0.12,
      metalness: 0.08,
      envMapIntensity: 1.15,
      transparent: true,
      opacity: 0.8,
    }),
    deskWoodMat: new THREE.MeshStandardMaterial({
      map: buildWoodTexture(THREE, rng, '#B87B3B', '#8A5622'),
      roughness: 0.62,
      metalness: 0.02,
    }),
    diningWoodMat: new THREE.MeshStandardMaterial({
      map: buildWoodTexture(THREE, rng, '#9B6230', '#6E411B'),
      roughness: 0.68,
      metalness: 0.02,
    }),
    barkMat: new THREE.MeshStandardMaterial({ color: 0x5c4838, roughness: 0.94, metalness: 0.0 }),
    leafCardMat: new THREE.MeshStandardMaterial({
      map: leafMap,
      alphaTest: 0.35,
      side: THREE.DoubleSide,
      roughness: 0.82,
      metalness: 0.0,
    }),
    basketballMat: new THREE.MeshStandardMaterial({
      map: bball.map,
      bumpMap: bball.bumpMap,
      bumpScale: 0.012,
      roughness: 0.66,
      metalness: 0.0,
    }),
    contactShadowMat: new THREE.MeshBasicMaterial({
      map: shadowMap,
      transparent: true,
      depthWrite: false,
      opacity: 0.9,
    }),
    makeRoofMat: (hex) =>
      new THREE.MeshStandardMaterial({
        map: buildCorrugatedRoofTexture(THREE, hex),
        roughness: 0.76,
        metalness: 0.15,
      }),
    makeRibbonTowerMat: (bodyHex = '#C8CDD4') =>
      new THREE.MeshStandardMaterial({
        map: buildRibbonWindowTexture(THREE, bodyHex),
        roughness: 0.62,
        metalness: 0.12,
      }),
    makeNightTowerMat: (wallHex = '#5B514B', towerSeed = 7) => {
      const tRng = mulberry32(towerSeed);
      const tex = buildNightWindowTextures(THREE, tRng, wallHex);
      return new THREE.MeshStandardMaterial({
        map: tex.map,
        emissiveMap: tex.emissiveMap,
        emissive: new THREE.Color(0xffe1a8),
        emissiveIntensity: 1.05,
        roughness: 0.78,
        metalness: 0.08,
      });
    },
  };
}
