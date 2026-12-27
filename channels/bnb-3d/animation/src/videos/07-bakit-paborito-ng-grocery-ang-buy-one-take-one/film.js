import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {applyAppearance} from '../../characters/appearance.js';
import appearance from './appearance.json';
import {CamPath} from './camPath.js';

const {lerp, clamp, smoothstep} = THREE.MathUtils;
const tau = Math.PI * 2;
const up = new THREE.Vector3(0, 1, 0);
const sphere = new THREE.SphereGeometry(1, 18, 14);

// ---- PALETTE ----
const navy = '#162d48';
const teal = '#0f6e74';
const promoYellow = '#ffd13b';
const promoRed = '#d9323f';
const mint = '#27ae7a';
const orange = '#f27d24';
const purple = '#7c4ab8';
const cream = '#fff7e6';
const warmWood = '#c8925c';
const steel = '#9fb0bf';
const skinLight = '#d89566';
const skinWarm = '#c47c50';
const skinDeep = '#b56e43';

// ---- MEASURED SHOT TIMELINE (locked to jesse/narration.wav 74.5494s) ----
// Continuous camera glides bridge adjacent shots inside each world seamlessly!
const T = {
  hook: 0.0,
  shelf_slow: 6.18,
  title: 11.66,
  items: 15.62,
  grab_two: 19.4,
  myth: 24.88,
  truth: 30.12,
  anchor_title: 33.98,
  anchor_50: 35.74,
  anchor_b1t1: 44.92,
  stock_title: 48.38,
  stock_expiry: 51.04,
  benta_cash: 59.12,
  pantry_block: 63.42,
  resolve: 67.94,
  loop: 73.56,
  end: 74.5494,
};

function mat(color, options = {}) {
  return new THREE.MeshStandardMaterial({color, roughness: 0.66, ...options});
}

function addMesh(parent, geometry, surface, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(geometry, surface);
  o.position.set(x, y, z);
  parent.add(o);
  return o;
}

function group(parent, x = 0, y = 0, z = 0) {
  const o = new THREE.Group();
  o.position.set(x, y, z);
  parent.add(o);
  return o;
}

function box(parent, surface, w, h, d, x = 0, y = 0, z = 0, r = 0.03) {
  return addMesh(parent, new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w * 0.4, h * 0.4, d * 0.4)), surface, x, y, z);
}

function oval(parent, surface, w, h, d, x = 0, y = 0, z = 0) {
  const o = addMesh(parent, sphere, surface, x, y, z);
  o.scale.set(w, h, d);
  return o;
}

function cyl(parent, surface, rt, rb, h, x = 0, y = 0, z = 0, seg = 24) {
  return addMesh(parent, new THREE.CylinderGeometry(rt, rb, h, seg), surface, x, y, z);
}

function tube(parent, surface, radius, pts) {
  const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)));
  return addMesh(parent, new THREE.TubeGeometry(curve, 18, radius, 8, false), surface);
}

function ring(parent, surface, radius, thickness, x = 0, y = 0, z = 0, arc = tau) {
  const o = addMesh(parent, new THREE.TorusGeometry(radius, thickness, 10, 36, arc), surface, x, y, z);
  o.rotation.x = -Math.PI / 2;
  return o;
}

function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

function card(parent, w, h, x, y, z, paint, {transparent = true, doubleSide = false} = {}) {
  const c = document.createElement('canvas');
  c.width = 768;
  c.height = Math.max(96, Math.round(768 * h / w));
  paint(c.getContext('2d'), c.width, c.height);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return addMesh(
    parent,
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({map: tex, transparent, side: doubleSide ? THREE.DoubleSide : THREE.FrontSide}),
    x, y, z,
  );
}

function badgeCard(parent, w, h, x, y, z, bg, fg, line1, line2 = '', border = '') {
  const root = group(parent, x, y, z);
  if (border) box(root, mat(border, {roughness: 0.4}), w + 0.055, h + 0.055, 0.04, 0, 0, -0.02, 0.055);
  card(root, w, h, 0, 0, 0.01, (ctx, cw, ch) => {
    ctx.fillStyle = bg;
    roundedRect(ctx, 10, 10, cw - 20, ch - 20, 40);
    if (border) {
      ctx.strokeStyle = border;
      ctx.lineWidth = 18;
      ctx.stroke();
    }
    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (line2) {
      ctx.font = `900 ${Math.round(ch * 0.34)}px Arial`;
      ctx.fillText(line1, cw / 2, ch * 0.36, cw - 56);
      ctx.font = `900 ${Math.round(ch * 0.25)}px Arial`;
      ctx.fillText(line2, cw / 2, ch * 0.70, cw - 56);
    } else {
      ctx.font = `900 ${Math.round(ch * 0.38)}px Arial`;
      ctx.fillText(line1, cw / 2, ch * 0.52, cw - 56);
    }
  });
  return root;
}

