import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {applyAppearance} from '../../characters/appearance.js';
import appearance from './appearance.json';

const {lerp, smoothstep} = THREE.MathUtils;
const tau = Math.PI * 2;
const up = new THREE.Vector3(0, 1, 0);
const sphere = new THREE.SphereGeometry(1, 18, 14);
const bpm = 118 / 60; // Sync visual energy & character bounce to music groove

function easeOutCubic(x) {
  const t = Math.max(0, Math.min(1, x));
  return 1 - Math.pow(1 - t, 3);
}

function backOut(x) {
  const t = Math.max(0, Math.min(1, x));
  const c1 = 1.70158;
  return 1 + (c1 + 1) * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

const navy = '#16324f';
const gold = '#f5be48';
const cream = '#fff1d6';
const cherry = '#cf3642';
const choco = '#4b2517';
const icing = '#f8e6c8';
const teal = '#1d6f74';
const warmWood = '#c78c59';
const skinLight = '#d89566';
const skinWarm = '#c47c50';

function material(color, options = {}) {
  return new THREE.MeshStandardMaterial({color, roughness: 0.72, ...options});
}

function mesh(parent, geometry, surface, x = 0, y = 0, z = 0) {
  const object = new THREE.Mesh(geometry, surface);
  object.position.set(x, y, z);
  parent.add(object);
  return object;
}

function group(parent, x = 0, y = 0, z = 0) {
  const object = new THREE.Group();
  object.position.set(x, y, z);
  parent.add(object);
  return object;
}

function box(parent, surface, w, h, d, x = 0, y = 0, z = 0, radius = 0.03) {
  return mesh(parent, new RoundedBoxGeometry(w, h, d, 2, radius), surface, x, y, z);
}

function oval(parent, surface, w, h, d, x = 0, y = 0, z = 0) {
  const object = mesh(parent, sphere, surface, x, y, z);
  object.scale.set(w, h, d);
  return object;
}

function cylinder(parent, surface, top, bottom, height, x = 0, y = 0, z = 0, open = false) {
  return mesh(parent, new THREE.CylinderGeometry(top, bottom, height, 32, 1, open), surface, x, y, z);
}

function tube(parent, surface, radius, points) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
  return mesh(parent, new THREE.TubeGeometry(curve, 20, radius, 8, false), surface, 0, 0, 0);
}

function ring(parent, surface, radius, thickness, x = 0, y = 0, z = 0, arc = tau) {
  const object = mesh(parent, new THREE.TorusGeometry(radius, thickness, 8, 40, arc), surface, x, y, z);
  object.rotation.x = -Math.PI / 2;
  return object;
}

function printed(parent, width, height, x, y, z, paint, transparent = true) {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = Math.max(64, Math.round(768 * height / width));
  paint(canvas.getContext('2d'), canvas.width, canvas.height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return mesh(parent, new THREE.PlaneGeometry(width, height),
    new THREE.MeshBasicMaterial({map: texture, transparent}), x, y, z);
}

function setLighting(scene, bg, keyColor = '#fff0d6', rimColor = '#a9e2ff') {
  scene.background = new THREE.Color(bg);
  scene.add(new THREE.HemisphereLight('#fff6e5', '#6e84a8', 2.0));
  const key = new THREE.DirectionalLight(keyColor, 2.35);
  key.position.set(-4, 6.5, 4.5);
  scene.add(key);
  const rim = new THREE.DirectionalLight(rimColor, 1.35);
  rim.position.set(4, 3.5, -4);
  scene.add(rim);
  return scene;
}

// Reusable giant party cake inside a clear plastic dome lid
function cake(parent, {scale = 1, flavor = 'choco', dome = true} = {}) {
  const root = group(parent);
  root.scale.setScalar(scale);

  // Gold/black base tray
  cylinder(root, material('#1c2735', {roughness: 0.45}), 0.46, 0.49, 0.045, 0, 0.022, 0);
  ring(root, material(gold, {roughness: 0.35, metalness: 0.3}), 0.465, 0.012, 0, 0.045, 0);

  // Cake body
  const baseColor = flavor === 'choco' ? choco : flavor === 'berry' ? '#e88b98' : '#e6b877';
  const topColor = flavor === 'choco' ? '#36190f' : flavor === 'berry' ? '#fff4f5' : '#f9e2b3';
  cylinder(root, material(baseColor, {roughness: 0.62}), 0.38, 0.39, 0.25, 0, 0.17, 0);
  cylinder(root, material(topColor, {roughness: 0.38}), 0.386, 0.386, 0.04, 0, 0.305, 0);

  // Cream rosettes + cherries around top
  const swirl = material(flavor === 'choco' ? icing : '#fffaf0', {roughness: 0.55});
  const berry = material(flavor === 'berry' ? '#c92a3c' : '#d63e4a', {roughness: 0.28});
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * tau;
    const rx = Math.sin(a) * 0.29;
    const rz = Math.cos(a) * 0.29;
    oval(root, swirl, 0.062, 0.052, 0.062, rx, 0.34, rz);
    if (i % 2 === 0) {
      oval(root, berry, 0.036, 0.036, 0.036, rx, 0.385, rz);
    }
  }
  oval(root, swirl, 0.085, 0.055, 0.085, 0, 0.345, 0);
  oval(root, berry, 0.042, 0.042, 0.042, 0, 0.395, 0);

  // Subtle ganache/icing drip accents tucked smoothly under top rim
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * tau + 0.12;
    const h = 0.04 + (i % 3) * 0.022;
    oval(root, material(topColor, {roughness: 0.3}), 0.026, h, 0.018,
      Math.sin(a) * 0.382, 0.295 - h * 0.7, Math.cos(a) * 0.382);
  }

  // Clear plastic dome lid
  if (dome) {
    const clear = material('#e9f8ff', {transparent: true, opacity: 0.26, roughness: 0.14, metalness: 0.1, side: THREE.DoubleSide});
    const lid = cylinder(root, clear, 0.425, 0.455, 0.39, 0, 0.25, 0, true);
    lid.renderOrder = 3;
    const top = mesh(root, new THREE.CylinderGeometry(0.39, 0.425, 0.05, 32), clear, 0, 0.465, 0);
    top.renderOrder = 3;
    ring(root, material('#ffffff', {transparent: true, opacity: 0.55, roughness: 0.18}), 0.422, 0.008, 0, 0.445, 0);
    // Label sticker on dome side
    printed(root, 0.34, 0.13, 0, 0.21, 0.446, (ctx, w, h) => {
      ctx.fillStyle = '#fff9eb';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = cherry;
      ctx.lineWidth = 10;
      ctx.strokeRect(10, 10, w - 20, h - 20);
      ctx.fillStyle = navy;
      ctx.textAlign = 'center';
      ctx.font = '900 72px Arial';
      ctx.fillText('FAMILY CAKE', w / 2, h * 0.65);
    }, false);
  }
  return root;
}

