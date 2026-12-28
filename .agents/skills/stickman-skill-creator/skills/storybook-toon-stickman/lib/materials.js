/**
 * Storybook Toon Stickman — Production-Grade PBR Material & Texture Factory.
 *
 * Generates seeded, deterministic procedural canvas textures (`map`, `bumpMap`,
 * `roughnessMap`) with unmistakable physical material contrast across object types:
 *   - Rough / Matte Natural (metalness 0.0, roughness 0.86–0.96):
 *       roughStone, cobblestone (damp crevices), roughBark, weatheredWood, matteStucco
 *   - Semi-Matte / Painted / Ceramic (metalness 0.0–0.05, roughness 0.45–0.70):
 *       terracottaTile, paintedWood, leather
 *   - Cloth / Fabric (metalness 0.0, roughness 0.85–0.92):
 *       wovenCloth (canvas crosshatch weave for sails, awning, scarf, hero tunic)
 *   - Metal (metalness 0.82–0.92, roughness 0.18–0.38):
 *       brushedIron (dark gunmetal hoops, lamp posts, hinges, hub bolts)
 *       polishedBrass (warm gold buckle, badge, doorknobs, lamp finials)
 *   - Shiny / Glossy / Glass (roughness 0.08–0.24):
 *       glossyGlass (windows & streetlamp panes with crisp specular & warm glow)
 *       glossyProduce (shiny apples/oranges/pears, glazed terracotta pots)
 *       smoothPorcelain (hero satin porcelain head skin)
 *   - Organic Foliage:
 *       oakLeaf, pineNeedle (painted leafy/needle dapple + bumpMap)
 *   - Equirectangular Procedural Reflection Environment:
 *       createProceduralEnvMap (makes metals, glass & glossy fruit truly sparkle!)
 *
 * Note on Three.js `roughnessMap`:
 *   Three.js multiplies `material.roughness * roughnessMap.g`. Every material using
 *   a `roughnessMap` sets `roughness: 1.0` and encodes the exact physical roughness
 *   range directly into the linear `NoColorSpace` texture for guaranteed contrast.
 */

function mulberry32(seed) {
  let a = seed >>> 0;
  return function rand() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clampByte(v) {
  return Math.max(0, Math.min(255, Math.round(v)));
}

function roughByte(r) {
  return clampByte(r * 255);
}

function roughHex(r) {
  const b = roughByte(r);
  return `rgb(${b},${b},${b})`;
}

function finalizeTexture(THREE, canvas, {
  isColor = true,
  repeatX = 1,
  repeatY = 1,
  clampEdge = false,
} = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = clampEdge ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.wrapT = clampEdge ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  if (!clampEdge) tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  return tex;
}

function makeCanvas(w, h = w) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return { canvas, ctx: canvas.getContext('2d') };
}

// ---------------------------------------------------------------------------
// Procedural Equirectangular Environment Map (zero renderer / HDR file needed)
// ---------------------------------------------------------------------------

export function createProceduralEnvMap(THREE, preset = 'makulay-day') {
  const w = 256;
  const h = 128;
  const { canvas, ctx } = makeCanvas(w, h);

  const palettes = {
    'makulay-day': {
      skyTop: '#2466CC',
      skyMid: '#7BB8FA',
      horizon: '#EEF5FF',
      groundMid: '#5A7A3A',
      groundBot: '#2E3D20',
      sunColor: '#FFF6D6',
      sunX: 0.72,
      sunY: 0.24,
      sunR: 22,
      bounceColor: '#B8DAFF',
    },
    'malambot-night': {
      skyTop: '#10183B',
      skyMid: '#2D3A6D',
      horizon: '#8A8FB5',
      groundMid: '#4A5D85',
      groundBot: '#1E2740',
      sunColor: '#DCEEFF',
      sunX: 0.68,
      sunY: 0.22,
      sunR: 18,
      bounceColor: '#FFB85C',
    },
    'sunset-fiesta': {
      skyTop: '#331A50',
      skyMid: '#A64262',
      horizon: '#FFB566',
      groundMid: '#5A3A40',
      groundBot: '#2A1822',
      sunColor: '#FFE09A',
      sunX: 0.45,
      sunY: 0.40,
      sunR: 26,
      bounceColor: '#FF9240',
    },
  };
  const p = palettes[preset] || palettes['makulay-day'];

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, p.skyTop);
  grad.addColorStop(0.32, p.skyMid);
  grad.addColorStop(0.50, p.horizon);
  grad.addColorStop(0.54, p.groundMid);
  grad.addColorStop(1.0, p.groundBot);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Primary bright specular softbox (sun/moon) for crisp glints on brass, iron, glass, fruit
  const sg = ctx.createRadialGradient(
    w * p.sunX,
    h * p.sunY,
    2,
    w * p.sunX,
    h * p.sunY,
    p.sunR
  );
  sg.addColorStop(0.0, '#FFFFFF');
  sg.addColorStop(0.28, p.sunColor);
  sg.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = sg;
  ctx.fillRect(0, 0, w, h);

  // Secondary fill softbox on opposite side so shadowed metal edges still gleam
  const bg = ctx.createRadialGradient(
    w * ((p.sunX + 0.5) % 1.0),
    h * 0.36,
    2,
    w * ((p.sunX + 0.5) % 1.0),
    h * 0.36,
    30
  );
  bg.addColorStop(0.0, p.bounceColor + 'CC');
  bg.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle horizon bright band for convincing curved reflections
  ctx.fillStyle = 'rgba(255,250,240,0.22)';
  ctx.fillRect(0, h * 0.48, w, 4);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.needsUpdate = true;
  return tex;
}

// ---------------------------------------------------------------------------
// Texture Set Generators (map + bumpMap + roughnessMap)
// ---------------------------------------------------------------------------

