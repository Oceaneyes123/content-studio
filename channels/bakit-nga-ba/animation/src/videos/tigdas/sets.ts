import * as T from "three";
import {
  Batch,
  buildInteriorRoom,
  makeSignboardMesh,
  makeToonMaterial,
  NOINK,
  type StageSetHandle,
} from "../../engine";
import { C, snap } from "./PLAN";

const box = new T.BoxGeometry(1, 1, 1);
const cyl = new T.CylinderGeometry(1, 1, 1, 16);
const sph = new T.SphereGeometry(1, 18, 14);
const mat = (color: string) => makeToonMaterial({ color, blotch: 0.04 });
const clamp = T.MathUtils.clamp;
const between = (t: number, a: number, b: number) => t >= snap(a) && t < snap(b);

const stage = (id: string): StageSetHandle => ({ id, group: new T.Group(), practicals: [], sockets: {} });

function group(p: T.Group, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  g.position.set(x, y, z);
  p.add(g);
  return g;
}

function mesh(p: T.Group, g: T.BufferGeometry, m: T.Material, x = 0, y = 0, z = 0) {
  const o = new T.Mesh(g, m);
  o.position.set(x, y, z);
  o.castShadow = o.receiveShadow = true;
  p.add(o);
  return o;
}

function block(p: T.Group, m: T.Material, w: number, h: number, d: number, x = 0, y = 0, z = 0) {
  const o = mesh(p, box, m, x, y, z);
  o.scale.set(w, h, d);
  return o;
}

function socket(s: StageSetHandle, p: T.Object3D, name: string, x = 0, y = 0, z = 0) {
  const o = new T.Object3D();
  o.position.set(x, y, z);
  p.add(o);
  s.sockets[name] = o;
  return o;
}

function makeRedShirtMesh(redMat: T.Material, darkMat: T.Material): T.Group {
  const g = new T.Group();
  // Hanger hook & shoulders
  block(g, darkMat, 0.36, 0.025, 0.025, 0, 0.22, 0);
  block(g, darkMat, 0.022, 0.09, 0.022, 0, 0.27, 0);
  // Shirt torso + sleeves
  block(g, redMat, 0.34, 0.42, 0.07, 0, 0.0, 0);
  const ls = block(g, redMat, 0.14, 0.11, 0.06, -0.21, 0.13, 0);
  ls.rotation.z = 0.45;
  const rs = block(g, redMat, 0.14, 0.11, 0.06, 0.21, 0.13, 0);
  rs.rotation.z = -0.45;
  return g;
}

function makePhone(parent: T.Group, bodyMat: T.Material, darkMat: T.Material, s: StageSetHandle, sockName: string) {
  const g = group(parent, 0, 0, 0);
  block(g, bodyMat, 0.24, 0.10, 0.20, 0, 0.05, 0);
  block(g, darkMat, 0.14, 0.04, 0.10, 0, 0.105, 0.02);
  const handset = group(g, 0, 0.13, -0.02);
  block(handset, bodyMat, 0.28, 0.045, 0.065, 0, 0, 0);
  block(handset, darkMat, 0.07, 0.035, 0.065, -0.10, -0.02, 0);
  block(handset, darkMat, 0.07, 0.035, 0.065, 0.10, -0.02, 0);
  socket(s, handset, sockName, 0, 0.02, 0);
  return { g, handset };
}

function makeDynamicBoard(
  parent: T.Group,
  wM: number,
  hM: number,
  x: number,
  y: number,
  z: number,
  draw: (ctx: CanvasRenderingContext2D, W: number, H: number, phase: number) => void
) {
  const W = 768;
  const H = 512;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d")!;
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  const frameMat = mat("#5e3a22");
  const grp = group(parent, x, y, z);
  block(grp, frameMat, wM + 0.08, hM + 0.08, 0.05, 0, 0, -0.025);
  const face = new T.Mesh(
    new T.PlaneGeometry(wM, hM),
    new T.MeshBasicMaterial({ map: tex })
  );
  face.position.z = 0.012;
  face.layers.set(NOINK);
  grp.add(face);
  let lastBucket = -1;
  return (phase: number) => {
    const bucket = Math.round(phase * 10);
    if (bucket === lastBucket) return;
    lastBucket = bucket;
    draw(ctx, W, H, phase);
    tex.needsUpdate = true;
  };
}

