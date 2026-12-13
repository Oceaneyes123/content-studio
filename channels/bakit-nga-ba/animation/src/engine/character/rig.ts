import {
  CharacterIdentity,
  EvaluatedActorPose,
  ArmTarget2D,
  HandPose,
  CARD_SOLE_Y,
} from "./turnaround";
import { parseRGB, rgbCss } from "../materials/paint";
import { blobPts as legacyBlobPts, headBlob, thickAngle } from "../../shared/toon";
import { getCustomProp2D } from "./registry";

/**
 * Restored `src/shared/toon.ts` signature character artwork:
 *  - Signature plum-black tapered ink (`#281825`) via variable-weight `inkRing()`
 *  - Organic superellipse `headBlob` & `torsoBlob` (~3.25 head-heights tall)
 *  - Solid oval eyes (zero white anime highlights!) & 3-color `dmouth` (maroon + white teeth + pink tongue)
 *  - Clean slender stick limbs with rounded skin-colored mitts (no bulky shoulder sleeves!)
 *  - 2-step crescent `shadedFill` on heads & hats + directional `gradFill` on clothing
 */
export const INK_COL = "#281825";
const MOUTH_COL = "#5a1e28";
const TONGUE_COL = "#e86e78";
const WHITE = "#ffffff";

type P2 = [number, number];
type C3 = [number, number, number];
const SH_SKIN: C3 = [0.95, 0.85, 0.84];
const SH_CLOTH: C3 = [0.64, 0.66, 0.74];
const SH_FELT: C3 = [0.62, 0.62, 0.70];

export const SILHOUETTES = {
  child: { a: 112, torso: 0.86, legs: 0.96, tw: 0.74 },
  lean: { a: 120, torso: 1.08, legs: 1.25, tw: 0.75 },
  average: { a: 122, torso: 1.08, legs: 1.22, tw: 0.80 },
  broad: { a: 124, torso: 1.12, legs: 1.18, tw: 0.92 },
  elderStooped: { a: 120, torso: 1.04, legs: 1.16, tw: 0.82 },
} as const;

export function rigMetrics2D(build: keyof typeof SILHOUETTES) {
  const Bd = SILHOUETTES[build];
  const W = 2 * Bd.a;
  const HH = 2 * (Bd.a * 0.95);
  const u = W / 100;
  const sole = CARD_SOLE_Y;
  const torsoBot = sole - Bd.legs * HH;
  const chin = torsoBot - Bd.torso * HH;
  const ta = ((Bd.tw / 2) * W) / 1.06;
  const shoulderY = chin + 0.14 * HH;
  const armLength = 0.96 * HH;
  return { W, HH, u, sole, torsoBot, chin, ta, shoulderY, armLength, headRx: Bd.a, headRy: Bd.a * 0.95 };
}

/** Safe color mixer supporting both #hex and rgb/rgba strings. */
export function safeMixColor(colA: string, colB: string, t: number): string {
  const parseAny = (s: string): [number, number, number] => {
    const str = s.trim();
    if (str.startsWith("#")) return parseRGB(str);
    const m = str.match(/[\d.]+/g);
    if (m && m.length >= 3) return [Number(m[0]), Number(m[1]), Number(m[2])];
    return [128, 128, 128];
  };
  const [r1, g1, b1] = parseAny(colA);
  const [r2, g2, b2] = parseAny(colB);
  const k = Math.max(0, Math.min(1, t));
  return rgbCss(r1 + (r2 - r1) * k, g1 + (g2 - g1) * k, b1 + (b2 - b1) * k);
}

function mulColor(hex: string, m: C3): string {
  const [r, g, b] = parseRGB(hex);
  return rgbCss(r * m[0], g * m[1], b * m[2]);
}

/** Distance-adaptive canvas resolution tier so close-ups (< 3.2m) stay vector-sharp at 1440x2560! */
export function resolutionTierForDist(camDistM: number): 1 | 1.8 | 3 {
  if (camDistM < 3.2) return 3;
  if (camDistM < 6.8) return 1.8;
  return 1;
}