function easeInOut(t) {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function easeOutBack(t) {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  const x = clamp(t, 0, 1) - 1;
  return 1 + c3 * x * x * x + c1 * x * x;
}

function popIn(obj, t, start = 0, dur = 0.28, targetScale = 1) {
  const p = clamp((t - start) / dur, 0, 1);
  obj.visible = p > 0;
  obj.scale.setScalar(Math.max(0.001, easeOutBack(p) * targetScale));
  return p;
}

function segProgress(t, a, b) {
  return easeInOut(clamp((t - a) / Math.max(0.01, b - a), 0, 1));
}

function setLighting(scene, bg, keyColor = '#fff6e8', rimColor = '#a8e4ff', groundColor = '#6b7e96', hemi = 2.0) {
  scene.background = new THREE.Color(bg);
  scene.add(new THREE.HemisphereLight('#ffffff', groundColor, hemi));
  const key = new THREE.DirectionalLight(keyColor, 2.25);
  key.position.set(-4.5, 7.2, 5.5);
  scene.add(key);
  const rim = new THREE.DirectionalLight(rimColor, 1.15);
  rim.position.set(5.2, 4.2, -4.5);
  scene.add(rim);
  return scene;
}

// ---- REUSABLE PROPS ----
function shampooBottle(parent, {
  color = '#2c8bc9', capColor = '#ffffff', brand = 'SILI+', accent = promoYellow,
  duo = false, tag50 = false, expBadge = false, price = '', scale = 1,
} = {}) {
  const root = group(parent);
  root.scale.setScalar(scale);
  const offsets = duo ? [-0.21, 0.21] : [0];
  offsets.forEach((ox) => {
    const b = group(root, ox, 0, 0);
    box(b, mat(color, {roughness: 0.34, metalness: 0.08}), 0.36, 0.68, 0.20, 0, 0.34, 0, 0.075);
    oval(b, mat(color, {roughness: 0.32}), 0.16, 0.09, 0.10, 0, 0.69, 0);
    cyl(b, mat(capColor, {roughness: 0.35}), 0.055, 0.062, 0.09, 0, 0.77, 0);
    cyl(b, mat(capColor, {roughness: 0.3}), 0.032, 0.032, 0.07, 0, 0.84, 0);
    box(b, mat(capColor, {roughness: 0.3}), 0.065, 0.04, 0.15, 0, 0.88, 0.04, 0.015);
    card(b, 0.29, 0.42, 0, 0.34, 0.105, (ctx, w, h) => {
      ctx.fillStyle = '#fffdf7';
      roundedRect(ctx, 14, 14, w - 28, h - 28, 30);
      ctx.fillStyle = accent;
      ctx.fillRect(14, h * 0.62, w - 28, h * 0.22);
      ctx.fillStyle = navy;
      ctx.textAlign = 'center';
      ctx.font = '900 112px Arial';
      ctx.fillText(brand, w / 2, h * 0.36, w - 40);
      ctx.fillStyle = color;
      ctx.font = 'bold 58px Arial';
      ctx.fillText('SHAMPOO', w / 2, h * 0.54, w - 40);
      if (price) {
        ctx.fillStyle = navy;
        ctx.font = '900 72px Arial';
        ctx.fillText(price, w / 2, h * 0.75, w - 40);
      }
    });
  });

  if (duo) {
    box(root, mat(promoYellow, {roughness: 0.42}), 0.82, 0.15, 0.24, 0, 0.23, 0, 0.025);
    card(root, 0.76, 0.145, 0, 0.23, 0.125, (ctx, w, h) => {
      ctx.fillStyle = promoYellow;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = promoRed;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '900 74px Arial';
      ctx.fillText('BUY 1 TAKE 1', w / 2, h * 0.52, w - 32);
    });
    const flag = group(root, 0.34, 0.62, 0.14);
    flag.rotation.z = -0.18;
    badgeCard(flag, 0.38, 0.16, 0, 0, 0, promoRed, '#ffffff', 'LIBRE!');
  }
  if (tag50) {
    const t = group(root, 0.17, 0.56, 0.14);
    t.rotation.z = 0.22;
    badgeCard(t, 0.42, 0.18, 0, 0, 0, promoRed, '#ffffff', '50% OFF');
  }
  if (expBadge) {
    const e = group(root, 0, 0.50, 0.15);
    e.rotation.z = -0.1;
    badgeCard(e, 0.48, 0.15, 0, 0, 0, orange, '#162230', 'EXP: SOON');
  }
  return root;
}

function soapPack(parent, {duo = true, scale = 1} = {}) {
  const root = group(parent);
  root.scale.setScalar(scale);
  (duo ? [-0.21, 0.21] : [0]).forEach((ox) => {
    const b = group(root, ox, 0, 0);
    box(b, mat('#30a56b', {roughness: 0.45}), 0.36, 0.50, 0.20, 0, 0.25, 0, 0.04);
    card(b, 0.31, 0.40, 0, 0.26, 0.104, (ctx, w, h) => {
      ctx.fillStyle = '#effff5';
      roundedRect(ctx, 16, 16, w - 32, h - 32, 32);
      ctx.fillStyle = '#1f7a4d';
      ctx.textAlign = 'center';
      ctx.font = '900 105px Arial';
      ctx.fillText('SABON', w / 2, h * 0.42, w - 40);
      ctx.fillStyle = '#30a56b';
      ctx.font = 'bold 62px Arial';
      ctx.fillText('FRESH', w / 2, h * 0.68, w - 40);
    });
  });
  if (duo) {
    box(root, mat(promoYellow, {roughness: 0.4}), 0.82, 0.13, 0.24, 0, 0.16, 0, 0.02);
    card(root, 0.76, 0.125, 0, 0.16, 0.125, (ctx, w, h) => {
      ctx.fillStyle = promoYellow;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = promoRed;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '900 72px Arial';
      ctx.fillText('BUY 1 TAKE 1', w / 2, h * 0.52, w - 32);
    });
  }
  return root;
}

function coffeePack(parent, {duo = true, scale = 1} = {}) {
  const root = group(parent);
  root.scale.setScalar(scale);
  (duo ? [-0.20, 0.20] : [0]).forEach((ox) => {
    const b = group(root, ox, 0, 0);
    cyl(b, mat('#593320', {roughness: 0.36}), 0.155, 0.165, 0.46, 0, 0.23, 0);
    cyl(b, mat('#d1392d', {roughness: 0.32}), 0.145, 0.15, 0.11, 0, 0.50, 0);
    card(b, 0.27, 0.24, 0, 0.24, 0.164, (ctx, w, h) => {
      ctx.fillStyle = '#fff3d6';
      roundedRect(ctx, 10, 10, w - 20, h - 20, 26);
      ctx.fillStyle = '#593320';
      ctx.textAlign = 'center';
      ctx.font = '900 112px Arial';
      ctx.fillText('KAPE', w / 2, h * 0.52, w - 32);
      ctx.fillStyle = '#d1392d';
      ctx.font = 'bold 58px Arial';
      ctx.fillText('CLASSIC', w / 2, h * 0.80, w - 32);
    });
  });
  if (duo) {
    box(root, mat(promoYellow, {roughness: 0.4}), 0.78, 0.125, 0.36, 0, 0.12, 0, 0.025);
    card(root, 0.72, 0.12, 0, 0.12, 0.185, (ctx, w, h) => {
      ctx.fillStyle = promoYellow;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = promoRed;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '900 68px Arial';
      ctx.fillText('BUY 1 TAKE 1', w / 2, h * 0.52, w - 32);
    });
  }
  return root;
}

function basketProp(parent, color = promoRed, scale = 1) {
  const root = group(parent);
  root.scale.setScalar(scale);
  box(root, mat(color, {roughness: 0.48}), 0.88, 0.40, 0.58, 0, 0.20, 0, 0.05);
  box(root, mat('#ffffff', {roughness: 0.4}), 0.72, 0.05, 0.44, 0, 0.39, 0, 0.01);
  box(root, mat('#1d2733', {roughness: 0.45}), 0.94, 0.05, 0.64, 0, 0.41, 0, 0.02);
  for (let i = -2; i <= 2; i++) {
    box(root, mat('#9e1f2a', {roughness: 0.5}), 0.06, 0.22, 0.03, i * 0.16, 0.20, 0.295, 0.01);
  }
  tube(root, mat('#1d2733'), 0.03, [[-0.36, 0.42, 0], [-0.28, 0.76, 0], [0.28, 0.76, 0], [0.36, 0.42, 0]]);
  return root;
}

function cartProp(parent, color = promoRed, scale = 1) {
  const root = group(parent);
  root.scale.setScalar(scale);
  const metal = mat('#aebfcc', {metalness: 0.5, roughness: 0.34});
  box(root, metal, 0.68, 0.04, 0.92, 0, 0.46, 0, 0.01);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      cyl(root, metal, 0.022, 0.022, 0.42, sx * 0.30, 0.25, sz * 0.38, 12);
      const w = cyl(root, mat('#252d38'), 0.09, 0.09, 0.045, sx * 0.30, 0.09, sz * 0.38, 14);
      w.rotation.z = Math.PI / 2;
      cyl(root, metal, 0.018, 0.018, 0.44, sx * 0.32, 0.69, sz * 0.44, 12);
    }
    for (const y of [0.60, 0.76, 0.91]) box(root, metal, 0.022, 0.022, 0.90, sx * 0.33, y, 0, 0.006);
  }
  for (const sz of [-1, 1]) {
    for (const y of [0.60, 0.76, 0.91]) box(root, metal, 0.68, 0.022, 0.022, 0, y, sz * 0.44, 0.006);
  }
  const bar = cyl(root, mat(color), 0.034, 0.034, 0.74, 0, 1.01, -0.52, 16);
  bar.rotation.z = Math.PI / 2;
  for (const sx of [-1, 1]) tube(root, metal, 0.02, [[sx * 0.33, 0.91, -0.44], [sx * 0.33, 1.01, -0.52]]);
  return root;
}

function anchorIcon(parent, color = promoYellow, scale = 1) {
  const root = group(parent);
  root.scale.setScalar(scale);
  const m = mat(color, {roughness: 0.26, metalness: 0.58});
  addMesh(root, new THREE.TorusGeometry(0.14, 0.045, 10, 28), m, 0, 0.52, 0);
  cyl(root, m, 0.055, 0.065, 0.92, 0, 0.0, 0);
  box(root, m, 0.54, 0.085, 0.085, 0, 0.26, 0, 0.03);
  const arc = addMesh(root, new THREE.TorusGeometry(0.38, 0.06, 12, 32, Math.PI * 0.92), m, 0, -0.14, 0);
  arc.rotation.z = -Math.PI * 0.96;
  for (const s of [-1, 1]) {
    const tip = addMesh(root, new THREE.ConeGeometry(0.095, 0.20, 10), m, s * 0.37, -0.04, 0);
    tip.rotation.z = s * -0.5;
  }
  return root;
}

function shelfUnit(parent, {w = 2.6, tiers = 3, x = 0, y = 0, z = 0, frameColor = '#274961'} = {}) {
  const root = group(parent, x, y, z);
  const frame = mat(frameColor, {roughness: 0.55});
  const board = mat('#f3f6f8', {roughness: 0.55});
  box(root, frame, w, 2.5, 0.08, 0, 1.25, -0.34, 0.01);
  for (const sx of [-1, 1]) box(root, frame, 0.11, 2.52, 0.72, sx * (w / 2 - 0.05), 1.26, -0.02, 0.02);
  const ys = tiers === 3 ? [0.42, 1.15, 1.88] : [0.55, 1.45];
  ys.forEach((sy) => {
    box(root, board, w - 0.08, 0.07, 0.70, 0, sy, 0.0, 0.015);
    box(root, mat(promoYellow, {roughness: 0.45}), w - 0.10, 0.085, 0.02, 0, sy - 0.02, 0.355, 0.006);
  });
  return {root, ys};
}

function groceryBag(parent, color = '#e6c38d', scale = 1) {
  const root = group(parent);
  root.scale.setScalar(scale);
  box(root, mat(color, {roughness: 0.85}), 0.62, 0.68, 0.38, 0, 0.34, 0, 0.03);
  for (const sz of [-0.14, 0.14]) {
    tube(root, mat('#9e6c39'), 0.02, [[-0.16, 0.66, sz], [-0.12, 0.90, sz], [0.12, 0.90, sz], [0.16, 0.66, sz]]);
  }
  // Peeking tops of shampoo + soap inside
  cyl(root, mat('#2c8bc9'), 0.11, 0.11, 0.24, -0.12, 0.72, 0);
  box(root, mat('#30a56b'), 0.20, 0.18, 0.14, 0.14, 0.70, 0, 0.02);
  return root;
}