export function buildSets(): StageSetHandle[] {
  const bed = stage("bedroom");
  const hall = stage("hallway");
  const emerg = stage("emergency");

  const cream = mat("#f4e8cc");
  const wood = mat("#9f603f");
  const darkWood = mat("#543326");
  const dark = mat("#322233");
  const teal = mat("#4d9196");
  const coral = mat("#e27a69");
  const red = mat("#cf363c");
  const softBlue = mat("#7b9ec4");
  const gold = mat("#ebc465");

  // =========================================================================
  // 1. BEDROOM SET
  // =========================================================================
  const { batch: b } = buildInteriorRoom(bed.group, bed.practicals, {
    width: 7.4,
    depth: 6.2,
    height: 3.55,
    wallColor: "#d9cdb8",
    dadoColor: "#8c6142",
    hasBackWindow: false,
    pendantLampPos: [-0.2, 3.15, -1.1],
    pendantIntensity: 1.05,
    pendantColor: "#ffd29b",
  });

  // Child's bed on left
  const bx = -1.25;
  const bz = -1.45;
  for (const dx of [-0.42, 0.42]) {
    for (const dz of [-0.92, 0.92]) b.box(darkWood, 0.08, 0.36, 0.08, bx + dx, 0.18, bz + dz);
  }
  b.box(wood, 0.94, 0.12, 1.98, bx, 0.28, bz);
  b.box(cream, 0.90, 0.12, 1.92, bx, 0.38, bz);
  b.box(wood, 0.96, 0.58, 0.08, bx, 0.54, bz - 0.96); // headboard
  b.box(cream, 0.52, 0.10, 0.30, bx, 0.48, bz - 0.70); // pillow
  b.box(softBlue, 0.92, 0.10, 1.25, bx, 0.46, bz + 0.25); // blanket

  // Bedside table with thermometer & symptom notebook
  b.box(wood, 0.68, 0.54, 0.48, -0.35, 0.27, -1.55);
  b.box(cream, 0.72, 0.04, 0.52, -0.35, 0.56, -1.55);
  const therm = block(bed.group, cream, 0.22, 0.025, 0.03, -0.45, 0.595, -1.48);
  block(bed.group, red, 0.08, 0.028, 0.034, -0.51, 0.595, -1.48);
  socket(bed, therm, "bedside-thermometer", 0, 0.02, 0);
  // Notebook
  b.box(gold, 0.24, 0.03, 0.30, -0.20, 0.595, -1.52);

  // Open Aparador (Wardrobe) on right
  const ax = 1.65;
  const az = -1.45;
  b.box(darkWood, 1.15, 1.88, 0.62, ax, 0.94, az);
  b.box(wood, 1.03, 1.72, 0.50, ax, 0.95, az + 0.04);
  // Inside clothes rod
  b.box(dark, 0.96, 0.03, 0.03, ax, 1.58, az + 0.05);
  // Other muted shirts inside
  b.box(teal, 0.22, 0.42, 0.06, ax - 0.28, 1.32, az + 0.05);
  b.box(softBlue, 0.22, 0.42, 0.06, ax + 0.26, 1.32, az + 0.05);

  // Hinged right aparador door
  const doorPivot = group(bed.group, ax + 0.54, 0.95, az + 0.31);
  block(doorPivot, wood, 0.54, 1.72, 0.05, -0.27, 0, 0);
  block(doorPivot, gold, 0.04, 0.14, 0.06, -0.46, 0, 0.03);
  socket(bed, doorPivot, "aparador-door", -0.46, 0, 0.05);

  // Red shirt on hanger (lifted in hook/handover, then placed on chair)
  const redShirt = makeRedShirtMesh(red, darkWood);
  redShirt.position.set(ax, 1.32, az + 0.12);
  bed.group.add(redShirt);
  socket(bed, redShirt, "red-shirt-hanger", 0, 0.22, 0);

  // Side Chair (foreground right)
  const cx = 0.95;
  const cz = 0.20;
  for (const dx of [-0.20, 0.20]) {
    for (const dz of [-0.20, 0.20]) b.box(darkWood, 0.05, 0.44, 0.05, cx + dx, 0.22, cz + dz);
  }
  b.box(wood, 0.48, 0.05, 0.48, cx, 0.45, cz);
  b.box(wood, 0.48, 0.52, 0.05, cx, 0.73, cz - 0.22);

  // Folded red shirt on chair (visible during shirtSide / redOptional)
  const foldedShirt = block(bed.group, red, 0.32, 0.07, 0.26, cx, 0.51, cz);

  b.flush(bed.group);

  // Dynamic 2-page Calendar Board on back wall
  const updateCalendar = makeDynamicBoard(bed.group, 1.45, 0.96, -0.15, 1.72, -2.92, (ctx, W, H, phase) => {
    ctx.fillStyle = "#fff8eb";
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "#241726";
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, W - 20, H - 20);
    // Center spine
    ctx.beginPath();
    ctx.moveTo(W / 2, 16);
    ctx.lineTo(W / 2, H - 16);
    ctx.stroke();

    // Left page: Earlier days (Fever + Cough marks)
    ctx.fillStyle = "#4d9196";
    ctx.fillRect(28, 28, W / 2 - 48, 66);
    ctx.fillStyle = "#fff8eb";
    ctx.font = "900 34px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("ARAW 1 - 2", W * 0.25, 72);

    // Fever thermometer icon + Cough wave
    ctx.fillStyle = phase > 0.5 ? "#ffe3a3" : "#f5efe0";
    ctx.fillRect(48, 120, W / 2 - 88, 150);
    ctx.strokeStyle = "#241726";
    ctx.lineWidth = 5;
    ctx.strokeRect(48, 120, W / 2 - 88, 150);
    ctx.fillStyle = "#d94141";
    ctx.font = "900 38px sans-serif";
    ctx.fillText("LAGNAT + UBO", W * 0.25, 205);

    // Small red shirt icon staying same color
    ctx.fillStyle = "#cf363c";
    ctx.fillRect(W * 0.25 - 40, 310, 80, 90);
    ctx.strokeRect(W * 0.25 - 40, 310, 80, 90);

    // Right page: Later days (Rash appears & changes)
    ctx.fillStyle = "#e27a69";
    ctx.fillRect(W / 2 + 20, 28, W / 2 - 48, 66);
    ctx.fillStyle = "#fff8eb";
    ctx.fillText("ARAW 4 - 5", W * 0.75, 72);

    // Rash dots increasing with phase
    ctx.fillStyle = "#f5efe0";
    ctx.fillRect(W / 2 + 40, 120, W / 2 - 88, 150);
    ctx.strokeRect(W / 2 + 40, 120, W / 2 - 88, 150);
    const dotCount = phase < 0.35 ? 5 : 14;
    ctx.fillStyle = "#cf363c";
    for (let i = 0; i < dotCount; i++) {
      const dx = W / 2 + 75 + ((i * 53) % 230);
      const dy = 148 + ((i * 37) % 95);
      ctx.beginPath();
      ctx.arc(dx, dy, 9, 0, Math.PI * 2);
      ctx.fill();
    }

    // Same red shirt icon on right page too
    ctx.fillStyle = "#cf363c";
    ctx.fillRect(W * 0.75 - 40, 310, 80, 90);
    ctx.strokeRect(W * 0.75 - 40, 310, 80, 90);
  });

  // Dynamic Face & Shoulders Rash Spread Board on back wall
  const updateRashBoard = makeDynamicBoard(bed.group, 1.15, 0.96, 1.25, 1.72, -2.92, (ctx, W, H, phase) => {
    ctx.fillStyle = "#f6efe2";
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "#241726";
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, W - 20, H - 20);

    // Cartoon head & shoulders silhouette
    ctx.fillStyle = "#dfa984";
    ctx.strokeStyle = "#241726";
    ctx.lineWidth = 8;
    // Shoulders
    ctx.beginPath();
    ctx.roundRect(W / 2 - 170, 290, 340, 180, 60);
    ctx.fill();
    ctx.stroke();
    // Head
    ctx.beginPath();
    ctx.ellipse(W / 2, 185, 105, 118, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Eyes
    ctx.fillStyle = "#241726";
    ctx.beginPath();
    ctx.arc(W / 2 - 36, 175, 10, 0, Math.PI * 2);
    ctx.arc(W / 2 + 36, 175, 10, 0, Math.PI * 2);
    ctx.fill();

    // Animated downward rash dots (face -> neck -> shoulders)
    const dots: [number, number, number][] = [
      [W / 2 - 20, 120, 0.1],
      [W / 2 + 25, 130, 0.15],
      [W / 2 - 55, 195, 0.25],
      [W / 2 + 52, 200, 0.3],
      [W / 2, 235, 0.4],
      [W / 2 - 15, 295, 0.55],
      [W / 2 + 20, 310, 0.6],
      [W / 2 - 70, 355, 0.72],
      [W / 2 + 68, 360, 0.78],
      [W / 2 - 25, 405, 0.86],
      [W / 2 + 35, 415, 0.92],
    ];
    ctx.fillStyle = "#d43b42";
    for (const [dx, dy, thresh] of dots) {
      if (phase >= thresh) {
        ctx.beginPath();
        ctx.arc(dx, dy, 11, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Downward arrow
    ctx.strokeStyle = "#cf363c";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(W * 0.84, 110);
    ctx.lineTo(W * 0.84, 110 + 280 * clamp(phase, 0.1, 1));
    ctx.stroke();
  });

  // Faint shared-air drift streaks for C.airSpread
  const airGroup = group(bed.group, 0, 1.35, -0.8);
  const airMat = new T.MeshBasicMaterial({ color: "#eaf4ff", transparent: true, opacity: 0.45, depthWrite: false });
  const airBars = [-0.8, -0.2, 0.4, 0.9].map((x, i) => {
    const o = mesh(airGroup, cyl, airMat, x, (i % 2) * 0.25, (i - 1.5) * 0.35);
    o.rotation.z = Math.PI / 2;
    o.scale.set(0.025, 0.85, 0.025);
    o.layers.set(NOINK);
    o.castShadow = false;
    return o;
  });

  // =========================================================================
  // 2. HALLWAY / TABLE SET
  // =========================================================================
  const { batch: hb } = buildInteriorRoom(hall.group, hall.practicals, {
    width: 7.4,
    depth: 6.2,
    height: 3.55,
    floorStyle: "checker",
    wallColor: "#cfd8d3",
    dadoColor: "#6d7d78",
    pendantLampPos: [0, 3.15, -0.45],
    pendantIntensity: 1.08,
    pendantColor: "#ffe0b2",
  });

  // Table
  hb.box(wood, 1.85, 0.07, 0.92, 0, 0.76, -0.45);
  for (const dx of [-0.82, 0.82]) {
    for (const dz of [-0.36, 0.36]) hb.box(darkWood, 0.07, 0.74, 0.07, dx, 0.37, -0.45 + dz);
  }
  // Front door on left
  hb.box(darkWood, 0.14, 2.25, 1.05, -2.85, 1.12, -0.35);
  hb.box(wood, 0.08, 2.15, 0.92, -2.76, 1.08, -0.35);
  hb.box(gold, 0.06, 0.06, 0.12, -2.70, 1.05, 0.02);

  // Symptom calendar on table
  hb.box(cream, 0.42, 0.03, 0.32, -0.05, 0.81, -0.42);
  hb.box(coral, 0.12, 0.035, 0.10, -0.14, 0.815, -0.42);
  hb.box(teal, 0.12, 0.035, 0.10, 0.04, 0.815, -0.42);
  socket(hall, hall.group, "hall-calendar", -0.05, 0.83, -0.42);

  // Bakuna / Immunization Record Booklet on left side of table
  const bakuna = group(hall.group, -0.68, 0.81, -0.42);
  block(bakuna, teal, 0.34, 0.03, 0.42, 0, 0, 0);
  block(bakuna, cream, 0.28, 0.035, 0.34, 0, 0.005, 0);
  block(bakuna, gold, 0.10, 0.04, 0.10, 0.05, 0.01, 0.06);

  hb.flush(hall.group);

  // Landline phone on right side of table
  const hallPhoneWrap = group(hall.group, 0.42, 0.795, -0.42);
  const hallPhone = makePhone(hallPhoneWrap, teal, dark, hall, "hall-phone");

  // =========================================================================
  // 3. EMERGENCY CONDITIONAL SET
  // =========================================================================
  const { batch: eb } = buildInteriorRoom(emerg.group, emerg.practicals, {
    width: 6.4,
    depth: 5.4,
    height: 3.45,
    wallColor: "#b8c7d4",
    dadoColor: "#53687e",
    pendantLampPos: [0, 3.05, -0.55],
    pendantIntensity: 1.05,
    pendantColor: "#fff1dc",
  });
  eb.box(wood, 1.45, 0.07, 0.82, 0, 0.76, -0.55);
  for (const dx of [-0.62, 0.62]) {
    for (const dz of [-0.32, 0.32]) eb.box(darkWood, 0.07, 0.74, 0.07, dx, 0.37, -0.55 + dz);
  }
  eb.flush(emerg.group);

  const emergSign = makeSignboardMesh({
    title: "EMERGENCY",
    subtitle: "POSIBLENG TIGDAS",
    widthM: 1.75,
    heightM: 0.78,
    bgHex: "#8f2d38",
    borderHex: "#ffd166",
  });
  emergSign.position.set(0.15, 1.95, -2.55);
  emerg.group.add(emergSign);

  const emergPhoneWrap = group(emerg.group, 0.28, 0.795, -0.52);
  const emergPhone = makePhone(emergPhoneWrap, red, dark, emerg, "emerg-phone");

  // =========================================================================
  // PER-FRAME POSE UPDATES
  // =========================================================================
  bed.onTick = (t) => {
    // Aparador door open during hook, aparador, handover, loop
    const open = between(t, C.hook, C.fever) || between(t, C.aparador, C.calendarChange) || t >= snap(C.loop);
    doorPivot.rotation.y = open ? 1.25 : 0.05;

    // Red shirt lifted in hook/handover/loop, tucked in aparador, hidden when on chair
    const lifted = between(t, C.hook, C.fever) || between(t, C.handover, C.calendarChange) || t >= snap(C.loop);
    const onChair = between(t, C.shirtSide, C.callCenter) || between(t, C.redOptional, C.phoneHero);
    redShirt.visible = !onChair;
    foldedShirt.visible = onChair;
    redShirt.position.set(
      lifted ? ax - 0.38 : ax,
      lifted ? 1.48 + Math.sin(t * 3) * 0.03 : 1.32,
      lifted ? az + 0.42 : az + 0.12
    );

    // Calendar & Rash Board updates
    const calPhase = between(t, C.calendarEarlier, C.rashSpread)
      ? 0.8
      : clamp((t - C.calendarChange) / 4.5, 0, 1);
    updateCalendar(calPhase);

    const rashPhase = between(t, C.rashSpread, C.shirtSide)
      ? clamp((t - C.rashSpread) / 5.0, 0.08, 1)
      : 0.95;
    updateRashBoard(rashPhase);

    // Air drift streaks
    const showAir = between(t, C.airSpread, C.callCenter);
    airGroup.visible = showAir;
    if (showAir) {
      airBars.forEach((o, i) => {
        o.position.x = -0.9 + ((t * 0.65 + i * 0.45) % 1.8);
      });
    }
  };

  hall.onTick = (t) => {
    const calling = between(t, C.callCenter, C.visitor) || t >= snap(C.phoneHero);
    hallPhone.handset.position.set(calling ? -0.14 : 0, calling ? 0.24 : 0.13, calling ? 0.06 : -0.02);
    hallPhone.handset.rotation.z = calling ? 0.45 : 0;
  };

  emerg.onTick = (t) => {
    const calling = between(t, C.emergency, C.vaccine);
    emergPhone.handset.position.set(calling ? -0.12 : 0, calling ? 0.23 : 0.13, calling ? 0.05 : -0.02);
    emergPhone.handset.rotation.z = calling ? 0.4 : 0;
  };

  return [bed, hall, emerg];
}