function makeRoughStoneSet(THREE, seed = 7731) {
  const s = 512;
  const al = makeCanvas(s);
  const bm = makeCanvas(s);
  const rg = makeCanvas(s);
  const rand = mulberry32(seed);

  // Recessed mortar bed (dark, deep bump, ultra-matte)
  al.ctx.fillStyle = '#4B4740';
  al.ctx.fillRect(0, 0, s, s);
  bm.ctx.fillStyle = '#1C1C1C';
  bm.ctx.fillRect(0, 0, s, s);
  rg.ctx.fillStyle = roughHex(0.96);
  rg.ctx.fillRect(0, 0, s, s);

  const rows = 8;
  const rh = s / rows;
  for (let r = 0; r < rows; r++) {
    let x = r % 2 === 0 ? 0 : -34;
    while (x < s) {
      const w = 52 + rand() * 56;
      const shade = 122 + (rand() - 0.5) * 44;
      const warm = (rand() - 0.4) * 20;
      const cr = clampByte(shade + warm);
      const cg = clampByte(shade + warm * 0.45);
      const cb = clampByte(shade - warm * 0.25);

      // Albedo stone block
      al.ctx.fillStyle = `rgb(${cr},${cg},${cb})`;
      al.ctx.beginPath();
      al.ctx.roundRect(x + 4, r * rh + 4, w - 8, rh - 8, 9);
      al.ctx.fill();

      // Subtle bevel rim highlight
      al.ctx.fillStyle = 'rgba(255, 248, 232, 0.14)';
      al.ctx.fillRect(x + 7, r * rh + 6, w - 14, 4);
      al.ctx.fillStyle = 'rgba(28, 24, 18, 0.16)';
      al.ctx.fillRect(x + 7, (r + 1) * rh - 9, w - 14, 4);

      // Bump height per block
      const bh = clampByte(155 + rand() * 68);
      bm.ctx.fillStyle = `rgb(${bh},${bh},${bh})`;
      bm.ctx.beginPath();
      bm.ctx.roundRect(x + 4, r * rh + 4, w - 8, rh - 8, 9);
      bm.ctx.fill();

      // Roughness variation (matte natural 0.86–0.94)
      rg.ctx.fillStyle = roughHex(0.86 + rand() * 0.08);
      rg.ctx.beginPath();
      rg.ctx.roundRect(x + 4, r * rh + 4, w - 8, rh - 8, 9);
      rg.ctx.fill();

      // Pitted stone speckle
      for (let k = 0; k < 10; k++) {
        const px = x + 6 + rand() * (w - 12);
        const py = r * rh + 6 + rand() * (rh - 12);
        const pr = 1.2 + rand() * 3.2;
        al.ctx.fillStyle = rand() > 0.5 ? 'rgba(40,36,30,0.18)' : 'rgba(240,234,220,0.14)';
        al.ctx.beginPath();
        al.ctx.arc(px, py, pr, 0, Math.PI * 2);
        al.ctx.fill();
        bm.ctx.fillStyle = rand() > 0.5 ? 'rgba(60,60,60,0.28)' : 'rgba(255,255,255,0.22)';
        bm.ctx.beginPath();
        bm.ctx.arc(px, py, pr, 0, Math.PI * 2);
        bm.ctx.fill();
      }

      // Subtle moss speckles along bottom mortar crevices
      if (rand() < 0.45) {
        const mx = x + 8 + rand() * (w - 16);
        const my = (r + 1) * rh - 5;
        al.ctx.fillStyle = 'rgba(72, 108, 48, 0.55)';
        al.ctx.beginPath();
        al.ctx.ellipse(mx, my, 6 + rand() * 9, 2.5 + rand() * 3, 0, 0, Math.PI * 2);
        al.ctx.fill();
        rg.ctx.fillStyle = roughHex(0.96);
        rg.ctx.beginPath();
        rg.ctx.ellipse(mx, my, 6 + rand() * 9, 2.5 + rand() * 3, 0, 0, Math.PI * 2);
        rg.ctx.fill();
      }
      x += w;
    }
  }

  return {
    map: finalizeTexture(THREE, al.canvas, { isColor: true, repeatX: 2, repeatY: 1 }),
    bumpMap: finalizeTexture(THREE, bm.canvas, { isColor: false, repeatX: 2, repeatY: 1 }),
    roughnessMap: finalizeTexture(THREE, rg.canvas, { isColor: false, repeatX: 2, repeatY: 1 }),
  };
}

function makeCobblestoneSet(THREE, seed = 4409) {
  const s = 512;
  const al = makeCanvas(s);
  const bm = makeCanvas(s);
  const rg = makeCanvas(s);
  const rand = mulberry32(seed);

  // Damp recessed crevices (darker color, low bump, slightly glossier 0.58 damp sheen!)
  al.ctx.fillStyle = '#5E5648';
  al.ctx.fillRect(0, 0, s, s);
  bm.ctx.fillStyle = '#202020';
  bm.ctx.fillRect(0, 0, s, s);
  rg.ctx.fillStyle = roughHex(0.58);
  rg.ctx.fillRect(0, 0, s, s);

  const cx = s / 2;
  const cy = s / 2;
  for (let ring = 1; ring <= 11; ring++) {
    const rad = ring * 21.5;
    const count = Math.max(6, Math.round((2 * Math.PI * rad) / 34));
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + (ring % 2) * (Math.PI / count);
      const px = cx + Math.cos(a) * rad;
      const py = cy + Math.sin(a) * rad;
      const shade = 166 + (rand() - 0.5) * 44;
      const warm = (rand() - 0.35) * 20;
      const stoneRough = 0.84 + rand() * 0.11;
      const bumpTop = clampByte(170 + rand() * 65);

      for (const ctx of [al.ctx, bm.ctx, rg.ctx]) {
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(a + Math.PI / 2);
      }
      al.ctx.fillStyle = `rgb(${clampByte(shade + warm)},${clampByte(shade + warm * 0.45)},${clampByte(shade - warm * 0.2)})`;
      al.ctx.beginPath();
      al.ctx.roundRect(-14, -8.5, 28, 17, 6);
      al.ctx.fill();
      al.ctx.fillStyle = 'rgba(255,250,236,0.18)';
      al.ctx.fillRect(-10, -6.5, 20, 3.5);

      bm.ctx.fillStyle = `rgb(${bumpTop},${bumpTop},${bumpTop})`;
      bm.ctx.beginPath();
      bm.ctx.roundRect(-14, -8.5, 28, 17, 6);
      bm.ctx.fill();
      bm.ctx.fillStyle = 'rgba(255,255,255,0.28)';
      bm.ctx.beginPath();
      bm.ctx.ellipse(0, 0, 10, 5.5, 0, 0, Math.PI * 2);
      bm.ctx.fill();

      rg.ctx.fillStyle = roughHex(stoneRough);
      rg.ctx.beginPath();
      rg.ctx.roundRect(-14, -8.5, 28, 17, 6);
      rg.ctx.fill();

      // Occasional tiny moss flecks in ring crevices
      if (rand() < 0.20) {
        al.ctx.fillStyle = 'rgba(74, 114, 46, 0.50)';
        al.ctx.fillRect(-14, 7.5, 10, 3);
      }
      for (const ctx of [al.ctx, bm.ctx, rg.ctx]) ctx.restore();
    }
  }
  al.ctx.fillStyle = '#C9BBA3';
  al.ctx.beginPath();
  al.ctx.arc(cx, cy, 18, 0, Math.PI * 2);
  al.ctx.fill();
  bm.ctx.fillStyle = '#E0E0E0';
  bm.ctx.beginPath();
  bm.ctx.arc(cx, cy, 18, 0, Math.PI * 2);
  bm.ctx.fill();
  rg.ctx.fillStyle = roughHex(0.84);
  rg.ctx.beginPath();
  rg.ctx.arc(cx, cy, 18, 0, Math.PI * 2);
  rg.ctx.fill();

  return {
    map: finalizeTexture(THREE, al.canvas, { isColor: true, clampEdge: true }),
    bumpMap: finalizeTexture(THREE, bm.canvas, { isColor: false, clampEdge: true }),
    roughnessMap: finalizeTexture(THREE, rg.canvas, { isColor: false, clampEdge: true }),
  };
}