// Reusable stylized rounded character wired to applyAppearance()
function character(parent, {
  id, shirtColor = teal, pantsColor = '#27384d', skinColor = skinLight, blush = false, x = 0, z = 0,
} = {}) {
  const root = group(parent, x, 0, z);
  const skinMat = mat(skinColor);
  const shirt = mat(shirtColor);
  const pants = mat(pantsColor);
  const dark = mat('#2e202c');
  const white = mat('#fffaf0');

  const legs = [-1, 1].map(side => {
    const leg = group(root, side * 0.17, 0.58, 0);
    cyl(leg, pants, 0.135, 0.115, 0.55, 0, -0.27, 0);
    oval(leg, mat('#242936'), 0.14, 0.08, 0.21, 0, -0.505, 0.06);
    return leg;
  });

  oval(root, shirt, 0.49, 0.58, 0.29, 0, 0.91, 0);
  ring(root, mat(shirtColor), 0.19, 0.04, 0, 1.38, 0.03);
  cyl(root, skinMat, 0.145, 0.165, 0.22, 0, 1.47, 0.02);

  const head = group(root, 0, 1.88, 0.04);
  oval(head, skinMat, 0.555, 0.508, 0.502, 0, 0, 0);
  const hair = applyAppearance(head, appearance, id);

  const eyes = [], brows = [], pupils = [];
  for (const side of [-1, 1]) {
    oval(head, skinMat, 0.112, 0.14, 0.08, side * 0.525, -0.008, -0.01);
    const eye = group(head, side * 0.188, 0.06, 0.461);
    eye.rotation.y = side * 0.19;
    oval(eye, white, 0.102, 0.092, 0.048, 0, 0, 0);
    const iris = group(eye, 0.012, -0.006, 0.044);
    oval(iris, dark, 0.052, 0.063, 0.018, 0, 0, 0);
    oval(iris, white, 0.014, 0.016, 0.006, -0.013, 0.021, 0.016);
    eyes.push(eye);
    pupils.push(iris);
    brows.push(oval(head, dark, 0.11, 0.027, 0.032, side * 0.19, 0.212, 0.433));
    if (blush) oval(head, mat('#f09595', {transparent: true, opacity: 0.42}), 0.078, 0.046, 0.02, side * 0.295, -0.065, 0.425);
  }
  oval(head, skinMat, 0.088, 0.072, 0.08, 0, -0.052, 0.484);
  const smile = tube(head, dark, 0.017, [[-0.095, -0.165, 0.474], [0, -0.20, 0.475], [0.095, -0.165, 0.474]]);
  const oh = oval(head, mat('#7c3a3a'), 0.060, 0.054, 0.024, 0, -0.18, 0.472);
  const smirk = tube(head, dark, 0.017, [[-0.085, -0.18, 0.474], [0.01, -0.19, 0.476], [0.105, -0.145, 0.474]]);
  oh.visible = smirk.visible = false;

  const limbs = [-1, 1].map(side => {
    const sleeve = oval(root, shirt, 0.155, 1, 0.155, 0, 0, 0);
    const forearm = oval(root, skinMat, 0.094, 1, 0.094, 0, 0, 0);
    const hand = group(root);
    oval(hand, skinMat, 0.102, 0.08, 0.115, 0, 0, 0);
    return {sleeve, forearm, hand, side};
  });

  function limbBetween(object, start, end, padding) {
    const dir = end.clone().sub(start);
    const len = dir.length();
    object.position.copy(start).addScaledVector(dir, 0.5);
    object.scale.y = Math.max(0.05, len / 2 + padding);
    object.quaternion.setFromUnitVectors(up, dir.normalize());
  }

  return {
    root,
    head,
    pose(t, {mood = 'calm', lookYaw = 0, lookPitch = 0, leftTarget, rightTarget, stride = 0, bobPhase = 0} = {}) {
      legs.forEach((leg, i) => {leg.rotation.x = stride * Math.sin(t * 9 + i * Math.PI);});
      const sample = time => ({
        yaw: lookYaw + Math.sin(time * 2.0 + bobPhase) * 0.075,
        pitch: lookPitch + Math.sin(time * 2.8 + bobPhase) * 0.045,
      });
      const {yaw, pitch} = sample(t);
      head.rotation.set(pitch, yaw, (mood === 'surprised' ? -0.07 : mood === 'smirk' ? 0.05 : 0.025) * Math.sin(t * 2.1 + bobPhase), 'YXZ');
      hair.updateMotion(t, sample);

      const blinkOffset = id === 'marco' ? 0.4 : id === 'clerk' ? 1.5 : 2.2;
      const blink = Math.max(0.09, Math.min(1, Math.abs((t + blinkOffset) % 3.5 - 2.4) * 11));
      eyes.forEach((eye, i) => {
        eye.scale.y = blink * (mood === 'surprised' ? 1.15 : 1);
        pupils[i].position.set(0.01 + lookYaw * 0.03, -0.006 - lookPitch * 0.025, 0.044);
        brows[i].position.y = mood === 'surprised' ? 0.258 : (mood === 'curious' || mood === 'smirk') && i === 1 ? 0.244 : 0.212;
        brows[i].rotation.z = (i === 0 ? 1 : -1) * (mood === 'surprised' ? -0.18 : mood === 'happy' ? 0.12 : mood === 'worry' ? 0.20 : -0.05);
      });
      smile.visible = mood === 'calm' || mood === 'happy' || mood === 'curious';
      oh.visible = mood === 'surprised' || mood === 'worry';
      smirk.visible = mood === 'smirk';

      limbs.forEach(({sleeve, forearm, hand, side}, i) => {
        const shoulder = new THREE.Vector3(side * 0.41, 1.25, 0.01);
        const target = i === 0
          ? (leftTarget ?? new THREE.Vector3(-0.48, 0.62, 0.22))
          : (rightTarget ?? new THREE.Vector3(0.48, 0.62, 0.22));
        const elbow = new THREE.Vector3(
          lerp(shoulder.x, target.x, 0.44) + side * 0.12,
          lerp(shoulder.y, target.y, 0.56) - 0.14,
          lerp(shoulder.z, target.z, 0.52),
        );
        limbBetween(sleeve, shoulder, elbow, 0.055);
        limbBetween(forearm, elbow, target, 0.04);
        hand.position.copy(target);
      });
    },
  };
}

