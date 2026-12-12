import * as THREE from "three";

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  return [c, ctx];
}

function toTex(c: HTMLCanvasElement, rx = 1, ry = 1): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}

export function parseRGB(hex: string): [number, number, number] {
  const h = hex.replace("#", "").trim();
  const n = parseInt(h.length === 3 ? h.split("").map((x) => x + x).join("") : h.slice(0, 6), 16);
  if (Number.isNaN(n)) return [128, 128, 128];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgbCss(r: number, g: number, b: number, a = 1): string {
  const cl = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return a >= 0.999 ? `rgb(${cl(r)},${cl(g)},${cl(b)})` : `rgba(${cl(r)},${cl(g)},${cl(b)},${a.toFixed(3)})`;
}

export function tintHex(hex: string, delta: number): string {
  const [r, g, b] = parseRGB(hex);
  return rgbCss(r + delta, g + delta, b + delta);
}

/** Organic cobblestone with row jitter and pebble variation (avoids uniform CAD grids). */
export function texCobble(base = "#8e8279", mortar = "#4d443e", rx = 4, ry = 4, seed = 101): THREE.CanvasTexture {
  const S = 512;
  const [c, g] = makeCanvas(S, S);
  const R = rng(seed);
  g.fillStyle = mortar;
  g.fillRect(0, 0, S, S);

  const rows = 8;
  const rh = S / rows;
  for (let row = 0; row < rows; row++) {
    const y0 = row * rh;
    let x = (row % 2) * 28;
    const cols = 6;
    const cw = S / cols;
    for (let col = -1; col <= cols; col++) {
      const w = cw * (0.82 + R() * 0.28) - 6;
      const h = rh * (0.78 + R() * 0.16);
      const px = x + (R() - 0.5) * 6;
      const py = y0 + (rh - h) * 0.5 + (R() - 0.5) * 4;
      const [br, bg, bb] = parseRGB(base);
      const d = (R() - 0.5) * 34;
      const warm = (R() - 0.5) * 14;

      const drawStone = (ox: number, oy: number) => {
        g.fillStyle = rgbCss(br + d + warm, bg + d, bb + d - warm * 0.5);
        g.beginPath();
        g.roundRect(ox, oy, w, h, 9);
        g.fill();
        g.strokeStyle = "rgba(24,18,16,0.45)";
        g.lineWidth = 2.2;
        g.stroke();
        // Top highlight bevel
        g.fillStyle = "rgba(255,248,235,0.14)";
        g.beginPath();
        g.roundRect(ox + 3, oy + 2, w - 6, h * 0.34, 5);
        g.fill();
      };
      drawStone(px, py);
      if (px < 0) drawStone(px + S, py);
      if (px + w > S) drawStone(px - S, py);
      x += cw;
    }
  }
  return toTex(c, rx, ry);
}

/** Hand-troweled plaster/stucco with warm blotches and subtle weathered plaster tooth. */
export function texPlaster(base = "#ead9c1", rx = 2, ry = 2, seed = 202): THREE.CanvasTexture {
  const S = 512;
  const [c, g] = makeCanvas(S, S);
  const R = rng(seed);
  g.fillStyle = base;
  g.fillRect(0, 0, S, S);
  const [br, bg, bb] = parseRGB(base);
  for (let i = 0; i < 140; i++) {
    const x = R() * S;
    const y = R() * S;
    const rad = 18 + R() * 58;
    const d = (R() - 0.5) * 22;
    g.fillStyle = rgbCss(br + d, bg + d * 0.9, bb + d * 0.7, 0.22);
    g.beginPath();
    g.arc(x, y, rad, 0, Math.PI * 2);
    g.fill();
  }
  for (let i = 0; i < 280; i++) {
    const x = R() * S;
    const y = R() * S;
    g.fillStyle = R() > 0.5 ? "rgba(255,255,255,0.09)" : "rgba(40,28,20,0.08)";
    g.fillRect(x, y, 2 + R() * 4, 2 + R() * 3);
  }
  return toTex(c, rx, ry);
}

/** Warm wood planks with grain streaks, staggered board joints, and nail pins. */
export function texWoodPlanks(base = "#9c6639", rx = 2, ry = 2, seed = 303, vertical = false): THREE.CanvasTexture {
  const S = 512;
  const [c, g] = makeCanvas(S, S);
  const R = rng(seed);
  g.save();
  if (vertical) {
    g.translate(S, 0);
    g.rotate(Math.PI / 2);
  }
  g.fillStyle = base;
  g.fillRect(0, 0, S, S);
  const [br, bg, bb] = parseRGB(base);
  const planks = 6;
  const ph = S / planks;

  for (let p = 0; p < planks; p++) {
    const y = p * ph;
    const d = (R() - 0.5) * 26;
    g.fillStyle = rgbCss(br + d, bg + d * 0.82, bb + d * 0.65);
    g.fillRect(0, y, S, ph);

    // Wood grain lines
    for (let s = 0; s < 14; s++) {
      const gy = y + 4 + R() * (ph - 8);
      g.strokeStyle = R() > 0.4 ? "rgba(42,22,10,0.14)" : "rgba(255,232,200,0.10)";
      g.lineWidth = 1.2 + R() * 2.0;
      g.beginPath();
      g.moveTo(0, gy);
      g.bezierCurveTo(S * 0.33, gy + (R() - 0.5) * 6, S * 0.66, gy + (R() - 0.5) * 6, S, gy);
      g.stroke();
    }

    // Plank seam + stagger joint
    g.strokeStyle = "rgba(32,16,8,0.55)";
    g.lineWidth = 2.6;
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(S, y);
    const jx = ((p * 173 + Math.floor(R() * 70)) % (S - 80)) + 40;
    g.moveTo(jx, y);
    g.lineTo(jx, y + ph);
    g.stroke();

    // Nail dots near joint
    g.fillStyle = "rgba(32,16,8,0.5)";
    g.beginPath();
    g.arc(jx - 8, y + ph * 0.28, 2.2, 0, Math.PI * 2);
    g.arc(jx - 8, y + ph * 0.72, 2.2, 0, Math.PI * 2);
    g.arc(jx + 8, y + ph * 0.28, 2.2, 0, Math.PI * 2);
    g.arc(jx + 8, y + ph * 0.72, 2.2, 0, Math.PI * 2);
    g.fill();
  }
  g.restore();
  return toTex(c, rx, ry);
}

/** Checkered parlor/lobby floor tiles with subtle beveled grout & sheen variation. */
export function texCheckerTile(colA = "#f3ead8", colB = "#58466e", rx = 4, ry = 4, seed = 404): THREE.CanvasTexture {
  const S = 512;
  const [c, g] = makeCanvas(S, S);
  const R = rng(seed);
  const n = 4;
  const ts = S / n;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const base = (x + y) % 2 === 0 ? colA : colB;
      const [br, bg, bb] = parseRGB(base);
      const d = (R() - 0.5) * 12;
      g.fillStyle = rgbCss(br + d, bg + d, bb + d);
      g.fillRect(x * ts, y * ts, ts, ts);
      g.fillStyle = "rgba(255,255,255,0.09)";
      g.fillRect(x * ts + 4, y * ts + 4, ts - 8, 10);
      g.strokeStyle = "rgba(28,22,30,0.32)";
      g.lineWidth = 3;
      g.strokeRect(x * ts + 1.5, y * ts + 1.5, ts - 3, ts - 3);
    }
  }
  return toTex(c, rx, ry);
}