function makeRoughBarkSet(THREE, seed = 6103) {
  const s = 256;
  const al = makeCanvas(s);
  const bm = makeCanvas(s);
  const rg = makeCanvas(s);
  const rand = mulberry32(seed);

  // Dark deep furrowed crevice base
  al.ctx.fillStyle = '#382214';
  al.ctx.fillRect(0, 0, s, s);
  bm.ctx.fillStyle = '#181818';
  bm.ctx.fillRect(0, 0, s, s);
  rg.ctx.fillStyle = roughHex(0.96);
  rg.ctx.fillRect(0, 0, s, s);

  // Deep vertical bark ridges
  for (let i = 0; i < 42; i++) {
    const x = rand() * s;
    const w = 5 + rand() * 14;
    const shade = 78 + (rand() - 0.3) * 34;
    const tone = `rgb(${clampByte(shade)},${clampByte(shade * 0.64)},${clampByte(shade * 0.42)})`;
    al.ctx.strokeStyle = tone;
    al.ctx.lineWidth = w;
    al.ctx.beginPath();
    al.ctx.moveTo(x, 0);
    al.ctx.bezierCurveTo(
      x + (rand() - 0.5) * 20, s * 0.33,
      x + (rand() - 0.5) * 20, s * 0.66,
      x + (rand() - 0.5) * 14, s
    );
    al.ctx.stroke();

    const bv = clampByte(155 + rand() * 88);
    bm.ctx.strokeStyle = `rgb(${bv},${bv},${bv})`;
    bm.ctx.lineWidth = w * 0.85;
    bm.ctx.beginPath();
    bm.ctx.moveTo(x, 0);
    bm.ctx.bezierCurveTo(
      x + (rand() - 0.5) * 18, s * 0.33,
      x + (rand() - 0.5) * 18, s * 0.66,
      x + (rand() - 0.5) * 14, s
    );
    bm.ctx.stroke();

    rg.ctx.strokeStyle = roughHex(0.88 + rand() * 0.08);
    rg.ctx.lineWidth = w;
    rg.ctx.beginPath();
    rg.ctx.moveTo(x, 0);
    rg.ctx.lineTo(x + (rand() - 0.5) * 12, s);
    rg.ctx.stroke();
  }

  // Deep shadow vertical fissures
  for (let i = 0; i < 36; i++) {
    const x = rand() * s;
    al.ctx.strokeStyle = 'rgba(20, 10, 4, 0.72)';
    al.ctx.lineWidth = 1.6 + rand() * 3.2;
    bm.ctx.strokeStyle = '#0B0B0B';
    bm.ctx.lineWidth = 2.0 + rand() * 3.0;
    const dx = (rand() - 0.5) * 14;
    for (const ctx of [al.ctx, bm.ctx]) {
      ctx.beginPath();
      ctx.moveTo(x, rand() * s * 0.2);
      ctx.lineTo(x + dx, s * (0.5 + rand() * 0.5));
      ctx.stroke();
    }
  }

  // Subtle lichen/moss specks
  for (let i = 0; i < 24; i++) {
    const mx = rand() * s;
    const my = rand() * s;
    al.ctx.fillStyle = 'rgba(84, 118, 52, 0.34)';
    al.ctx.beginPath();
    al.ctx.ellipse(mx, my, 4 + rand() * 8, 3 + rand() * 6, rand() * Math.PI, 0, Math.PI * 2);
    al.ctx.fill();
  }

  return {
    map: finalizeTexture(THREE, al.canvas, { isColor: true, repeatX: 2, repeatY: 2 }),
    bumpMap: finalizeTexture(THREE, bm.canvas, { isColor: false, repeatX: 2, repeatY: 2 }),
    roughnessMap: finalizeTexture(THREE, rg.canvas, { isColor: false, repeatX: 2, repeatY: 2 }),
  };
}

function makeWeatheredWoodSet(THREE, seed = 6611, tint = '#7A502F') {
  const s = 256;
  const al = makeCanvas(s);
  const bm = makeCanvas(s);
  const rg = makeCanvas(s);
  const rand = mulberry32(seed);

  al.ctx.fillStyle = tint;
  al.ctx.fillRect(0, 0, s, s);
  bm.ctx.fillStyle = '#B0B0B0';
  bm.ctx.fillRect(0, 0, s, s);
  rg.ctx.fillStyle = roughHex(0.88);
  rg.ctx.fillRect(0, 0, s, s);

  // Horizontal plank seams
  const planks = 4;
  const ph = s / planks;
  for (let p = 0; p < planks; p++) {
    const y0 = p * ph;
    const delta = (rand() - 0.5) * 26;
    al.ctx.fillStyle = `rgba(${delta > 0 ? 255 : 24},${delta > 0 ? 225 : 14},${delta > 0 ? 185 : 8},${Math.abs(delta) / 180})`;
    al.ctx.fillRect(0, y0, s, ph);
    // Plank gap
    al.ctx.fillStyle = 'rgba(28, 16, 8, 0.72)';
    al.ctx.fillRect(0, y0, s, 3);
    bm.ctx.fillStyle = '#181818';
    bm.ctx.fillRect(0, y0, s, 3.5);
    rg.ctx.fillStyle = roughHex(0.95);
    rg.ctx.fillRect(0, y0, s, 4);
  }

  // Wavy wood grain fibers
  for (let i = 0; i < 120; i++) {
    const y = rand() * s;
    const dark = rand() > 0.44;
    const lw = 1 + rand() * 2.2;
    const c1 = y + (rand() - 0.5) * 8;
    const c2 = y + (rand() - 0.5) * 8;

    al.ctx.strokeStyle = dark ? 'rgba(34, 18, 8, 0.30)' : 'rgba(196, 148, 102, 0.20)';
    al.ctx.lineWidth = lw;
    bm.ctx.strokeStyle = dark ? 'rgba(40,40,40,0.45)' : 'rgba(235,235,235,0.35)';
    bm.ctx.lineWidth = lw;
    rg.ctx.strokeStyle = roughHex(dark ? 0.94 : 0.85);
    rg.ctx.lineWidth = lw;
    for (const ctx of [al.ctx, bm.ctx, rg.ctx]) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(s * 0.33, c1, s * 0.66, c2, s, y);
      ctx.stroke();
    }
  }

  return {
    map: finalizeTexture(THREE, al.canvas, { isColor: true }),
    bumpMap: finalizeTexture(THREE, bm.canvas, { isColor: false }),
    roughnessMap: finalizeTexture(THREE, rg.canvas, { isColor: false }),
  };
}