// =========================================================================
// WORLD 1: SPRAWLING CONNECTED SUPERMARKET FLOOR (0.00 -> 30.12s + loop)
// Zones laid out left-to-right so ONE silky camera glide visits ALL 6 beats!
//   x =  0.0 : Zone A  Promo Endcap (hook + loop)
//   x =  6.2 : Zone B  Twin Split Comparison Bays (shelf_slow)
//   x = 12.2 : Zone C  Grand Atrium Banner (title)
//   x = 19.2 : Zone D  3-Station Long Gondola: Shampoo -> Sabon -> Kape (items)
//   x = 26.8 : Zone E  Grab-Two Basket Corner (grab_two)
//   x = 33.4 : Zone F  Mid-Aisle Reaction Corner (myth)
// =========================================================================
function buildSupermarketWorld() {
  const scene = setLighting(new THREE.Scene(), '#dceaf2');

  // Seamless wide supermarket floor & back wall
  box(scene, mat('#edf3f5', {roughness: 0.62}), 54, 0.18, 22, 16, -0.09, 0, 0);
  for (let gx = -8; gx <= 42; gx += 2.0) {
    box(scene, mat('#d2e0e7', {roughness: 0.6}), 0.05, 0.01, 20, gx, 0.005, 0, 0);
  }
  box(scene, mat('#e1edf2', {roughness: 0.85}), 54, 11, 0.25, 16, 5.2, -4.4, 0);
  box(scene, mat(teal, {roughness: 0.7}), 54, 0.45, 0.28, 16, 1.45, -4.35, 0);
  box(scene, mat(promoYellow, {roughness: 0.52}), 54, 0.12, 0.30, 16, 1.72, -4.33, 0);

  // Overhead fluorescent light strips across the entire ceiling (gives true sense of gliding travel!)
  for (let lx = -2; lx <= 38; lx += 5.5) {
    box(scene, mat('#ffffff', {emissive: '#ffffff', emissiveIntensity: 0.6}), 3.2, 0.1, 0.45, lx, 6.2, -0.5, 0.02);
  }

  // ---- Zone A (x=0): Hero Promo Endcap ----
  const endcapA = shelfUnit(scene, {w: 3.1, tiers: 3, x: 0, y: 0, z: -1.6});
  for (let i = -1; i <= 1; i++) {
    const b = shampooBottle(endcapA.root, {color: i === 0 ? '#2c8bc9' : '#31a192', duo: true, scale: 0.68});
    b.position.set(i * 0.86, endcapA.ys[1] + 0.03, 0.04);
    const s = soapPack(endcapA.root, {duo: false, scale: 0.72});
    s.position.set(i * 0.86, endcapA.ys[0] + 0.03, 0.04);
  }
  const aisleSignA = badgeCard(scene, 2.35, 0.48, 0, 3.65, -1.6, teal, '#ffffff', 'PROMO AISLE 3', '', promoYellow);
  void aisleSignA;
  const fgCartA = cartProp(scene, promoRed, 0.92);
  fgCartA.position.set(-1.55, 0, 1.55);
  fgCartA.rotation.y = 0.7;

  const marcoA = character(scene, {id: 'marco', shirtColor: '#1f7fb8', skinColor: skinLight, x: -0.15, z: 0.45});
  const bgShopperA = character(scene, {id: 'shopper2', shirtColor: '#e85d75', skinColor: skinDeep, blush: true, x: 2.2, z: -0.5});
  const bgCartA = cartProp(scene, teal, 0.78);
  bgCartA.position.set(1.5, 0, -0.5);
  bgCartA.rotation.y = -Math.PI / 2;

  const heroDuoA = shampooBottle(scene, {duo: true, price: '₱100', scale: 0.88});
  const heroTag50A = badgeCard(scene, 0.78, 0.30, 0.65, 2.02, 0.92, promoRed, '#ffffff', '50% OFF', '', promoYellow);
  const heroB1T1A = badgeCard(scene, 1.08, 0.32, -0.55, 2.95, 0.25, promoYellow, promoRed, 'BUY 1 TAKE 1', '', '#ffffff');

  // ---- Zone B (x=6.2): Twin Split Comparison Bays ----
  const leftBay = shelfUnit(scene, {w: 1.55, tiers: 2, x: 5.38, y: 0.32, z: -0.8, frameColor: '#7a252d'});
  const rightBay = shelfUnit(scene, {w: 1.55, tiers: 2, x: 7.02, y: 0.32, z: -0.8, frameColor: teal});
  badgeCard(scene, 1.24, 0.32, 5.38, 3.12, -0.45, promoRed, '#ffffff', '50% OFF', '', '#ffffff');
  badgeCard(scene, 1.24, 0.32, 7.02, 3.12, -0.45, promoYellow, promoRed, 'BUY 1 TAKE 1', '', '#ffffff');
  const leftBottlesB = [], rightDuosB = [];
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 3; col++) {
      const lb = shampooBottle(leftBay.root, {color: '#4c86b8', tag50: true, scale: 0.58});
      lb.position.set(-0.44 + col * 0.44, leftBay.ys[row] + 0.03, 0.06);
      leftBottlesB.push(lb);
      const rb = shampooBottle(rightBay.root, {color: '#2c8bc9', duo: true, scale: 0.52});
      rb.position.set(-0.44 + col * 0.44, rightBay.ys[row] + 0.03, 0.06);
      rightDuosB.push(rb);
    }
  }
  // Small baskets waiting beneath bays
  basketProp(scene, '#9c2c38', 0.85).position.set(5.38, 0, 0.25);
  basketProp(scene, teal, 0.85).position.set(7.02, 0, 0.25);

  // ---- Zone C (x=12.4): Grand Atrium Banner Reveal ----
  const archLeft = box(scene, mat(teal), 0.35, 5.4, 0.35, 10.35, 2.7, -1.8, 0.06);
  const archRight = box(scene, mat(teal), 0.35, 5.4, 0.35, 14.45, 2.7, -1.8, 0.06);
  box(scene, mat(promoYellow), 4.5, 0.22, 0.42, 12.4, 5.35, -1.8, 0.05);
  void archLeft; void archRight;
  const swayB1C = badgeCard(scene, 1.15, 0.34, 11.45, 2.98, 0.15, promoYellow, promoRed, 'BUY 1 TAKE 1', '', '#ffffff');
  const sway50C = badgeCard(scene, 0.92, 0.32, 13.35, 2.74, 0.15, promoRed, '#ffffff', '50% OFF', '', '#ffffff');
  const marcoC = character(scene, {id: 'marco', shirtColor: '#1f7fb8', skinColor: skinLight, x: 12.4, z: 0.45});
  // Decorative side stacks in atrium
  for (let i = 0; i < 3; i++) {
    box(scene, mat(['#e88b43', '#2c8bc9', '#30a56b'][i]), 0.65, 0.55, 0.55, 10.85, 0.28 + i * 0.56, -0.4, 0.04);
    box(scene, mat(['#f5be48', '#d94d5c', '#2c8bc9'][i]), 0.65, 0.55, 0.55, 13.95, 0.28 + i * 0.56, -0.4, 0.04);
  }

  // ---- Zone D (x=17.5 -> 21.5): Long 3-Station Gondola (Shampoo -> Sabon -> Kape) ----
  const gondolaD = shelfUnit(scene, {w: 5.8, tiers: 3, x: 19.3, y: 0, z: -1.1, frameColor: '#1e4a66'});
  const shStation = shampooBottle(gondolaD.root, {duo: true, price: '₱100', scale: 0.92});
  shStation.position.set(-1.75, gondolaD.ys[1] + 0.03, 0.08);
  const sbStation = soapPack(gondolaD.root, {duo: true, scale: 0.96});
  sbStation.position.set(0.0, gondolaD.ys[1] + 0.03, 0.08);
  const kpStation = coffeePack(gondolaD.root, {duo: true, scale: 0.96});
  kpStation.position.set(1.75, gondolaD.ys[1] + 0.03, 0.08);
  // Background fill on gondola top/bottom shelves
  for (let i = -2; i <= 2; i++) {
    shampooBottle(gondolaD.root, {color: '#4893c7', scale: 0.65}).position.set(i * 1.05, gondolaD.ys[2] + 0.03, 0.0);
    soapPack(gondolaD.root, {duo: false, scale: 0.70}).position.set(i * 1.05, gondolaD.ys[0] + 0.03, 0.0);
  }

  // ---- Zone E (x=26.6): Grab-Two Corner ----
  const shelfE = shelfUnit(scene, {w: 2.2, tiers: 3, x: 26.9, y: 0, z: -1.1, frameColor: '#2b5873'});
  const marcoE = character(scene, {id: 'marco', shirtColor: '#1f7fb8', skinColor: skinLight, x: 26.15, z: 0.45});
  const basketE = basketProp(scene, promoRed, 0.94);
  basketE.position.set(25.55, 0.54, 0.95);
  const duoE = shampooBottle(scene, {duo: true, price: '₱100', scale: 0.88});
  // Shelf neighbors
  shampooBottle(shelfE.root, {color: '#2c8bc9', duo: true, scale: 0.68}).position.set(-0.52, shelfE.ys[1] + 0.03, 0.05);
  shampooBottle(shelfE.root, {color: '#2c8bc9', duo: true, scale: 0.68}).position.set(0.55, shelfE.ys[1] + 0.03, 0.05);

  // ---- Zone F (x=33.2): Mid-Aisle Reaction Corner (myth) ----
  // Floor rug/promo mat to differentiate zone visually
  box(scene, mat('#f2d479', {roughness: 0.85}), 4.6, 0.03, 3.2, 33.2, 0.015, 0.1, 0.01);
  const marcoF = character(scene, {id: 'marco', shirtColor: '#1f7fb8', skinColor: skinLight, x: 33.0, z: 0.35});
  const shopperF = character(scene, {id: 'shopper2', shirtColor: '#e85d75', skinColor: skinDeep, blush: true, x: 32.0, z: 0.25});
  const clerkF = character(scene, {id: 'clerk', shirtColor: '#239467', skinColor: skinWarm, x: 34.18, z: 0.25});
  // Clean single-word comedic sign above clerk's cap brim
  const mythSignF = badgeCard(scene, 0.92, 0.38, 34.18, 3.05, 0.62, promoRed, '#ffffff', 'LUGI?', '', promoYellow);
  // Discount tags scattered around clerk's feet
  for (let i = 0; i < 4; i++) {
    const t = badgeCard(scene, 0.48, 0.22, 33.85 + (i % 2) * 0.68, 0.2 + Math.floor(i / 2) * 0.12, 0.85 + i * 0.12, promoRed, '#ffffff', '-50%');
    t.rotation.x = -0.5;
    t.rotation.z = (i - 1.5) * 0.25;
  }

  return {
    scene,
    marcoA, bgShopperA, bgCartA, heroDuoA, heroTag50A, heroB1T1A,
    leftBottlesB, rightDuosB,
    swayB1C, sway50C, marcoC,
    shStation, sbStation, kpStation,
    marcoE, duoE,
    marcoF, shopperF, clerkF, mythSignF,
  };
}