// Stylized warehouse shopping cart
function shoppingCart(parent, {filled = 0} = {}) {
  const root = group(parent);
  const metal = material('#b4c3cf', {metalness: 0.52, roughness: 0.35});
  const handleMat = material(cherry, {roughness: 0.45});
  const wheelMat = material('#28323d', {roughness: 0.6});

  // Basket frame with crisp stylized metal rails (no messy triangulated wireframe)
  const bx = 0.72, bh = 0.46, bz = 0.96;
  const railMat = material('#9fb2c2', {metalness: 0.48, roughness: 0.34});
  box(root, metal, bx, 0.03, bz, 0, 0.51, 0, 0.01);
  // Corner posts
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      cylinder(root, metal, 0.022, 0.022, 0.5, sx * 0.33, 0.27, sz * 0.42);
      cylinder(root, railMat, 0.02, 0.02, bh, sx * 0.35, 0.74, sz * 0.47);
      const w = cylinder(root, wheelMat, 0.095, 0.095, 0.045, sx * 0.33, 0.095, sz * 0.42);
      w.rotation.z = Math.PI / 2;
    }
    // Side horizontal rails
    for (const y of [0.66, 0.82, 0.97]) {
      box(root, railMat, 0.026, 0.026, bz, sx * 0.355, y, 0, 0.008);
    }
    // Side vertical ribs
    for (const z of [-0.24, 0, 0.24]) {
      cylinder(root, railMat, 0.014, 0.014, bh, sx * 0.355, 0.74, z);
    }
  }
  // Front & back horizontal rails
  for (const sz of [-1, 1]) {
    for (const y of [0.66, 0.82, 0.97]) {
      box(root, railMat, bx, 0.026, 0.026, 0, y, sz * 0.47, 0.008);
    }
  }
  // Push bar handle
  const bar = cylinder(root, handleMat, 0.035, 0.035, 0.78, 0, 1.07, -0.56);
  bar.rotation.z = Math.PI / 2;
  for (const sx of [-1, 1]) {
    tube(root, metal, 0.022, [[sx * 0.36, 0.97, -0.46], [sx * 0.36, 1.07, -0.56]]);
  }

  // Stacked cake domes inside cart
  const positions = [
    [0, 0.54, 0.14, 'choco'],
    [0, 0.54, -0.22, 'berry'],
    [0, 0.94, 0.02, 'choco'],
  ];
  for (let i = 0; i < Math.min(filled, positions.length); i++) {
    const [x, y, z, flavor] = positions[i];
    const c = cake(root, {scale: 0.62, flavor, dome: true});
    c.position.set(x, y, z);
  }
  return root;
}

// Reusable stylized rounded character wired to applyAppearance()
function character(parent, {
  id, shirtColor = teal, pantsColor = '#2b394d', skinColor = skinLight, blush = false, x = 0, z = 0,
} = {}) {
  const root = group(parent, x, 0, z);
  const skinMat = material(skinColor);
  const shirt = material(shirtColor);
  const pants = material(pantsColor);
  const dark = material('#322230');
  const white = material('#fffaf0');

  // Legs + shoes
  for (const side of [-1, 1]) {
    cylinder(root, pants, 0.135, 0.115, 0.55, side * 0.17, 0.31, 0);
    oval(root, material('#2a2a36'), 0.14, 0.08, 0.21, side * 0.17, 0.075, 0.06);
  }
  // Torso
  oval(root, shirt, 0.49, 0.58, 0.29, 0, 0.91, 0);
  ring(root, material(shirtColor).clone(), 0.19, 0.04, 0, 1.38, 0.03);
  cylinder(root, skinMat, 0.145, 0.165, 0.22, 0, 1.47, 0.02);

  // Head with official appearance system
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
    if (blush) {
      oval(head, material('#f09595', {transparent: true, opacity: 0.45}), 0.078, 0.046, 0.02, side * 0.295, -0.065, 0.425);
    }
  }
  oval(head, skinMat, 0.088, 0.072, 0.08, 0, -0.052, 0.484);
  const smile = tube(head, dark, 0.017, [[-0.095, -0.165, 0.474], [0, -0.20, 0.475], [0.095, -0.165, 0.474]]);
  const oh = oval(head, material('#7c3a3a'), 0.062, 0.056, 0.024, 0, -0.18, 0.472);
  oh.visible = false;

  const limbs = [-1, 1].map(side => {
    const sleeve = oval(root, shirt, 0.155, 1, 0.155, 0, 0, 0);
    const forearm = oval(root, skinMat, 0.094, 1, 0.094, 0, 0, 0);
    const hand = group(root);
    oval(hand, skinMat, 0.102, 0.08, 0.115, 0, 0, 0);
    return {sleeve, forearm, hand, side};
  });

  function limbBetween(object, start, end, padding) {
    const direction = end.clone().sub(start);
    const len = direction.length();
    object.position.copy(start).addScaledVector(direction, 0.5);
    object.scale.y = Math.max(0.05, len / 2 + padding);
    object.quaternion.setFromUnitVectors(up, direction.normalize());
  }

  return {
    root,
    head,
    pose(t, {mood = 'calm', lookYaw = 0, lookPitch = 0, leftTarget, rightTarget, elbowLift = 0, bounce = 0, bobPhase = 0} = {}) {
      const hop = Math.abs(Math.sin(t * bpm * Math.PI + bobPhase)) * bounce;
      root.position.y = hop;
      const sample = time => ({
        yaw: lookYaw + Math.sin(time * 2.1 + bobPhase) * 0.14,
        pitch: lookPitch + Math.sin(time * 3.1 + bobPhase) * 0.075,
      });
      const {yaw, pitch} = sample(t);
      head.rotation.set(pitch, yaw, (mood === 'surprised' ? -0.09 : 0.04) * Math.sin(t * 2.6 + bobPhase), 'YXZ');
      hair.updateMotion(t, sample);

      const blink = Math.max(0.09, Math.min(1, Math.abs((t + (id === 'bea' ? 0.3 : 1.7)) % 3.4 - 2.3) * 11));
      const wide = mood === 'surprised' ? 1.15 : 1;
      eyes.forEach((eye, i) => {
        eye.scale.y = blink * wide;
        pupils[i].position.set(0.012 + lookYaw * 0.03, -0.008 - lookPitch * 0.025, 0.044);
        brows[i].position.y = mood === 'surprised' ? 0.258 : mood === 'curious' && i === 1 ? 0.245 : 0.212;
        brows[i].rotation.z = (i === 0 ? 1 : -1) * (mood === 'surprised' ? -0.18 : mood === 'happy' ? 0.12 : -0.05);
      });
      smile.visible = mood !== 'surprised';
      oh.visible = mood === 'surprised';

      limbs.forEach(({sleeve, forearm, hand, side}, i) => {
        const shoulder = new THREE.Vector3(side * 0.41, 1.25, 0.01);
        const target = i === 0
          ? (leftTarget ?? new THREE.Vector3(-0.48, 0.62, 0.22))
          : (rightTarget ?? new THREE.Vector3(0.48, 0.62, 0.22));
        const elbow = new THREE.Vector3(
          side * 0.56,
          0.95 + elbowLift * 0.18,
          Math.max(0.16, target.z * 0.55)
        );
        limbBetween(sleeve, shoulder, elbow, 0.055);
        limbBetween(forearm, elbow, target, 0.04);
        hand.position.copy(target);
      });
    },
  };
}