/** Vintage interior striped/diamond wallpaper with subtle warm dado rhythm. */
export function texWallpaper(base = "#d8c3a5", stripe = "#c7ae8c", rx = 3, ry = 1, seed = 505): THREE.CanvasTexture {
  const S = 512;
  const [c, g] = makeCanvas(S, S);
  const R = rng(seed);
  g.fillStyle = base;
  g.fillRect(0, 0, S, S);
  const stripes = 8;
  const sw = S / stripes;
  for (let i = 0; i < stripes; i++) {
    g.fillStyle = stripe;
    g.fillRect(i * sw + sw * 0.25, 0, sw * 0.5, S);
    // Subtle diamond motif
    g.fillStyle = "rgba(255,248,236,0.16)";
    for (let y = 32; y < S; y += 64) {
      const cx = i * sw + sw * 0.5;
      g.beginPath();
      g.moveTo(cx, y - 9);
      g.lineTo(cx + 7, y);
      g.lineTo(cx, y + 9);
      g.lineTo(cx - 7, y);
      g.closePath();
      g.fill();
    }
  }
  for (let i = 0; i < 90; i++) {
    g.fillStyle = "rgba(60,40,24,0.04)";
    g.fillRect(R() * S, R() * S, 18, 18);
  }
  return toTex(c, rx, ry);
}