function makeMatteStuccoSet(THREE, seed = 1909, base = '#EFE5D1') {
  const s = 256;
  const al = makeCanvas(s);
  const bm = makeCanvas(s);
  const rg = makeCanvas(s);
  const rand = mulberry32(seed);

  al.ctx.fillStyle = base;
  al.ctx.fillRect(0, 0, s, s);
  bm.ctx.fillStyle = '#888888';
  bm.ctx.fillRect(0, 0, s, s);
  rg.ctx.fillStyle = roughHex(0.92);
  rg.ctx.fillRect(0, 0, s, s);

  // Subtle organic trowel blotches + mineral grain
  for (let i = 0; i < 480; i++) {
    const x = rand() * s;
    const y = rand() * s;
    const r = 3 + rand() * 14;
    const hi = rand() > 0.5;
    al.ctx.fillStyle = hi ? 'rgba(255,250,240,0.20)' : 'rgba(178,162,136,0.20)';
    al.ctx.beginPath();
    al.ctx.arc(x, y, r, 0, Math.PI * 2);
    al.ctx.fill();

    bm.ctx.fillStyle = hi ? 'rgba(195,195,195,0.26)' : 'rgba(72,72,72,0.26)';
    bm.ctx.beginPath();
    bm.ctx.arc(x, y, r * 0.75, 0, Math.PI * 2);
    bm.ctx.fill();

    rg.ctx.fillStyle = roughHex(hi ? 0.89 : 0.95);
    rg.ctx.beginPath();
    rg.ctx.arc(x, y, r, 0, Math.PI * 2);
    rg.ctx.fill();
  }

  for (let i = 0; i < 900; i++) {
    const x = rand() * s;
    const y = rand() * s;
    bm.ctx.fillStyle = rand() > 0.5 ? 'rgba(240,240,240,0.35)' : 'rgba(40,40,40,0.35)';
    bm.ctx.fillRect(x, y, 2, 2);
  }

  return {
    map: finalizeTexture(THREE, al.canvas, { isColor: true }),
    bumpMap: finalizeTexture(THREE, bm.canvas, { isColor: false }),
    roughnessMap: finalizeTexture(THREE, rg.canvas, { isColor: false }),
  };
}

function makeTerracottaTileSet(THREE, seed = 3197) {
  const s = 512;
  const al = makeCanvas(s);
  const bm = makeCanvas(s);
  const rg = makeCanvas(s);
  const rand = mulberry32(seed);

  al.ctx.fillStyle = '#8F361B';
  al.ctx.fillRect(0, 0, s, s);
  bm.ctx.fillStyle = '#181818';
  bm.ctx.fillRect(0, 0, s, s);
  rg.ctx.fillStyle = roughHex(0.76);
  rg.ctx.fillRect(0, 0, s, s);

  const cols = 12;
  const rows = 10;
  const cw = s / cols;
  const rh = s / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = -1; c <= cols; c++) {
      const x = c * cw + (r % 2 === 0 ? 0 : cw * 0.5);
      const y = r * rh;
      const tint = (rand() - 0.5) * 32;
      const red = clampByte(206 + tint);
      const grn = clampByte(92 + tint * 0.55);
      const blu = clampByte(48 + tint * 0.35);

      const g = al.ctx.createLinearGradient(x, y, x + cw, y);
      g.addColorStop(0.0, `rgb(${clampByte(red - 40)},${clampByte(grn - 20)},${clampByte(blu - 12)})`);
      g.addColorStop(0.36, `rgb(${clampByte(red + 26)},${clampByte(grn + 16)},${clampByte(blu + 8)})`);
      g.addColorStop(0.78, `rgb(${clampByte(red - 10)},${clampByte(grn - 6)},${clampByte(blu - 4)})`);
      g.addColorStop(1.0, `rgb(${clampByte(red - 54)},${clampByte(grn - 28)},${clampByte(blu - 16)})`);
      al.ctx.fillStyle = g;
      al.ctx.beginPath();
      al.ctx.roundRect(x + 1, y, cw - 2, rh - 1, [0, 0, 14, 14]);
      al.ctx.fill();

      // Sunlit ridge bump gradient
      const bg = bm.ctx.createLinearGradient(x, y, x + cw, y);
      bg.addColorStop(0.0, '#282828');
      bg.addColorStop(0.45, '#F2F2F2');
      bg.addColorStop(1.0, '#282828');
      bm.ctx.fillStyle = bg;
      bm.ctx.beginPath();
      bm.ctx.roundRect(x + 1, y, cw - 2, rh - 1, [0, 0, 14, 14]);
      bm.ctx.fill();

      // Semi-matte sunlit terracotta ridge sheen (0.45) vs rougher valley shadow (0.72)
      const rgg = rg.ctx.createLinearGradient(x, y, x + cw, y);
      rgg.addColorStop(0.0, roughHex(0.74));
      rgg.addColorStop(0.42, roughHex(0.45));
      rgg.addColorStop(0.85, roughHex(0.68));
      rgg.addColorStop(1.0, roughHex(0.78));
      rg.ctx.fillStyle = rgg;
      rg.ctx.beginPath();
      rg.ctx.roundRect(x + 1, y, cw - 2, rh - 1, [0, 0, 14, 14]);
      rg.ctx.fill();

      // Overlapping bottom lip shadow
      al.ctx.strokeStyle = 'rgba(42, 14, 6, 0.56)';
      al.ctx.lineWidth = 4;
      al.ctx.beginPath();
      al.ctx.arc(x + cw / 2, y + rh - 12, cw * 0.48, 0.1 * Math.PI, 0.9 * Math.PI);
      al.ctx.stroke();
    }
  }

  return {
    map: finalizeTexture(THREE, al.canvas, { isColor: true, repeatX: 2.2, repeatY: 1.5 }),
    bumpMap: finalizeTexture(THREE, bm.canvas, { isColor: false, repeatX: 2.2, repeatY: 1.5 }),
    roughnessMap: finalizeTexture(THREE, rg.canvas, { isColor: false, repeatX: 2.2, repeatY: 1.5 }),
  };
}

