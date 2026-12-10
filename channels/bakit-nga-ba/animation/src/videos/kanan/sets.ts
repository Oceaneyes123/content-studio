import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { Batch, buildInteriorRoom, makeToonMaterial, NOINK, type StageSetHandle } from '../../engine';
import { C, durationSec, at as speechAt } from './PLAN';

const cube = new T.BoxGeometry();
const round = new RoundedBoxGeometry(1, 1, 1, 3, 0.14);
const ball = new T.SphereGeometry(1, 14, 10);
const cyl = new T.CylinderGeometry(1, 1, 1, 18);
const mix = T.MathUtils.lerp;
const clamp = T.MathUtils.clamp;
const progress = (t: number, a: number, b: number) => clamp((t - a) / Math.max(0.01, b - a), 0, 1);
const ease = (t: number, a: number, b: number) => T.MathUtils.smoothstep(t, a, Math.max(a + 0.01, b));
const within = (t: number, a: number, b: number) => t >= a && t < b;
const toon = (color: string) => makeToonMaterial({ color, blotch: 0.035 });
const flat = (color: string) => new T.MeshBasicMaterial({ color });
function at<O extends T.Object3D>(p: T.Object3D, o: O, x = 0, y = 0, z = 0): O {
  o.position.set(x, y, z); p.add(o); return o;
}
function mesh(p: T.Object3D, g: T.BufferGeometry, m: T.Material, x: number, y: number, z: number, w = 1, h = 1, d = 1) {
  const o = at(p, new T.Mesh(g, m), x, y, z);
  o.scale.set(w, h, d); o.castShadow = o.receiveShadow = true; return o;
}
function box(p: T.Object3D, m: T.Material, w: number, h: number, d: number, x: number, y: number, z: number, rounded = false) {
  return mesh(p, rounded ? round : cube, m, x, y, z, w, h, d);
}
function rod(p: T.Object3D, m: T.Material, a: T.Vector3, b: T.Vector3, radius = 0.018) {
  const o = mesh(p, cyl, m, 0, 0, 0, radius, a.distanceTo(b), radius);
  o.position.copy(a).add(b).multiplyScalar(0.5);
  o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize()); return o;
}
function relief(p: T.Object3D, points: number[][], material: T.Material, height = 0.075) {
  const shape = new T.Shape();
  points.forEach(([x, z], i) => i ? shape.lineTo(x, -z) : shape.moveTo(x, -z)); shape.closePath();
  const o = mesh(p, new T.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false }), material, 0, 0, 0);
  o.rotation.x = -Math.PI / 2; return o;
}

// Stopped conflict staging: 4.4 m centre to centre, 1.82 m between muzzle and bumper.
// Keep both vehicles inside the portrait overhead camera during the hypothetical conflict.
const CONFLICT_Z = 2.2;
// Coordinates are driver-relative: facing +Z, own right is -X, NOT screen-right.
// ponytail: projected red routes explain the hypothetical mistake; real vehicles never collide.
export function vehicleState(t: number) {
  const hook = t < C.past || t >= C.loop;
  const comparison = within(t, C.why, C.port);
  const encounter = within(t, C.return, C.payoff);
  const passing = progress(t, C.both, C.payoff);
  let x = hook || t >= C.decree ? -0.78 : 0.78;
  let z = mix(-0.65, 1, progress(t, 0, C.past));
  if (within(t, C.past, C.decree)) z = mix(-0.65, 1, progress(t, C.past, C.decree));
  if (comparison) { x = 0.78; z = mix(-1, 1, progress(t, C.why, C.port)); }
  if (encounter) z = t < C.both ? mix(-3.2, -CONFLICT_Z, ease(t, C.return, C.meeting)) : mix(-CONFLICT_Z, 0.15, passing);
  if (within(t, C.payoff, C.inherited)) z = mix(0.15, 0.45, progress(t, C.payoff, C.inherited));
  // The wide cut resets travel offscreen; continue forward through the final camera glide.
  if (t >= C.inherited) z = mix(-1.3, -0.65, progress(t, C.inherited, durationSec - 1 / 30));
  return {
    carX: x, carZ: z, modern: hook || t >= C.swap,
    carVisible: hook || within(t, C.past, C.decree) || comparison || t >= C.return,
    militaryVisible: comparison, militaryZ: mix(-1, 1, progress(t, C.why, C.port)),
    carriageVisible: within(t, C.animal, C.payoff), carriageX: 0.78,
    carriageZ: t < C.return ? 3.0 : t < C.both ? mix(3.6, CONFLICT_Z, ease(t, C.return, C.meeting)) : mix(CONFLICT_Z, -4.5, passing),
    passing, conflict: within(t, C.wrong, C.both), routes: within(t, C.return, C.clear),
  };
}

