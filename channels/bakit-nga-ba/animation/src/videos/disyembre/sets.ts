import * as T from "three";
import { Batch, buildInteriorRoom, makeToonMaterial, NOINK, type StageSetHandle } from "../../engine";
import { C, POS, voyageX } from "./PLAN";

const box = new T.BoxGeometry();
const sphere = new T.SphereGeometry(1, 16, 12);
const cylinder = new T.CylinderGeometry(1, 1, 1, 24);
const toon = (color: string) => makeToonMaterial({ color, blotch: 0.045 });
const flat = (color: string) => new T.MeshBasicMaterial({ color });
const smooth = T.MathUtils.smoothstep;
const mix = T.MathUtils.lerp;
const beat = (t: number, a: number, b: number) => t >= a && t < b;

function at<P extends T.Object3D>(parent: T.Object3D, object: P, x = 0, y = 0, z = 0): P {
  object.position.set(x, y, z);
  parent.add(object);
  return object;
}

function solid(p: T.Object3D, g: T.BufferGeometry, m: T.Material, x: number, y: number, z: number, w = 1, h = 1, d = 1) {
  const o = at(p, new T.Mesh(g, m), x, y, z);
  o.scale.set(w, h, d);
  o.castShadow = o.receiveShadow = true;
  return o;
}

function block(p: T.Object3D, m: T.Material, w: number, h: number, d: number, x: number, y: number, z: number) {
  return solid(p, box, m, x, y, z, w, h, d);
}

function face(p: T.Object3D, w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, geo: T.BufferGeometry = new T.PlaneGeometry(w, h)) {
  const canvas = document.createElement("canvas");
  canvas.width = 640;
  canvas.height = Math.round(640 * h / w);
  const c = canvas.getContext("2d")!;
  c.scale(canvas.width, canvas.height);
  draw(c);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const o = at(p, new T.Mesh(geo, new T.MeshBasicMaterial({ map, side: T.DoubleSide })));
  o.layers.set(NOINK);
  return o;
}

function text(c: CanvasRenderingContext2D, value: string, x: number, y: number, size: number, color = "#31222b", font = "bold Georgia") {
  c.save();
  c.resetTransform();
  c.textAlign = "center";
  c.textBaseline = "middle";
  const split = font.lastIndexOf(" ");
  c.font = `${font.slice(0, split)} ${size * c.canvas.height}px ${font.slice(split + 1)}`;
  c.fillStyle = color;
  c.fillText(value, x * c.canvas.width, y * c.canvas.height, c.canvas.width * 0.87);
  c.restore();
}

function paper(c: CanvasRenderingContext2D, color = "#fff0d4") {
  c.fillStyle = color;
  c.fillRect(0, 0, 1, 1);
  c.strokeStyle = "#be9b76";
  c.lineWidth = 0.006;
  c.strokeRect(0.038, 0.032, 0.924, 0.936);
}

function relief(p: T.Object3D, points: [number, number][], m: T.Material, depth = 0.025) {
  const s = new T.Shape();
  points.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y));
  s.closePath();
  return solid(p, new T.ExtrudeGeometry(s, { depth, bevelEnabled: false }), m, 0, 0, 0);
}