/** Terracotta / nipa / corrugated roof tile texture. */
export function texRoofTile(base = "#b55239", rx = 3, ry = 2, seed = 606): THREE.CanvasTexture {
  const S = 512;
  const [c, g] = makeCanvas(S, S);
  const R = rng(seed);
  g.fillStyle = base;
  g.fillRect(0, 0, S, S);
  const [br, bg, bb] = parseRGB(base);
  const rows = 8;
  const cols = 8;
  const rw = S / cols;
  const rh = S / rows;
  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const d = (R() - 0.5) * 26;
      const x = col * rw + (r % 2) * (rw * 0.5);
      const y = r * rh;
      const drawScallop = (ox: number) => {
        g.fillStyle = rgbCss(br + d, bg + d * 0.8, bb + d * 0.7);
        g.beginPath();
        g.roundRect(ox + 2, y + 2, rw - 4, rh + 6, [4, 4, 16, 16]);
        g.fill();
        g.strokeStyle = "rgba(36,14,10,0.42)";
        g.lineWidth = 2.4;
        g.stroke();
      };
      drawScallop(x);
      if (x + rw > S) drawScallop(x - S);
    }
  }
  return toTex(c, rx, ry);
}

/** Brushed metal / tin cylinder texture (ideal for mechanical props, drums, tools). */
export function texBrushedMetal(base = "#b8c4d0", rx = 1, ry = 1, seed = 707): THREE.CanvasTexture {
  const S = 512;
  const [c, g] = makeCanvas(S, S);
  const R = rng(seed);
  const [br, bg, bb] = parseRGB(base);
  const grad = g.createLinearGradient(0, 0, 0, S);
  grad.addColorStop(0, rgbCss(br - 18, bg - 16, bb - 12));
  grad.addColorStop(0.35, rgbCss(br + 24, bg + 24, bb + 26));
  grad.addColorStop(0.7, rgbCss(br - 8, bg - 8, bb - 4));
  grad.addColorStop(1, rgbCss(br + 10, bg + 10, bb + 12));
  g.fillStyle = grad;
  g.fillRect(0, 0, S, S);
  for (let i = 0; i < 220; i++) {
    const y = R() * S;
    g.strokeStyle = R() > 0.5 ? "rgba(255,255,255,0.14)" : "rgba(30,40,52,0.12)";
    g.lineWidth = 1 + R() * 1.6;
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(S, y);
    g.stroke();
  }
  return toTex(c, rx, ry);
}

/** Painterly grass / sandy-plaza ground with organic speckles. */
export function texGround(base = "#72a84f", accent = "#5c913b", rx = 6, ry = 6, seed = 808): THREE.CanvasTexture {
  const S = 512;
  const [c, g] = makeCanvas(S, S);
  const R = rng(seed);
  g.fillStyle = base;
  g.fillRect(0, 0, S, S);
  for (let i = 0; i < 180; i++) {
    g.fillStyle = accent;
    g.globalAlpha = 0.22 + R() * 0.25;
    g.beginPath();
    g.ellipse(R() * S, R() * S, 10 + R() * 28, 6 + R() * 16, R() * Math.PI, 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 1;
  for (let i = 0; i < 120; i++) {
    g.fillStyle = R() > 0.5 ? "rgba(255,248,210,0.18)" : "rgba(35,45,25,0.16)";
    g.beginPath();
    g.arc(R() * S, R() * S, 2 + R() * 4, 0, Math.PI * 2);
    g.fill();
  }
  return toTex(c, rx, ry);
}

// Broad tar repairs and aggregate. Keep the outer edges clear of hard seams.
export function texAsphalt(base = "#626d81", seed = 809) {
  const [canvas, ctx] = makeCanvas(512, 512);
  const random = rng(seed);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 550; i++) {
    ctx.fillStyle = i % 2 ? "rgba(246,235,208,.11)" : "rgba(29,26,45,.13)";
    const size = 2 + random() * 5;
    ctx.fillRect(random() * 512, random() * 512, size, size * .65);
  }
  ctx.strokeStyle = "rgba(23,22,41,.21)";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(63, 112);
  ctx.lineTo(142, 134);
  ctx.lineTo(160, 127);
  ctx.lineTo(202, 146);
  ctx.stroke();
  return toTex(canvas);
}