class Pen {
  g: CanvasRenderingContext2D;
  ol = 12;
  constructor(g: CanvasRenderingContext2D) {
    this.g = g;
  }
  path(pts: P2[], close: boolean) {
    const g = this.g;
    g.beginPath();
    pts.forEach(([x, y], i) => {
      if (i) g.lineTo(x, y);
      else g.moveTo(x, y);
    });
    if (close) g.closePath();
  }
  poly(pts: P2[], fill: string | null, ol?: number) {
    const g = this.g;
    const w = ol ?? this.ol;
    this.path(pts, true);
    if (fill) {
      g.fillStyle = fill;
      g.fill();
    }
    if (w) {
      g.lineWidth = w;
      g.strokeStyle = INK_COL;
      g.lineJoin = "round";
      g.stroke();
    }
  }
  ell(cx: number, cy: number, rx: number, ry: number, fill: string | null, ol?: number, a0 = 0, a1 = 360, rotDeg = 0) {
    const r = (rotDeg * Math.PI) / 180;
    const pts: P2[] = [];
    for (let i = 0; i <= 40; i++) {
      const a = ((a0 + ((a1 - a0) * i) / 40) * Math.PI) / 180;
      const x = rx * Math.cos(a);
      const y = ry * Math.sin(a);
      pts.push([cx + x * Math.cos(r) - y * Math.sin(r), cy + x * Math.sin(r) + y * Math.cos(r)]);
    }
    this.poly(pts, fill, ol);
  }
  stroke(pts: P2[], w: number, fill = INK_COL) {
    const g = this.g;
    g.lineCap = "round";
    g.lineJoin = "round";
    this.path(pts, false);
    g.strokeStyle = fill;
    g.lineWidth = w;
    g.stroke();
  }
  arc(cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, w: number, fill = INK_COL) {
    const pts: P2[] = [];
    for (let i = 0; i <= 24; i++) {
      const a = ((a0 + ((a1 - a0) * i) / 24) * Math.PI) / 180;
      pts.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]);
    }
    this.stroke(pts, w, fill);
  }
  dot(cx: number, cy: number, r: number, fill = INK_COL) {
    this.g.beginPath();
    this.g.arc(cx, cy, r, 0, Math.PI * 2);
    this.g.fillStyle = fill;
    this.g.fill();
  }
  clip(pts: P2[], fn: () => void) {
    this.g.save();
    this.path(pts, true);
    this.g.clip();
    fn();
    this.g.restore();
  }
  shadedFill(pts: P2[], base: string, shadow: string, light: number, R: number, shift = 0.45, r0 = 1.05, r1 = 1.25) {
    const n = pts.length;
    let cx = 0;
    let cy = 0;
    for (const [x, y] of pts) {
      cx += x / n;
      cy += y / n;
    }
    const gx = cx + Math.cos(light) * shift * R;
    const gy = cy + Math.sin(light) * shift * R;
    const gr = this.g.createRadialGradient(gx, gy, 0, gx, gy, r1 * R);
    gr.addColorStop(0, base);
    gr.addColorStop(r0 / r1, base);
    gr.addColorStop(1, shadow);
    this.path(pts, true);
    this.g.fillStyle = gr;
    this.g.fill();
  }
  gradFill(pts: P2[], base: string, shadow: string, light: number, flat = 0.22) {
    const dx = Math.cos(light);
    const dy = Math.sin(light);
    const n = pts.length;
    let cx = 0;
    let cy = 0;
    let lo = Infinity;
    let hi = -Infinity;
    for (const [x, y] of pts) {
      cx += x / n;
      cy += y / n;
      const d = x * dx + y * dy;
      lo = Math.min(lo, d);
      hi = Math.max(hi, d);
    }
    const dc = cx * dx + cy * dy;
    const ax = cx + dx * (hi - dc);
    const ay = cy + dy * (hi - dc);
    const bx = cx + dx * (lo - dc);
    const by = cy + dy * (lo - dc);
    const gr = this.g.createLinearGradient(ax, ay, bx, by);
    gr.addColorStop(0, base);
    gr.addColorStop(flat, base);
    gr.addColorStop(1, shadow);
    this.path(pts, true);
    this.g.fillStyle = gr;
    this.g.fill();
  }
  inkRing(pts: P2[], w0: number, thick: number, k = 0.42, col = INK_COL) {
    const n = pts.length;
    let cx = 0;
    let cy = 0;
    for (const [x, y] of pts) {
      cx += x / n;
      cy += y / n;
    }
    const out: P2[] = [];
    const inn: P2[] = [];
    pts.forEach((q, i) => {
      const a = pts[(i + n - 1) % n];
      const b = pts[(i + 1) % n];
      let nx = b[1] - a[1];
      let ny = a[0] - b[0];
      const l = Math.hypot(nx, ny) || 1;
      nx /= l;
      ny /= l;
      const h = 0.5 * w0 * (1 + k * Math.cos(Math.atan2(q[1] - cy, q[0] - cx) - thick));
      out.push([q[0] + nx * h, q[1] + ny * h]);
      inn.push([q[0] - nx * h, q[1] - ny * h]);
    });
    const g = this.g;
    const trace = (r: P2[]) => {
      r.forEach(([x, y], i) => {
        if (i) g.lineTo(x, y);
        else g.moveTo(x, y);
      });
      g.closePath();
    };
    g.beginPath();
    trace(out);
    trace(inn.reverse());
    g.fillStyle = col;
    g.fill("evenodd");
  }
}

type Blob = { a: number; b: number; nTop: number; nBot: number; egg: number; asym: number };
function blobPts(cx: number, cy: number, B: Blob, n = 64): P2[] {
  const pts: P2[] = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2;
    const c = Math.cos(t);
    const s = Math.sin(t);
    const e = 2 / (s < 0 ? B.nTop : B.nBot);
    let X = Math.sign(c) * Math.abs(c) ** e;
    const Y = Math.sign(s) * Math.abs(s) ** e;
    X *= (1 + B.egg * Y) * (1 + B.asym * Math.sign(X));
    pts.push([cx + B.a * X, cy + B.b * Y]);
  }
  return pts;
}

function taper(p: Pen, a: P2, b: P2, wa: number, wb: number, col = INK_COL) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const l = Math.hypot(dx, dy) || 1;
  const nx = -dy / l;
  const ny = dx / l;
  p.poly(
    [
      [a[0] + (nx * wa) / 2, a[1] + (ny * wa) / 2],
      [b[0] + (nx * wb) / 2, b[1] + (ny * wb) / 2],
      [b[0] - (nx * wb) / 2, b[1] - (ny * wb) / 2],
      [a[0] - (nx * wa) / 2, a[1] - (ny * wa) / 2],
    ],
    col,
    0
  );
  p.dot(a[0], a[1], wa / 2, col);
  p.dot(b[0], b[1], wb / 2, col);
}