// =========================================================================
// WORLD 2: GLASS STRATEGY ROOM & PRICE ANCHOR LAB (30.12 -> 48.38s)
// Zones laid out left-to-right so ONE silky camera glide connects all 4 beats!
//   x = -6.0 : Zone G1  Brass Anchor Pedestal (anchor_title)
//   x =  0.0 : Zone G   Manager Desk + 3 Strategy Monoliths (truth)
//   x =  7.2 : Zone H   Giant Memory Scale Board 50% OFF (anchor_50)
//   x = 13.4 : Zone H2  Locked B1T1 Golden Pedestal (anchor_b1t1)
// =========================================================================
function buildStrategyWorld() {
  const scene = setLighting(new THREE.Scene(), '#10263b', '#fff3da', '#8de4ff', '#1c3b57', 2.0);
  box(scene, mat('#16334e', {roughness: 0.72}), 36, 0.18, 16, 4, -0.09, 0, 0);
  // Subtle wood executive trim + architectural glass wall behind
  box(scene, mat('#132c45', {roughness: 0.8}), 36, 11, 0.25, 4, 5.2, -4.0, 0);
  for (let gx = -10; gx <= 18; gx += 4.5) {
    box(scene, mat('#24557a', {transparent: true, opacity: 0.28, roughness: 0.2}), 0.10, 8.5, 0.12, gx, 4.2, -3.75, 0);
  }
  // Ambient circular rings on back wall for sleek modern depth
  [0, 7.2, 13.4].forEach((cx) => {
    const h = addMesh(scene, new THREE.TorusGeometry(2.2, 0.05, 8, 52),
      mat('#2f78a6', {transparent: true, opacity: 0.42}), cx, 2.3, -3.65);
    h.rotation.x = 0;
  });

  // ---- Zone G (x=0): Manager's Wooden Desk + 3 Monolith Pillars ----
  box(scene, mat('#593b27', {roughness: 0.55}), 4.4, 0.18, 1.4, 0, 0.72, 0.2, 0.04);
  const pillarsG = [
    {x: -1.16, h: 1.75, color: promoYellow, num: '1'},
    {x: 0.0, h: 2.15, color: orange, num: '2'},
    {x: 1.16, h: 2.55, color: mint, num: '3'},
  ].map(p => {
    const g = group(scene, p.x, 0.80, 0.05);
    box(g, mat(p.color, {roughness: 0.36}), 0.96, p.h, 0.56, 0, p.h / 2, 0, 0.08);
    card(g, 0.86, 0.72, 0, p.h - 0.52, 0.29, (ctx, w, h) => {
      ctx.fillStyle = navy;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '900 320px Arial';
      ctx.fillText(p.num, w / 2, h * 0.52);
    });
    return g;
  });

  // ---- Zone G1 (x=-6.0): Giant Brass Anchor Pedestal ----
  cyl(scene, mat('#2a4d6d', {roughness: 0.45}), 1.35, 1.48, 0.72, -6.0, 0.36, 0);
  const bottleG1 = shampooBottle(scene, {duo: false, price: '₱100', scale: 1.28});
  bottleG1.position.set(-6.52, 0.74, 0.08);
  const anchorG1 = anchorIcon(scene, promoYellow, 1.32);
  anchorG1.position.set(-5.36, 1.9, 0.08);

  // ---- Zone H (x=7.2): Giant 50% OFF Anchor Scale Board ----
  const boardH = group(scene, 7.2, 0.55, 0);
  box(boardH, mat('#1c3c5c', {roughness: 0.5}), 2.85, 2.75, 0.14, 0, 1.55, -0.35, 0.1);
  box(boardH, mat('#0b1d2e', {roughness: 0.45}), 0.42, 1.75, 0.16, 0.72, 1.48, -0.18, 0.05);
  badgeCard(boardH, 0.76, 0.30, 0.72, 2.38, 0.02, mint, '#ffffff', '₱100');
  badgeCard(boardH, 0.76, 0.30, 0.72, 1.42, 0.02, promoRed, '#ffffff', '₱50');
  const markerH = group(boardH, 0.72, 2.15, 0.06);
  box(markerH, mat(promoYellow, {roughness: 0.3}), 0.64, 0.22, 0.22, 0, 0, 0, 0.05);
  anchorIcon(markerH, promoYellow, 0.36).position.set(0.40, -0.12, 0.08);
  const bottleH = shampooBottle(boardH, {color: '#4c86b8', tag50: true, price: '₱50', scale: 1.06});
  bottleH.position.set(-0.62, 0.58, 0.05);
  // Red spring bar visualizing resistance pushing price back up
  const springCoil = cyl(boardH, mat(promoRed), 0.08, 0.08, 0.5, 0.72, 1.7, -0.1, 12);

  // ---- Zone H2 (x=13.4): Locked B1T1 Golden Pedestal ----
  const pedH2 = group(scene, 13.4, 0.55, 0);
  box(pedH2, mat('#1c3c5c', {roughness: 0.5}), 2.85, 2.75, 0.14, 0, 1.55, -0.35, 0.1);
  box(pedH2, mat('#0b1d2e', {roughness: 0.45}), 0.42, 1.75, 0.16, 0.72, 1.48, -0.18, 0.05);
  badgeCard(pedH2, 0.76, 0.30, 0.72, 2.38, 0.02, mint, '#ffffff', '₱100');
  badgeCard(pedH2, 0.76, 0.30, 0.72, 1.42, 0.02, '#3d5166', '#b8cbe0', '₱50');
  const lockMarkerH2 = group(pedH2, 0.72, 2.15, 0.06);
  box(lockMarkerH2, mat(mint, {roughness: 0.3}), 0.64, 0.22, 0.22, 0, 0, 0, 0.05);
  anchorIcon(lockMarkerH2, promoYellow, 0.36).position.set(0.40, -0.12, 0.08);
  const duoH2 = shampooBottle(pedH2, {color: '#2c8bc9', duo: true, price: '₱100', scale: 0.96});
  duoH2.position.set(-0.62, 0.58, 0.05);

  return {scene, pillarsG, bottleG1, anchorG1, markerH, bottleH, springCoil, duoH2};
}

// =========================================================================
// WORLD 3: BACKROOM WAREHOUSE & CONVEYOR (48.38 -> 59.12s)
// =========================================================================
function buildWarehouseWorld() {
  const scene = setLighting(new THREE.Scene(), '#d7dde3', '#fff2dc', '#b8dff5', '#736c61', 2.0);
  box(scene, mat('#9aa4ad', {roughness: 0.78}), 28, 0.16, 14, 4, -0.08, 0, 0);
  box(scene, mat('#c7ced4', {roughness: 0.85}), 28, 9, 0.2, 4, 4.4, -3.5, 0);

  // Orange warehouse vinyl curtain portal at x = -1.2 (fly-through intro!)
  for (let i = 0; i < 6; i++) {
    box(scene, mat(orange, {transparent: true, opacity: 0.72, roughness: 0.3}), 0.44, 3.6, 0.04, -2.55 + i * 0.48, 1.8, 1.85, 0.01);
  }
  box(scene, mat('#3c4a57'), 3.1, 0.22, 0.28, -1.35, 3.65, 1.85, 0.02);

  // Tall steel stock racks with stacked brown cartons behind
  for (const rx of [-0.5, 3.8, 8.2]) {
    box(scene, mat('#2d495e'), 2.8, 4.2, 0.08, rx, 2.1, -2.4, 0.01);
    [0.8, 1.8, 2.8].forEach((ry) => {
      box(scene, mat('#f28530'), 2.8, 0.09, 0.9, rx, ry, -2.0, 0.01);
      for (let c = -1; c <= 1; c++) {
        box(scene, mat('#c4955e', {roughness: 0.78}), 0.74, 0.62, 0.68, rx + c * 0.86, ry + 0.36, -2.0, 0.03);
      }
    });
  }

  // Long moving conveyor belt running from x = 0.0 to x = 8.4
  box(scene, mat('#36434f', {roughness: 0.45}), 9.2, 0.16, 0.92, 4.2, 0.95, 0.0, 0.02);
  for (let x = 0.2; x <= 8.2; x += 0.6) {
    const r = cyl(scene, mat(steel), 0.07, 0.07, 0.88, x, 1.02, 0.0, 12);
    r.rotation.x = Math.PI / 2;
  }
  for (const lx of [0.2, 4.2, 8.2]) {
    cyl(scene, mat('#2a3642'), 0.07, 0.07, 0.95, lx, 0.47, 0.32, 10);
    cyl(scene, mat('#2a3642'), 0.07, 0.07, 0.95, lx, 0.47, -0.32, 10);
  }
  // Yellow "B1T1 TAPER" rear-mounted gantry arch (zero front post & no extra text banners!)
  box(scene, mat(promoYellow), 0.24, 1.9, 0.24, 4.0, 1.85, -0.58, 0.02);
  box(scene, mat(promoYellow), 0.42, 0.34, 1.32, 4.0, 2.75, -0.02, 0.03);

  const clerkW = character(scene, {id: 'clerk', shirtColor: '#239467', skinColor: skinWarm, x: 1.5, z: -1.0});
  // Moving pairs riding the conveyor!
  const riders = [];
  for (let i = 0; i < 6; i++) {
    const g = group(scene, 0.2 + i * 1.4, 1.08, 0.0);
    if (i % 2 === 0) shampooBottle(g, {color: '#5280a6', duo: true, expBadge: true, scale: 0.72});
    else soapPack(g, {duo: true, scale: 0.74});
    riders.push(g);
  }
  // Open shipping bin catching items at right end x = 9.0
  basketProp(scene, teal, 1.55).position.set(9.1, 0.0, 0.0);

  return {scene, clerkW, riders};
}