// Smartphone prop with custom canvas screen
function phone(parent, mode = 'queue') {
  const root = group(parent);
  box(root, material('#1f2633', {roughness: 0.32}), 0.48, 0.88, 0.048, 0, 0, 0, 0.05);
  const screen = printed(root, 0.43, 0.81, 0, 0, 0.026, (ctx, w, h) => {
    ctx.fillStyle = mode === 'fomo' ? '#2c1522' : '#122940';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffcf54';
    ctx.fillRect(28, 34, w - 56, 56);
    ctx.fillStyle = '#16324f';
    ctx.font = '900 40px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(mode === 'fomo' ? 'SOLD OUT!' : 'PILA 6AM', w / 2, 76);

    for (let i = 0; i < 4; i++) {
      const y = 112 + i * 270;
      ctx.fillStyle = i === 0 ? '#a6343e' : i === 1 ? '#29587a' : i === 2 ? '#73422b' : '#4a2b61';
      ctx.fillRect(32, y, w - 64, 240);
      ctx.fillStyle = '#fff5de';
      ctx.font = '900 44px Arial';
      ctx.fillText(mode === 'fomo'
        ? (i === 0 ? 'UBOS NA!' : i === 1 ? 'LAST 1!' : i === 2 ? 'SOLD OUT' : 'PILA NA!')
        : (i === 0 ? '120K VIEWS' : i === 1 ? '6AM PILA' : i === 2 ? 'TRENDING' : 'HABA!'), w / 2, y + 135);
    }
  }, false);
  return {root, screen};
}

// Membership card prop
function membershipCard(parent) {
  const root = group(parent);
  box(root, material(navy, {roughness: 0.28, metalness: 0.22}), 1.48, 0.92, 0.05, 0, 0, 0, 0.07);
  printed(root, 1.38, 0.82, 0, 0, 0.027, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#102944');
    grad.addColorStop(1, '#204f7d');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffcf54';
    ctx.fillRect(0, h * 0.24, w, h * 0.14);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 88px Arial';
    ctx.textAlign = 'left';
    ctx.fillText('MEMBER', 48, h * 0.64);
    ctx.fillStyle = '#ffcf54';
    ctx.font = '800 44px Arial';
    ctx.fillText('CLUB CARD • SULIT', 48, h * 0.82);
  }, false);
  return root;
}

// SET 1: Warehouse Club Bakery Aisle
function buildWarehouse() {
  const scene = setLighting(new THREE.Scene(), '#d7e4ef');
  // Floor
  box(scene, material('#c8cfd6', {roughness: 0.65}), 22, 0.16, 16, 0, -0.08, 0, 0);
  // Navy warehouse back wall
  box(scene, material('#1c3857'), 22, 9, 0.2, 0, 4.2, -3.4, 0);
  // Vertical warehouse steel beams
  for (const x of [-4.6, -1.8, 1.8, 4.6]) {
    box(scene, material('#d9682f'), 0.22, 8.2, 0.22, x, 4.0, -3.1, 0.02);
  }
  // Overhead signage banner (cleanly framed below the HTML title overlay margin)
  printed(scene, 4.4, 0.92, 0, 2.95, -3.02, (ctx, w, h) => {
    ctx.fillStyle = '#122942';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#ffcf54';
    ctx.lineWidth = 14;
    ctx.strokeRect(12, 12, w - 24, h - 24);
    ctx.fillStyle = '#fff5dc';
    ctx.font = '900 84px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('S&R BAKERY', w / 2, h * 0.66);
  }, false);

  // Festive chasing string lights across top
  const bulbs = [];
  for (let i = -6; i <= 6; i++) {
    const x = i * 0.82;
    const y = 2.48 - Math.cos(i * 0.26) * 0.22;
    const bMat = material('#ffe499', {emissive: '#ffb84d', emissiveIntensity: 1.25});
    bulbs.push({mesh: oval(scene, bMat, 0.056, 0.072, 0.056, x, y, -1.8), mat: bMat});
  }

  // Chilled bakery display counter (single crisp level so characters' hands + faces stay unobstructed)
  const counter = group(scene, 0, 0, 0.42);
  box(counter, material('#243b54'), 4.6, 0.82, 0.96, 0, 0.41, 0, 0.05);
  // Warm wood-slat trim & gold LED strip on front face so bottom frame has texture
  for (let i = -6; i <= 6; i++) {
    box(counter, material(i % 2 ? '#2e4a69' : '#1e3248'), 0.28, 0.62, 0.04, i * 0.34, 0.39, 0.48, 0.015);
  }
  box(counter, material('#ffdc85', {emissive: '#ffb84d', emissiveIntensity: 0.4}), 4.5, 0.045, 0.04, 0, 0.77, 0.485, 0.01);
  box(counter, material('#edf4f7', {roughness: 0.32}), 4.68, 0.09, 1.04, 0, 0.84, 0, 0.03);

  // 6 Giant cake slots across the clean single counter (2 rows staggered cleanly in depth)
  const shelfCakes = [];
  const flavors = ['choco', 'berry', 'vanilla', 'choco', 'berry', 'vanilla'];
  for (let i = 0; i < 6; i++) {
    const col = i < 4 ? i : i - 4;
    const x = i < 4 ? -1.44 + col * 0.96 : (col === 0 ? -0.96 : 0.96);
    const z = i < 4 ? 0.14 : -0.24;
    const c = cake(counter, {scale: 0.68, flavor: flavors[i], dome: true});
    c.position.set(x, 0.89, z);
    shelfCakes.push(c);
  }

  // Shopping carts flanking the display in foreground
  const cartFull = shoppingCart(scene, {filled: 3});
  cartFull.position.set(-1.68, 0, 1.52);
  cartFull.rotation.y = 0.58;

  const cartSide = shoppingCart(scene, {filled: 2});
  cartSide.position.set(1.72, 0, 1.58);
  cartSide.rotation.y = -0.62;

  // Cast standing behind the chilled cake display facing camera (3/4 angles)
  const bea = character(scene, {id: 'bea', shirtColor: '#de5b4c', pantsColor: '#253952', blush: true, x: 0.0, z: -0.58});
  bea.root.rotation.y = 0.1;
  const shopper1 = character(scene, {id: 'shopper1', shirtColor: '#2b7a78', pantsColor: '#3a3a4a', x: -1.32, z: -0.52});
  shopper1.root.rotation.y = 0.42;
  const shopper2 = character(scene, {id: 'shopper2', shirtColor: '#6d4c7d', pantsColor: '#2e3447', blush: true, x: 1.32, z: -0.54});
  shopper2.root.rotation.y = -0.45;

  // Behind-glass baker + tray rack (only visible during `daily` shot!)
  const bakerGroup = group(scene, 0, 0, -2.05);
  const baker = character(bakerGroup, {id: 'baker', shirtColor: '#f6f6f2', pantsColor: '#384654', skinColor: skinWarm, x: -0.62, z: 0});
  baker.root.rotation.y = 0.35;
  const rack = group(bakerGroup, 0.85, 0, -0.2);
  for (const sx of [-0.55, 0.55]) {
    box(rack, material('#a4b4c2'), 0.06, 2.4, 0.06, sx, 1.2, 0, 0.01);
  }
  const rackCakes = [];
  for (let r = 0; r < 3; r++) {
    box(rack, material('#cfd9e0'), 1.15, 0.05, 0.72, 0, 0.75 + r * 0.62, 0, 0.01);
    for (let k = 0; k < 2; k++) {
      const c = cake(rack, {scale: 0.55, flavor: (r + k) % 2 ? 'berry' : 'choco', dome: false});
      c.position.set(-0.26 + k * 0.52, 0.78 + r * 0.62, 0);
      rackCakes.push(c);
    }
  }

  return {scene, bulbs, shelfCakes, rackCakes, cartFull, cartSide, bea, shopper1, shopper2, baker, bakerGroup};
}