function makeWovenClothSet(THREE, seed = 2819, repeatX = 4, repeatY = 4) {
  const s = 256;
  const bm = makeCanvas(s);
  const rg = makeCanvas(s);
  const rand = mulberry32(seed);

  bm.ctx.fillStyle = '#505050';
  bm.ctx.fillRect(0, 0, s, s);
  rg.ctx.fillStyle = roughHex(0.88);
  rg.ctx.fillRect(0, 0, s, s);

  const step = 8;
  for (let y = 0; y < s; y += step) {
    for (let x = 0; x < s; x += step) {
      const over = ((x / step + y / step) % 2) === 0;
      const shade = clampByte((over ? 205 : 138) + (rand() - 0.5) * 26);
      bm.ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
      if (over) {
        bm.ctx.fillRect(x, y + 1, step - 1, step - 3);
      } else {
        bm.ctx.fillRect(x + 1, y, step - 3, step - 1);
      }
      rg.ctx.fillStyle = roughHex(over ? 0.85 : 0.92);
      rg.ctx.fillRect(x, y, step, step);
    }
  }

  return {
    bumpMap: finalizeTexture(THREE, bm.canvas, { isColor: false, repeatX, repeatY }),
    roughnessMap: finalizeTexture(THREE, rg.canvas, { isColor: false, repeatX, repeatY }),
  };
}

function makeBrushedMetalSet(THREE, seed = 9051, baseRough = 0.25, spread = 0.12) {
  const s = 256;
  const bm = makeCanvas(s);
  const rg = makeCanvas(s);
  const rand = mulberry32(seed);

  bm.ctx.fillStyle = '#808080';
  bm.ctx.fillRect(0, 0, s, s);
  rg.ctx.fillStyle = roughHex(baseRough);
  rg.ctx.fillRect(0, 0, s, s);

  for (let i = 0; i < 340; i++) {
    const y = rand() * s;
    const bright = rand() > 0.5;
    bm.ctx.strokeStyle = bright ? 'rgba(220,220,220,0.34)' : 'rgba(55,55,55,0.34)';
    bm.ctx.lineWidth = 0.8 + rand() * 1.4;
    bm.ctx.beginPath();
    bm.ctx.moveTo(0, y);
    bm.ctx.lineTo(s, y + (rand() - 0.5) * 2);
    bm.ctx.stroke();

    const r = Math.max(0.14, Math.min(0.45, baseRough + (rand() - 0.5) * spread));
    rg.ctx.strokeStyle = roughHex(r);
    rg.ctx.lineWidth = 1.2 + rand() * 1.8;
    rg.ctx.beginPath();
    rg.ctx.moveTo(0, y);
    rg.ctx.lineTo(s, y);
    rg.ctx.stroke();
  }

  return {
    bumpMap: finalizeTexture(THREE, bm.canvas, { isColor: false }),
    roughnessMap: finalizeTexture(THREE, rg.canvas, { isColor: false }),
  };
}

function makeLeatherSet(THREE, seed = 5107) {
  const s = 256;
  const bm = makeCanvas(s);
  const rg = makeCanvas(s);
  const rand = mulberry32(seed);

  bm.ctx.fillStyle = '#606060';
  bm.ctx.fillRect(0, 0, s, s);
  rg.ctx.fillStyle = roughHex(0.48);
  rg.ctx.fillRect(0, 0, s, s);

  // Fine pebbled grain
  for (let i = 0; i < 720; i++) {
    const x = rand() * s;
    const y = rand() * s;
    const r = 2 + rand() * 4.5;
    const bv = clampByte(145 + rand() * 90);
    bm.ctx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bm.ctx.beginPath();
    bm.ctx.ellipse(x, y, r, r * (0.7 + rand() * 0.5), rand() * Math.PI, 0, Math.PI * 2);
    bm.ctx.fill();

    rg.ctx.fillStyle = roughHex(0.40 + rand() * 0.14);
    rg.ctx.beginPath();
    rg.ctx.ellipse(x, y, r, r * 0.85, 0, 0, Math.PI * 2);
    rg.ctx.fill();
  }

  return {
    bumpMap: finalizeTexture(THREE, bm.canvas, { isColor: false, repeatX: 2, repeatY: 2 }),
    roughnessMap: finalizeTexture(THREE, rg.canvas, { isColor: false, repeatX: 2, repeatY: 2 }),
  };
}

function makeOakLeafSet(THREE, seed = 3307) {
  const s = 256;
  const al = makeCanvas(s);
  const bm = makeCanvas(s);
  const rand = mulberry32(seed);

  // Deep shadow leaf interior so canopy reads richly volumetric
  al.ctx.fillStyle = '#8FA080';
  al.ctx.fillRect(0, 0, s, s);
  bm.ctx.fillStyle = '#282828';
  bm.ctx.fillRect(0, 0, s, s);

  for (let i = 0; i < 240; i++) {
    const x = rand() * s;
    const y = rand() * s;
    const rx = 8 + rand() * 14;
    const ry = 5 + rand() * 9;
    const ang = rand() * Math.PI * 2;
    const shade = 148 + (rand() - 0.3) * 105;
    const g = clampByte(shade);
    const r = clampByte(shade * (0.86 + rand() * 0.14));
    const b = clampByte(shade * (0.68 + rand() * 0.14));

    al.ctx.save();
    al.ctx.translate(x, y);
    al.ctx.rotate(ang);
    al.ctx.fillStyle = `rgb(${r},${g},${b})`;
    al.ctx.beginPath();
    al.ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    al.ctx.fill();
    // Tiny center leaf vein highlight
    al.ctx.strokeStyle = 'rgba(255,255,230,0.34)';
    al.ctx.lineWidth = 1.2;
    al.ctx.beginPath();
    al.ctx.moveTo(-rx * 0.7, 0);
    al.ctx.lineTo(rx * 0.7, 0);
    al.ctx.stroke();
    al.ctx.restore();

    const bv = clampByte(110 + rand() * 135);
    bm.ctx.save();
    bm.ctx.translate(x, y);
    bm.ctx.rotate(ang);
    bm.ctx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bm.ctx.beginPath();
    bm.ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    bm.ctx.fill();
    bm.ctx.restore();
  }

  return {
    map: finalizeTexture(THREE, al.canvas, { isColor: true, repeatX: 2, repeatY: 2 }),
    bumpMap: finalizeTexture(THREE, bm.canvas, { isColor: false, repeatX: 2, repeatY: 2 }),
  };
}