// =========================================================================
// WORLD 4: CHECKOUT LANE REGISTER COUNTER (59.12 -> 63.42s)
// =========================================================================
function buildCheckoutWorld() {
  const scene = setLighting(new THREE.Scene(), '#e3eff2', '#fff7e8', '#9be2d5', '#6e8291', 2.05);
  box(scene, mat('#edf3f5', {roughness: 0.62}), 18, 0.16, 12, 0, -0.08, 0, 0);
  box(scene, mat('#d8e6ed', {roughness: 0.85}), 18, 9, 0.2, 0, 4.4, -3.2, 0);
  box(scene, mat(teal), 18, 0.48, 0.22, 0, 1.5, -3.1, 0);

  // Sleek checkout counter + black belt
  box(scene, mat('#244761', {roughness: 0.5}), 4.6, 0.96, 1.4, 0, 0.48, 0, 0.04);
  box(scene, mat('#1f262e', {roughness: 0.6}), 2.5, 0.08, 0.96, -0.9, 1.0, 0, 0.02);
  // Glowing scanner plate
  box(scene, mat('#30d188', {emissive: '#30d188', emissiveIntensity: 0.45}), 0.42, 0.06, 0.52, 0.4, 1.0, 0, 0.01);
  // Register screen standing on counter (clean diegetic screen)
  box(scene, mat('#1c2633'), 1.08, 0.68, 0.14, 1.25, 1.56, -0.25, 0.03);
  badgeCard(scene, 0.98, 0.52, 1.25, 1.56, -0.17, '#0f2f2e', '#5effa8', 'TOTAL', '₱100.00');

  // Rising twin revenue bars directly on the checkout counter (prices only!)
  const bar50 = box(scene, mat(promoRed, {roughness: 0.36}), 0.64, 1.0, 0.44, -0.68, 1.5, 0.05, 0.04);
  const bar100 = box(scene, mat(promoYellow, {roughness: 0.34}), 0.64, 1.0, 0.44, 0.28, 1.5, 0.05, 0.04);
  const lbl50 = badgeCard(scene, 0.80, 0.30, -0.68, 2.2, 0.36, promoRed, '#ffffff', '₱50');
  const lbl100 = badgeCard(scene, 0.88, 0.32, 0.28, 3.0, 0.36, promoYellow, navy, '₱100');

  const clerkC = character(scene, {id: 'clerk', shirtColor: '#239467', skinColor: skinWarm, x: 1.55, z: -1.15});
  return {scene, bar50, bar100, lbl50, lbl100, clerkC};
}

// =========================================================================
// WORLD 5: SUNNY HOME KITCHEN / PANTRY SHELF (63.42 -> 67.94s)
// =========================================================================
function buildPantryWorld() {
  const scene = setLighting(new THREE.Scene(), '#f7efe2', '#fff4df', '#b8e0ef', '#a68b6c', 2.05);
  box(scene, mat('#e6d4bc', {roughness: 0.68}), 18, 0.16, 12, 0, -0.08, 0, 0);
  box(scene, mat('#fcf6eb', {roughness: 0.85}), 18, 9, 0.2, 0, 4.2, -2.5, 0);

  // Subtle tile backsplash accent
  box(scene, mat('#dbeae7', {roughness: 0.55}), 6.0, 2.6, 0.06, 0, 2.0, -2.38, 0);
  [1.45, 2.45].forEach((sy, r) => {
    box(scene, mat(warmWood, {roughness: 0.58}), 3.35, 0.10, 0.68, 0, sy, -0.7, 0.02);
    if (r === 0) {
      for (let i = -1; i <= 1; i++) {
        shampooBottle(scene, {color: '#2c8bc9', duo: true, scale: 0.72}).position.set(i * 0.92, sy + 0.05, -0.68);
      }
    } else {
      soapPack(scene, {duo: true, scale: 0.76}).position.set(-0.85, sy + 0.05, -0.68);
      coffeePack(scene, {duo: true, scale: 0.76}).position.set(0.05, sy + 0.05, -0.68);
      shampooBottle(scene, {color: '#2c8bc9', duo: true, scale: 0.66}).position.set(0.95, sy + 0.05, -0.68);
    }
  });
  const marcoP = character(scene, {id: 'marco', shirtColor: '#1f7fb8', skinColor: skinLight, x: -0.92, z: 0.35});
  const rivalGroup = group(scene, 0.92, 1.12, 0.72);
  shampooBottle(rivalGroup, {color: purple, accent: '#ff8a3d', brand: 'BRAND B', scale: 0.88});
  // Clean iconic red block circle (zero extra text!)
  const blockShield = group(scene, 0.28, 1.88, 1.18);
  addMesh(blockShield, new THREE.TorusGeometry(0.28, 0.055, 10, 32), mat(promoRed, {roughness: 0.35}), 0, 0, 0);
  const slash = box(blockShield, mat(promoRed, {roughness: 0.35}), 0.56, 0.09, 0.09, 0, 0, 0, 0.03);
  slash.rotation.z = Math.PI / 4;
  return {scene, marcoP, rivalGroup, blockShield};
}

// =========================================================================
// WORLD 6: SUNNY SUPERMARKET EXIT ARCH (67.94 -> 73.56s)
// =========================================================================
function buildExitWorld() {
  const scene = setLighting(new THREE.Scene(), '#d9f0fa', '#ffefc7', '#9ce6ff', '#7f98a6', 2.1);
  // Bright outdoor plaza pavement meeting store glass doorway
  box(scene, mat('#ece8dc', {roughness: 0.7}), 20, 0.18, 16, 0, -0.09, 0, 0);
  // Storefront awning + glass sliding doors
  box(scene, mat('#e1edf2'), 9.0, 4.8, 0.2, 0, 2.4, -2.8, 0);
  box(scene, mat('#86c7e3', {transparent: true, opacity: 0.55, roughness: 0.15}), 3.2, 3.2, 0.1, 0, 1.6, -2.65, 0);
  box(scene, mat(teal), 9.4, 0.55, 1.4, 0, 3.85, -2.2, 0.05);
  box(scene, mat(promoYellow), 9.4, 0.16, 1.45, 0, 3.55, -2.2, 0.02);
  badgeCard(scene, 2.05, 0.40, 0, 4.18, -1.4, teal, '#ffffff', 'THANK YOU!', '', promoYellow);

  const marcoX = character(scene, {id: 'marco', shirtColor: '#1f7fb8', skinColor: skinLight, x: -0.62, z: 0.45});
  const clerkX = character(scene, {id: 'clerk', shirtColor: '#239467', skinColor: skinWarm, x: 0.72, z: 0.25});
  const bagX = groceryBag(scene, '#e6c38d', 0.92);
  bagX.position.set(-0.08, 0.72, 1.05);

  return {scene, marcoX, clerkX, bagX};
}