// SET 2: Quiet Local Neighborhood Bakery (`compare`)
function buildLocalBakery() {
  const scene = setLighting(new THREE.Scene(), '#fae5c3', '#fff4df', '#ffd1a3');
  box(scene, material('#e4c094'), 16, 0.14, 12, 0, -0.07, 0, 0);
  box(scene, material('#f4d2a4'), 16, 7.5, 0.18, 0, 3.6, -2.5, 0);
  // Striped awning raised clear of the clerk's chef hat
  for (let i = -5; i <= 5; i++) {
    box(scene, material(i % 2 ? '#fff4e0' : '#c95342'), 0.76, 0.25, 0.85, i * 0.76, 3.95, -1.9, 0.04);
  }
  printed(scene, 3.4, 0.75, 0, 3.25, -2.36, (ctx, w, h) => {
    ctx.fillStyle = '#5e3828';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffebc2';
    ctx.font = '900 72px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('LOCAL BAKERY', w / 2, h * 0.64);
  }, false);

  // Calm wooden counter + neat pastries & cakes
  box(scene, material(warmWood), 4.8, 0.9, 1.25, 0, 0.45, -0.2, 0.05);
  box(scene, material('#fff4e3'), 4.9, 0.08, 1.32, 0, 0.92, -0.2, 0.03);
  const items = [];
  for (let i = 0; i < 4; i++) {
    const c = cake(scene, {scale: 0.56, flavor: i % 2 ? 'vanilla' : 'choco', dome: false});
    c.position.set(-1.35 + i * 0.9, 0.96, -0.18);
    items.push(c);
  }
  const clerk = character(scene, {id: 'baker', shirtColor: '#f7f1e3', pantsColor: '#5c4335', skinColor: skinWarm, x: 0.1, z: -1.1});
  return {scene, items, clerk};
}

// SET 3: Morning Queue / Social Media / Join Line (`social`, `scroll`, `join`)
function buildQueue() {
  const scene = setLighting(new THREE.Scene(), '#c8def2', '#fff3dc', '#a9dcff');
  box(scene, material('#bfc6cf'), 18, 0.15, 16, 0, -0.075, 0, 0);
  box(scene, material('#203d5e'), 18, 8.5, 0.25, 0, 4.1, -3.5, 0);
  printed(scene, 4.2, 0.95, 0, 3.2, -3.32, (ctx, w, h) => {
    ctx.fillStyle = '#cf3642';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 84px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('ENTRANCE', w / 2, h * 0.66);
  }, false);

  const shopper1 = character(scene, {id: 'shopper1', shirtColor: '#2b7a78', x: -0.95, z: -0.45});
  const shopper2 = character(scene, {id: 'shopper2', shirtColor: '#6d4c7d', blush: true, x: 0.2, z: -0.9});
  const bea = character(scene, {id: 'bea', shirtColor: '#de5b4c', blush: true, x: 0.1, z: 1.05});
  const emptyCart = shoppingCart(scene, {filled: 0});
  emptyCart.position.set(0.1, 0, 1.9);

  const phoneQueue = phone(scene, 'queue');
  phoneQueue.root.position.set(0.88, 1.48, 1.38);
  const phoneFomo = phone(scene, 'fomo');
  phoneFomo.root.position.set(0.68, 1.25, 1.72);
  phoneFomo.root.scale.setScalar(0.88);

  return {scene, shopper1, shopper2, bea, emptyCart, phoneQueue, phoneFomo};
}

