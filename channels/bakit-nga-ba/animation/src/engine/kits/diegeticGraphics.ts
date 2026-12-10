import * as THREE from "three";
import { makeToonMaterial } from "../lighting/shade";
import { HERO_INK } from "../post/ink";

const INK = "#161219";

export interface SignboardOptions {
  title: string;
  subtitle?: string;
  widthM?: number;
  heightM?: number;
  bgHex?: string;
  borderHex?: string;
  textHex?: string;
}

/**
 * Creates a crisp, high-DPI (1024x512) inked 3D wooden/painted signboard
 * so locations, tournament names, dates, and rules read visually in-camera!
 */
export function makeSignboardMesh(opts: SignboardOptions): THREE.Group {
  const W = 1024;
  const H = 512;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;

  g.fillStyle = opts.bgHex ?? "#2c2240";
  g.fillRect(0, 0, W, H);

  // Inner painted border frame
  g.strokeStyle = opts.borderHex ?? "#ffd166";
  g.lineWidth = 18;
  g.strokeRect(28, 28, W - 56, H - 56);

  g.strokeStyle = INK;
  g.lineWidth = 10;
  g.strokeRect(14, 14, W - 28, H - 28);

  g.textAlign = "center";
  g.textBaseline = "middle";
  const hasSub = Boolean(opts.subtitle);

  g.font = "900 112px 'Montserrat', 'Poppins', 'Arial Rounded MT Bold', sans-serif";
  g.strokeStyle = INK;
  g.lineWidth = 16;
  g.strokeText(opts.title, W / 2, hasSub ? H * 0.4 : H * 0.52);
  g.fillStyle = opts.textHex ?? "#fff7e6";
  g.fillText(opts.title, W / 2, hasSub ? H * 0.4 : H * 0.52);

  if (opts.subtitle) {
    g.font = "800 58px 'Montserrat', 'Poppins', sans-serif";
    g.fillStyle = opts.borderHex ?? "#ffd166";
    g.fillText(opts.subtitle, W / 2, H * 0.72);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;

  const wM = opts.widthM ?? 2.6;
  const hM = opts.heightM ?? 1.1;
  const grp = new THREE.Group();

  const frameMat = makeToonMaterial({ color: "#5e3a22", blotch: 0.04 });
  const box = new THREE.Mesh(new THREE.BoxGeometry(wM + 0.14, hM + 0.14, 0.12), frameMat);
  box.castShadow = true;
  box.layers.enable(HERO_INK);
  grp.add(box);

  const faceMat = makeToonMaterial({ map: tex, blotch: 0.02 });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(wM, hM), faceMat);
  face.position.z = 0.065;
  grp.add(face);

  return grp;
}

export interface DiagramBoardOptions {
  label?: string;
  bgHex?: string;
  borderHex?: string;
  labelColor?: string;
  arrowColor?: string;
  drawSchematic?: (g: CanvasRenderingContext2D, W: number, H: number, progress01: number) => void;
}

function defaultRotorSchematic(g: CanvasRenderingContext2D): void {
  g.strokeStyle = "#d9e8dc";
  g.lineWidth = 7;
  g.beginPath();
  g.roundRect(110, 240, 320, 170, 24);
  g.stroke();

  g.fillStyle = "#e8d5a7";
  g.fillRect(165, 244, 52, 162);
  g.fillRect(285, 244, 58, 162);

  const colors = ["#ff595e", "#ffca3a", "#8ac926", "#1982c4"];
  colors.forEach((col, idx) => {
    g.strokeStyle = col;
    g.lineWidth = 8;
    g.beginPath();
    g.moveTo(490 + idx * 45, 160);
    g.lineTo(180 + idx * 62, 244);
    g.stroke();
  });
}

/**
 * Frame-deterministic animated workshop chalkboard / schematic board:
 * Progressively draws `label` + schematic diagram (`progress` 0..1)
 * while exposing a moving `penSocket` so a character's hand can write it live!
 */
export class AnimatedDiagramBoard {
  readonly group = new THREE.Group();
  readonly penSocket = new THREE.Object3D();
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private tex: THREE.CanvasTexture;
  private lastStep = -1;
  private widthM: number;
  private heightM: number;
  private opts: DiagramBoardOptions;