// Runnable without WebGL. Call after importing this module with the episode PLAN.
export function assertVehicleRoutes() {
  let minimumStoppedGap = Infinity;
  for (let frame = 0; frame <= Math.ceil(durationSec * 60); frame++) {
    const t = frame / 60, s = vehicleState(t);
    if (![s.carX, s.carZ, s.carriageX, s.carriageZ].every(Number.isFinite)) throw new Error('Nonfinite route');
    if (s.carVisible && within(t, C.past, C.decree) && s.carX !== 0.78) throw new Error('Historical left lane lost');
    if (s.carVisible && t >= C.return && s.carX !== -0.78) throw new Error('Own-right lane lost');
    if (s.conflict) {
      minimumStoppedGap = Math.min(minimumStoppedGap, s.carriageZ - s.carZ);
      if (s.carriageZ - s.carZ < 2) throw new Error('Unsafe stopped separation');
      const next = vehicleState(Math.min(t + 0.001, C.both - 0.000001));
      if (Math.abs(next.carZ - s.carZ) > 1e-8 || Math.abs(next.carriageZ - s.carriageZ) > 1e-8) throw new Error('Conflict vehicles must stop');
    }
    // Conservative physical envelopes include horse muzzle, carriage roof and car mirrors.
    if (s.carVisible && s.carriageVisible) {
      const lateralGap = Math.abs(s.carX - s.carriageX) - 0.55 - 0.54;
      const longitudinalGap = Math.max(s.carriageZ - 1.64 - (s.carZ + 0.86), s.carZ - 0.86 - (s.carriageZ + 1.10));
      if (lateralGap <= 0 && longitudinalGap <= 0) throw new Error('Vehicle envelopes overlap');
    }
    const forward = JSON.stringify(s);
    vehicleState(durationSec - t); // Reverse seeks must not modify subsequent evaluations.
    if (forward !== JSON.stringify(vehicleState(t))) throw new Error('State depends on seek order');
  }
  if (!Number.isFinite(minimumStoppedGap)) throw new Error('Conflict interval was never checked');
  return { minimumStoppedGap, lateralClearance: 1.56 - 0.55 - 0.54 };
}

function driver(p: T.Object3D, uniform = false) {
  const canvas = document.createElement('canvas'); canvas.width = 256; canvas.height = 256;
  const c = canvas.getContext('2d')!;
  c.lineWidth = 10; c.strokeStyle = '#281b31'; c.lineJoin = 'round';
  c.fillStyle = uniform ? '#697844' : '#e7c15c';
  c.beginPath(); c.roundRect(55, 151, 146, 100, 32); c.fill(); c.stroke();
  c.fillStyle = '#e4ae83'; c.beginPath(); c.ellipse(128, 105, 57, 67, -0.12, 0, Math.PI * 2); c.fill(); c.stroke();
  c.fillStyle = '#352330'; c.beginPath(); c.ellipse(125, 50, 62, 22, -0.15, Math.PI, Math.PI * 2); c.fill();
  if (uniform) { c.fillStyle = '#59653b'; c.fillRect(65, 31, 126, 30); c.strokeRect(65, 31, 126, 30); }
  c.fillStyle = '#281b31'; for (const x of [108, 149]) { c.beginPath(); c.arc(x, 104, 5, 0, Math.PI * 2); c.fill(); }
  c.beginPath(); c.arc(129, 128, 16, 0.15, Math.PI - 0.15); c.stroke();
  const map = new T.CanvasTexture(canvas); map.colorSpace = T.SRGBColorSpace;
  const card = mesh(p, new T.PlaneGeometry(0.33, 0.33), new T.MeshBasicMaterial({ map, transparent: true, alphaTest: 0.5, depthWrite: true, side: T.DoubleSide }), -0.16, 0.70, 0.335);
  card.layers.set(NOINK); return card;
}