// SET 4: Studio Comparison & Mechanism (`myth`, `truth`, `size`, `compare_size`, `card`)
function buildStudio() {
  const scene = setLighting(new THREE.Scene(), '#1d3c57', '#fff2d6', '#98e2ff');
  box(scene, material('#18334a'), 24, 0.16, 18, 0, -0.08, 0, 0);
  box(scene, material('#224666'), 24, 11, 0.2, 0, 5.2, -3.2, 0);

  // Center hero pedestal
  const centerGroup = group(scene);
  cylinder(centerGroup, material('#d7e6ed'), 0.92, 1.02, 0.26, 0, 0.13, 0);
  const heroCake = cake(centerGroup, {scale: 1.38, flavor: 'choco', dome: true});
  heroCake.position.set(0, 0.26, 0);

  // Myth floating tags with crisp labels
  const mythTags = group(centerGroup);
  const tag1 = group(mythTags, -0.58, 1.48, 0.35);
  tag1.scale.setScalar(0.84);
  box(tag1, material('#9c2c38'), 0.94, 0.30, 0.08, 0, 0, 0, 0.05);
  printed(tag1, 0.84, 0.22, 0, 0, 0.045, (ctx, w, h) => {
    ctx.fillStyle = '#fff5de';
    ctx.font = '900 112px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('SECRET?', w / 2, h * 0.74);
  });
  const tag2 = group(mythTags, 0.58, 1.42, 0.35);
  tag2.scale.setScalar(0.84);
  box(tag2, material('#b86e18'), 0.88, 0.30, 0.08, 0, 0, 0, 0.05);
  printed(tag2, 0.78, 0.22, 0, 0, 0.045, (ctx, w, h) => {
    ctx.fillStyle = '#fff5de';
    ctx.font = '900 112px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('PROMO?', w / 2, h * 0.74);
  });

  // 3 Pillars for `truth`
  const pillarsGroup = group(scene);
  const pillarColors = ['#1e5b78', '#b36b19', '#a6343e'];
  const pillarLabels = ['SUKAT', 'CARD', 'FOMO'];
  const pillars = [0, 1, 2].map(i => {
    const p = group(pillarsGroup, -1.25 + i * 1.25, 0, 0);
    const col = box(p, material(pillarColors[i]), 0.92, 1.85, 0.56, 0, 0.92, 0, 0.08);
    printed(p, 0.82, 0.42, 0, 1.15, 0.3, (ctx, w, h) => {
      ctx.fillStyle = '#fff5dc';
      ctx.font = '900 100px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(pillarLabels[i], w / 2, h * 0.72);
    });
    return {root: p, col};
  });

  // Side-by-side comparison (`compare_size`) sized cleanly for 9:16 portrait
  const compareGroup = group(scene);
  cylinder(compareGroup, material('#d7e6ed'), 0.62, 0.68, 0.22, -0.68, 0.11, 0);
  const bigCake = cake(compareGroup, {scale: 0.96, flavor: 'choco', dome: true});
  bigCake.position.set(-0.68, 0.22, 0);

  cylinder(compareGroup, material('#ecd7bf'), 0.64, 0.7, 0.22, 0.68, 0.11, 0);
  const smallCakes = [0, 1, 2].map(i => {
    const a = (i / 3) * tau + 0.35;
    const sc = cake(compareGroup, {scale: 0.41, flavor: i === 1 ? 'berry' : 'vanilla', dome: false});
    sc.position.set(0.68 + Math.cos(a) * 0.29, 0.22, Math.sin(a) * 0.26);
    return sc;
  });

  // Membership card shot (`card`) — clean unobstructed portrait layout
  const cardGroup = group(scene);
  const cardObj = membershipCard(cardGroup);
  cardObj.position.set(0, 0.85, 0.42);
  cardObj.scale.setScalar(0.92);
  const cardBea = character(cardGroup, {id: 'bea', shirtColor: '#de5b4c', blush: true, x: 0, z: -0.45});
  cardBea.root.rotation.y = 0;
  const sulitMeter = group(cardGroup, 0, 0.18, 0.45);
  box(sulitMeter, material('#2c445c'), 1.55, 0.28, 0.28, 0, 0.14, 0, 0.08);
  const sulitFill = box(sulitMeter, material(gold), 1.44, 0.18, 0.3, -0.72, 0.14, 0.02, 0.05);
  printed(sulitMeter, 0.75, 0.2, 0, 0.14, 0.18, (ctx, w, h) => {
    ctx.fillStyle = '#fff5dc';
    ctx.font = '900 120px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('SULIT!', w / 2, h * 0.78);
  });

  // Rising sparkle particles flanking left/right edges (clear of Bea's face and MEMBER card!)
  const sparkles = Array.from({length: 8}, (_, i) => {
    const side = i % 2 === 0 ? -1 : 1;
    const x = side * (0.95 + (i % 4) * 0.08);
    const sp = box(cardGroup, material(i % 2 ? '#ffe47a' : '#7ef9ff', {emissive: i % 2 ? '#ffb84d' : '#38bdf8', emissiveIntensity: 0.9}),
      0.085, 0.085, 0.085, x, 0.3, 0.25, 0.015);
    return sp;
  });

  return {scene, centerGroup, heroCake, mythTags, tag1, tag2, pillarsGroup, pillars,
    compareGroup, bigCake, smallCakes, cardGroup, cardObj, cardBea, sulitFill, sparkles};
}