  constructor(widthM = 1.65, heightM = 1.05, opts: DiagramBoardOptions = {}) {
    this.widthM = widthM;
    this.heightM = heightM;
    this.opts = opts;
    this.canvas = document.createElement("canvas");
    this.canvas.width = 768;
    this.canvas.height = 512;
    this.ctx = this.canvas.getContext("2d")!;

    this.tex = new THREE.CanvasTexture(this.canvas);
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.tex.anisotropy = 8;

    const frameMat = makeToonMaterial({ color: "#694127", blotch: 0.04 });
    const back = new THREE.Mesh(new THREE.BoxGeometry(widthM + 0.12, heightM + 0.12, 0.08), frameMat);
    back.castShadow = true;
    back.layers.enable(HERO_INK);
    this.group.add(back);

    const boardMat = makeToonMaterial({ map: this.tex, blotch: 0.03 });
    const face = new THREE.Mesh(new THREE.PlaneGeometry(widthM, heightM), boardMat);
    face.position.z = 0.045;
    this.group.add(face);

    this.penSocket.position.set(0, 0, 0.08);
    this.group.add(this.penSocket);

    this.setProgress(0);
  }

  setProgress(progress01: number): void {
    const p = Math.max(0, Math.min(1, progress01));
    const step = Math.round(p * 60);
    if (step === this.lastStep) return;
    this.lastStep = step;

    const W = this.canvas.width;
    const H = this.canvas.height;
    const g = this.ctx;

    g.fillStyle = this.opts.bgHex ?? "#263b34";
    g.fillRect(0, 0, W, H);
    g.strokeStyle = this.opts.borderHex ?? "rgba(255,255,255,0.14)";
    g.lineWidth = 4;
    g.strokeRect(18, 18, W - 36, H - 36);

    if (this.opts.drawSchematic) {
      this.opts.drawSchematic(g, W, H, p);
    } else {
      defaultRotorSchematic(g);
    }

    const label = this.opts.label ?? "ROTOR";
    const revealW = 90 + p * 580;
    g.save();
    g.beginPath();
    g.rect(0, 0, revealW, 210);
    g.clip();

    g.font = "900 108px 'Montserrat', 'Arial Rounded MT Bold', sans-serif";
    g.fillStyle = this.opts.labelColor ?? "#fff9e6";
    g.fillText(label, 95, 148);

    g.strokeStyle = this.opts.arrowColor ?? "#ffd166";
    g.lineWidth = 10;
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(95, 174);
    g.lineTo(520, 174);
    g.lineTo(494, 154);
    g.stroke();
    g.restore();

    const normX = Math.min(0.72, 0.14 + p * 0.58) - 0.5;
    const normY = 0.5 - (0.31 + Math.sin(p * Math.PI * 7) * 0.04);
    this.penSocket.position.set(normX * this.widthM, normY * this.heightM, 0.08);

    this.tex.needsUpdate = true;
  }
}

export interface DocumentPropOptions {
  title: string;
  lines: string[];
  stampText?: string;
  stampColor?: string;
  paperHex?: string;
  clipboard?: boolean;
  widthM?: number;
  heightM?: number;
}

/**
 * High-DPI (1024x1280) readable document/ledger/clipboard prop for macro inserts
 * (receipts, letters, rulebooks, certificates, ledgers).
 */