function makePineNeedleSet(THREE, seed = 4159) {
  const s = 256;
  const al = makeCanvas(s);
  const bm = makeCanvas(s);
  const rand = mulberry32(seed);

  al.ctx.fillStyle = '#183C22';
  al.ctx.fillRect(0, 0, s, s);
  bm.ctx.fillStyle = '#202020';
  bm.ctx.fillRect(0, 0, s, s);

  for (let i = 0; i < 420; i++) {
    const x = rand() * s;
    const y = rand() * s;
    const len = 10 + rand() * 16;
    const ang = (rand() - 0.5) * 1.4 + Math.PI * 0.5;
    const bright = rand();
    al.ctx.strokeStyle =
      bright > 0.65 ? '#4E8D4E' : bright > 0.30 ? '#2E6A3A' : '#1E4C2C';
    al.ctx.lineWidth = 2.0 + rand() * 2.2;
    bm.ctx.strokeStyle = bright > 0.5 ? '#DEDEDE' : '#707070';
    bm.ctx.lineWidth = 2.2;
    for (const ctx of [al.ctx, bm.ctx]) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
      ctx.stroke();
    }
  }

  return {
    map: finalizeTexture(THREE, al.canvas, { isColor: true, repeatX: 3, repeatY: 2 }),
    bumpMap: finalizeTexture(THREE, bm.canvas, { isColor: false, repeatX: 3, repeatY: 2 }),
  };
}

function makeGlossyWindowTexture(THREE, mode = 'day') {
  const s = 256;
  const { canvas, ctx } = makeCanvas(s);
  if (mode === 'night') {
    const g = ctx.createRadialGradient(s * 0.5, s * 0.58, 10, s * 0.5, s * 0.5, s * 0.72);
    g.addColorStop(0.0, '#FFF2C0');
    g.addColorStop(0.55, '#FFB84E');
    g.addColorStop(1.0, '#C96818');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
  } else if (mode === 'sunset') {
    const g = ctx.createLinearGradient(0, 0, s, s);
    g.addColorStop(0.0, '#FFAE5C');
    g.addColorStop(0.5, '#FFE299');
    g.addColorStop(1.0, '#B85A34');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
  } else {
    const g = ctx.createLinearGradient(0, 0, 0, s);
    g.addColorStop(0.0, '#3D78B8');
    g.addColorStop(0.45, '#68AEE8');
    g.addColorStop(0.75, '#4A82B5');
    g.addColorStop(1.0, '#2B4E73');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
  }
  // Crisp diagonal glass sky reflection streaks
  ctx.fillStyle = mode === 'day' ? 'rgba(255, 255, 255, 0.52)' : 'rgba(255, 250, 232, 0.34)';
  ctx.beginPath();
  ctx.moveTo(s * 0.08, s * 0.62);
  ctx.lineTo(s * 0.56, 0);
  ctx.lineTo(s * 0.74, 0);
  ctx.lineTo(s * 0.24, s * 0.74);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = mode === 'day' ? 'rgba(255, 255, 255, 0.28)' : 'rgba(255, 250, 232, 0.18)';
  ctx.beginPath();
  ctx.moveTo(s * 0.42, s);
  ctx.lineTo(s, s * 0.28);
  ctx.lineTo(s, s * 0.42);
  ctx.lineTo(s * 0.56, s);
  ctx.closePath();
  ctx.fill();

  return finalizeTexture(THREE, canvas, { isColor: true, clampEdge: true });
}

function makeBraidedStrawSet(THREE, seed = 7331, repeatX = 5, repeatY = 1.6) {
  const w = 512;
  const h = 256;
  const al = makeCanvas(w, h);
  const bm = makeCanvas(w, h);
  const rg = makeCanvas(w, h);
  const rand = mulberry32(seed);

  // Warm woven groove base (#C6973E)
  al.ctx.fillStyle = '#C6973E';
  al.ctx.fillRect(0, 0, w, h);
  bm.ctx.fillStyle = '#262626';
  bm.ctx.fillRect(0, 0, w, h);
  rg.ctx.fillStyle = roughHex(0.92);
  rg.ctx.fillRect(0, 0, w, h);

  const rows = 8;
  const rh = h / rows;
  const cols = 16;
  const cw = w / cols;

  for (let r = 0; r < rows; r++) {
    const y0 = r * rh;
    // Rounded golden straw coil band gradient
    const gAl = al.ctx.createLinearGradient(0, y0, 0, y0 + rh);
    gAl.addColorStop(0.0, '#A8792A');
    gAl.addColorStop(0.20, '#DCAC4E');
    gAl.addColorStop(0.48, '#F2D682');
    gAl.addColorStop(0.76, '#DFB452');
    gAl.addColorStop(1.0, '#9E6E24');
    al.ctx.fillStyle = gAl;
    al.ctx.fillRect(0, y0 + 1, w, rh - 2);

    const gBm = bm.ctx.createLinearGradient(0, y0, 0, y0 + rh);
    gBm.addColorStop(0.0, '#202020');
    gBm.addColorStop(0.24, '#B8B8B8');
    gBm.addColorStop(0.50, '#F0F0F0');
    gBm.addColorStop(0.76, '#B8B8B8');
    gBm.addColorStop(1.0, '#202020');
    bm.ctx.fillStyle = gBm;
    bm.ctx.fillRect(0, y0 + 1, w, rh - 2);

    const gRg = rg.ctx.createLinearGradient(0, y0, 0, y0 + rh);
    gRg.addColorStop(0.0, roughHex(0.94));
    gRg.addColorStop(0.50, roughHex(0.80));
    gRg.addColorStop(1.0, roughHex(0.94));
    rg.ctx.fillStyle = gRg;
    rg.ctx.fillRect(0, y0 + 1, w, rh - 2);

    // Alternating diagonal straw plait cross-weaves
    const stagger = (r % 2) * (cw * 0.5);
    const slant = r % 2 === 0 ? 1 : -1;
    for (let c = -1; c <= cols; c++) {
      const x = c * cw + stagger;
      const shadeShift = (rand() - 0.5) * 18;
      al.ctx.save();
      al.ctx.beginPath();
      al.ctx.rect(0, y0 + 1, w, rh - 2);
      al.ctx.clip();

      // Sunlit golden individual strand (#F4DC90)
      al.ctx.strokeStyle =
        shadeShift > 0 ? 'rgba(248, 226, 152, 0.72)' : 'rgba(218, 172, 74, 0.65)';
      al.ctx.lineWidth = 4.5;
      al.ctx.beginPath();
      al.ctx.moveTo(x - slant * 6, y0 + 1);
      al.ctx.lineTo(x + slant * 10, y0 + rh - 1);
      al.ctx.stroke();

      // Woven groove shadow notch (#9E6E24)
      al.ctx.strokeStyle = 'rgba(130, 82, 22, 0.56)';
      al.ctx.lineWidth = 2.6;
      al.ctx.beginPath();
      al.ctx.moveTo(x + cw * 0.42 - slant * 6, y0 + 1);
      al.ctx.lineTo(x + cw * 0.42 + slant * 10, y0 + rh - 1);
      al.ctx.stroke();
      al.ctx.restore();

      bm.ctx.strokeStyle = 'rgba(38, 38, 38, 0.62)';
      bm.ctx.lineWidth = 2.6;
      bm.ctx.beginPath();
      bm.ctx.moveTo(x + cw * 0.42 - slant * 6, y0 + 2);
      bm.ctx.lineTo(x + cw * 0.42 + slant * 10, y0 + rh - 2);
      bm.ctx.stroke();
    }

    // Crisp horizontal fiber sheen streaks
    for (let k = 0; k < 28; k++) {
      const fx = rand() * w;
      const fy = y0 + 3 + rand() * (rh - 6);
      const fl = 14 + rand() * 34;
      al.ctx.strokeStyle = rand() > 0.42 ? 'rgba(244, 220, 144, 0.42)' : 'rgba(154, 102, 28, 0.30)';
      al.ctx.lineWidth = 1.2 + rand() * 1.4;
      al.ctx.beginPath();
      al.ctx.moveTo(fx, fy);
      al.ctx.lineTo(fx + fl, fy + (rand() - 0.5) * 1.5);
      al.ctx.stroke();
    }
  }

  return {
    map: finalizeTexture(THREE, al.canvas, { isColor: true, repeatX, repeatY }),
    bumpMap: finalizeTexture(THREE, bm.canvas, { isColor: false, repeatX, repeatY }),
    roughnessMap: finalizeTexture(THREE, rg.canvas, { isColor: false, repeatX, repeatY }),
  };
}