// Multi-waypoint continuous camera paths: [camX, camY, camZ, lookX, lookY, lookZ]
// Every shot sweeps through 3–4 distinct positions/subjects non-stop (no dead holds or stops!)
const cameras = {
  hook: [
    [-2.15, 2.35, 6.95, -1.45, 1.05, 1.15],  // sweeping past overflowing left cart
    [-0.75, 2.02, 5.15, -0.35, 1.35, 0.05],  // diving toward shopper1 + cakes
    [0.95, 1.88, 4.95, 0.25, 1.28, -0.15],   // banking past Bea's grab
    [1.95, 2.28, 6.45, 0.85, 1.18, 0.65],    // whipping past right cart out
  ],
  compare: [
    [-2.35, 2.35, 6.85, -1.05, 1.22, -0.35], // fast pan from left pastry end
    [-0.35, 1.85, 5.35, 0.12, 1.48, -0.65],  // pushing past counter to waving clerk
    [1.65, 2.05, 5.95, 0.65, 1.28, -0.35],   // sweeping across calm empty counter
    [2.45, 2.55, 7.15, 0.0, 1.65, -0.8],     // pulling out showing zero queue
  ],
  title: [
    [-2.45, 1.45, 7.85, -0.5, 1.15, 0.35],   // low hero fly-in left
    [-0.65, 2.15, 6.25, 0.0, 1.68, -0.35],   // soaring up past cakes toward sign
    [1.15, 2.65, 6.75, 0.25, 1.78, -0.55],   // swinging right high
    [2.25, 2.22, 7.45, -0.1, 1.55, -0.25],   // whip-out across full aisle
  ],
  handaan: [
    [-2.95, 2.95, 8.15, -1.25, 1.45, -0.35], // high crane sweep from left beams
    [-0.85, 2.05, 5.95, -0.15, 1.38, -0.25], // diving down across festive lights
    [1.35, 1.88, 5.85, 0.65, 1.32, -0.15],   // tracking right across shoppers
    [2.85, 2.75, 7.75, 0.35, 1.58, -0.45],   // climbing out right
  ],
  carts: [
    [-2.25, 1.65, 5.45, -1.55, 0.85, 1.35],  // tight whip past left full cart
    [-0.65, 2.15, 4.75, -0.25, 1.05, 0.35],  // flying across cake domes
    [1.25, 1.75, 4.65, 0.95, 1.15, 0.15],    // cutting right to grabbing hands
    [2.35, 1.68, 5.65, 1.55, 0.88, 1.35],    // tracking past right stacked cart
  ],
  social: [
    [2.75, 2.35, 6.95, 0.45, 1.38, 0.15],    // swoop from far right queue
    [0.85, 1.85, 4.85, 0.55, 1.42, 0.95],    // rapid push onto phone feed
    [-1.45, 2.08, 5.65, -0.55, 1.48, -0.35], // whipping past shoppers in line
    [-2.15, 2.45, 6.75, 0.15, 1.35, 0.35],   // pulling back around the line
  ],
  myth: [
    [-2.65, 2.25, 6.05, 0.0, 1.05, 0.0],     // fast arc left
    [-0.45, 1.55, 4.65, 0.0, 0.95, 0.0],     // low dive straight at cake
    [1.45, 1.98, 5.35, 0.0, 1.08, 0.0],      // whipping up right to falling tags
    [2.55, 2.42, 6.45, 0.0, 0.95, 0.0],      // orbiting wide out
  ],
  truth: [
    [-2.85, 2.55, 7.65, -1.25, 1.05, 0.0],   // sweeping directly past PILLAR 1 (SUKAT)
    [-0.45, 1.72, 6.15, 0.0, 1.12, 0.0],     // rushing across PILLAR 2 (CARD)
    [1.95, 2.05, 6.35, 1.25, 1.08, 0.0],     // sweeping past PILLAR 3 (FOMO)
    [0.0, 2.45, 7.95, 0.0, 1.15, 0.0],       // pulling fast to show all 3 pillars
  ],
  size: [
    [-2.45, 1.35, 5.25, 0.0, 0.85, 0.0],     // low dramatic hero circle left
    [-0.35, 1.95, 4.15, 0.0, 0.95, 0.0],     // soaring right over frosting rosettes
    [1.75, 1.48, 4.45, 0.0, 0.88, 0.0],      // wrapping tight around dome sticker
    [2.15, 2.15, 5.55, 0.0, 0.92, 0.0],      // climbing away
  ],
  compare_size: [
    [-1.95, 1.95, 5.15, -0.72, 0.65, 0.0],   // locking fast onto GIANT cake
    [-0.45, 2.55, 5.95, 0.0, 0.62, 0.0],     // crane sweep up over center
    [1.55, 1.88, 4.95, 0.72, 0.58, 0.0],     // diving straight onto 3 small cakes
    [0.15, 2.28, 6.45, 0.0, 0.6, 0.0],       // snapping out wide to compare both
  ],
  card: [
    [-2.35, 2.15, 6.25, -0.25, 1.15, 0.25],  // sweeping left across MEMBER card
    [-0.35, 1.65, 4.85, 0.0, 1.08, 0.35],    // fast push into SULIT! gold bar
    [1.45, 2.18, 5.35, 0.05, 1.55, -0.25],   // banking up to Bea's happy face
    [2.25, 2.45, 6.55, 0.0, 1.25, 0.15],     // pulling out sweeping right
  ],
  fomo: [
    [-2.15, 2.45, 6.25, -0.65, 1.22, 0.1],   // fast track across emptying shelf
    [-0.15, 1.72, 4.35, -0.35, 1.22, 0.2],   // punching straight at last cake
    [1.45, 2.02, 4.95, 0.35, 1.48, -0.35],   // whipping up to shocked Bea/shopper2
    [-1.15, 2.25, 5.55, -0.25, 1.25, 0.05],  // circling back across spotlight
  ],
  daily: [
    [-1.85, 2.25, 2.85, -0.45, 1.45, -2.05], // sweeping in onto baker's face
    [-0.15, 1.85, 2.15, 0.35, 1.38, -2.15],  // pushing briskly across glass toward rack
    [1.55, 2.15, 2.55, 0.85, 1.35, -2.25],   // tracking along finite cake trays
    [0.35, 2.45, 3.25, 0.2, 1.42, -2.1],     // pulling back wide across window
  ],
  scroll: [
    [-1.65, 2.22, 5.95, 0.05, 1.52, 1.0],    // rushing past shocked left profile
    [0.65, 1.75, 4.15, 0.65, 1.32, 1.65],    // whip-zoom directly onto SOLD OUT phone
    [1.75, 1.98, 4.95, 0.22, 1.58, 1.05],    // swinging right to Bea's wide eyes
    [-0.55, 2.38, 6.25, 0.18, 1.35, 1.35],   // banking back up to empty cart + phone
  ],
  join: [
    [2.35, 2.48, 6.95, 0.15, 1.15, 1.35],    // chasing right alongside empty cart
    [0.55, 1.78, 5.25, 0.08, 1.28, 0.65],    // flying down beside Bea rolling forward
    [-1.55, 2.15, 5.85, -0.15, 1.35, -0.25], // whipping past queue shoppers
    [0.95, 2.45, 6.65, 0.05, 1.25, 0.15],    // soaring out behind queue
  ],
  resolve: [
    [-2.55, 2.65, 7.65, -0.85, 1.42, -0.15], // sweeping hero drone left
    [-0.45, 1.88, 5.85, 0.0, 1.32, 0.15],    // diving low across remaining cakes
    [1.85, 2.12, 6.15, 0.45, 1.45, -0.25],   // swinging right across smiling cast
    [0.25, 2.55, 7.45, 0.0, 1.52, -0.15],    // climbing fast center-right
  ],
  loop: [
    [-1.25, 2.18, 5.65, -0.35, 1.32, 0.15],  // sweeping right into opening match
    [-2.15, 2.35, 6.95, -1.45, 1.05, 1.15],  // exact seamless match to hook[0]!
  ],
};