export function makeDocumentProp(opts: DocumentPropOptions): THREE.Group {
  const W = 1024;
  const H = 1280;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;

  g.fillStyle = opts.paperHex ?? "#f7edd7";
  g.fillRect(0, 0, W, H);
  g.strokeStyle = INK;
  g.lineWidth = 16;
  g.strokeRect(18, 18, W - 36, H - 36);

  // Subtle ruled ledger lines
  g.strokeStyle = "rgba(85, 68, 52, 0.18)";
  g.lineWidth = 4;
  for (let y = 290; y < H - 140; y += 84) {
    g.beginPath();
    g.moveTo(86, y);
    g.lineTo(W - 86, y);
    g.stroke();
  }

  // Title header
  g.fillStyle = INK;
  g.font = "900 72px 'Montserrat', 'Arial Rounded MT Bold', sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(opts.title, W / 2, 145);

  g.strokeStyle = INK;
  g.lineWidth = 8;
  g.beginPath();
  g.moveTo(86, 215);
  g.lineTo(W - 86, 215);
  g.stroke();

  // Body lines
  g.textAlign = "left";
  g.font = "800 50px 'Montserrat', 'Arial Rounded MT Bold', sans-serif";
  opts.lines.slice(0, 9).forEach((line, idx) => {
    g.fillText(line, 96, 336 + idx * 84);
  });

  if (opts.stampText) {
    g.save();
    g.translate(W * 0.68, H * 0.78);
    g.rotate(-0.22);
    const sc = opts.stampColor ?? "#d9382e";
    g.strokeStyle = sc;
    g.lineWidth = 12;
    g.strokeRect(-210, -68, 420, 136);
    g.fillStyle = sc;
    g.font = "900 66px 'Montserrat', 'Arial Rounded MT Bold', sans-serif";
    g.textAlign = "center";
    g.fillText(opts.stampText, 0, 4);
    g.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;

  const wM = opts.widthM ?? 0.72;
  const hM = opts.heightM ?? 0.9;
  const grp = new THREE.Group();

  if (opts.clipboard) {
    const boardMat = makeToonMaterial({ color: "#694127", blotch: 0.04 });
    const board = new THREE.Mesh(new THREE.BoxGeometry(wM + 0.08, hM + 0.1, 0.03), boardMat);
    board.layers.enable(HERO_INK);
    grp.add(board);

    const clipMat = makeToonMaterial({ color: "#aeb8c2", blotch: 0.02 });
    const clip = new THREE.Mesh(new THREE.BoxGeometry(wM * 0.36, 0.09, 0.055), clipMat);
    clip.position.set(0, hM * 0.5 + 0.01, 0.015);
    clip.layers.enable(HERO_INK);
    grp.add(clip);
  }

  const paperMat = makeToonMaterial({ map: tex, blotch: 0.02, side: THREE.DoubleSide });
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(wM, hM), paperMat);
  sheet.position.z = opts.clipboard ? 0.022 : 0.005;
  sheet.layers.enable(HERO_INK);
  grp.add(sheet);

  return grp;
}

export interface HandwritingRevealOptions {
  text: string;
  subtitle?: string;
  bgHex?: string;
  inkHex?: string;
  accentHex?: string;
  widthM?: number;
  heightM?: number;
}

/**
 * Progressive frame-deterministic handwriting reveal plaque with a live `penSocket`
 * so a character's mitt hand can write or circle words on camera during macro inserts!
 */
export function makeHandwritingReveal(opts: HandwritingRevealOptions): {
  group: THREE.Group;
  penSocket: THREE.Object3D;
  setProgress: (progress01: number) => void;
} {
  const W = 1024;
  const H = 512;
  const wM = opts.widthM ?? 1.25;
  const hM = opts.heightM ?? 0.62;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const g = canvas.getContext("2d")!;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;

  const group = new THREE.Group();
  const backMat = makeToonMaterial({ color: "#f2e5cb", blotch: 0.03 });
  const back = new THREE.Mesh(new THREE.BoxGeometry(wM + 0.04, hM + 0.04, 0.025), backMat);
  back.layers.enable(HERO_INK);
  group.add(back);

  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(wM, hM),
    makeToonMaterial({ map: tex, blotch: 0.01 })
  );
  face.position.z = 0.018;
  group.add(face);

  const penSocket = new THREE.Object3D();
  penSocket.position.set(0, 0, 0.04);
  group.add(penSocket);

  let lastStep = -1;
  const setProgress = (progress01: number) => {
    const p = Math.max(0, Math.min(1, progress01));
    const step = Math.round(p * 60);
    if (step === lastStep) return;
    lastStep = step;

    g.fillStyle = opts.bgHex ?? "#f7edd7";
    g.fillRect(0, 0, W, H);
    g.strokeStyle = INK;
    g.lineWidth = 12;
    g.strokeRect(12, 12, W - 24, H - 24);

    if (opts.subtitle) {
      g.fillStyle = "#5c4d42";
      g.font = "800 40px 'Montserrat', sans-serif";
      g.textAlign = "left";
      g.textBaseline = "middle";
      g.fillText(opts.subtitle, 84, 118);
    }

    const revealX = 80 + p * (W - 160);
    g.save();
    g.beginPath();
    g.rect(0, 0, revealX, H);
    g.clip();

    g.fillStyle = opts.inkHex ?? "#1c2541";
    g.font = "italic 900 118px 'Montserrat', 'Georgia', serif";
    g.textAlign = "left";
    g.textBaseline = "middle";
    g.fillText(opts.text, 84, H * 0.52);

    g.strokeStyle = opts.accentHex ?? "#d94e4e";
    g.lineWidth = 11;
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(84, H * 0.74);
    g.quadraticCurveTo(W * 0.48, H * 0.78, W - 110, H * 0.71);
    g.stroke();
    g.restore();

    const normX = revealX / W - 0.5;
    const normY = 0.5 - (0.52 + Math.sin(p * Math.PI * 8) * 0.06);
    penSocket.position.set(normX * wM, normY * hM, 0.04);
    tex.needsUpdate = true;
  };

  setProgress(0);
  return { group, penSocket, setProgress };
}