function makeSmokePuffTexture(THREE) {
  const s = 128;
  const { canvas, ctx } = makeCanvas(s);
  const g = ctx.createRadialGradient(s / 2, s / 2, 6, s / 2, s / 2, s / 2);
  g.addColorStop(0.0, 'rgba(255, 255, 252, 0.98)');
  g.addColorStop(0.48, 'rgba(248, 246, 242, 0.72)');
  g.addColorStop(0.80, 'rgba(235, 232, 228, 0.26)');
  g.addColorStop(1.0, 'rgba(232, 228, 224, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// ---------------------------------------------------------------------------
// Public PBR Material Library Factory
// ---------------------------------------------------------------------------

export function createStorybookMaterialLibrary(THREE, { preset = 'makulay-day', seed = 1001 } = {}) {
  const isNight = preset === 'malambot-night';
  const isSunset = preset === 'sunset-fiesta';

  const envMap = createProceduralEnvMap(THREE, preset);

  const roughStoneTex = makeRoughStoneSet(THREE, seed + 11);
  const cobblestoneTex = makeCobblestoneSet(THREE, seed + 23);
  const roughBarkTex = makeRoughBarkSet(THREE, seed + 37);
  const weatheredWoodTex = makeWeatheredWoodSet(THREE, seed + 53, '#7A502F');
  const matteStuccoTex = makeMatteStuccoSet(THREE, seed + 71, isNight ? '#DCE4F2' : '#EFE5D1');
  const terracottaTileTex = makeTerracottaTileSet(THREE, seed + 97);
  const wovenClothTex = makeWovenClothSet(THREE, seed + 113, 5, 5);
  const wovenSailTex = makeWovenClothSet(THREE, seed + 127, 4, 8);
  const brushedIronTex = makeBrushedMetalSet(THREE, seed + 149, 0.28, 0.12);
  const polishedBrassTex = makeBrushedMetalSet(THREE, seed + 173, 0.20, 0.08);
  const leatherTex = makeLeatherSet(THREE, seed + 191);
  const oakLeafTex = makeOakLeafSet(THREE, seed + 211);
  const pineNeedleTex = makePineNeedleSet(THREE, seed + 229);
  const windowGlassTex = makeGlossyWindowTexture(THREE, isNight ? 'night' : isSunset ? 'sunset' : 'day');
  const braidedStrawTex = makeBraidedStrawSet(THREE, seed + 251, 5, 1.6);
  const smokeTex = makeSmokePuffTexture(THREE);

  // 1. Rough / Matte Natural (metalness 0.0, roughness 0.86–0.96)
  const roughStone = new THREE.MeshStandardMaterial({
    map: roughStoneTex.map,
    bumpMap: roughStoneTex.bumpMap,
    bumpScale: 0.042,
    roughnessMap: roughStoneTex.roughnessMap,
    roughness: 1.0,
    metalness: 0.0,
    color: isNight ? 0x99a9c9 : isSunset ? 0xcab09e : 0xffffff,
    envMapIntensity: 0.28,
  });

  const cobblestone = new THREE.MeshStandardMaterial({
    map: cobblestoneTex.map,
    bumpMap: cobblestoneTex.bumpMap,
    bumpScale: 0.036,
    roughnessMap: cobblestoneTex.roughnessMap,
    roughness: 1.0,
    metalness: 0.0,
    color: isNight ? 0x94a6c4 : isSunset ? 0xd9bfa8 : 0xffffff,
    envMapIntensity: 0.48, // Highlights damp mortar crevice contrast!
  });

  const roughBark = new THREE.MeshStandardMaterial({
    map: roughBarkTex.map,
    bumpMap: roughBarkTex.bumpMap,
    bumpScale: 0.065,
    roughnessMap: roughBarkTex.roughnessMap,
    roughness: 1.0,
    metalness: 0.0,
    color: isNight ? 0x8a7e86 : 0xffffff,
    envMapIntensity: 0.22,
  });

  const weatheredWood = new THREE.MeshStandardMaterial({
    map: weatheredWoodTex.map,
    bumpMap: weatheredWoodTex.bumpMap,
    bumpScale: 0.032,
    roughnessMap: weatheredWoodTex.roughnessMap,
    roughness: 1.0,
    metalness: 0.0,
    color: isNight ? 0x706266 : 0xb58962,
    envMapIntensity: 0.28,
  });

  const darkTimber = new THREE.MeshStandardMaterial({
    map: weatheredWoodTex.map,
    bumpMap: weatheredWoodTex.bumpMap,
    bumpScale: 0.035,
    roughnessMap: weatheredWoodTex.roughnessMap,
    roughness: 1.0,
    metalness: 0.0,
    color: isNight ? 0x504048 : 0x623f2c,
    envMapIntensity: 0.26,
  });

  const matteStucco = new THREE.MeshStandardMaterial({
    map: matteStuccoTex.map,
    bumpMap: matteStuccoTex.bumpMap,
    bumpScale: 0.018,
    roughnessMap: matteStuccoTex.roughnessMap,
    roughness: 1.0,
    metalness: 0.0,
    color: isNight ? 0xaab4cf : isSunset ? 0xf2d1b5 : 0xffffff,
    envMapIntensity: 0.25,
  });

  // 2. Semi-Matte / Painted / Ceramic (metalness 0.0–0.05, roughness 0.45–0.70)
  const terracottaTile = new THREE.MeshStandardMaterial({
    map: terracottaTileTex.map,
    bumpMap: terracottaTileTex.bumpMap,
    bumpScale: 0.048,
    roughnessMap: terracottaTileTex.roughnessMap,
    roughness: 1.0,
    metalness: 0.02,
    color: isNight ? 0x78728c : isSunset ? 0xe0895a : 0xffffff,
    envMapIntensity: 0.52,
  });

  const leather = new THREE.MeshStandardMaterial({
    color: 0x2c1f25,
    bumpMap: leatherTex.bumpMap,
    bumpScale: 0.012,
    roughnessMap: leatherTex.roughnessMap,
    roughness: 1.0,
    metalness: 0.04,
    envMapIntensity: 0.65,
  });

  const glazedTerracotta = new THREE.MeshStandardMaterial({
    color: 0xc85c32,
    roughness: 0.22,
    metalness: 0.04,
    envMapIntensity: 1.05,
  });

  // 3. Cloth / Fabric (metalness 0.0, roughness 0.85–0.92)
  const windmillSailCloth = new THREE.MeshStandardMaterial({
    color: isNight ? 0xd0dced : 0xf6eedb,
    bumpMap: wovenSailTex.bumpMap,
    bumpScale: 0.016,
    roughnessMap: wovenSailTex.roughnessMap,
    roughness: 1.0,
    metalness: 0.0,
    side: THREE.DoubleSide,
    envMapIntensity: 0.22,
  });

  const windmillSailStripe = new THREE.MeshStandardMaterial({
    color: isNight ? 0x8b3a42 : 0xc23e2b,
    bumpMap: wovenSailTex.bumpMap,
    bumpScale: 0.016,
    roughnessMap: wovenSailTex.roughnessMap,
    roughness: 1.0,
    metalness: 0.0,
    side: THREE.DoubleSide,
    envMapIntensity: 0.22,
  });

  // 4. Metal (metalness 0.82–0.92, roughness 0.18–0.38)
  const brushedIron = new THREE.MeshStandardMaterial({
    color: 0x454d5c,
    bumpMap: brushedIronTex.bumpMap,
    bumpScale: 0.012,
    roughnessMap: brushedIronTex.roughnessMap,
    roughness: 1.0,
    metalness: 0.88,
    envMapIntensity: 1.32,
  });

  const polishedBrass = new THREE.MeshStandardMaterial({
    color: 0xf2c244,
    bumpMap: polishedBrassTex.bumpMap,
    bumpScale: 0.008,
    roughnessMap: polishedBrassTex.roughnessMap,
    roughness: 1.0,
    metalness: 0.92,
    envMapIntensity: 1.48,
  });

  // 5. Shiny / Glossy / Glass (roughness 0.08–0.24)
  const glossyGlass = new THREE.MeshStandardMaterial({
    map: windowGlassTex,
    color: 0xffffff,
    emissive: isNight ? 0xffb347 : isSunset ? 0xffa642 : 0x62a4e8,
    emissiveIntensity: isNight ? 1.45 : isSunset ? 1.15 : 0.28,
    roughness: 0.08,
    metalness: 0.18,
    envMapIntensity: 1.75,
  });

  const smoothPorcelain = new THREE.MeshStandardMaterial({
    roughness: 0.34,
    metalness: 0.02,
    emissive: 0x2e231d,
    emissiveIntensity: 0.20,
    envMapIntensity: 0.58,
  });

  const braidedStraw = new THREE.MeshStandardMaterial({
    map: braidedStrawTex.map,
    bumpMap: braidedStrawTex.bumpMap,
    bumpScale: 0.026,
    roughnessMap: braidedStrawTex.roughnessMap,
    roughness: 1.0,
    metalness: 0.0,
    envMapIntensity: 0.24,
  });

  // Helper builders for tinted variants sharing cached procedural textures
  function makePaintedWoodMaterial(colorHex, { roughness = 0.54 } = {}) {
    return new THREE.MeshStandardMaterial({
      color: colorHex,
      bumpMap: weatheredWoodTex.bumpMap,
      bumpScale: 0.018,
      roughness,
      metalness: 0.02,
      envMapIntensity: 0.45,
    });
  }

  function makeWovenClothMaterial(colorHex, { side = THREE.FrontSide, emissive = 0x000000, emissiveIntensity = 0 } = {}) {
    return new THREE.MeshStandardMaterial({
      color: colorHex,
      bumpMap: wovenClothTex.bumpMap,
      bumpScale: 0.016,
      roughnessMap: wovenClothTex.roughnessMap,
      roughness: 1.0,
      metalness: 0.0,
      side,
      emissive,
      emissiveIntensity,
      envMapIntensity: 0.22,
    });
  }

  function makeGlossyProduceMaterial(colorHex, { roughness = 0.18 } = {}) {
    return new THREE.MeshStandardMaterial({
      color: colorHex,
      roughness,
      metalness: 0.04,
      envMapIntensity: 1.25,
    });
  }

  function makeOakLeafMaterial(colorHex) {
    return new THREE.MeshStandardMaterial({
      color: colorHex,
      map: oakLeafTex.map,
      bumpMap: oakLeafTex.bumpMap,
      bumpScale: 0.032,
      roughness: 0.86,
      metalness: 0.0,
      envMapIntensity: 0.24,
    });
  }

  function makePineNeedleMaterial(colorHex) {
    return new THREE.MeshStandardMaterial({
      color: colorHex,
      map: pineNeedleTex.map,
      bumpMap: pineNeedleTex.bumpMap,
      bumpScale: 0.035,
      roughness: 0.88,
      metalness: 0.0,
      envMapIntensity: 0.22,
    });
  }

  return {
    preset,
    envMap,
    textures: {
      roughStone: roughStoneTex,
      cobblestone: cobblestoneTex,
      roughBark: roughBarkTex,
      weatheredWood: weatheredWoodTex,
      matteStucco: matteStuccoTex,
      terracottaTile: terracottaTileTex,
      wovenCloth: wovenClothTex,
      wovenSail: wovenSailTex,
      brushedIron: brushedIronTex,
      polishedBrass: polishedBrassTex,
      leather: leatherTex,
      oakLeaf: oakLeafTex,
      pineNeedle: pineNeedleTex,
      windowGlass: windowGlassTex,
      braidedStraw: braidedStrawTex,
      smoke: smokeTex,
    },
    materials: {
      roughStone,
      cobblestone,
      roughBark,
      weatheredWood,
      darkTimber,
      matteStucco,
      terracottaTile,
      leather,
      glazedTerracotta,
      windmillSailCloth,
      windmillSailStripe,
      brushedIron,
      polishedBrass,
      glossyGlass,
      smoothPorcelain,
      braidedStraw,
    },
    makePaintedWoodMaterial,
    makeWovenClothMaterial,
    makeGlossyProduceMaterial,
    makeOakLeafMaterial,
    makePineNeedleMaterial,
  };
}