export function createFilm(canvas) {
  const renderer = new THREE.WebGLRenderer({canvas, antialias: true, preserveDrawingBuffer: true});
  renderer.setPixelRatio(1);
  renderer.setSize(canvas.width, canvas.height, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;

  const camera = new THREE.PerspectiveCamera(42, canvas.width / canvas.height, 0.1, 65);

  const w1 = buildSupermarketWorld();
  const w2 = buildStrategyWorld();
  const w3 = buildWarehouseWorld();
  const w4 = buildCheckoutWorld();
  const w5 = buildPantryWorld();
  const w6 = buildExitWorld();

  // ---- CamPath CONTINUOUS CHOREOGRAPHY (ported from animation-skill-claude) ----
  // Every beat: EXPO slam landing on sentence onset -> accelerating creep -> smooth orbit() on holds > 1.5s
  // Every world boundary: EXPO ease-in exit() whip out -> matched EXPO ease-out slam() whip in!
  const camW1 = new CamPath({creep: 0.22})
    // Zone A: Hook promo endcap (0.00 -> 6.18s)
    .start(0.00, [-0.85, 2.15, 7.05], [0.05, 1.78, 0.2], 42)
    .orbit(0.05, 3.10, [0.0, 1.78, 0.2], 6.45, 9, 2.08, 41, 1.78)
    .slam(3.60, [0.55, 2.04, 6.25], [0.18, 1.80, 0.2], 40, 0.38)
    .orbit(3.65, 5.75, [0.0, 1.80, 0.2], 6.35, 14, 2.14, 41, 1.80)
    // Zone B: Twin Split Bays (shelf_slow 6.18 -> 11.66s)
    .slam(6.18, [5.85, 2.14, 8.65], [6.20, 1.82, -0.3], 43, 0.42)
    .orbit(6.25, 8.75, [6.20, 1.82, -0.3], 8.15, 7, 2.04, 42, 1.82)
    .slam(9.18, [6.65, 2.02, 7.75], [6.28, 1.82, -0.3], 41, 0.38)
    .orbit(9.25, 11.20, [6.20, 1.82, -0.3], 7.85, -5, 2.06, 42, 1.82)
    // Zone C: Grand Atrium Banner (title 11.66 -> 15.62s)
    .slam(11.66, [11.95, 2.48, 8.55], [12.40, 2.28, -0.2], 44, 0.42)
    .orbit(11.72, 15.18, [12.40, 2.22, -0.2], 7.95, 9, 2.24, 42, 2.20)
    // Zone D: 3-Station Gondola tracking dolly (Shampoo -> Sabon -> Kape 15.62 -> 19.40s)
    .slam(15.62, [17.42, 1.66, 5.15], [17.55, 1.54, -0.9], 42, 0.40)
    .slam(17.15, [19.28, 1.72, 5.22], [19.30, 1.56, -0.9], 42, 0.36)
    .slam(18.35, [21.02, 1.68, 5.15], [21.05, 1.54, -0.9], 42, 0.36)
    // Zone E: Grab-Two Corner (19.40 -> 24.88s)
    .slam(19.40, [25.40, 2.04, 6.25], [26.15, 1.55, 0.55], 42, 0.40)
    .orbit(19.48, 22.15, [26.05, 1.48, 0.65], 5.65, 8, 1.92, 41, 1.48)
    .slam(22.65, [26.05, 1.88, 5.65], [25.95, 1.46, 0.65], 40, 0.36)
    .shake(22.65, 0.22, 0.06)
    .orbit(22.72, 24.44, [26.10, 1.50, 0.60], 5.85, 13, 1.98, 41, 1.50)
    // Zone F: Mid-Aisle Reaction Corner (myth 24.88 -> 30.12s) + EXPO whip exit into World 2
    .slam(24.88, [32.65, 2.22, 8.85], [33.10, 1.85, 0.25], 43, 0.42)
    .shake(25.30, 0.26, 0.07)
    .orbit(25.00, 27.45, [33.10, 1.85, 0.25], 8.35, -7, 2.16, 42, 1.85)
    .slam(27.88, [33.55, 2.14, 8.15], [33.22, 1.86, 0.25], 41, 0.38)
    .exit(29.74, 30.12, [35.95, 2.20, 7.65], [36.4, 1.92, 0.25], 45);

  const camW2 = new CamPath({creep: 0.22})
    // Zone G: Strategy Room 3 monoliths (truth 30.12 -> 33.98s) — whip slam IN
    .start(30.12, [-3.4, 2.45, 9.85], [-1.2, 2.08, 0.0], 45)
    .slam(30.48, [-0.55, 2.36, 9.10], [0.0, 2.08, 0.0], 43, 0.34)
    .orbit(30.56, 33.52, [0.0, 2.08, 0.0], 8.55, 10, 2.26, 42, 2.08)
    // Zone G1: Brass Anchor Pedestal (anchor_title 33.98 -> 35.74s)
    .slam(33.98, [-6.12, 2.20, 7.75], [-6.00, 1.98, 0.0], 42, 0.42)
    .shake(34.35, 0.22, 0.055)
    // Zone H: 50% OFF Scale Drop (anchor_50 35.74 -> 44.92s)
    .slam(35.74, [6.90, 2.32, 8.35], [7.20, 2.12, 0.0], 42, 0.42)
    .orbit(35.82, 39.10, [7.20, 2.02, 0.0], 7.95, -8, 2.12, 41, 2.02)
    .slam(39.65, [7.42, 1.98, 7.85], [7.20, 1.86, 0.0], 40, 0.36)
    .shake(39.65, 0.24, 0.065)
    .orbit(39.72, 42.30, [7.20, 1.92, 0.0], 8.05, 7, 2.08, 41, 1.92)
    .slam(42.75, [7.08, 2.12, 8.15], [7.20, 1.95, 0.0], 42, 0.36)
    // Zone H2: Locked B1T1 Pedestal (anchor_b1t1 44.92 -> 48.38s) + EXPO whip exit
    .slam(44.92, [13.20, 2.24, 8.25], [13.40, 2.04, 0.0], 42, 0.42)
    .shake(45.25, 0.18, 0.045)
    .orbit(45.00, 47.96, [13.40, 2.04, 0.0], 7.85, 11, 2.14, 41, 2.04)
    .exit(48.02, 48.38, [16.10, 2.18, 7.55], [16.8, 2.00, 0.0], 45);

  const camW3 = new CamPath({creep: 0.22})
    // Zone I: Warehouse vinyl portal fly-through + conveyor tracking (48.38 -> 59.12s)
    .start(48.38, [-3.4, 2.15, 7.2], [0.2, 1.88, -0.2], 46)
    .slam(48.74, [-1.05, 2.10, 6.75], [1.10, 1.88, -0.2], 44, 0.34)
    .push(48.80, 51.04, [1.55, 2.18, 7.55], [2.25, 1.82, -0.1], 43)
    .slam(51.46, [3.10, 2.14, 7.45], [3.35, 1.78, 0.0], 42, 0.38)
    .push(51.52, 54.45, [4.65, 2.12, 7.35], [4.65, 1.76, 0.0], 41)
    .slam(54.90, [5.95, 2.16, 7.45], [5.85, 1.74, 0.0], 42, 0.38)
    .push(54.98, 58.72, [7.65, 2.18, 7.65], [7.20, 1.72, 0.0], 42)
    .exit(58.76, 59.12, [10.4, 2.22, 7.15], [10.2, 1.76, 0.0], 45);

  const camW4 = new CamPath({creep: 0.22})
    // Zone J: Checkout Lane Counter (59.12 -> 63.42s)
    .start(59.12, [-3.2, 2.35, 8.95], [-0.4, 1.98, 0.0], 45)
    .slam(59.48, [-0.85, 2.28, 8.45], [0.30, 1.98, 0.0], 43, 0.34)
    .shake(59.65, 0.20, 0.05)
    .orbit(59.56, 61.20, [0.30, 2.00, 0.0], 7.95, 8, 2.16, 42, 2.00)
    .slam(61.62, [0.68, 2.18, 7.75], [0.32, 1.98, 0.0], 41, 0.36)
    .exit(63.06, 63.42, [3.15, 2.22, 7.55], [2.45, 1.98, 0.0], 45);

  const camW5 = new CamPath({creep: 0.22})
    // Zone K: Home Kitchen / Pantry Shelf (63.42 -> 67.94s)
    .start(63.42, [-3.1, 2.28, 9.25], [-0.6, 1.96, -0.2], 45)
    .slam(63.78, [-0.75, 2.22, 8.85], [0.05, 1.96, -0.2], 43, 0.34)
    .orbit(63.86, 65.45, [0.05, 1.98, -0.2], 8.35, 7, 2.16, 42, 1.98)
    .slam(65.88, [0.55, 2.16, 8.15], [0.08, 1.98, -0.2], 41, 0.36)
    .shake(65.65, 0.22, 0.06)
    .exit(67.58, 67.94, [3.2, 2.22, 8.10], [2.4, 2.00, -0.2], 45);

  const camW6 = new CamPath({creep: 0.22})
    // Zone L: Sunny Exit Arch Celebration (67.94 -> 73.56s)
    .start(67.94, [-2.85, 2.18, 7.95], [-0.4, 1.98, 0.2], 45)
    .slam(68.30, [-0.65, 2.12, 7.45], [0.05, 1.98, 0.2], 42, 0.34)
    .orbit(68.38, 71.10, [0.05, 2.02, 0.1], 7.75, 9, 2.24, 42, 2.02)
    .slam(71.54, [0.58, 2.28, 8.05], [0.05, 2.05, 0.05], 42, 0.38)
    .exit(73.18, 73.56, [-0.85, 2.15, 7.05], [0.05, 1.78, 0.2], 42);

  function draw(shot, elapsed, duration, globalTime) {
    const t = globalTime;

    // ---- LOOP: seamless match-frame back to exact start of camW1! (Lesson 57) ----
    if (shot === 'loop') {
      camera.position.set(-0.85, 2.15, 7.05);
      camera.lookAt(0.05, 1.78, 0.2);
      camera.fov = 42;
      camera.updateProjectionMatrix();
      w1.marcoA.pose(0, {
        mood: 'smirk',
        lookYaw: 0.0,
        lookPitch: 0.04,
        leftTarget: new THREE.Vector3(-0.32, 1.38, 0.72),
        rightTarget: new THREE.Vector3(0.45, 0.92, 0.45),
      });
      w1.heroDuoA.position.set(-0.46, 1.05, 1.15);
      w1.heroDuoA.rotation.set(0.05, 0.25, 0);
      w1.heroTag50A.visible = true;
      w1.heroTag50A.scale.setScalar(1);
      w1.heroB1T1A.visible = true;
      w1.heroB1T1A.scale.setScalar(1);
      renderer.render(w1.scene, camera);
      return;
    }

    // ---- WORLD 1: Continuous Supermarket ----
    if (t < T.truth) {
      camW1.apply(camera, t);

      // Zone A alive action
      const bobA = Math.sin(t * 2.2) * 0.025;
      w1.marcoA.pose(t, {
        mood: 'curious',
        lookYaw: lerp(0.18, -0.14, segProgress(t, 0.5, 4.5)),
        leftTarget: new THREE.Vector3(-0.32, 1.38 + bobA, 0.72),
        rightTarget: new THREE.Vector3(0.45, 0.92, 0.45),
      });
      w1.heroDuoA.position.set(-0.46, 1.05 + bobA, 1.15);
      w1.heroDuoA.rotation.set(0.05, 0.25 + Math.sin(t * 1.4) * 0.06, 0);
      popIn(w1.heroTag50A, t, 0.45, 0.28, 1);
      popIn(w1.heroB1T1A, t, 0.12, 0.28, 1);
      w1.heroTag50A.rotation.z = -0.06 + Math.sin(t * 2.3) * 0.04;
      // Background shopper strolling past smoothly
      w1.bgShopperA.root.position.x = lerp(3.4, -1.8, segProgress(t, 0.0, 6.2));
      w1.bgCartA.position.x = w1.bgShopperA.root.position.x - 0.72;
      w1.bgShopperA.pose(t, {stride: 0.35, mood: 'calm'});

      // Zone B alive action (shelf_slow)
      const pB = segProgress(t, T.shelf_slow, T.title);
      w1.leftBottlesB.forEach((b, i) => {
        const leave = i === 5 ? smoothstep(pB, 0.25, 0.72) : 0;
        b.visible = leave < 0.96;
        b.position.z = 0.06 + leave * 0.9;
        b.position.y = (i < 3 ? 0.55 : 1.45) + 0.03 - leave * 0.25;
      });
      w1.rightDuosB.forEach((d, i) => {
        const order = 5 - i;
        const leave = smoothstep(pB, 0.10 + order * 0.12, 0.25 + order * 0.12);
        d.visible = leave < 0.96;
        d.position.z = 0.06 + leave * 1.1;
        d.position.y = (i < 3 ? 0.55 : 1.45) + 0.03 - leave * 0.28;
        d.rotation.z = leave * 0.35;
      });

      // Zone C alive action (title)
      w1.swayB1C.rotation.z = Math.sin(t * 2.2) * 0.06;
      w1.sway50C.rotation.z = -Math.sin(t * 2.2) * 0.06;
      w1.marcoC.pose(t, {mood: 'happy', lookPitch: -0.18, leftTarget: new THREE.Vector3(-0.55, 1.62, 0.45), rightTarget: new THREE.Vector3(0.55, 1.50, 0.45)});

      // Zone D alive action (items)
      popIn(w1.shStation, t, T.items + 0.15, 0.30, 0.92);
      popIn(w1.sbStation, t, T.items + 1.40, 0.30, 0.96);
      popIn(w1.kpStation, t, T.items + 2.55, 0.30, 0.96);

      // Zone E alive action (grab_two)
      const grab = segProgress(t, T.grab_two + 1.35, T.grab_two + 3.25);
      w1.marcoE.pose(t, {
        mood: grab > 0.3 ? 'happy' : 'curious',
        lookYaw: lerp(0.18, -0.22, grab),
        lookPitch: -0.08,
        leftTarget: new THREE.Vector3(-0.36, lerp(1.02, 0.78, grab), 0.65),
        rightTarget: new THREE.Vector3(lerp(0.50, 0.10, grab), lerp(1.48, 0.95, grab), 0.78),
      });
      w1.duoE.position.set(
        lerp(26.75, 25.55, grab),
        lerp(1.22, 0.88, grab) + Math.sin(grab * Math.PI) * 0.42,
        lerp(1.05, 0.95, grab),
      );
      w1.duoE.rotation.set(0, lerp(-0.2, 0.1, grab), lerp(0, 0.14, grab));

      // Zone F alive action (myth)
      w1.marcoF.pose(t, {mood: 'happy', lookYaw: 0.25, leftTarget: new THREE.Vector3(-0.46, 1.45, 0.35), rightTarget: new THREE.Vector3(0.42, 1.38, 0.45)});
      w1.shopperF.pose(t, {mood: 'happy', lookYaw: 0.32, leftTarget: new THREE.Vector3(-0.40, 1.32, 0.35), rightTarget: new THREE.Vector3(0.40, 1.50, 0.35)});
      w1.clerkF.pose(t, {mood: 'worry', lookYaw: -0.22, leftTarget: new THREE.Vector3(-0.34, 1.48, 0.48), rightTarget: new THREE.Vector3(0.34, 1.48, 0.48)});
      popIn(w1.mythSignF, t, T.myth + 0.15, 0.26, 1);
      w1.mythSignF.position.y = lerp(3.22, 2.94, segProgress(t, T.myth + 0.4, T.myth + 2.8));
      w1.mythSignF.rotation.z = lerp(0.05, -0.09, segProgress(t, T.myth + 0.4, T.myth + 2.8));

      renderer.render(w1.scene, camera);
      return;
    }

    // ---- WORLD 2: Glass Strategy Room & Price Anchor Lab ----
    if (t < T.stock_title) {
      camW2.apply(camera, t);
      w2.pillarsG.forEach((pl, i) => {
        const rise = easeOutBack(clamp((t - (T.truth + 0.20 + i * 0.28)) / 0.34, 0, 1));
        pl.scale.set(1, Math.max(0.01, rise), 1);
      });
      w2.anchorG1.position.y = lerp(3.1, 1.85, easeOutBack(clamp((t - T.anchor_title) / 0.42, 0, 1)));
      w2.anchorG1.rotation.y = Math.sin(t * 2.1) * 0.26;
      w2.bottleG1.rotation.y = 0.22 + Math.sin(t * 1.6) * 0.10;

      // Anchor 50% OFF drop + coil resistance bounce
      const p50 = clamp((t - T.anchor_50) / Math.max(0.1, T.anchor_b1t1 - T.anchor_50), 0, 1);
      const drop = smoothstep(p50, 0.14, 0.44);
      const spring = p50 > 0.62 ? Math.sin((p50 - 0.62) / 0.38 * Math.PI) * 0.42 : 0;
      const my = lerp(2.15, 1.15, drop) + spring * (1 - 0.35 * smoothstep(p50, 0.85, 1));
      w2.markerH.position.y = my;
      w2.springCoil.scale.y = Math.max(0.15, (2.25 - my) * 0.85);
      w2.springCoil.position.y = (2.25 + my) * 0.5;
      w2.bottleH.rotation.z = spring * 0.14;

      w2.duoH2.rotation.y = Math.sin(t * 1.8) * 0.15;

      renderer.render(w2.scene, camera);
      return;
    }

    // ---- WORLD 3: Warehouse Portal Fly-Through & Moving Conveyor ----
    if (t < T.benta_cash) {
      camW3.apply(camera, t);
      const pW = clamp((t - T.stock_title) / (T.benta_cash - T.stock_title), 0, 1);
      w3.clerkW.root.position.x = lerp(0.8, 3.4, pW);
      w3.clerkW.pose(t, {mood: 'happy', lookYaw: 0.42, rightTarget: new THREE.Vector3(0.45, 1.38, 0.45)});
      // Conveyor riders glide steadily right -> into waiting bin!
      w3.riders.forEach((r, i) => {
        const x = ((i * 1.45 + (t - T.stock_title) * 1.18) % 9.2) - 0.2;
        r.position.x = x;
        r.position.y = 1.08 + (x > 8.2 ? -smoothstep(x, 8.2, 9.0) * 0.45 : 0);
        r.rotation.y = Math.sin(t * 2 + i) * 0.08;
      });
      renderer.render(w3.scene, camera);
      return;
    }

    // ---- WORLD 4: Checkout Register Counter ----
    if (t < T.pantry_block) {
      camW4.apply(camera, t);
      const grow = easeOutBack(clamp((t - T.benta_cash - 0.15) / 0.55, 0, 1));
      const h50 = Math.max(0.05, 0.85 * grow);
      const h100 = Math.max(0.05, 1.72 * grow);
      w4.bar50.scale.y = h50;
      w4.bar50.position.y = 0.98 + h50 * 0.5;
      w4.bar100.scale.y = h100;
      w4.bar100.position.y = 0.98 + h100 * 0.5;
      w4.lbl50.position.y = 0.98 + h50 + 0.28;
      w4.lbl100.position.y = 0.98 + h100 + 0.28;
      w4.clerkC.pose(t, {mood: 'happy', lookYaw: -0.25, leftTarget: new THREE.Vector3(-0.35, 1.25, 0.55)});
      renderer.render(w4.scene, camera);
      return;
    }

    // ---- WORLD 5: Home Kitchen / Pantry Shelf ----
    if (t < T.resolve) {
      camW5.apply(camera, t);
      const pP = clamp((t - T.pantry_block) / (T.resolve - T.pantry_block), 0, 1);
      w5.marcoP.pose(t, {mood: 'happy', lookYaw: 0.36, leftTarget: new THREE.Vector3(-0.42, 0.85, 0.28), rightTarget: new THREE.Vector3(0.54, 1.35, 0.52)});
      const pushIn = smoothstep(pP, 0.10, 0.45);
      const bounce = pP > 0.48 ? Math.sin(clamp((pP - 0.48) / 0.30, 0, 1) * Math.PI) * 0.28 : 0;
      w5.rivalGroup.position.x = lerp(1.65, 0.95, pushIn) + bounce;
      popIn(w5.blockShield, t, T.pantry_block + 0.35, 0.26, 1);
      renderer.render(w5.scene, camera);
      return;
    }

    // ---- WORLD 6: Sunny Exit Arch Celebration ----
    camW6.apply(camera, t);
    w6.marcoX.pose(t, {mood: 'happy', lookYaw: 0.18, leftTarget: new THREE.Vector3(-0.32, 1.35, 0.65), rightTarget: new THREE.Vector3(0.42, 1.05, 0.45)});
    w6.clerkX.pose(t, {mood: 'happy', lookYaw: -0.18, leftTarget: new THREE.Vector3(-0.38, 1.38, 0.55), rightTarget: new THREE.Vector3(0.42, 1.15, 0.45)});
    w6.bagX.position.y = 0.72 + Math.sin(t * 2.5) * 0.03;
    renderer.render(w6.scene, camera);
  }

  return {
    draw,
    dispose() {
      renderer.dispose();
    },
  };
}