export interface FlipCounterOptions {
  title?: string;
  bgHex?: string;
  cardHex?: string;
  textHex?: string;
  widthM?: number;
  heightM?: number;
}

/**
 * Mechanical flip-scoreboard / year counter / stat plaque with split-flap crease.
 */
export function makeFlipCounter(opts: FlipCounterOptions = {}): {
  group: THREE.Group;
  setValue: (left: string | number, right?: string | number, flipProgress01?: number) => void;
} {
  const W = 1024;
  const H = 512;
  const wM = opts.widthM ?? 1.8;
  const hM = opts.heightM ?? 0.9;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const g = canvas.getContext("2d")!;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;

  const group = new THREE.Group();
  const housingMat = makeToonMaterial({ color: opts.bgHex ?? "#232030", blotch: 0.04 });
  const housing = new THREE.Mesh(new THREE.BoxGeometry(wM + 0.14, hM + 0.14, 0.16), housingMat);
  housing.castShadow = true;
  housing.layers.enable(HERO_INK);
  group.add(housing);

  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(wM, hM),
    makeToonMaterial({ map: tex, blotch: 0.01 })
  );
  face.position.z = 0.085;
  group.add(face);

  let lastSig = "";
  const setValue = (left: string | number, right?: string | number, flipProgress01 = 1) => {
    const step = Math.round(Math.max(0, Math.min(1, flipProgress01)) * 20);
    const sig = `${left}|${right ?? ""}|${step}`;
    if (sig === lastSig) return;
    lastSig = sig;

    g.fillStyle = opts.bgHex ?? "#232030";
    g.fillRect(0, 0, W, H);
    g.strokeStyle = INK;
    g.lineWidth = 14;
    g.strokeRect(12, 12, W - 24, H - 24);

    if (opts.title) {
      g.fillStyle = "#ffd166";
      g.font = "900 44px 'Montserrat', sans-serif";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(opts.title, W / 2, 56);
    }

    const drawCard = (cx: number, cy: number, cw: number, ch: number, val: string) => {
      const squash = 0.35 + 0.65 * Math.sin(Math.max(0.15, Math.min(1, flipProgress01)) * (Math.PI / 2));
      g.save();
      g.translate(cx, cy);
      g.scale(1, squash);
      g.fillStyle = opts.cardHex ?? "#faf4e8";
      g.strokeStyle = INK;
      g.lineWidth = 12;
      g.beginPath();
      g.roundRect(-cw / 2, -ch / 2, cw, ch, 20);
      g.fill();
      g.stroke();

      g.fillStyle = opts.textHex ?? "#18141f";
      g.font = "900 172px 'Montserrat', 'Arial Rounded MT Bold', sans-serif";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(val, 0, 8);

      // Split-flap horizontal hinge bar
      g.strokeStyle = INK;
      g.lineWidth = 7;
      g.beginPath();
      g.moveTo(-cw / 2, 0);
      g.lineTo(cw / 2, 0);
      g.stroke();
      g.restore();
    };

    const cardY = opts.title ? 290 : 256;
    const cardH = opts.title ? 310 : 360;
    if (right !== undefined) {
      drawCard(W * 0.27, cardY, 370, cardH, String(left));
      drawCard(W * 0.73, cardY, 370, cardH, String(right));
      g.fillStyle = "#ffd166";
      g.font = "900 90px 'Montserrat', sans-serif";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText("-", W / 2, cardY);
    } else {
      drawCard(W * 0.5, cardY, 740, cardH, String(left));
    }
    tex.needsUpdate = true;
  };

  setValue("00");
  return { group, setValue };
}