function car(p: T.Object3D, paint: T.Material, old = false, military = false) {
  const group = at(p, new T.Group());
  const dark = toon('#302b39'), glass = toon('#477d91'), chrome = toon('#d5ddd5');
  box(group, paint, 0.93, 0.32, 1.55, 0, 0.40, 0, true);
  box(group, dark, 0.76, 0.065, 1.55, 0, 0.24, 0);
  box(group, glass, 0.72, 0.40, 0.73, 0, 0.72, -0.04, true);
  // Windshield face sits ahead of the opaque blue glass, below the roof.
  driver(group, military);
  box(group, paint, 0.81, 0.08, 0.86, 0, 0.96, -0.05, true);
  for (const x of [-0.37, 0.37]) {
    box(group, paint, 0.055, 0.41, 0.055, x, 0.72, 0.33);
    box(group, paint, 0.06, 0.40, 0.06, x, 0.72, -0.42);
    box(group, chrome, 0.10, 0.10, 0.13, x * 1.36, 0.69, 0.25, true);
    mesh(group, ball, flat('#ffe7ac'), x * 0.91, 0.44, 0.79, 0.105, 0.085, 0.035);
    box(group, flat('#cc514b'), 0.12, 0.085, 0.025, x, 0.44, -0.79);
  }
  box(group, chrome, 0.92, 0.06, 0.07, 0, 0.29, 0.80, true);
  box(group, dark, old ? 0.35 : 0.55, old ? 0.24 : 0.09, 0.025, 0, 0.44, 0.805, old);
  if (old) {
    box(group, paint, 0.57, 0.14, 0.57, 0, 0.59, 0.49, true);
    for (const x of [-0.43, 0.43]) box(group, paint, 0.20, 0.09, 1.48, x, 0.39, 0, true);
    for (let i = -2; i <= 2; i++) box(group, chrome, 0.017, 0.18, 0.026, i * 0.058, 0.44, 0.825);
  }
  const wheels: T.Group[] = [];
  for (const x of [-0.48, 0.48]) for (const z of [-0.50, 0.51]) {
    const wheel = at(group, new T.Group(), x, 0.22, z); wheels.push(wheel);
    mesh(wheel, cyl, dark, 0, 0, 0, 0.21, 0.12, 0.21).rotation.z = Math.PI / 2;
    mesh(wheel, cyl, chrome, Math.sign(x) * 0.067, 0, 0, 0.115, 0.014, 0.115).rotation.z = Math.PI / 2;
    box(wheel, dark, 0.02, 0.19, 0.025, Math.sign(x) * 0.077, 0, 0);
  }
  return { group, pose: (distance: number) => wheels.forEach(w => { w.rotation.x = distance / 0.21; }) };
}