export function buildSets(): StageSetHandle[] {
  const [home, ocean, voyage, harbor] = ["home", "ocean", "voyage", "harbor"].map((id): StageSetHandle => ({ id, group: new T.Group(), practicals: [], sockets: {} }));
  const wood = toon("#a16845"), dark = toon("#533744"), trim = toon("#744a40");
  const brass = toon("#d6a662"), linen = toon("#eddfbc"), ink = flat("#34283b");
  const teal = toon("#347f83"), rust = toon("#b7594b");

  const { batch: room } = buildInteriorRoom(home.group, home.practicals, {
    width: 8.4, depth: 4.4, height: 4.2, origin: [0, 0, 1.21],
    wallColor: "#e5cba6", dadoColor: "#9a644e", pendantLampPos: [2.6, 3.42, -0.28], pendantIntensity: 0.65,
  });
  room.box(trim, 1.0, 0.08, 0.34, 1.63, 0.81, -0.58);
  for (const x of [1.26, 1.99]) room.box(dark, 0.085, 0.77, 0.26, x, 0.385, -0.6);
  room.box(wood, 0.8, 0.27, 0.28, 1.63, 0.64, -0.61);
  room.flush(home.group);
  const jar = solid(home.group, sphere, teal, 1.57, 0.96, -0.58, 0.10, 0.13, 0.09);
  solid(jar, cylinder, trim, 0, 0.94, 0, 0.60, 0.22, 0.60);

  // A framed practical just left of the clock, with a separate sky, moving sun and sill light.
  const window = at(home.group, new T.Group(), -1.37, 2.02, -0.785);
  const skyMat = flat("#7996c8");
  block(window, skyMat, 0.77, 0.90, 0.035, 0, 0, 0);
  const moon = solid(window, sphere, flat("#efe9c7"), -0.15, 0.17, 0.027, 0.066, 0.066, 0.009);
  const sun = solid(window, sphere, flat("#ffe3a6"), 0.13, -0.31, 0.030, 0.103, 0.103, 0.009);
  const stars = at(window, new T.Group(), 0, 0, 0.028);
  for (const [x, y, r] of [[0.29, 0.30, 0.015], [0.12, 0.22, 0.011], [-0.3, 0.31, 0.011], [0.10, 0.11, 0.012], [0.26, -0.005, 0.009]]) {
    solid(stars, sphere, flat("#f9daac"), x, y, 0, r, r, 0.004);
  }
  const skyline = at(window, new T.Group(), 0, -0.43, 0.047);
  relief(skyline, [[-0.38, 0], [-0.38, 0.15], [-0.28, 0.21], [-0.16, 0.12], [-0.08, 0.25], [0.02, 0.14], [0.18, 0.09], [0.29, 0.17], [0.38, 0.13], [0.38, 0]], flat("#453b59"), 0.004);
  for (const x of [-0.40, 0, 0.40]) block(window, trim, 0.047, 0.99, 0.08, x, 0, 0.052);
  for (const y of [-0.47, 0, 0.47]) block(window, trim, 0.85, 0.049, 0.083, 0, y, 0.052);
  block(window, wood, 0.91, 0.066, 0.17, 0, -0.477, 0.066);
  const day = new T.Color("#829fbe"), midnight = new T.Color("#253458"), dawn = new T.Color("#ffb789");
  const morningLight = at(home.group, new T.PointLight("#ffd098", 0, 3, 2), -1.13, 1.77, -0.47);
  const dawnCard = { pos: morningLight.position, color: morningLight.color, intensity: 0, distance: 3 };
  home.practicals.push(dawnCard);

  const clock = at(home.group, new T.Group(), -0.50, 2.15, -0.75);
  for (const [r, z, m] of [[0.261, -0.02, dark], [0.234, 0.022, brass], [0.213, 0.037, linen]] as const) {
    const bezel = solid(clock, cylinder, m, 0, 0, z, r, 0.045, r);
    bezel.rotation.x = Math.PI / 2;
  }
  const dial = face(clock, 0.388, 0.388, (c) => {
    c.fillStyle = "#ffedcc";
    c.fillRect(0, 0, 1, 1);
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6;
      text(c, `${i || 12}`, 0.5 + 0.41 * Math.sin(a), 0.5 - 0.41 * Math.cos(a), 0.104);
    }
  }, new T.CircleGeometry(0.201, 40));
  dial.position.z = 0.062;
  const hands = [0.108, 0.155, 0.174].map((l, i) => {
    const hand = at(clock, new T.Group(), 0, 0, 0.069 + i * 0.005);
    block(hand, i === 2 ? rust : ink, i === 2 ? 0.007 : 0.018, l, 0.006, 0, l / 2 - 0.016, 0);
    return hand;
  });
  solid(clock, sphere, brass, 0, 0, 0.086, 0.017, 0.017, 0.008);
  home.sockets.clock = clock;

  const calendar = at(home.group, new T.Group(), ...POS.calendar);
  const pw = 0.53, ph = 0.66;
  block(calendar, trim, 0.61, 0.73, 0.068, 0, 0.015, -0.038);
  for (const x of [-0.23, 0.23]) block(calendar, wood, 0.055, 0.85, 0.085, x, -0.34, -0.12);
  block(calendar, trim, 0.53, 0.07, 0.27, 0, -0.72, -0.10);
  function dateLeaf(p: T.Object3D, day: string, month: string, num: string, year: string, ghost = false, geo?: T.PlaneGeometry) {
    return face(p, pw, ph, (c) => {
      paper(c, ghost ? "#dbcfcd" : "#fff0d4");
      const accent = ghost ? "#776274" : "#903e41";
      c.fillStyle = accent;
      c.fillRect(0.037, 0.06, 0.926, 0.23);
      text(c, month, 0.5, 0.18, 0.147, "#fff0d4");
      text(c, num, 0.5, 0.52, 0.52, accent);
      text(c, day, 0.5, 0.79, 0.114, accent);
      text(c, year, 0.5, 0.908, 0.09, accent);
      if (ghost) {
        c.strokeStyle = "#956675";
        c.lineWidth = 0.022;
        c.beginPath(); c.moveTo(0.17, 0.69); c.lineTo(0.83, 0.355); c.stroke();
      }
    }, geo);
  }
  dateLeaf(calendar, "MIYERKULES", "ENERO", "1", "1845").position.z = 0.003;
  const peelGeo = new T.PlaneGeometry(pw, ph, 1, 12);
  const peel = dateLeaf(calendar, "LUNES", "DISYEMBRE", "30", "1844", false, peelGeo);
  peel.frustumCulled = false;
  const peelPos = peelGeo.getAttribute("position");
  const base = Float32Array.from(peelPos.array);
  const ghost = dateLeaf(calendar, "MARTES", "DISYEMBRE", "31", "1844", true);
  ghost.scale.setScalar(0.78);
  ghost.position.set(0.505, -0.006, 0.011);
  block(calendar, dark, 0.57, 0.053, 0.068, 0, ph / 2 - 0.002, 0.006);
  for (const x of [-0.18, 0.18]) solid(calendar, sphere, brass, x, ph / 2, 0.043, 0.012, 0.012, 0.008);
  home.sockets.calendar = calendar;
  const grip = at(calendar, new T.Group(), -0.15, -ph / 2, 0.025);
  home.sockets["calendar-tear"] = grip;

  const confetti = Array.from({ length: 12 }, (_, i) => {
    const o = block(home.group, [teal, rust, brass, linen][i % 4], 0.028, 0.042, 0.006, 0, 0, 0);
    o.castShadow = o.receiveShadow = false;
    return o;
  });

  home.onTick = (t) => {
    const final = t >= C.finalTear && t < C.loop;
    const loop = t >= C.loop;
    const opening = t < C.route;
    const tear = final ? C.finalTear + 0.12 : C.tear;
    const start = final ? C.finalTear : tear - 0.28;
    const handsOn = (opening || final) && beat(t, start, tear + 0.63);
    const q = handsOn ? smooth(t, tear, tear + 0.55) : 0;
    peel.visible = loop || (opening ? t < (C.tear + 0.60) : t < C.reveal || (final && t < tear + 0.60));
    ghost.visible = beat(t, C.missing, C.clock) || beat(t, C.recap, C.finalTear);
    const bend = q * 1.15;
    const det = smooth(q, 0.52, 1);
    const sheet = (v: number) => ({ y: ph / 2 - v + v * 0.27 * Math.sin(bend * v / ph) - 0.30 * det,
      z: 0.014 + v * 0.30 * Math.sin(bend * v / ph) + 0.035 * det });
    for (let i = 0; i < peelPos.count; i++) {
      const { y, z } = sheet(ph / 2 - base[3 * i + 1]);
      peelPos.setXYZ(i, base[3 * i] - 0.17 * det, y, z);
    }
    peelPos.needsUpdate = true;
    const bottom = sheet(ph - 0.026);
    const reach = smooth(t, start, tear);
    const hold = reach * (1 - smooth(t, tear + 0.51, tear + 0.60));
    grip.position.set(mix(-0.36, -pw / 2 + 0.008 - 0.17 * det, hold), mix(bottom.y - 0.08, bottom.y, hold), bottom.z + 0.027);

    const overnight = beat(t, C.night, C.harborPay);
    const rising = smooth(t, C.reveal - 0.24, C.reveal + 1.1);
    const hours = overnight ? mix(22.65, 6.2 + 24, smooth(t, C.night, C.reveal + 0.52)) : 10 + 9 / 60;
    hands[0].rotation.z = -hours / 12 * Math.PI * 2;
    hands[1].rotation.z = -hours * Math.PI * 2;
    hands[2].rotation.z = -Math.PI * 2 * (overnight ? (t - C.night) * 0.40 : 0.13);
    skyMat.color.copy(overnight ? midnight : day);
    if (overnight) skyMat.color.lerp(dawn, rising);
    moon.visible = stars.visible = overnight && rising < 0.45;
    sun.visible = overnight && rising > 0.05;
    sun.position.y = mix(-0.31, 0.23, rising);
    dawnCard.intensity = overnight ? rising * 1.25 : 0;
    morningLight.intensity = dawnCard.intensity * 2;
    for (const [i, o] of confetti.entries()) {
      const dt = t - C.hornPay - (i % 4) * 0.035;
      o.visible = !loop && dt >= 0 && dt < 0.95;
      o.position.set(-0.35 + dt * (0.42 + (i % 5) * 0.16), 1.52 + dt * (0.6 + (i % 6) * 0.28) - 1.65 * dt * dt, 0.37 + (i % 4) * 0.037);
      o.rotation.set(dt * 7 + i, dt * 4, dt * 9);
    }
  };

  // Pacific-centered relief chart. Coastlines are deliberately simplified for the portrait crop.
  const chart = at(ocean.group, new T.Group(), 0, 1.15, -0.53);
  const land = toon("#b5bd82"), island = toon("#bbc68d");
  const mapFace = face(chart, 5.8, 6.6, (c) => {
    c.fillStyle = "#407785"; c.fillRect(0, 0, 1, 1);
    c.strokeStyle = "#6b9a9b"; c.lineWidth = 0.003;
    for (let i = 1; i < 8; i++) { c.beginPath(); c.moveTo(i / 8, 0); c.quadraticCurveTo((i - 4) * 0.018 + i / 8, 0.50, i / 8, 1); c.stroke(); }
    for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(0, i / 6); c.quadraticCurveTo(0.5, i / 6 - 0.036, 1, i / 6); c.stroke(); }

  });
  mapFace.position.z = 0.032;
  const coasts = at(chart, new T.Group(), 0, 0, 0.035);
  relief(coasts, [[-1.42, 0.71], [-0.82, 0.71], [-0.77, 0.63], [-0.90, 0.56], [-0.96, 0.45], [-1.04, 0.42], [-1.08, 0.30], [-0.99, 0.30], [-1.02, 0.23], [-1.13, 0.22], [-1.14, 0.13], [-1.08, 0.05], [-1.20, -0.01], [-1.27, -0.10], [-1.20, -0.24], [-1.07, -0.34], [-1.09, -0.41], [-1.24, -0.30], [-1.39, -0.17], [-1.42, -0.08]], land);
  relief(coasts, [[-0.92, 0.49], [-0.88, 0.52], [-0.84, 0.47], [-0.86, 0.41], [-0.91, 0.38], [-0.96, 0.32], [-0.99, 0.33], [-0.92, 0.40]], island);
  relief(coasts, [[-1.056, 0.149], [-1.012, 0.19], [-0.978, 0.14], [-0.990, 0.065], [-0.946, 0.027], [-0.953, -0.011], [-1.006, 0.028], [-1.044, 0.080]], island);
  relief(coasts, [[-0.966, -0.046], [-0.92, -0.043], [-0.934, -0.087], [-0.98, -0.095]], island);
  relief(coasts, [[-0.934, -0.121], [-0.881, -0.084], [-0.853, -0.114], [-0.866, -0.169], [-0.923, -0.161]], island);
  relief(coasts, [[-1.15, -0.39], [-0.99, -0.38], [-0.88, -0.42], [-0.81, -0.405], [-0.79, -0.445], [-1.02, -0.46]], land);
  relief(coasts, [[-0.94, -0.67], [-0.89, -0.56], [-0.79, -0.53], [-0.70, -0.46], [-0.61, -0.54], [-0.53, -0.46], [-0.45, -0.59], [-0.49, -0.70], [-0.66, -0.71]], land);
  relief(coasts, [[0.62, 0.71], [1.42, 0.71], [1.42, 0.02], [1.34, 0.04], [1.28, 0.13], [1.22, 0.11], [1.18, 0.01], [1.30, -0.06], [1.42, -0.10], [1.42, -0.17], [1.27, -0.145], [1.21, -0.082], [1.08, -0.022], [0.99, 0.083], [0.96, 0.187], [0.89, 0.30], [0.84, 0.42], [0.75, 0.48], [0.61, 0.53], [0.50, 0.58], [0.48, 0.64]], land);
  relief(coasts, [[0.955, 0.18], [0.938, 0.113], [0.988, 0.008], [1.035, -0.018], [1.006, 0.077]], island);
  relief(coasts, [[1.42, -0.24], [1.34, -0.26], [1.24, -0.35], [1.21, -0.49], [1.27, -0.59], [1.32, -0.71], [1.42, -0.71]], land);
  const route = new T.QuadraticBezierCurve3(new T.Vector3(1.083, -0.035, 0.097), new T.Vector3(0.12, -0.27, 0.11), new T.Vector3(-1.016, 0.066, 0.097));
  const routeInk = flat("#ffdf8e"), portInk = flat("#d55746");
  const dots = Array.from({ length: 29 }, (_, i) => {
    const p = route.getPoint(i / 28);
    return solid(chart, sphere, i === 0 || i === 28 ? portInk : routeInk, p.x, p.y, p.z, i === 0 || i === 28 ? 0.028 : 0.011, i === 0 || i === 28 ? 0.028 : 0.011, 0.009);
  });
  for (const [x, y, label] of [[1.03, -0.2, "Acapulco"], [-1.06, -0.20, "Maynila"]] as const) {
    const port = face(chart, 0.44, 0.114, (c) => { paper(c, "#ddc495"); text(c, label, 0.5, 0.49, 0.45); });
    port.position.set(x, y, 0.082);
  }
  const dateTabs = ([[0.98, 0.32, "Martes"], [-0.67, 0.24, "Martes"], [-1.13, 0.54, "Miyerkules"]] as const).map(([x, y, date], i) => {
    const tab = face(chart, 0.47, 0.155, (c) => {
      paper(c, i === 2 ? "#ebca95" : "#c4d9c3");
      c.fillStyle = i === 2 ? "#a2574d" : "#447d7c";
      c.fillRect(0.04, 0.041, 0.92, 0.13);
      text(c, date, 0.5, 0.57, 0.40);
    });
    tab.position.set(x, y, 0.113);
    return tab;
  });
  ocean.sockets.acapulco = at(chart, new T.Group(), 1.083, -0.035, 0.097);
  ocean.sockets.maynila = at(chart, new T.Group(), -1.016, 0.066, 0.097);

  function hull(p: T.Group, paint: T.Material) {
    const outline: [number, number][] = [[-0.63,-0.17], [-0.50,-0.24], [0.18,-0.23], [0.49,-0.14], [0.74,0], [0.49,0.14], [0.18,0.23], [-0.50,0.24], [-0.63,0.17]];
    const body = relief(p, outline, paint, 0.18);
    body.rotation.x = Math.PI / 2;
    const rail = relief(p, outline.map(([x, y]) => [x * 1.015, y * 1.04]), dark, 0.032);
    rail.position.y = 0.03;
    rail.rotation.x = Math.PI / 2;
    const deck = relief(p, outline.map(([x, y]) => [x * 0.97, y * 0.89]), wood, 0.014);
    deck.position.y = 0.045;
    deck.rotation.x = Math.PI / 2;
    block(p, trim, 0.34, 0.10, 0.36, -0.40, 0.077, 0);
  }

  function mast(p: T.Group, x: number, h: number, sail: T.Material, square: boolean) {
    solid(p, cylinder, dark, x, h / 2 + 0.05, 0, 0.018, h, 0.018);
    const cloth = square ? [[x - 0.30, h * 0.91], [x + 0.25, h * 0.88], [x + 0.19, h * 0.52], [x + 0.06, h * 0.47], [x - 0.23, h * 0.49]] : [[x - 0.04, h], [x + 0.46, h * 0.37], [x - 0.23, h * 0.23]];
    relief(p, cloth.map(([sx, sy]) => [sx, sy]), sail, 0.032).position.z = -0.015;
    if (square) block(p, dark, 0.61, 0.022, 0.035, x - 0.025, h * 0.90, 0.012);
    relief(p, [[x, h + 0.04], [x - 0.18, h + 0.015], [x, h - 0.05]], rust, 0.013);
  }

  function buildGalleon(parent: T.Group) {
    const g = at(parent, new T.Group());
    hull(g, trim);
    block(g, brass, 0.37, 0.19, 0.42, -0.40, 0.15, 0);
    mast(g, -0.18, 0.94, linen, true);
    mast(g, 0.38, 0.70, linen, true);
    return g;
  }
  const galleon = buildGalleon(chart);
  galleon.scale.setScalar(0.255);
  ocean.onTick = (t) => {
    const u = smooth(t, C.route, Math.max(C.route + 0.1, C.america));
    const p = route.getPoint(u);
    galleon.position.set(p.x, p.y + Math.sin(u * Math.PI * 7) * 0.018 + 0.026, p.z + 0.06);
    galleon.rotation.set(0.12, Math.PI - 0.26, Math.sin(u * Math.PI * 7) * 0.08);
    dots.forEach((o, i) => { o.visible = i === 0 || i === 28 || i / 28 <= u; });
    dateTabs.forEach((o, i) => { o.visible = t >= (i === 2 ? C.asia : C.america); });
  };

  const voyager = buildGalleon(voyage.group);
  const water = flat("#338ba8"), ripple = flat("#75c3d0"), wake = flat("#c5e6df");
  block(voyage.group, water, 132, 0.06, 104, 0, -0.17, -18);
  const waterLines = Array.from({length: 78}, (_, i) => {
    const x = (i % 13 - 6) * 1.54;
    return {x, mesh: block(voyage.group, ripple, 0.25 + i % 5 * 0.13, 0.006, 0.036, x, -0.132, 2.25 - Math.floor(i / 13) * 1.24 - i % 4 * 0.19)};
  });
  const wash = Array.from({length: 12}, (_, i) => block(voyage.group, wake, 0.24 + i * 0.013, 0.006, 0.025, 0, -0.131, 0));
  for (const side of [1, -1]) {
    const shore = at(voyage.group, new T.Group(), side * 6.0, 0, -2.9);
    solid(shore, sphere, toon(side > 0 ? "#bc8d5e" : "#75926c"), 0, -0.21, 0, 3.55, 0.58, 1.38);
    for (let i = 0; i < 8; i++) {
      const x = (i - 3.5) * 0.57;
      if (side > 0) solid(shore, sphere, toon(i % 2 ? "#b2976f" : "#8f936a"), x, 0.25, -0.35 - i % 3 * 0.21, 0.83, 0.55 + i % 3 * 0.4, 0.53);
      else {
        const h = 0.34 + i % 3 * 0.20;
        block(shore, linen, 0.48, h, 0.48, x, h / 2 + 0.21, 0);
        const roof = block(shore, rust, 0.40, 0.40, 0.55, x, h + 0.23, 0);
        roof.rotation.z = Math.PI / 4;
      }
    }
    block(shore, wood, 0.43, 0.075, 1.03, -side * 1.45, 0.05, 1.48);
    for (const z of [1.22, 1.89]) block(shore, trim, 0.06, 0.54, 0.06, -side * 1.45, -0.10, z);
  }
  voyage.onTick = (t) => {
    const arriving = t >= C.crossing;
    const a = arriving ? C.crossing : C.route, b = arriving ? C.america : C.crossing;
    const u = T.MathUtils.clamp((t - a) / (b - a), 0, 1);
    const s = u * u * u * (u * (6 * u - 15) + 10);
    const x = mix(voyageX[arriving ? 1 : 0], voyageX[arriving ? 2 : 1], s);
    voyager.position.set(x, 0.04 + 0.036 * Math.sin(t * 3.9), 0);
    voyager.rotation.set(0.06 * Math.sin(t * 3), Math.PI - 0.13, 0.05 * Math.cos(t * 3.9));
    waterLines.forEach(({x, mesh}, i) => {mesh.position.x = x + Math.sin(t * 1.8 + i) * 0.27;});
    wash.forEach((mesh, i) => {
      const age = (i / 12 + t * 0.63) % 1;
      mesh.position.x = x + 0.62 + age * 1.8;
      mesh.position.z = (i % 2 ? 1 : -1) * (0.06 + age * 0.47);
      mesh.rotation.y = (i % 2 ? -1 : 1) * 0.22;
    });
  };

  const dock = new Batch();
  const sea = flat("#4e99a8"), shoal = toon("#5b9e9d"), stone = toon("#a4958e"), wall = toon("#d7bd99");
  const roof = toon("#a15c51");
  block(harbor.group, sea, 40, 0.045, 34, 0, -0.42, -8);
  dock.box(shoal, 23, 0.04, 2.4, 0, -0.386, -4.95);
  dock.box(stone, 22, 0.76, 3.6, 0, -0.15, -7.35);
  dock.box(wood, 2.04, 0.16, 6.70, 0, -0.097, -1.82);
  for (let i = 0; i < 38; i++) dock.box(i % 4 === 1 ? trim : wood, 2.02, 0.025, 0.166, 0, -0.0125, -5.08 + i * 0.176);
  for (const x of [-1.00, 1.00]) {
    for (const z of [-4.8, -3.5, -2.22, -0.93, 1.37]) {
      dock.box(dark, 0.123, 0.60, 0.123, x, -0.11, z);
      dock.box(brass, 0.13, 0.023, 0.13, x, 0.16, z);
    }
  }
  for (let i = -5; i <= 5; i++) {
    const x = i * 1.32 + 0.23;
    const h = 1.38 + ((i + 6) % 3) * 0.29;
    const z = -7.58 + (i % 2) * 0.18;
    dock.box(wall, 1.21, h, 1.5, x, 0.22 + h / 2, z);
    dock.box(stone, 1.23, 0.20, 1.52, x, 0.34, z);
    dock.box(dark, 0.33, 0.57, 0.08, x, 0.54, z + 0.77);
    for (const dx of [-0.32, 0.32]) {
      dock.box(trim, 0.25, 0.33, 0.075, x + dx, h - 0.05, z + 0.77);
      dock.box(teal, 0.18, 0.25, 0.04, x + dx, h - 0.05, z + 0.81);
    }
    for (const side of [-1, 1]) {
      const eave = block(harbor.group, roof, 0.815, 0.09, 1.69, x + side * 0.315, h + 0.37, z);
      eave.rotation.z = -side * 0.48;
    }
  }

  const bookDesk = at(harbor.group, new T.Group(), 0, 0, -0.59);
  const decreeDesk = at(harbor.group, new T.Group(), 3.8, 0, -0.4);
  function table(p: T.Group, w: number, d: number, h: number) {
    block(p, trim, w, 0.09, d, 0, h - 0.045, 0);
    for (const x of [-w / 2 + 0.09, w / 2 - 0.09]) for (const z of [-d / 2 + 0.07, d / 2 - 0.07]) {
      block(p, wood, 0.075, h - 0.09, 0.075, x, (h - 0.09) / 2, z);
    }
  }
  table(bookDesk, 1.52, 0.49, 0.76);
  table(decreeDesk, 1.48, 0.74, 0.94);
  dock.box(stone, 2.24, 0.63, 2.75, 3.80, -0.315, -0.79);
  dock.box(wall, 2.18, 2.3, 0.18, 3.80, 1.15, -1.97);
  dock.box(trim, 2.16, 0.14, 0.23, 3.80, 0.78, -1.86);
  dock.flush(harbor.group);

  const ledgers = [-1, 1].map((side) => {
    const date = side < 0 ? C.tuesday : C.wednesday;
    const book = at(bookDesk, new T.Group(), side * 0.38, 0.83, 0.022);
    book.rotation.x = -1.19;
    block(book, side < 0 ? teal : rust, 0.679, 0.423, 0.043, 0, 0, -0.022);
    block(book, linen, 0.635, 0.383, 0.035, 0, 0, -0.006);
    const sheets = ["", side < 0 ? "Martes" : "Miyerkules", "Enero 1"].map((day) => face(book, 0.627, 0.376, (c) => {
      paper(c);
      c.fillStyle = side < 0 ? "#317579" : "#aa4946";
      c.fillRect(0.039, 0.035, 0.92, 0.12);
      text(c, day, 0.5, 0.40, 0.19, "#38314e", "italic bold Georgia");
      if (day === "Enero 1") text(c, "1845", 0.5, 0.674, 0.116);
      c.strokeStyle = "#b69c80"; c.lineWidth = 0.004;
      for (const y of [0.55, 0.75, 0.86]) { c.beginPath(); c.moveTo(0.11, y); c.lineTo(0.89, y); c.stroke(); }
    }));
    sheets.forEach((o) => { o.position.z = 0.013; });
    const pen = at(book, new T.Group());
    block(pen, dark, 0.018, 0.19, 0.011, 0, 0.083, 0).rotation.z = -0.49;
    relief(pen, [[0.025, 0.048], [0.047, 0.218], [0.087, 0.267], [0.094, 0.205], [0.066, 0.107]], linen, 0.005);
    harbor.sockets[side < 0 ? "ledger-tuesday" : "ledger-wednesday"] = at(book, new T.Group(), 0, 0, 0.020);
    return { date, sheets, pen };
  });
  harbor.sockets.ledgers = at(harbor.group, new T.Group(), 0, 0.86, -0.567);

  const decree = at(decreeDesk, new T.Group(), 0, 1.05, 0);
  decree.rotation.x = -1.06;
  decree.position.y += 0.09;
  block(decree, wood, 0.83, 0.73, 0.035, 0, 0, -0.022);
  face(decree, 0.79, 0.69, (c) => {
    paper(c, "#f5e4c5");
    text(c, "16 de agosto de 1844", 0.5, 0.18, 0.107);
    c.strokeStyle = "#9b806a"; c.lineWidth = 0.008;
    for (let i = 0; i < 5; i++) {
      c.beginPath(); c.moveTo(0.15, 0.31 + i * 0.066); c.lineTo(i === 4 ? 0.66 : 0.86, 0.31 + i * 0.066); c.stroke();
    }
    text(c, "Narciso Clavería", 0.52, 0.68, 0.12, "#513c55", "italic Georgia");
    c.strokeStyle = "#513c55"; c.beginPath(); c.moveTo(0.29, 0.75); c.quadraticCurveTo(0.65, 0.78, 0.79, 0.70); c.stroke();
  });
  const seal = solid(decree, cylinder, rust, -0.25, -0.24, 0.017, 0.056, 0.017, 0.056);
  seal.rotation.x = Math.PI / 2;
  solid(decreeDesk, cylinder, dark, 0.54, 0.975, -0.19, 0.073, 0.078, 0.073);
  harbor.sockets.decree = decree;

  const foam = flat("#a6d8d2"), waveInk = flat("#6cb3b8");
  const ripples = Array.from({ length: 24 }, (_, i) => {
    const x = (i % 8 - 3.5) * 1.22;
    return block(harbor.group, waveInk, i % 2 ? 0.53 : 0.31, 0.005, 0.037, x, -0.382, -3.68 + Math.floor(i / 8) * 1.66 + (i % 4) * 0.19);
  });
  const boats = [-1, 1].map((side) => {
    const boat = at(harbor.group, new T.Group());
    hull(boat, side < 0 ? teal : rust);
    mast(boat, -0.10, side < 0 ? 1.04 : 0.72, side < 0 ? linen : rust, side < 0);
    if (side > 0) {
      block(boat, dark, 0.98, 0.06, 0.085, 0.015, -0.07, 0.44);
      for (const x of [-0.26, 0.27]) block(boat, wood, 0.05, 0.038, 0.52, x, -0.012, 0.205);
      boat.scale.setScalar(0.86);
    } else {
      block(boat, brass, 0.47, 0.07, 0.31, -0.32, 0.154, 0);
    }
    const crate = at(harbor.group, new T.Group());
    block(crate, side < 0 ? teal : rust, 0.22, 0.19, 0.22, 0, 0, 0);
    for (const x of [-0.068, 0.068]) block(crate, wood, 0.024, 0.20, 0.229, x, 0, 0);
    const wake = Array.from({ length: 6 }, (_, i) => {
      const o = block(harbor.group, foam, 0.026, 0.007, 0.27, 0, -0.377, 0);
      o.rotation.y = (i % 2 ? -1 : 1) * 0.43;
      o.castShadow = false;
      return o;
    });
    return { boat, crate, side, wake };
  });
  harbor.sockets["pier-center"] = at(harbor.group, new T.Group(), 0, 0, 0.35);

  harbor.onTick = (t) => {
    for (const [i, o] of ripples.entries()) o.position.x = (i % 8 - 3.5) * 1.22 + Math.sin(t * 1.7 + i) * 0.12;
    for (const { boat, crate, side, wake } of boats) {
      const arrive = smooth(t, C.dock - 0.2, C.dock + 1.28);
      const x = side * mix(2.54, 1.41, arrive);
      const z = mix(-3.17 + side * 0.12, -1.0, arrive);
      boat.position.set(x, -0.25 + Math.sin(t * 3.1 + side) * 0.022, z);
      boat.rotation.set(0, -Math.PI / 2 - side * 0.40 * (1 - arrive), Math.sin(t * 3.1 + side) * 0.04);
      for (const [i, o] of wake.entries()) {
        o.visible = beat(t, C.dock - 0.2, C.dock + 1.64);
        o.position.x = x + (i % 2 ? -1 : 1) * (0.13 + Math.floor(i / 2) * 0.105);
        o.position.z = z - 0.53 - i * 0.12 - (t - C.dock) * 0.28;
        o.scale.z = 0.27 * (1 - 0.65 * smooth(t, C.dock + 0.88, C.dock + 1.63));
      }
      const swap = smooth(t, C.cargo + (side > 0 ? 0.29 : 0), C.cargo + 1.28);
      crate.position.set(mix(x, -side * 0.67, swap), mix(boat.position.y + 0.143, 0.10, swap) + Math.sin(swap * Math.PI) * 0.68, mix(z - 0.10 + side * 0.29, -1.43 + side * 0.15, swap));
      crate.rotation.z = Math.sin(swap * Math.PI) * side * 0.27;
    }
    for (const { date, sheets, pen } of ledgers) {
      const i = t >= C.harborPay ? 2 : t >= date + 0.21 ? 1 : 0;
      sheets.forEach((sheet, j) => { sheet.visible = i === j; });
      pen.visible = beat(t, date - 0.13, date + 0.66);
      const u = smooth(t, date - 0.13, date + 0.63);
      pen.position.set(mix(-0.22, 0.23, u), 0.016 + Math.sin(u * Math.PI * 8) * 0.02, 0.038);
      pen.rotation.z = Math.sin(u * Math.PI * 8) * 0.14;
    }
  };
  return [home, ocean, voyage, harbor];
}