export function createFilm(canvas) {
  const renderer = new THREE.WebGLRenderer({canvas, antialias: true, preserveDrawingBuffer: true});
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  const camera = new THREE.PerspectiveCamera(44, canvas.width / canvas.height, 0.05, 85);

  const warehouse = buildWarehouse();
  const localBakery = buildLocalBakery();
  const queue = buildQueue();
  const studio = buildStudio();

  // Prebuild smooth non-stop Catmull-Rom splines for position & lookAt per shot
  const cameraPaths = Object.fromEntries(
    Object.entries(cameras).map(([id, pts]) => {
      const posCurve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], p[2])), false, 'catmullrom', 0.65);
      const lookCurve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[3], p[4], p[5])), false, 'catmullrom', 0.65);
      return [id, {posCurve, lookCurve}];
    })
  );

  function setCamera(shot, p, globalTime) {
    const {posCurve, lookCurve} = cameraPaths[shot];
    // Constant, brisk non-stop momentum along the full spline with a quick subtle whip acceleration at cuts!
    const t = Math.max(0, Math.min(1, p));
    const pos = posCurve.getPointAt(t);
    const look = lookCurve.getPointAt(t);
    const vel = posCurve.getTangentAt(t);

    // Subtle energetic continuous handheld float on top of rapid dolly/orbit travel
    const floatX = Math.sin(globalTime * 4.2) * 0.055;
    const floatY = Math.cos(globalTime * 5.1) * 0.038;
    const urgent = ['hook', 'carts', 'fomo', 'scroll', 'join'].includes(shot);

    camera.position.set(pos.x + floatX, pos.y + floatY, pos.z);
    // Dynamic FOV breathing for exhilarating speed sensation (41°–49°)
    camera.fov = (urgent ? 47.5 : 44.5) + Math.sin(t * Math.PI * 2) * 3.0 + Math.abs(vel.z) * 2.0;
    camera.updateProjectionMatrix();
    camera.lookAt(look.x, look.y, look.z);

    // Physical FPV-style banking roll proportional to lateral camera velocity!
    const bank = THREE.MathUtils.clamp(-vel.x * (urgent ? 0.085 : 0.055), -0.075, 0.075);
    camera.rotation.z += bank + Math.sin(globalTime * 3.8) * 0.01;
  }

  return {
    draw(shot, t, duration, globalTime = t) {
      const p = Math.min(1, t / Math.max(0.05, duration));
      setCamera(shot, p, globalTime);

      if (['hook', 'title', 'handaan', 'carts', 'fomo', 'daily', 'resolve', 'loop'].includes(shot)) {
        const w = warehouse;
        // Chasing festive holiday string lights (preserve oval base scale!)
        w.bulbs.forEach((b, i) => {
          const on = Math.sin(globalTime * 7.5 + i * 0.9) > 0;
          b.mat.emissiveIntensity = on ? 2.1 : 0.4;
          const k = on ? 1.18 : 0.88;
          b.mesh.scale.set(0.056 * k, 0.072 * k, 0.056 * k);
        });
        // Scarcity animation + pulsing spotlight cake in `fomo`
        w.shelfCakes.forEach((c, i) => {
          if (shot === 'fomo') {
            c.visible = i === 1 || i > Math.floor(p * 6.2);
            const pulse = i === 1 ? 0.68 * (1 + Math.abs(Math.sin(t * 9.0)) * 0.14) : 0.68;
            c.scale.setScalar(pulse);
            c.rotation.y = i === 1 ? t * 2.2 : 0;
          } else if (shot === 'resolve') {
            c.visible = i < 3;
            c.scale.setScalar(0.68 * (1 + Math.sin(t * 5 + i) * 0.06));
            c.rotation.y = t * 1.1 + i;
          } else if (shot === 'hook' || shot === 'loop') {
            c.visible = i < 4;
            c.scale.setScalar(0.68 * (1 + Math.sin(t * 4.2 + i) * 0.04));
            c.rotation.y = Math.sin(t * 2 + i) * 0.16;
          } else {
            c.visible = true;
            c.scale.setScalar(0.68);
            c.rotation.y = Math.sin(t * 1.8 + i) * 0.12;
          }
        });
        // Keep warehouse crowd clear of the bakery-window rack during `daily`, and hide baker otherwise
        w.bea.root.visible = shot !== 'daily';
        w.shopper1.root.visible = shot !== 'daily';
        w.shopper2.root.visible = shot !== 'daily';
        w.bakerGroup.visible = shot === 'daily';
        w.rackCakes.forEach((c, i) => {
          c.visible = shot !== 'daily' || i < Math.max(1, Math.round(6 - p * 4.5));
          c.rotation.y = t * 0.9;
        });

        const reachWaveL = Math.sin(t * 6.2) * 0.14;
        const reachWaveR = Math.cos(t * 6.2) * 0.14;
        const exciting = ['hook', 'carts', 'fomo', 'title', 'resolve'].includes(shot);
        w.bea.pose(t, {
          mood: shot === 'fomo' ? 'surprised' : shot === 'resolve' || shot === 'loop' || shot === 'title' ? 'happy' : 'curious',
          lookYaw: shot === 'loop' ? 0 : Math.sin(t * 2.4) * 0.25,
          leftTarget: new THREE.Vector3(-0.34, 1.06 + (exciting ? Math.max(0, reachWaveL) : 0.04), 0.58 + (exciting ? 0.08 : 0)),
          rightTarget: new THREE.Vector3(0.34, 1.06 + (exciting ? Math.max(0, reachWaveR) : 0.04), 0.58 + (exciting ? 0.08 : 0)),
          elbowLift: exciting ? 0.38 : 0.1,
          bounce: exciting ? 0.095 : 0.045,
          bobPhase: 0,
        });
        w.shopper1.pose(t, {
          mood: 'curious',
          leftTarget: new THREE.Vector3(-0.42, 0.98 + reachWaveR * 0.6, 0.5),
          rightTarget: new THREE.Vector3(0.45, 1.15 + Math.abs(reachWaveL), 0.58),
          bounce: 0.08,
          bobPhase: 1.1,
        });
        w.shopper2.pose(t, {
          mood: 'surprised',
          leftTarget: new THREE.Vector3(-0.45, 1.14 + Math.abs(reachWaveR), 0.56),
          rightTarget: new THREE.Vector3(0.42, 0.98 + reachWaveL * 0.6, 0.5),
          bounce: 0.09,
          bobPhase: 2.2,
        });
        w.baker.pose(t, {
          mood: 'happy',
          leftTarget: new THREE.Vector3(0.35 + Math.sin(t * 4.5) * 0.16, 1.12, 0.42),
          rightTarget: new THREE.Vector3(0.68 + Math.sin(t * 4.5) * 0.16, 1.12, 0.42),
          bounce: 0.06,
          bobPhase: 0.5,
        });
        // Lively rolling carts
        w.cartFull.position.z = shot === 'carts' ? lerp(1.78, 1.24, easeOutCubic(p)) : 1.52 + Math.sin(t * 2.2) * 0.06;
        w.cartSide.position.z = shot === 'carts' ? lerp(1.86, 1.32, easeOutCubic(p)) : 1.58 + Math.cos(t * 2.2) * 0.06;
        w.cartFull.rotation.y = 0.58 + (shot === 'carts' ? Math.sin(t * 6.5) * 0.08 : 0);
        w.cartSide.rotation.y = -0.62 + (shot === 'carts' ? Math.cos(t * 6.5) * 0.08 : 0);
        renderer.render(w.scene, camera);
        return;
      }

      if (shot === 'compare') {
        localBakery.items.forEach((c, i) => {
          c.rotation.y = t * 1.1 + i;
        });
        localBakery.clerk.pose(t, {
          mood: 'happy',
          lookYaw: Math.sin(t * 1.9) * 0.22,
          leftTarget: new THREE.Vector3(-0.46, 0.92, 0.35),
          rightTarget: new THREE.Vector3(0.48, 1.48 + Math.sin(t * 6.5) * 0.12, 0.32),
          bounce: 0.05,
        });
        renderer.render(localBakery.scene, camera);
        return;
      }

      if (['social', 'scroll', 'join'].includes(shot)) {
        const q = queue;
        q.phoneQueue.root.visible = shot === 'social';
        q.phoneFomo.root.visible = shot === 'scroll';
        q.phoneQueue.root.rotation.y = -0.35 + Math.sin(t * 3.8) * 0.18;
        q.phoneQueue.root.position.y = 1.48 + Math.sin(t * 5.2) * 0.08;
        const phoneShake = shot === 'scroll' ? Math.sin(t * 18) * 0.03 * p : 0;
        q.phoneFomo.root.rotation.y = -0.22 + Math.sin(t * 4.5) * 0.14;
        q.phoneFomo.root.position.y = 1.25 + Math.sin(t * 6.5) * 0.08;
        q.phoneFomo.root.position.x = 0.68 + phoneShake;

        q.shopper1.pose(t, {mood: 'curious', bounce: 0.065, bobPhase: 0.4});
        q.shopper2.pose(t, {
          mood: 'happy',
          rightTarget: new THREE.Vector3(0.32, 1.45 + Math.sin(t * 5) * 0.08, 0.4),
          bounce: 0.07,
          bobPhase: 1.4,
        });
        q.bea.root.position.z = shot === 'join' ? lerp(1.65, 0.05, easeOutCubic(p)) : 1.05;
        q.emptyCart.position.z = q.bea.root.position.z + 0.85;
        q.emptyCart.rotation.z = shot === 'join' ? Math.sin(t * 9) * 0.025 : 0;
        q.bea.pose(t, {
          mood: shot === 'scroll' ? 'surprised' : shot === 'join' ? 'curious' : 'happy',
          lookYaw: shot === 'scroll' ? 0.34 : Math.sin(t * 2.2) * 0.18,
          lookPitch: shot === 'scroll' ? 0.08 + Math.sin(t * 7) * 0.04 : 0,
          leftTarget: new THREE.Vector3(-0.34, 1.08, shot === 'join' ? 0.52 : 0.32),
          rightTarget: new THREE.Vector3(0.34, 1.08, shot === 'join' ? 0.52 : 0.32),
          bounce: shot === 'join' ? 0.11 : shot === 'scroll' ? 0.085 : 0.05,
        });
        renderer.render(q.scene, camera);
        return;
      }

      // Studio shots with crisp backOut pop-ins & lively spins
      const s = studio;
      s.centerGroup.visible = shot === 'myth' || shot === 'size';
      s.mythTags.visible = shot === 'myth';
      s.pillarsGroup.visible = shot === 'truth';
      s.compareGroup.visible = shot === 'compare_size';
      s.cardGroup.visible = shot === 'card';

      if (shot === 'myth' || shot === 'size') {
        s.heroCake.rotation.y = t * 1.45;
        s.heroCake.position.y = shot === 'size' ? lerp(0.22, 0.58, backOut(p * 1.5)) : 0.26 + Math.sin(t * 4.5) * 0.06;
        s.heroCake.scale.setScalar(shot === 'size' ? 1.38 * (0.85 + 0.15 * backOut(p * 1.8)) : 1.38);
        const drop = smoothstep(p, 0.58, 0.96);
        s.tag1.position.y = 1.48 - drop * 0.92 + Math.sin(t * 6.5) * 0.06;
        s.tag2.position.y = 1.42 - drop * 0.98 + Math.cos(t * 6.5) * 0.06;
        s.tag1.rotation.z = Math.sin(t * 9) * 0.11 - drop * 0.42;
        s.tag2.rotation.z = -Math.sin(t * 9) * 0.11 + drop * 0.42;
      }
      if (shot === 'truth') {
        s.pillars.forEach(({root}, i) => {
          const rise = backOut((p - i * 0.14) / 0.34);
          root.position.y = lerp(-1.85, 0, rise);
          root.rotation.y = Math.sin(t * 3.0 + i) * 0.09;
        });
      }
      if (shot === 'compare_size') {
        s.bigCake.rotation.y = t * 1.15;
        s.bigCake.position.y = 0.22 + Math.abs(Math.sin(t * 4.2)) * 0.08;
        s.smallCakes.forEach((c, i) => {
          c.rotation.y = -t * 1.6 + i;
          c.position.y = 0.22 + Math.abs(Math.sin(t * 5.2 + i * 1.2)) * 0.06;
        });
      }
      if (shot === 'card') {
        const pop = backOut(p * 2.2);
        s.cardObj.scale.setScalar(0.92 * pop);
        s.cardObj.rotation.y = Math.sin(t * 3.6) * 0.28;
        s.cardObj.rotation.z = Math.cos(t * 2.8) * 0.06;
        s.cardObj.position.y = 0.85 + Math.sin(t * 4.8) * 0.06;
        const fill = easeOutCubic(Math.min(1, p * 1.25));
        s.sulitFill.scale.x = Math.max(0.05, fill);
        s.sulitFill.position.x = -0.72 + fill * 0.72;
        s.sparkles.forEach((sp, i) => {
          const phase = (t * 1.2 + i * 0.23) % 1;
          sp.position.y = 0.25 + phase * 1.95;
          sp.rotation.set(t * 4 + i, t * 3, 0);
          sp.scale.setScalar(Math.sin(phase * Math.PI) * 1.15);
          sp.visible = fill > 0.25;
        });
        s.cardBea.pose(t, {
          mood: 'happy',
          lookYaw: Math.sin(t * 2.2) * 0.22,
          leftTarget: new THREE.Vector3(-0.48, 1.25 + Math.sin(t * 5) * 0.1, 0.45),
          rightTarget: new THREE.Vector3(0.48, 1.15 + Math.cos(t * 5) * 0.1, 0.4),
          bounce: 0.085,
        });
      }
      renderer.render(s.scene, camera);
    },
    dispose() {
      renderer.dispose();
    },
  };
}