function carriage(p: T.Object3D) {
  const group = at(p, new T.Group()); group.rotation.y = Math.PI;
  const wood = toon('#98562f'), dark = toon('#332a36'), cream = toon('#e8ce91'), coat = toon('#ad754a');
  box(group, wood, 0.84, 0.32, 0.90, 0, 0.57, -0.50, true);
  box(group, dark, 0.79, 0.27, 0.17, 0, 0.85, -0.91);
  box(group, cream, 1.02, 0.12, 1.04, 0, 1.39, -0.51, true);
  for (const x of [-0.43, 0.43]) for (const z of [-0.94, -0.06]) box(group, wood, 0.04, 0.65, 0.04, x, 1.05, z);
  driver(group).position.set(-0.14, 1.02, -0.16);
  const wheels: T.Group[] = [];
  for (const x of [-0.48, 0.48]) for (const z of [-0.81, -0.19]) {
    const wheel = at(group, new T.Group(), x, 0.29, z); wheels.push(wheel);
    const tire = mesh(wheel, new T.TorusGeometry(0.25, 0.035, 8, 20), dark, 0, 0, 0); tire.rotation.y = Math.PI / 2;
    for (let i = 0; i < 6; i++) {
      const spoke = box(wheel, cream, 0.035, 0.48, 0.025, 0, 0, 0); spoke.rotation.x = i * Math.PI / 6;
    }
  }
  for (const x of [-0.29, 0.29]) rod(group, wood, new T.Vector3(x, 0.52, -0.1), new T.Vector3(x, 0.57, 1.04), 0.025);
  mesh(group, ball, coat, 0, 0.81, 0.91, 0.23, 0.31, 0.50);
  const neck = mesh(group, ball, coat, 0, 1.10, 1.25, 0.18, 0.36, 0.20); neck.rotation.x = -0.35;
  mesh(group, ball, coat, 0, 1.35, 1.45, 0.18, 0.19, 0.28);
  mesh(group, ball, dark, 0, 1.28, 1.64, 0.15, 0.11, 0.10);
  for (const x of [-0.11, 0.11]) {
    mesh(group, ball, coat, x, 1.56, 1.35, 0.05, 0.14, 0.055);
    mesh(group, ball, flat('#221b2b'), x * 1.57, 1.40, 1.47, 0.025, 0.03, 0.035);
    rod(group, dark, new T.Vector3(x, 1.29, 1.62), new T.Vector3(x * 2.1, 0.98, -0.04), 0.008);
  }
  for (let i = 0; i < 7; i++) mesh(group, ball, dark, 0, 1.23 - i * 0.065, 1.13 - i * 0.035, 0.055, 0.08, 0.06);
  const legs: T.Group[] = [];
  for (const x of [-0.16, 0.16]) for (const z of [0.61, 1.15]) {
    const leg = at(group, new T.Group(), x, 0.77, z); legs.push(leg);
    box(leg, coat, 0.075, 0.68, 0.08, 0, -0.34, 0, true);
    box(leg, dark, 0.095, 0.09, 0.14, 0, -0.72, 0.025, true);
  }
  const tail = rod(group, dark, new T.Vector3(0, 0.98, 0.44), new T.Vector3(0, 0.64, 0.26), 0.045);
  return { group, pose: (distance: number, moving: boolean) => {
    wheels.forEach(w => { w.rotation.x = distance / 0.25; });
    legs.forEach((leg, i) => { leg.rotation.x = moving ? Math.sin(distance * 9 + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.38 : 0; });
    tail.rotation.z = moving ? Math.sin(distance * 5) * 0.14 : 0;
  } };
}

function arrow(p: T.Object3D, color: string, x: number, z: number, direction: number, dashed = false) {
  const g = at(p, new T.Group(), x, 0.027, z); g.rotation.y = direction > 0 ? 0 : Math.PI;
  const material = flat(color);
  // relief() negates its second coordinate internally, so these +Z values put the apex at +Z.
  if (dashed) for (let i = 0; i < 5; i++) box(g, material, 0.105, 0.014, 0.17, 0, 0, -0.85 + i * 0.26);
  else box(g, material, 0.12, 0.014, 1.13, 0, 0, -0.285);
  relief(g, [[-0.29, 0.28], [0, 0.72], [0.29, 0.28]], material, 0.015);
  return g;
}

export function buildSets(): StageSetHandle[] {
  const [street, office, port, network] = ['street', 'office', 'port', 'network'].map((id): StageSetHandle => ({ id, group: new T.Group(), practicals: [], sockets: {} }));
  const dark = toon('#393443'), cream = toon('#ebd9ac'), wood = toon('#965e41'), teal = toon('#368f91'), red = toon('#bc5f50'), brass = toon('#d3aa5b');
  const b = new Batch();
  b.box(toon('#b8b39c'), 30, 0.18, 45, 0, -0.17, -9);
  const asphalt = toon('#646777');
  b.box(asphalt, 3.2, 0.07, 40, 0, -0.035, -8);
  b.box(asphalt, 20, 0.065, 2.8, 0, -0.04, -3.1);
  for (const x of [-1.82, 1.82]) b.box(cream, 0.42, 0.13, 35, x, -0.015, -9);
  for (let z = -22; z < 8; z += 1.5) if (z < -4.7 || z > -1.5) b.box(cream, 0.045, 0.006, 0.55, 0, 0.004, z);
  // Buildings are behind the junction. No foreground facade crosses the supplied portrait cameras.
  for (const side of [-1, 1]) for (let i = 0; i < 7; i++) {
    const x = side * 4.1, z = -5.8 - i * 2.9, h = 2.4 + i % 3 * 0.5;
    const wall = [cream, teal, red, toon('#cba760')][i % 4];
    b.box(wall, 3.5, h, 2.6, x, h / 2, z);
    b.box(wood, 3.65, 0.15, 2.75, x, h - 0.25, z);
    b.box(cream, 3.62, 0.17, 2.65, x, 0.12, z);
    for (const dx of [-0.95, 0, 0.95]) {
      b.box(wood, 0.62, 0.92, 0.07, x + dx, 1.75, z + 1.34);
      b.box(toon('#4c6e80'), 0.48, 0.72, 0.04, x + dx, 1.75, z + 1.39);
      b.box(cream, 0.65, 0.07, 0.15, x + dx, 1.31, z + 1.4);
      b.box(cream, 0.035, 0.72, 0.04, x + dx, 1.75, z + 1.42);
    }
    b.box(dark, 0.67, 1.08, 0.08, x, 0.54, z + 1.34);
    for (const s of [-1, 1]) {
      const roof = box(street.group, red, 2.05, 0.12, 2.95, x + s * 0.85, h + 0.32, z); roof.rotation.z = -s * 0.36;
    }
    if (i < 3) {
      b.box(wood, 2.1, 0.08, 0.56, x, 1.30, z + 1.58);
      for (let j = -4; j <= 4; j++) b.box(cream, 0.035, 0.47, 0.035, x + j * 0.22, 1.57, z + 1.82);
      b.box(wood, 2.1, 0.05, 0.05, x, 1.82, z + 1.82);
    }
  }
  b.flush(street.group);
  const modern = car(street.group, toon('#e8ae42'));
  const old = car(street.group, toon('#327d91'), true);
  const military = car(street.group, toon('#6b7748'), true, true);
  const horse = carriage(street.group);
  const heading = arrow(street.group, '#ffe6a6', 0.78, 0.15, 1);
  const armyHeading = arrow(street.group, '#b5d5a3', -0.78, 0.15, 1);
  const correct = [arrow(street.group, '#9fe6b3', -0.78, 0.15, 1), arrow(street.group, '#9fe6b3', 0.78, 0.15, -1)];
  const wrong = [arrow(street.group, '#f16a62', -0.78, -0.10, 1, true), arrow(street.group, '#f16a62', -0.78, 1.25, -1, true)];
  street.sockets.car = modern.group; street.sockets.carriage = horse.group;
  street.onTick = (t) => {
    const s = vehicleState(t);
    heading.visible = within(t, C.same, C.decree) || within(t, C.military, C.port);
    armyHeading.visible = within(t, C.american, C.port) || t < C.past || t >= C.payoff;
    modern.group.visible = s.carVisible && s.modern; old.group.visible = s.carVisible && !s.modern;
    for (const c of [modern, old]) { c.group.position.set(s.carX, 0, s.carZ); c.pose(s.carZ); }
    military.group.visible = s.militaryVisible; military.group.position.set(-0.78, 0, s.militaryZ); military.pose(s.militaryZ);
    horse.group.visible = s.carriageVisible; horse.group.position.set(s.carriageX, 0, s.carriageZ);
    horse.pose(-s.carriageZ, within(t, C.return, C.meeting) || within(t, C.both, C.payoff));
    correct.forEach(a => { a.visible = s.routes && !s.conflict; }); wrong.forEach(a => { a.visible = s.conflict; });
  };

  const { batch: room } = buildInteriorRoom(office.group, office.practicals, {
    width: 7.8, depth: 5.2, height: 3.8, origin: [0, 0, 0], wallColor: '#d9e0ce', dadoColor: '#7a5745',
    pendantLampPos: [-2.7, 3.15, -1.5], pendantColor: '#fff3d8', pendantIntensity: 0.55,
  });
  room.box(wood, 1.48, 0.10, 0.86, 0.10, 0.87, -0.04);
  for (const x of [-0.51, 0.71]) for (const z of [-0.35, 0.28]) room.box(dark, 0.085, 0.83, 0.085, x, 0.415, z);
  for (const x of [-2.12, -0.88]) room.box(wood, 0.09, 1.35, 0.34, x, 0.675, -2.30);
  room.box(wood, 1.30, 0.07, 0.34, -1.5, 1.32, -2.30);
  room.box(wood, 1.30, 0.22, 0.34, -1.5, 0.11, -2.30);
  for (let i = 0; i < 5; i++) room.box(i % 2 ? teal : red, 0.16, 0.40 + i % 3 * 0.08, 0.26, -1.9 + i * 0.19, 0.75 + i % 3 * 0.08, -2.30);
  room.flush(office.group);
  const document = at(office.group, new T.Group(), 0.12, 0.932, 0.01);
  box(document, cream, 0.68, 0.012, 0.65, 0, 0, 0);
  const ink = flat('#635263');
  for (let i = 0; i < 6; i++) box(document, ink, i === 5 ? 0.32 : 0.50, 0.004, 0.009, i === 5 ? -0.08 : 0, 0.009, -0.23 + i * 0.056);
  mesh(document, cyl, red, -0.21, 0.017, 0.22, 0.060, 0.012, 0.060);
  const signature = at(document, new T.Group());
  const strokes = Array.from({ length: 14 }, (_, i) => {
    const o = box(signature, ink, 0.024, 0.004, 0.009, -0.07 + i * 0.021, 0.009, 0.18 + Math.sin(i * 1.7) * 0.017);
    o.rotation.y = Math.cos(i * 1.7) * 0.8; return o;
  });
  const hand = at(document, new T.Group());
  const pen = rod(hand, dark, new T.Vector3(0, 0.012, 0), new T.Vector3(0.13, 0.27, 0.06), 0.014);
  mesh(hand, ball, toon('#dfad86'), 0.083, 0.17, 0.041, 0.069, 0.06, 0.07);
  rod(hand, cream, new T.Vector3(0.11, 0.18, 0.04), new T.Vector3(0.38, 0.26, 0.14), 0.067);
  const highlight = box(document, brass, 0.54, 0.006, 0.055, 0, 0.006, 0.05);
  // Original stamped horse-and-cart silhouette. No lettering on the document.
  const animalStamp = at(document, new T.Group(), 0.02, 0.014, -0.12);
  box(animalStamp, ink, 0.13, 0.005, 0.08, -0.13, 0, 0.01);
  for (const x of [-0.18, -0.08]) mesh(animalStamp, cyl, ink, x, 0, 0.075, 0.032, 0.006, 0.032);
  box(animalStamp, ink, 0.10, 0.005, 0.012, -0.04, 0, 0.015);
  mesh(animalStamp, ball, ink, 0.075, 0, -0.01, 0.075, 0.004, 0.035);
  box(animalStamp, ink, 0.022, 0.005, 0.065, 0.125, 0, -0.048);
  mesh(animalStamp, ball, ink, 0.15, 0, -0.075, 0.040, 0.004, 0.022);
  for (const x of [0.03, 0.115]) box(animalStamp, ink, 0.012, 0.005, 0.07, x, 0, 0.035);
  office.sockets.document = document; office.sockets.pen = pen;
  office.onTick = (t) => {
    const start = speechAt('nilagdaan ni Pangulong'), end = speechAt('ang utos na ilipat');
    const u = progress(t, start, end - 0.2);
    hand.visible = within(t, start - 0.3, end);
    const lift = 0.14 * (1 - ease(t, start - 0.3, start)) + 0.24 * ease(t, end - 0.2, end);
    hand.position.set(-0.07 + u * 0.28, lift, 0.18 + Math.sin(u * 13 * 1.7) * 0.017);
    strokes.forEach((s, i) => { s.visible = u >= (i + 1) / strokes.length; });
    highlight.visible = within(t, C.twist, C.return);
    animalStamp.visible = t >= C.twist;
    highlight.scale.x = mix(0.01, 1, ease(t, C.animal - 0.2, C.animal + 0.5));
  };

  const dock = new Batch();
  dock.box(toon('#b5aa92'), 7, 0.38, 7, 0, -0.19, 0.3);
  dock.box(flat('#449aac'), 45, 0.08, 35, 0, -0.32, -12);
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 3.3;
    dock.box(i % 2 ? teal : cream, 2.8, 1.8, 2.0, x, 0.9, -4.5);
    dock.box(red, 3, 0.16, 2.2, x, 1.86, -4.5);
    dock.box(dark, 1.25, 1.25, 0.06, x, 0.625, -3.47);
  }
  dock.box(brass, 0.18, 3.7, 0.2, -1.62, 1.85, -0.85);
  dock.box(brass, 1.66, 0.19, 0.25, -0.79, 3.63, -0.85);
  for (let i = 0; i < 5; i++) dock.box(wood, 0.45, 0.39, 0.45, 1.8 + i % 2 * 0.48, 0.195 + Math.floor(i / 2) * 0.39, -1.7);
  dock.flush(port.group);
  const ship = at(port.group, new T.Group(), -2.0, -0.19, -3.5);
  box(ship, dark, 3.8, 0.52, 1.05, 0, 0.13, 0, true);
  box(ship, wood, 3.4, 0.10, 0.95, 0, 0.43, 0);
  box(ship, cream, 0.85, 0.69, 0.82, -0.95, 0.81, 0, true);
  box(ship, red, 0.27, 0.57, 0.27, -0.85, 1.40, 0);
  for (const x of [-1.18, -0.82]) box(ship, teal, 0.22, 0.23, 0.025, x, 0.88, 0.424);
  const cargo = car(port.group, toon('#427e9e'), true);
  port.sockets.cargo = cargo.group;
  const ropes = [-1, 1].flatMap(x => [-1, 1].map(z => ({ x: x * 0.38, z: z * 0.49, o: mesh(port.group, cyl, dark, 0, 0, 0, 0.012, 1, 0.012) })));
  mesh(port.group, ball, dark, 0.02, 3.56, -0.85, 0.085, 0.085, 0.085);
  port.onTick = (t) => {
    const u = ease(t, C.port + 0.15, C.cheaper + 0.65);
    cargo.group.position.set(0, mix(1.75, 0, u), -0.85); cargo.pose(0);
    for (const r of ropes) {
      const a = new T.Vector3(0.02, 3.56, -0.85);
      const b = new T.Vector3(r.x, cargo.group.position.y + 0.39, -0.85 + r.z);
      r.o.position.copy(a).add(b).multiplyScalar(0.5); r.o.scale.y = a.distanceTo(b);
      r.o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.sub(a).normalize());
    }
    ship.rotation.z = Math.sin(t * 1.6) * 0.008;
  };

  // An unlabeled relief diagram, not a fourth town. Rotated so Luzon reads at the top of frame.
  // Scaled to stay inside the parent's two portrait network cameras at 5.7 m and 7.8 m.
  const map = at(network.group, new T.Group()); map.scale.setScalar(0.52); map.rotation.y = Math.PI;
  box(map, flat('#4c9dac'), 4.4, 0.10, 7.0, 0, -0.13, 0);
  const land = toon('#b8c988');
  relief(map, [[-0.6,-3.25], [0.12,-3.3], [0.42,-2.7], [0.13,-2.22], [0.46,-1.78], [0.07,-1.32], [-0.12,-1.8], [-0.57,-1.97], [-0.92,-2.6]], land);
  relief(map, [[-0.43,-1.22], [-0.1,-1.35], [0.08,-0.98], [-0.23,-0.65], [-0.5,-0.83]], land);
  relief(map, [[-0.62,-0.42], [-0.8,0.1], [-1.15,0.63], [-1.52,1.4], [-1.68,1.27], [-1.38,0.36], [-0.93,-0.32]], land);
  relief(map, [[0.03,-0.6], [0.61,-0.68], [0.83,-0.3], [0.54,-0.12], [0.06,-0.18]], land);
  relief(map, [[0.16,0.02], [0.49,0.10], [0.55,0.83], [0.30,1.1], [0.13,0.53]], land);
  relief(map, [[0.92,-0.55], [1.21,-0.57], [1.35,0.18], [1.08,0.53], [0.87,0.03]], land);
  relief(map, [[0.52,1.10], [1.17,0.83], [1.68,1.23], [1.59,1.89], [1.87,2.3], [1.44,2.77], [0.92,2.5], [0.63,2.14], [0.02,2.2], [-0.38,1.85], [0.13,1.65]], land);
  const dots: { o: T.Mesh; x: number; z: number; direction: number; phase: number }[] = [];
  for (const [i, [x, z]] of [[-0.22,-2.47], [0.36,-0.38], [1.07,1.77]].entries()) {
    box(map, dark, 0.18, 0.012, 0.70, x, 0.087, z);
    box(map, dark, 0.64, 0.013, 0.16, x, 0.088, z);
    for (const direction of [-1, 1]) dots.push({ o: mesh(map, ball, flat(direction > 0 ? '#ffe6a6' : '#f7f6ed'), 0, 0.125, 0, 0.042, 0.035, 0.06), x, z, direction, phase: i * 0.21 });
  }
  network.sockets.map = map;
  network.onTick = (t) => {
    for (const d of dots) {
      const u = ((t - C.nationwide) * 0.32 + d.phase) % 1;
      const positive = (u + 1) % 1;
      d.o.position.set(d.x - d.direction * 0.045, 0.125, d.z + d.direction * mix(-0.30, 0.30, positive));
    }
  };
  return [street, office, port, network];
}