export interface CutawayStepNode {
  label: string;
  /** Normalized 0..1 position inside diagram */
  x: number;
  y: number;
  color?: string;
}

export interface CutawayDiagramOptions {
  title: string;
  steps: CutawayStepNode[];
  bgHex?: string;
  widthM?: number;
  heightM?: number;
}

/**
 * Reusable 2.5D animated cutaway/trajectory diagram plaque with progressive
 * dashed flow lines and highlighted node callouts.
 */
export function makeCutawayDiagram(opts: CutawayDiagramOptions): {
  group: THREE.Group;
  setProgress: (progress01: number) => void;
} {
  const W = 1024;
  const H = 640;
  const wM = opts.widthM ?? 1.85;
  const hM = opts.heightM ?? 1.15;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const g = canvas.getContext("2d")!;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;

  const group = new THREE.Group();
  const frameMat = makeToonMaterial({ color: "#3d2f4d", blotch: 0.04 });
  const frame = new THREE.Mesh(new THREE.BoxGeometry(wM + 0.1, hM + 0.1, 0.06), frameMat);
  frame.layers.enable(HERO_INK);
  group.add(frame);

  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(wM, hM),
    makeToonMaterial({ map: tex, blotch: 0.02 })
  );
  face.position.z = 0.036;
  group.add(face);

  let lastStep = -1;
  const setProgress = (progress01: number) => {
    const p = Math.max(0, Math.min(1, progress01));
    const step = Math.round(p * 60);
    if (step === lastStep) return;
    lastStep = step;

    g.fillStyle = opts.bgHex ?? "#1d273b";
    g.fillRect(0, 0, W, H);
    g.strokeStyle = "#ffd166";
    g.lineWidth = 10;
    g.strokeRect(20, 20, W - 40, H - 40);

    g.fillStyle = "#fff8e8";
    g.font = "900 54px 'Montserrat', sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(opts.title, W / 2, 76);

    const pts = opts.steps.map((s) => ({
      ...s,
      px: 110 + s.x * (W - 220),
      py: 170 + s.y * (H - 260),
    }));

    // Animated dashed connector paths
    const activeSegs = p * Math.max(1, pts.length - 1);
    for (let i = 0; i < pts.length - 1; i++) {
      const segP = Math.max(0, Math.min(1, activeSegs - i));
      if (segP <= 0) continue;
      const a = pts[i];
      const b = pts[i + 1];
      g.save();
      g.strokeStyle = b.color ?? "#4ef2d2";
      g.lineWidth = 10;
      g.setLineDash([22, 14]);
      g.lineDashOffset = -p * 120;
      g.beginPath();
      g.moveTo(a.px, a.py);
      g.lineTo(a.px + (b.px - a.px) * segP, a.py + (b.py - a.py) * segP);
      g.stroke();
      g.restore();
    }

    // Callout nodes
    pts.forEach((pt, idx) => {
      const thresh = pts.length <= 1 ? 0 : idx / (pts.length - 1);
      const lit = p >= thresh - 0.05;
      g.fillStyle = lit ? (pt.color ?? "#ffd166") : "#364566";
      g.strokeStyle = INK;
      g.lineWidth = 9;
      g.beginPath();
      g.arc(pt.px, pt.py, lit ? 34 : 26, 0, Math.PI * 2);
      g.fill();
      g.stroke();

      g.fillStyle = "#ffffff";
      g.font = "800 34px 'Montserrat', sans-serif";
      g.fillText(pt.label, pt.px, pt.py + 58);
    });

    tex.needsUpdate = true;
  };

  setProgress(0);
  return { group, setProgress };
}