function drawMittAndProp(
  p: Pen,
  g: CanvasRenderingContext2D,
  wx: number,
  wy: number,
  angle: number,
  u: number,
  skin: string,
  pose: HandPose = "mitt",
  prop: ArmTarget2D["heldProp"] = "none"
) {
  if (prop !== "none") {
    g.save();
    g.translate(wx, wy);
    g.rotate(angle);
    if (prop === "screwdriver") {
      g.strokeStyle = INK_COL;
      g.lineWidth = 2.6 * u;
      g.fillStyle = "#c8d2dc";
      g.beginPath();
      g.roundRect(6 * u, -2 * u, 22 * u, 4 * u, 1.5 * u);
      g.fill();
      g.stroke();
      g.fillStyle = "#d9483b";
      g.beginPath();
      g.roundRect(-8 * u, -4 * u, 14 * u, 8 * u, 3 * u);
      g.fill();
      g.stroke();
    } else if (prop === "tapeRoll") {
      g.fillStyle = "#e8dcc2";
      g.strokeStyle = INK_COL;
      g.lineWidth = 2.6 * u;
      g.beginPath();
      g.arc(6 * u, 0, 10 * u, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.fillStyle = "#8c6d4e";
      g.beginPath();
      g.arc(6 * u, 0, 4.5 * u, 0, Math.PI * 2);
      g.fill();
      g.stroke();
    } else if (prop === "chalk" || prop === "pen") {
      g.fillStyle = prop === "chalk" ? "#fffef8" : "#2a5ec4";
      g.strokeStyle = INK_COL;
      g.lineWidth = 2.2 * u;
      g.beginPath();
      g.roundRect(2 * u, -2.2 * u, 15 * u, 4.4 * u, 1.5 * u);
      g.fill();
      g.stroke();
    } else {
      getCustomProp2D(prop)?.({g, handAngle: angle, ink: {color: INK_COL, outer: 3*u, seam: 2.6*u, detail: 1.4*u}, mix: safeMixColor});
    }
    g.restore();
  }

  // Exact `toon.ts` 0-digit rounded skin oval mitt (`8.0*u` x `7.0*u` with `3.0*u` ink outline)
  p.ell(wx, wy, 8.0 * u, 7.0 * u, skin, 3.0 * u, 0, 360, (angle * 180) / Math.PI);
  if (pose === "point") {
    const px = wx + Math.cos(angle) * 8.5 * u;
    const py = wy + Math.sin(angle) * 8.5 * u;
    p.ell(px, py, 5.0 * u, 3.2 * u, skin, 2.5 * u, 0, 360, (angle * 180) / Math.PI);
  }
}

function drawArmLimb(
  p: Pen,
  g: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  target: ArmTarget2D,
  armLength: number,
  u: number,
  armCol: string,
  skinCol: string
) {
  const reach = Math.hypot(target.wristX, target.wristY);
  const reachScale = reach > armLength ? armLength / reach : 1;
  const wx = sx + target.wristX * reachScale;
  const wy = sy + target.wristY * reachScale;
  const ex = (sx + wx) / 2 + 10 * u * (target.bendDir ?? 1);
  const ey = (sy + wy) / 2;

  // Clean slender `toon.ts` curve stroke (`5.2 * u`, NO bulky shoulder sleeve rings!)
  g.lineCap = "round";
  g.lineJoin = "round";
  g.strokeStyle = armCol;
  g.lineWidth = 5.2 * u;
  g.beginPath();
  g.moveTo(sx, sy);
  g.quadraticCurveTo(ex, ey, wx, wy);
  g.stroke();

  const handAngle = Math.atan2(wy - ey, wx - ex);
  drawMittAndProp(p, g, wx, wy, handAngle, u, skinCol, target.handPose ?? "mitt", target.heldProp ?? "none");
}

function drawHairAndHat(
  p: Pen,
  g: CanvasRenderingContext2D,
  char: CharacterIdentity,
  hp: P2[],
  cx: number,
  hc: number,
  H: Blob,
  u: number,
  light: number,
  ow: number,
  faceShiftX: number,
  isProfile: boolean,
  isRear: boolean,
  lag: number
) {
  const crown = hc - H.b;
  const HH = 2 * H.b;
  const hcCol = char.hairColor;

  if (isRear) {
    if (char.hair !== "none") {
      const rearHair = blobPts(cx, hc - H.b * 0.06, { ...H, a: H.a * 1.03, b: H.b * 0.96, asym: 0 });
      p.shadedFill(rearHair, hcCol, mulColor(hcCol, SH_FELT), light, H.a);
      p.poly(rearHair, null, ow);
      // Subtle painted sheen curve matching toon.ts
      p.arc(cx, hc - H.b * 0.2, H.a * 0.62, H.b * 0.55, 215, 315, 1.5 * u, safeMixColor(hcCol, WHITE, 0.22));
    }
  } else if (char.hair !== "none") {
    if (char.hair === "spiky") {
      // Crisp cartoon spiky kid hair cap
      const sp: P2[] = [
        [cx - H.a * 0.95, hc - H.b * 0.25],
        [cx - H.a * 0.72, crown - 14 * u + lag * 4],
        [cx - H.a * 0.34, crown + 6 * u],
        [cx - H.a * 0.08, crown - 22 * u + lag * 6],
        [cx + H.a * 0.24, crown + 5 * u],
        [cx + H.a * 0.58, crown - 16 * u + lag * 5],
        [cx + H.a * 0.95, hc - H.b * 0.24],
        [cx + H.a * 0.4, hc - H.b * 0.52],
        [cx - H.a * 0.4, hc - H.b * 0.5],
      ];
      p.shadedFill(sp, hcCol, mulColor(hcCol, SH_FELT), light, H.a, 0.35);
      p.poly(sp, null, ow);
    } else {
      // Benchmark `toon.ts` scalloped hairline cap (`shortCap`, `sidePart`, `braids`, `grandmaBun`, `balding`)
      const cut = crown + (char.clearBrows ? .245 : .42) * HH;
      const keep = (x: number, y: number) => y < cut || (isProfile && x < cx - 6 * u && y < hc + 0.42 * H.b);
      const n = hp.length;
      const startIdx = Math.max(
        0,
        hp.findIndex(([x, y], i) => keep(x, y) && !keep(hp[(i + n - 1) % n][0], hp[(i + n - 1) % n][1]))
      );
      const arc = [...hp.slice(startIdx), ...hp.slice(0, startIdx)]
        .filter(([x, y]) => keep(x, y))
        .map(([x, y]) => [cx + (x - cx) * 1.03, hc + (y - hc) * 1.03] as P2);
      if (arc.length >= 3) {
        const [x0, y0] = arc[arc.length - 1];
        const [x1, y1] = arc[0];
        for (let i = 1; i < 6; i++) {
          arc.push([x0 + ((x1 - x0) * i) / 6, y0 + ((y1 - y0) * i) / 6 + (i % 2 ? 4 * u : 0)]);
        }
        p.shadedFill(arc, hcCol, mulColor(hcCol, SH_FELT), light, H.a, 0.35);
        p.poly(arc, null, ow);
        p.stroke([[cx + (faceShiftX || 0.3) * 10 * u, cut - 26 * u], [cx + (faceShiftX || 0.3) * 2 * u, cut - 11 * u]], 1.4 * u);
      }
    }
  }

  // Hair accessories (bun, braids) rendered cleanly without earmuff circles!
  if (char.hair === "grandmaBun") {
    p.ell(cx - lag * 3, crown - 10 * u, 16 * u, 13 * u, hcCol, ow * 0.9);
    p.stroke([[cx - 19 * u, crown - 8 * u], [cx + 19 * u, crown - 12 * u]], 2.6 * u, char.accentColor ?? "#e6a93e");
  }

  // Hats (match toon.ts cap/salakot/fedora shapes)
  if (char.hat && char.hat !== "none") {
    const hatCol = char.hatColor ?? "#e2453c";
    if (char.hat === "salakot") {
      const rim: P2[] = [
        [cx - H.a * 1.42, crown + 0.36 * HH],
        [cx, crown - 0.35 * HH],
        [cx + H.a * 1.42, crown + 0.36 * HH],
      ];
      p.shadedFill(rim, hatCol, mulColor(hatCol, SH_FELT), light, H.a * 1.2);
      p.poly(rim, null, ow);
    } else if (char.hat === "baseballCap") {
      const cut = crown + 0.3 * HH;
      const keep = (x: number, y: number) => y < cut;
      const n = hp.length;
      const startIdx = Math.max(
        0,
        hp.findIndex(([x, y], i) => keep(x, y) && !keep(hp[(i + n - 1) % n][0], hp[(i + n - 1) % n][1]))
      );
      const arc = [...hp.slice(startIdx), ...hp.slice(0, startIdx)]
        .filter(([x, y]) => keep(x, y))
        .map(([x, y]) => [cx + (x - cx) * 1.04, hc + (y - hc) * 1.04] as P2);
      if (arc.length >= 3) {
        p.shadedFill(arc, hatCol, mulColor(hatCol, SH_FELT), light, H.a, 0.35);
        p.poly(arc, null, ow);
        if (!isRear) {
          p.ell(cx + faceShiftX * 14 * u, cut + 1.5 * u, 32 * u, 0.06 * HH, safeMixColor(hatCol, "#000000", 0.2), ow, 0, 180);
        }
      }
    }
  }
}

function drawFrontFace(
  p: Pen,
  char: CharacterIdentity,
  pose: EvaluatedActorPose,
  cx: number,
  hc: number,
  W: number
) {
  const u = W / 100;
  const ex = (12.5 - Math.abs(pose.quarter ?? 0)*2) * u;
  const ey = hc;
  const look = pose.gazeX * 3 * u;
  const lw = 3.8 * u;

  const positions = [cx - ex, cx + ex];
  positions.forEach((x, idx) => {
    const side = idx === 0 ? -1 : 1;
    const isWink = pose.eye === "wink" && idx === 1;
    const lx = x + look;

    // Solid oval `toon.ts` eyes (zero anime white specular dots!)
    if (pose.eye === "blink" || isWink) {
      p.stroke([[x - 8.5 * u, ey], [x + 8.5 * u, ey]], lw);
    } else if (pose.eye === "happyArc") {
      p.arc(x, ey + 3 * u, 8 * u, 6 * u, 200, 340, lw);
    } else if (pose.eye === "squint") {
      p.stroke([[x + 6 * u * side, ey - 5 * u], [x - 6 * u * side, ey], [x + 6 * u * side, ey + 5 * u]], lw);
    } else if (pose.eye === "wide") {
      p.ell(x, ey, 11 * u, 11 * u, WHITE, 2.6 * u);
      p.dot(lx - side * 1.5 * u, ey + 1.5 * u, 3.2 * u);
    } else {
      p.ell(lx, ey + pose.gazeY * 2.5 * u, 4.2 * u, 6.4 * u, INK_COL, 0);
    }

    // Tapered cartoon eyebrows
    const by = ey - (char.clearBrows ? 15 : 18.5) * u;
    const offsets = (brow: EvaluatedActorPose["brow"]) => {
      if (brow === "raised") return [-5,-4];
      if (brow === "furrowed") return [3.5,-2];
      if (brow === "skeptical") return side<0 ? [-6,-2] : [3,-1];
      return brow === "sad" ? [-3,2] : [0,-1];
    };
    const {from,to,mix} = pose.browBlend ?? {from:pose.brow,to:pose.brow,mix:0};
    const a = offsets(from), b = offsets(to);
    const dI = a[0]+(b[0]-a[0])*mix;
    const dO = a[1]+(b[1]-a[1])*mix;
    taper(p, [x - side * 8.5 * u, by + dI * u], [x + side * 8.5 * u, by + dO * u], 4.6 * u, 2.5 * u);
  });

  // Eyeglasses (`toon.ts` style)
  if (char.accessory === "eyeglasses" || char.accessory === "glassesMustache") {
    positions.forEach((gx) => p.ell(gx, ey, 11.2 * u, 9.2 * u, null, 2.7 * u));
    if (positions.length === 2) {
      p.stroke([[positions[0] + 11.2 * u, ey - u], [positions[1] - 11.2 * u, ey - u]], 2.5 * u);
    }
  }

  // Mustache
  const mx = cx;
  const my = hc + 20 * u;
  if (char.accessory === "mustache" || char.accessory === "glassesMustache") {
    for (const s of [-1, 1]) {
      taper(p, [mx + s * 1.5 * u, hc + 12.5 * u], [mx + s * 16 * u, hc + 14.5 * u], 4.8 * u, 1.8 * u, char.hairColor);
    }
  }

  if (pose.sweatDrop) drawSweat(p, cx + 38*u, hc - 5*u, u);
  drawMouth(p, pose.mouth, mx, my, u*(pose.mouthScale ?? 1));
}

function drawSweat(p: Pen, x: number, y: number, u: number) {
  p.poly([[x,y-10*u],[x+5*u,y],[x+4*u,y+5*u],[x,y+7*u],[x-4*u,y+5*u],[x-5*u,y]], "#89d9f5", 2*u);
  p.ell(x-1.5*u,y+u,1.2*u,2*u,WHITE,0);
}

function drawMouth(p: Pen, mouth: EvaluatedActorPose["mouth"], mx: number, my: number, u: number, k = 1) {
  const mw = 4 * u;
  if (mouth === "smile") {
    p.arc(mx, my - 3 * u, 8.5 * u * k, 4.5 * u, 20, 160, mw);
  } else if (mouth === "openLaugh" || mouth === "talkOpen") {
    const rx = (mouth === "openLaugh" ? 15 : 11) * u * k;
    const ry = (mouth === "openLaugh" ? 10.5 : 7.5) * u;
    p.ell(mx, my - u, rx, ry, MOUTH_COL, 0, 0, 180);
    p.clip([[mx - rx, my - u], [mx + rx, my - u], [mx + rx, my + 2.5 * u], [mx - rx, my + 2.5 * u]], () =>
      p.ell(mx, my - u, rx, ry, WHITE, 0, 0, 180)
    );
    p.ell(mx + 1.5 * u, my - u + 0.64 * ry, 0.44 * rx, 0.28 * ry, TONGUE_COL, 0);
    p.ell(mx, my - u, rx, ry, null, 3 * u, 0, 180);
  } else if (mouth === "grinTeeth") {
    p.poly(
      [
        [mx - 11 * u * k, my - 4 * u],
        [mx + 11 * u * k, my - 4 * u],
        [mx + 10 * u * k, my + 4 * u],
        [mx - 10 * u * k, my + 4 * u],
      ],
      WHITE,
      2.8 * u
    );
  } else if (mouth === "aweO") {
    p.ell(mx, my + 2 * u, 8.5 * u * k, 10.5 * u, MOUTH_COL, 0);
    p.ell(mx, my + 7 * u, 4.8 * u * k, 3.4 * u, TONGUE_COL, 0);
    p.ell(mx, my + 2 * u, 8.5 * u * k, 10.5 * u, null, 3.2 * u);
  } else if (mouth === "concentrate") {
    p.arc(mx, my - 3 * u, 8 * u * k, 4.5 * u, 20, 160, mw);
    p.ell(mx + 6 * u * k, my + 3 * u, 3.6 * u, 4.6 * u, TONGUE_COL, 2.4 * u);
  } else {
    p.stroke([[mx - 5.5 * u * k, my], [mx + 5.5 * u * k, my - 0.8 * u]], mw);
  }
}

function drawProfileFace(p: Pen, char: CharacterIdentity, pose: EvaluatedActorPose, hx: number, hy: number, W: number) {
  // Legacy faceSide placement, including the nose and glasses temple.
  const u = W / 100, ex = hx + 27 * u, ey = hy;
  if (pose.eye === "blink" || pose.eye === "wink") {
    p.stroke([[ex - 8.5 * u, ey], [ex + 8.5 * u, ey]], 3.8 * u);
  } else if (pose.eye === "happyArc") {
    p.arc(ex, ey + 3 * u, 8 * u, 6 * u, 200, 340, 3.8 * u);
  } else if (pose.eye === "squint") {
    p.stroke([[ex + 6 * u, ey - 5 * u], [ex - 6 * u, ey], [ex + 6 * u, ey + 5 * u]], 3.8 * u);
  } else if (pose.eye === "wide") {
    p.ell(ex, ey, 11 * u, 11 * u, WHITE, 2.6 * u);
    p.dot(ex + pose.gazeX * 3 * u, ey + 1.5 * u, 3.2 * u);
  } else {
    p.ell(ex + pose.gazeX * 3 * u, ey + pose.gazeY * 2.5 * u, 4.2 * u, 6.4 * u, INK_COL, 0);
  }
  const [inner, outer] = pose.brow === "raised" ? [-5, -4] : pose.brow === "furrowed" ? [3.5, -2] : pose.brow === "skeptical" ? [-6, 1] : pose.brow === "sad" ? [-3, 2] : [0, -1];
  taper(p, [ex + 8 * u, ey - 20 * u + inner * u], [ex - 7 * u, ey - 21 * u + outer * u], 4.6 * u, 2.5 * u);
  p.stroke([[hx + 44 * u, hy + 4 * u], [hx + 47.5 * u, hy + 9 * u], [hx + 43 * u, hy + 10 * u]], 3 * u);
  if (pose.sweatDrop) drawSweat(p, hx + 6*u, hy - 8*u, u);
  drawMouth(p, pose.mouth, hx + 33 * u, hy + 21 * u, u*(pose.mouthScale ?? 1), 0.62);
  if (char.accessory === "eyeglasses" || char.accessory === "glassesMustache") {
    p.ell(ex, ey, 11 * u, 9.5 * u, null, 2.8 * u);
    p.stroke([[ex - 11 * u, ey - u], [hx - 10 * u, ey + u]], 2.4 * u);
  }
  if (char.accessory === "mustache" || char.accessory === "glassesMustache") {
    taper(p, [hx + 41 * u, hy + 13.5 * u], [hx + 25 * u, hy + 16 * u], 4.5 * u, 1.6 * u, char.hairColor);
  }
}

function drawProfile(p: Pen, char: CharacterIdentity, pose: EvaluatedActorPose) {
  // ponytail: bodySide construction with existing engine wardrobe and arm targets, not a second front rig.
  const g = p.g, M = rigMetrics2D(char.build), u = M.u;
  const H = { ...headBlob(1, SILHOUETTES[char.build].a, 1), asym: 0.12, rot: 3 * Math.PI / 180 };
  const HH = 2 * H.b, ankY = CARD_SOLE_Y - 4 * u;
  const legLen = (SILHOUETTES[char.build].legs + 0.12) * HH - 4 * u;
  const ankleOffset = 4 * u;
  const hipY = ankY - Math.sqrt(Math.max(1, (legLen * 0.995) ** 2 - ankleOffset ** 2)) + (pose.hipDrop ?? 0);
  const torsoBot = hipY + 0.12 * HH, chin = torsoBot - SILHOUETTES[char.build].torso * HH, hc = chin - H.b;
  const light = -120 * Math.PI / 180, thick = thickAngle(light), ow = 5 * u;
  for (const isNear of [false, true]) {
    const swing = (isNear ? 1 : -1)*(pose.stride ?? 0);
    const ax = 300 + (isNear ? ankleOffset : -ankleOffset)+swing*34*u;
    const ay = ankY - Math.max(0,swing)*12*u;
    const dx = ax - 300, dy = ay - hipY, half = legLen / 2;
    const d = Math.max(1, Math.min(legLen - 0.01, Math.hypot(dx, dy)));
    const angle = Math.atan2(dy, dx) - Math.acos(Math.max(-1, Math.min(1, d / (2 * half))));
    p.stroke([[300 + (isNear ? 0 : -5 * u), hipY], [300 + half * Math.cos(angle), hipY + half * Math.sin(angle)], [ax, ay]], 5.8 * u,
      safeMixColor(char.pantsColor ?? "#38445c", INK_COL, isNear ? 0.55 : 0.75));
    p.stroke([[ax - 3 * u, ay - 3 * u], [ax + 13 * u, ay - 2.5 * u]], 7.5 * u, char.pantsColor ?? INK_COL);
  }
  g.save();
  g.translate(300, hipY);
  g.rotate(pose.torsoLean * (pose.turn === "W" ? -1 : 1));
  g.translate(-300, -hipY);
  const T: Blob = { a: (char.build === "broad" ? 0.36 : 0.31) * M.W, b: (torsoBot - chin + 0.25 * HH) / 2, nTop: 2.2, nBot: 2.5, egg: 0.1, asym: 0.06 };
  const tcx = 300 + 2 * u, tcy = torsoBot - T.b, tp = blobPts(tcx, tcy, T);
  const shoulderX = tcx + 0.05 * T.a, shoulderY = chin + 0.14 * HH;
  drawArmLimb(p, g, shoulderX - 5 * u, shoulderY, pose.leftArm ?? { wristX: 0, wristY: 0.9 * HH }, 0.95 * HH, u, safeMixColor(char.topColor, INK_COL, 0.68), char.skin);
  p.gradFill(tp, char.topColor, mulColor(char.topColor, SH_CLOTH), light);
  p.clip(tp, () => {
    g.fillStyle = char.accentColor ?? "#f4d35e";
    if (char.top === "striped") {
      for (let y = tcy - T.b + 12 * u; y < torsoBot - 6 * u; y += 13 * u) g.fillRect(tcx - T.a, y, T.a * 2, 5.5 * u);
    } else if (char.top === "apron" || char.top === "barong") {
      g.fillRect(tcx + T.a * 0.25, chin + 12 * u, T.a * 0.75, T.b * 1.4);
    } else {
      for (let i = 0; i < 3; i++) p.dot(tcx + 0.8 * T.a, chin + 16 * u + i * 16 * u, 2.4 * u);
    }
  });
  p.inkRing(tp, ow, thick);
  drawArmLimb(p, g, shoulderX, shoulderY, pose.rightArm ?? { wristX: 0, wristY: 0.9 * HH }, 0.95 * HH, u, safeMixColor(char.topColor, INK_COL, 0.5), char.skin);
  g.save();
  const hx = 300 + 4 * u;
  g.translate(hx, chin);
  g.rotate(pose.headTilt * (pose.turn === "W" ? -1 : 1));
  g.translate(-hx, -chin);
  const hp = legacyBlobPts(hx, hc, H);
  p.shadedFill(hp, char.skin, mulColor(char.skin, SH_SKIN), light, H.a);
  p.inkRing(hp, ow, thick);
  drawHairAndHat(p, g, char, hp, hx, hc, H, u, light, ow, 1, true, false, pose.secondaryLag);
  drawProfileFace(p, char, pose, hx, hc, M.W);
  g.restore();
  g.restore();
}

/**
 * Renders the cartoon character card at adaptive tier `k = 1 | 1.8 | 3`.
 */
export function drawCharacterRig(
  canvas: HTMLCanvasElement,
  char: CharacterIdentity,
  pose: EvaluatedActorPose,
  tier: 1 | 1.8 | 3
): void {
  const Wc = Math.round(600 * tier);
  const Hc = Math.round(1000 * tier);
  if (canvas.width !== Wc || canvas.height !== Hc) {
    canvas.width = Wc;
    canvas.height = Hc;
  }
  const g = canvas.getContext("2d")!;
  const p = new Pen(g);
  g.save();
  g.clearRect(0, 0, Wc, Hc);
  g.scale(tier, tier);

  const Bd = SILHOUETTES[char.build];
  const M = rigMetrics2D(char.build);
  const isRear = pose.turn === "N";
  const light = (-120 * Math.PI) / 180;
  const thick = Math.atan2(-Math.sin(light) + 0.8, -Math.cos(light));
  const ow = 5 * M.u;

  if (pose.turn === "W") {
    g.translate(600, 0);
    g.scale(-1, 1);
  }
  const dirSign = pose.turn === "W" ? -1 : 1;

  // Anchor gesture squash and stretch at the sole.
  const sy = pose.stretchY;
  const sx = 1 / Math.sqrt(Math.max(0.7, sy));
  g.translate(300, M.sole);
  g.scale(sx, sy);
  g.translate(-300, -M.sole);

  if (pose.turn === "E" || pose.turn === "W") {
    drawProfile(p, char, pose);
    g.restore();
    return;
  }

  const drop = pose.hipDrop ?? 0;
  const torsoBot = M.torsoBot + drop;
  const chin = torsoBot - Bd.torso * M.HH;
  const hc = chin - M.headRy;
  const hipY = torsoBot - 0.12 * M.HH;
  const legW = 5.8 * M.u;
  const footW = 7.5 * M.u;
  const legCol = safeMixColor(char.pantsColor ?? "#38445c", INK_COL, 0.55);
  const armCol = safeMixColor(char.topColor, INK_COL, 0.5);
  const footCol = char.pantsColor ?? "#2c2428";

  // 1. Slender `toon.ts` legs + feet
  const legSpread = 15 * M.u;
  for (const side of [-1, 1]) {
    const hx = 300 + side * legSpread;
    const fx = hx + side * 5 * M.u;
    const fy = M.sole - (4+Math.max(0,side*(pose.stride ?? 0))*12)*M.u;
    const kx = (hx + fx) * 0.5 + (pose.stride ?? 0)*M.u*6 + side * drop * .62;
    const ky = (hipY + fy) * 0.5;
    g.lineCap = "round";
    g.strokeStyle = legCol;
    g.lineWidth = legW;
    g.beginPath();
    g.moveTo(hx, hipY);
    g.quadraticCurveTo(kx, ky, fx, fy);
    g.stroke();

    const toeDir = isRear ? 0 : side * 12 * M.u;
    p.stroke([[fx - side * 2 * M.u, fy], [fx + toeDir, fy + 0.5 * M.u]], footW, footCol);
  }

  // 2. Torso lean pivot around hips
  g.save();
  g.translate(300, hipY);
  g.rotate(pose.torsoLean * dirSign);
  g.translate(-300, -hipY);

  const T: Blob = {
    a: M.ta,
    b: 0.5 * (torsoBot - (chin - 0.25 * M.HH)),
    nTop: 2.2,
    nBot: 2.6,
    egg: char.build === "broad" ? 0.17 : 0.12,
    asym: 0,
  };
  const tcx = 300;
  const tcy = torsoBot - T.b;
  const tp = blobPts(tcx, tcy, T);

  const shoulderSpan = 0.86 * T.a;

  const leftArmSpec: ArmTarget2D = pose.leftArm ?? {
    wristX: -14 * M.u,
    wristY: M.armLength - 10 * M.u,
    bendDir: -1,
    handPose: "mitt",
  };
  const rightArmSpec: ArmTarget2D = pose.rightArm ?? {
    wristX: 14 * M.u,
    wristY: M.armLength - 10 * M.u,
    bendDir: 1,
    handPose: "mitt",
  };


  // Torso `gradFill` + `inkRing` tapered outline + clean wardrobe accents
  p.gradFill(tp, char.topColor, mulColor(char.topColor, SH_CLOTH), light);
  const acc = char.accentColor ?? "#f4d35e";
  p.clip(tp, () => {
    if (char.top === "striped") {
      g.fillStyle = acc;
      for (let y = tcy - T.b + 12 * M.u; y < torsoBot - 6 * M.u; y += 13 * M.u) {
        g.fillRect(tcx - T.a * 1.2, y, T.a * 2.4, 5.5 * M.u);
      }
    } else if (char.top === "apron" && !isRear) {
      g.fillStyle = acc;
      g.strokeStyle = INK_COL;
      g.lineWidth = 3.2 * M.u;
      const aw = T.a * 1.25;
      g.beginPath();
      g.roundRect(tcx - aw * 0.5, chin + 12 * M.u, aw, T.b * 1.4, 5 * M.u);
      g.fill();
      g.stroke();
      g.lineWidth = 2 * M.u;
      g.strokeRect(tcx - aw * 0.25, chin + 32 * M.u, aw * 0.5, 13 * M.u);
    } else if (char.top === "barong" && !isRear) {
      g.fillStyle = safeMixColor(char.topColor, WHITE, 0.26);
      g.strokeStyle = INK_COL;
      g.lineWidth = 2 * M.u;
      g.strokeRect(tcx - 10 * M.u, chin + 4 * M.u, 20 * M.u, T.b * 1.15);
    } else if (!isRear) {
      for (let i = 0; i < 3; i++) {
        const by = chin + 16 * M.u + i * 16 * M.u;
        p.dot(tcx, by, 2.4 * M.u, INK_COL);
      }
    }
  });
  p.inkRing(tp, ow, thick);

  // Foreground arms (always drawn cleanly in front!)
  drawArmLimb(p, g, tcx - shoulderSpan, M.shoulderY + drop, leftArmSpec, M.armLength, M.u, armCol, char.skin);
  drawArmLimb(p, g, tcx + shoulderSpan, M.shoulderY + drop, rightArmSpec, M.armLength, M.u, armCol, char.skin);

  // 3. Head (`headBlob` + 2-step crescent shading + tapered inkRing + hair/hat + face)
  g.save();
  g.translate(300, chin);
  g.rotate(pose.headTilt * dirSign);
  g.translate(-300, -chin);

  const H: Blob = {
    a: M.headRx,
    b: M.headRy,
    nTop: 1.88,
    nBot: 2.24,
    egg: -0.09,
    asym: 0,
  };
  const hp = blobPts(300, hc, H);
  p.shadedFill(hp, char.skin, mulColor(char.skin, SH_SKIN), light, H.a);
  p.inkRing(hp, ow, thick);

  if (!isRear) {
    drawFrontFace(p, char, pose, 300 + (pose.quarter ?? 0)*M.u*13, hc, M.W);
  }
  drawHairAndHat(p, g, char, hp, 300, hc, H, M.u, light, ow, 0, false, isRear, pose.secondaryLag);

  g.restore(); // head
  g.restore(); // torso
  g.restore(); // root
}

/**
 * Soft, properly hex-parsed radial contact shadow texture with generateMipmaps=false.
 */
export function makeContactShadowTexture(shadowHex = "#1e1429", maxAlpha = 0.42): HTMLCanvasElement {
  const S = 128;
  const c = document.createElement("canvas");
  c.width = S;
  c.height = S;
  const g = c.getContext("2d")!;
  const [r, gr, b] = parseRGB(shadowHex);
  const grad = g.createRadialGradient(S / 2, S / 2, 4, S / 2, S / 2, S * 0.48);
  grad.addColorStop(0, rgbCss(r, gr, b, maxAlpha));
  grad.addColorStop(0.55, rgbCss(r, gr, b, maxAlpha * 0.5));
  grad.addColorStop(1, rgbCss(r, gr, b, 0));
  g.fillStyle = grad;
  g.fillRect(0, 0, S, S);
  return c;
}
