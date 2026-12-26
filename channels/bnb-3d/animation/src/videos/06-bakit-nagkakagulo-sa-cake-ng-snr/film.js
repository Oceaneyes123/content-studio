import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {applyAppearance} from '../../characters/appearance.js';
import appearance from './appearance.json';

const {lerp, smoothstep} = THREE.MathUtils;
const tau = Math.PI * 2;
const up = new THREE.Vector3(0, 1, 0);
const sphere = new THREE.SphereGeometry(1, 18, 14);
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

function drawLogo(ctx, logo, x, y, width, height) {
  const scale = Math.min(width / logo.width, height / logo.height);
  const w = logo.width * scale;
  const h = logo.height * scale;
  ctx.drawImage(logo, x + (width - w) / 2, y + (height - h) / 2, w, h);
}

function ringSponge() {
  const profile = [
    [0.163, 0.05], [0.165, 0.12], [0.168, 0.23], [0.153, 0.32],
    [0.180, 0.355], [0.224, 0.375], [0.292, 0.382], [0.343, 0.358],
    [0.374, 0.315], [0.391, 0.238], [0.385, 0.132], [0.363, 0.05],
    [0.163, 0.05],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const geometry = new THREE.LatheGeometry(profile.reverse(), 64);
  const vertices = geometry.getAttribute('position');
  const colors = [];
  const base = new THREE.Color();
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i), y = vertices.getY(i), z = vertices.getZ(i);
    const roughness = Math.sin(91 * x + 55 * y) * Math.cos(76 * z - 67 * y);
    const crumb = Math.sin(57 * x + 38 * z + 63 * y) * 0.08 + roughness * 0.1;
    const crust = y > 0.25 ? 1 : 0.68;
    base.set('#603926').multiplyScalar(crust + crumb);
    colors.push(base.r, base.g, base.b);
    vertices.setXYZ(i, x * (1 + roughness * 0.021), y + roughness * 0.009, z * (1 + roughness * 0.021));
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

const spongeGeometry = ringSponge();
const spongeSurface = material('#ffffff', {vertexColors: true, roughness: 0.93});
const chipGeometry = new THREE.DodecahedronGeometry(1);
const chipSurfaces = [material('#35241f'), material('#4b2d22'), material('#e9b774')];

function chocolateRing(parent) {
  mesh(parent, spongeGeometry, spongeSurface);
  const transform = new THREE.Object3D();
  chipSurfaces.forEach((surface, shade) => {
    const count = shade === 2 ? 14 : 20;
    const chips = new THREE.InstancedMesh(chipGeometry, surface, count);
    for (let i = 0; i < count; i++) {
      const seed = i + 23 * shade;
      const angle = seed * 2.39996;
      const radius = 0.185 + 0.179 * (0.5 + 0.5 * Math.sin(seed * 56.39));
      const size = 0.012 + 0.012 * (0.5 + 0.5 * Math.sin(seed * 23.71));
      const height = 0.383 - (radius - 0.27) ** 2 * 3.1;
      transform.position.set(Math.cos(angle) * radius, height, Math.sin(angle) * radius);
      transform.rotation.set(seed * 0.62, angle, seed * 1.13);
      transform.scale.set(size, size * 0.65, size * 0.78);
      transform.updateMatrix();
      chips.setMatrixAt(i, transform.matrix);
    }
    parent.add(chips);
  });
}

// The official product reference has a dark ring sponge and three colors of chips.
// Reusable giant party cake inside a clear plastic dome lid
function cake(parent, {scale = 1, flavor = 'choco', dome = true, ringCake = true, logo} = {}) {
  const root = group(parent);
  root.scale.setScalar(scale);

  // Gold/black base tray
  cylinder(root, material('#1c2735', {roughness: 0.45}), 0.46, 0.49, 0.045, 0, 0.022, 0);
  ring(root, material(ringCake ? '#20242a' : gold, {roughness: 0.35, metalness: 0.3}), 0.465, 0.012, 0, 0.045, 0);

  if (ringCake) {
    chocolateRing(root);
  } else {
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

  }

  // Clear plastic dome lid
  if (dome) {
    const clear = material('#e9f8ff', {transparent: true, opacity: ringCake ? 0.16 : 0.26, roughness: 0.14, metalness: 0.1, side: THREE.DoubleSide});
    const lid = cylinder(root, clear, 0.425, 0.455, 0.39, 0, 0.25, 0, true);
    lid.renderOrder = 3;
    const top = mesh(root, new THREE.CylinderGeometry(0.39, 0.425, 0.05, 32), clear, 0, 0.465, 0);
    top.renderOrder = 3;
    ring(root, material('#ffffff', {transparent: true, opacity: 0.55, roughness: 0.18}), 0.422, 0.008, 0, 0.445, 0);
    if (logo) {
      printed(root, 0.31, 0.10, 0, 0.139, 0.455, (ctx, w, h) => {
        ctx.fillStyle = '#fff9eb';
        ctx.fillRect(0, 0, w, h);
        drawLogo(ctx, logo, 30, 17, w * 0.28, h - 34);
        ctx.fillStyle = navy;
        ctx.font = 'bold 54px Arial';
        ctx.fillText('TRIPLE CHOCO', w * 0.35, h * 0.44);
        ctx.fillText('RING CAKE', w * 0.35, h * 0.72);
      }, false);
    }
  }
  return root;
}

// Stylized warehouse shopping cart
function shoppingCart(parent, {filled = 0, color = cherry, logo} = {}) {
  const root = group(parent);
  const metal = material('#b4c3cf', {metalness: 0.52, roughness: 0.35});
  const handleMat = material(color, {roughness: 0.45});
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
    [0, 0.53, 0.24, 'choco'],
    [0, 0.53, -0.24, 'berry'],
    [0, 0.77, 0.24, 'choco'],
  ];
  for (let i = 0; i < Math.min(filled, positions.length); i++) {
    const [x, y, z, flavor] = positions[i];
    const c = cake(root, {scale: 0.48, flavor, dome: true, logo});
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
  const legs = [-1, 1].map(side => {
    const leg = group(root, side * 0.17, 0.58, 0);
    cylinder(leg, pants, 0.135, 0.115, 0.55, 0, -0.27, 0);
    oval(leg, material('#2a2a36'), 0.14, 0.08, 0.21, 0, -0.505, 0.06);
    return leg;
  });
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
    pose(t, {mood = 'calm', lookYaw = 0, lookPitch = 0, leftTarget, rightTarget, stride = 0, bobPhase = 0} = {}) {
      legs.forEach((leg, i) => {leg.rotation.x = stride * Math.sin(t * 10 + i * Math.PI);});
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
          lerp(shoulder.x, target.x, 0.45) + side * 0.12,
          lerp(shoulder.y, target.y, 0.55) - 0.15,
          lerp(shoulder.z, target.z, 0.52)
        );
        limbBetween(sleeve, shoulder, elbow, 0.055);
        limbBetween(forearm, elbow, target, 0.04);
        hand.position.copy(target);
      });
    },
  };
}

// Smartphone prop with custom canvas screen
function phone(parent, mode, logo) {
  const root = group(parent);
  box(root, material('#1f2633', {roughness: 0.32}), 0.48, 0.88, 0.048, 0, 0, 0, 0.05);
  const screen = printed(root, 0.43, 0.81, 0, 0, 0.026, (ctx, w, h) => {
    const drawQueue = mode === 'dawn' || mode === 'long';
    ctx.fillStyle = '#172739';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#fbe9ce';
    ctx.font = 'bold 48px Arial';
    ctx.fillText(drawQueue ? '6:00 AM' : 'BAKERY AISLE', 40, 96);

    if (drawQueue) {
      ctx.fillStyle = mode === 'dawn' ? '#719cbb' : '#ac9bb0';
      ctx.fillRect(28, 155, w - 56, 960);
      ctx.fillStyle = '#304964';
      ctx.fillRect(28, 360, w - 56, 220);
      ctx.fillStyle = '#fff6e3';
      ctx.fillRect(320, 380, 300, 120);
      drawLogo(ctx, logo, 335, 389, 270, 102);
      for (let i = 0; i < (mode === 'dawn' ? 5 : 8); i++) {
        const x = mode === 'dawn' ? 540 - i * 92 : 635 - i * 70;
        const y = 625 + i * 46;
        ctx.fillStyle = ['#a75142', '#317c81', '#70516d'][i % 3];
        ctx.fillRect(x - 27, y - 50, 54, 98);
        ctx.fillStyle = '#dcab84';
        ctx.beginPath();
        ctx.arc(x, y - 80, 26, 0, tau);
        ctx.fill();
        ctx.strokeStyle = '#e0eef3';
        ctx.lineWidth = 10;
        ctx.strokeRect(x + 28, y + 2, 65, 46);
      }
    } else {
      ctx.fillStyle = mode === 'empty-alt' ? '#627b91' : '#8ba1b5';
      ctx.fillRect(28, 155, w - 56, 960);
      ctx.fillStyle = '#223d58';
      ctx.fillRect(28, 740, w - 56, 375);
      ctx.fillStyle = '#e5dfd2';
      ctx.fillRect(28, 710, w - 56, 55);
      ctx.fillStyle = '#563528';
      ctx.beginPath();
      ctx.ellipse(mode === 'empty-alt' ? 525 : 235, 684, 105, 36, 0, 0, tau);
      ctx.fill();
      ctx.strokeStyle = '#e2f5ff';
      ctx.lineWidth = 12;
      ctx.strokeRect(mode === 'empty-alt' ? 415 : 125, 570, 220, 140);
    }
    ctx.fillStyle = '#fff1dc';
    ctx.font = 'bold 68px Arial';
    const label = mode === 'myth' ? 'Bagong recipe?' : mode === 'empty-alt' ? 'UBOS NA' : '';
    if (label) ctx.fillText(label, 40, 1250);
    ctx.fillStyle = '#eece83';
    ctx.fillRect(290, h - 47, 188, 12);
  }, false);
  return {root, screen};
}

// Membership card prop
function membershipCard(parent, logo) {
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
    ctx.fillStyle = '#fff6e3';
    ctx.fillRect(w * 0.58, h * 0.54, w * 0.37, h * 0.39);
    drawLogo(ctx, logo, w * 0.60, h * 0.56, w * 0.33, h * 0.35);
  }, false);
  return root;
}

// SET 1: Warehouse Club Bakery Aisle
function buildWarehouse(logo) {
  const scene = setLighting(new THREE.Scene(), '#d7e4ef');
  // Floor
  box(scene, material('#c8cfd6', {roughness: 0.65}), 22, 0.16, 16, 0, -0.08, 0, 0);
  // Navy warehouse back wall
  box(scene, material('#1c3857'), 22, 9, 0.2, 0, 4.2, -3.4, 0);
  for (const side of [-1, 1]) {
    box(scene, material('#65819b'), 0.15, 5.2, 10, side * 5.83, 2.60, 1.5, 0);
    for (const y of [0.35, 0.98, 1.61, 2.24]) {
      box(scene, material('#b75f39'), 0.70, 0.07, 6.1, side * 5.47, y, 0.10);
      for (let i = 0; i < 9; i++) {
        const carton = material(['#ddae71', '#a37c58', '#edc991'][i % 3]);
        box(scene, carton, 0.49, 0.35, 0.52, side * 5.44, y + 0.21, -2.59 + i * 0.67);
      }
    }
  }
  // Vertical warehouse steel beams
  for (const x of [-4.6, -1.8, 1.8, 4.6]) {
    box(scene, material('#d9682f'), 0.22, 8.2, 0.22, x, 4.0, -3.1, 0.02);
  }
  // Branded bakery wayfinding sign.
  printed(scene, 3.60, 0.97, 0, 2.95, -3.02, (ctx, w, h) => {
    ctx.fillStyle = '#fff9ef';
    ctx.fillRect(0, 0, w, h);
    drawLogo(ctx, logo, w * 0.045, h * 0.10, w * 0.39, h * 0.80);
    ctx.fillStyle = navy;
    ctx.fillRect(w * 0.50, 0, w * 0.50, h);
    ctx.fillStyle = '#fff9ef';
    ctx.font = 'bold 72px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('BAKERY', w * 0.75, h * 0.63);
  }, false);

  // Festive chasing string lights across top
  for (let i = -6; i <= 6; i++) {
    const x = i * 0.82;
    const y = 2.48 - Math.cos(i * 0.26) * 0.22;
    const bMat = material('#ffe499', {emissive: '#ffb84d', emissiveIntensity: 1.25});
    oval(scene, bMat, 0.056, 0.072, 0.056, x, y, -1.8);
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
  const flavors = ['berry', 'choco', 'vanilla', 'choco', 'berry', 'vanilla'];
  for (let i = 0; i < 6; i++) {
    const col = i < 4 ? i : i - 4;
    const x = i < 4 ? -1.44 + col * 0.96 : (col === 0 ? -0.96 : 0.96);
    const z = i < 4 ? 0.14 : -0.24;
    const c = cake(counter, {scale: 0.68, flavor: flavors[i], dome: true, logo});
    c.position.set(x, 0.89, z);
    shelfCakes.push(c);
  }

  // Shopping carts flanking the display in foreground
  const cartFull = shoppingCart(scene, {filled: 3, logo});
  cartFull.position.set(-1.68, 0, 1.52);
  cartFull.rotation.y = 0.58;

  const cartSide = shoppingCart(scene, {filled: 1, logo});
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
  for (let r = 0; r < 3; r++) {
    box(rack, material('#cfd9e0'), 1.15, 0.05, 0.72, 0, 0.75 + r * 0.62, 0, 0.01);
    if (r === 1) continue;
    for (let k = 0; k < 2; k++) {
      const c = cake(rack, {scale: 0.55, flavor: (r + k) % 2 ? 'berry' : 'choco', dome: false});
      c.position.set(-0.26 + k * 0.52, 0.78 + r * 0.62, 0);
    }
  }

  return {scene, counter, shelfCakes, cartFull, cartSide, bea, shopper1, shopper2, baker, bakerGroup};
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
  for (let i = 0; i < 4; i++) {
    const c = cake(scene, {scale: 0.56, flavor: i % 2 ? 'vanilla' : 'choco', dome: false, ringCake: false});
    c.position.set(-1.35 + i * 0.9, 0.96, -0.18);
  }
  const clerk = character(scene, {id: 'baker', shirtColor: '#f7f1e3', pantsColor: '#5c4335', skinColor: skinWarm, x: 0.1, z: -1.1});
  const customer = character(scene, {id: 'shopper2', shirtColor: '#405e84', blush: true});
  box(scene, material('#b9e5ed', {transparent: true, opacity: 0.12, depthWrite: false}),
    4.5, 0.43, 0.025, 0, 1.2, 0.41);
  return {scene, clerk, customer};
}


function paperList(parent) {
  return printed(parent, 0.28, 0.40, 0, 0, 0, (ctx, w, h) => {
    ctx.fillStyle = '#fff7da';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = navy;
    ctx.font = 'bold 116px Arial';
    ctx.fillText('LISTAHAN', 76, 207);
    ctx.font = '100px Arial';
    ['Plato', 'Inumin', 'Tinapay'].forEach((item, i) => {
      ctx.strokeStyle = navy;
      ctx.lineWidth = 13;
      ctx.strokeRect(80, 334 + i * 195, 62, 62);
      ctx.fillText(item, 188, 399 + i * 195);
    });
  }, false);
}

function cakeSlice(parent) {
  const slice = group(parent);
  mesh(slice, new THREE.CylinderGeometry(0.15, 0.15, 0.12, 3), material(choco), 0, 0.067, 0);
  mesh(slice, new THREE.CylinderGeometry(0.152, 0.152, 0.016, 3), material('#71402c'), 0, 0.124, 0);
  oval(slice, material(icing), 0.045, 0.025, 0.045, 0, 0.153, -0.05);
  return slice;
}

function buildHandaan() {
  const scene = setLighting(new THREE.Scene(), '#b56f46', '#ffe2b4', '#ffd0a5');
  box(scene, material('#bb865e'), 10, 0.1, 10, 0, -0.06, 0);
  box(scene, material('#e8ae7c'), 10, 4, 0.12, 0, 1.8, -2.8);
  box(scene, material(warmWood), 2.22, 0.12, 2.68, 0, 0.79, 0, 0.07);
  box(scene, material('#bd5a47'), 0.53, 0.017, 2.66, 0, 0.857, 0, 0.005);
  for (const x of [-0.83, 0.83]) {
    for (const z of [-1, 1]) box(scene, material(warmWood), 0.11, 0.75, 0.11, x, 0.38, z);
  }
  const positions = [[-0.70, 0.51], [0.70, -0.16], [-0.70, -0.56], [0.70, 0.91]];
  const slices = positions.map(([x, z]) => {
    cylinder(scene, material(cream), 0.246, 0.208, 0.04, x, 0.881, z);
    ring(scene, material('#4a887e'), 0.225, 0.009, x, 0.903, z);
    return cakeSlice(scene);
  });
  const centerpiece = cake(scene, {scale: 1.12, dome: false});
  centerpiece.position.set(0, 0.868, 0);
  const boxes = group(scene);
  for (const [x, z] of [[0, -0.73], [0, 0.02], [0, 0.78]]) {
    const carton = group(boxes, x, 0.865, z);
    const cardboard = material('#f3d1a4');
    box(carton, cardboard, 0.56, 0.044, 0.53, 0, 0.022, 0);
    box(carton, cardboard, 0.56, 0.14, 0.035, 0, 0.087, 0.249);
    for (const side of [-1, 1]) box(carton, cardboard, 0.026, 0.14, 0.53, side * 0.269, 0.087, 0);
    box(carton, cardboard, 0.56, 0.42, 0.028, 0, 0.23, -0.249).rotation.x = -0.34;
    const smallCake = cake(carton, {scale: 0.43, dome: false, ringCake: false});
    smallCake.position.y = 0.044;
  }
  return {scene, positions, slices, centerpiece, boxes};
}

const reachView = [-0.42, 2.25, 5.95, -0.40, 1.36, 0.25];
const reachEnd = [-0.83, 2.34, 5.38, -0.40, 1.35, 0.25];

const aisleCamera = [
  [11.08, [1.05, 2.26, 5.72, 0.30, 1.42, 0.40]],
  [13.70, [0.06, 2.40, 6.18, -0.42, 1.38, 0.65]],
  [15.22, [-1.62, 2.33, 5.94, -1.34, 1.32, 1.25]],
  [17.55, [-2.04, 2.23, 5.38, -1.25, 1.22, 1.29]],
  [18.70, [-1.64, 2.23, 5.48, -0.84, 1.22, 1.21]],
  [20.62, [-0.14, 2.31, 5.88, 0.47, 1.24, 1.13]],
  [23.76, [1.76, 2.25, 5.52, 1.13, 1.19, 1.11]],
];

const queueCamera = [
  [63.18, [0.89, 2.13, 3.05, 0.15, 1.57, 1.05]],
  [67.05, [0.65, 2.11, 3.32, -0.03, 1.49, 1.21]],
  [67.97, [-0.89, 3.26, 3.19, -0.49, 1.35, 1.24]],
  [68.98, [-3.23, 2.72, 2.06, -0.66, 1.22, 1.80]],
  [71.75, [-4.20, 2.29, 2.00, -0.53, 1.17, 2.05]],
  [74.25, [-3.82, 2.18, 0.94, -0.69, 1.29, 1.50]],
  [76.25, [-2.48, 2.21, 2.60, -0.53, 1.27, 0.98]],
  [78.10, [-1.54, 2.80, 4.10, -0.38, 1.33, 0.51]],
  [79.56, reachView],
];
const tableView = [0.45, 4.38, 2.96, 0, 0.90, 0.08];

const vec = (x, y, z) => new THREE.Vector3(x, y, z);
const beat = (t, from, to) => smoothstep(t, from, to);

export function createFilm(canvas, logo) {
  const renderer = new THREE.WebGLRenderer({canvas, antialias: true, preserveDrawingBuffer: true});
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  const camera = new THREE.PerspectiveCamera(45, canvas.width / canvas.height, 0.05, 85);
  const w = buildWarehouse(logo);
  const bakery = buildLocalBakery();
  const table = buildHandaan();

  const beaCart = shoppingCart(w.scene, {color: '#237aba'});
  const groceryPlates = group(beaCart, 0, 0.525, 0.12);
  for (let i = 0; i < 5; i++) {
    cylinder(groceryPlates, material(cream), 0.19, 0.16, 0.024, 0, 0.012 + i * 0.023, 0);
  }
  ring(groceryPlates, material(teal), 0.17, 0.009, 0, 0.116, 0);
  const plateSign = printed(w.scene, 0.86, 0.19, -1.55, 1.05, 0.95, (ctx, width, height) => {
    ctx.fillStyle = '#f6d889';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = navy;
    ctx.font = 'bold 106px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('PARTY PLATES', width / 2, height * 0.71);
  }, false);
  const shelfLabel = printed(w.scene, 0.62, 0.14, -0.47, 0.79, 0.95, (ctx, width, height) => {
    ctx.fillStyle = cream;
    ctx.fillRect(0, 0, width, height);
    drawLogo(ctx, logo, 26, 17, width * 0.23, height - 34);
    ctx.fillStyle = navy;
    ctx.font = 'bold 52px Arial';
    ctx.fillText('TRIPLE CHOCO RING CAKE', width * 0.29, height * 0.68);
  }, false);
  const card = membershipCard(w.scene, logo);
  card.scale.setScalar(0.215);
  const list = paperList(w.scene);
  const phones = Object.fromEntries(['dawn', 'long', 'myth', 'empty', 'empty-alt']
    .map(mode => [mode, phone(w.scene, mode, logo).root]));
  for (const screen of Object.values(phones)) screen.scale.setScalar(0.87);

  const tray = group(w.scene);
  box(tray, material('#cdd8df', {metalness: 0.35}), 1.04, 0.035, 0.57, 0, 0, 0);
  for (const x of [-0.24, 0.24]) {
    cake(tray, {scale: 0.52, dome: false}).position.set(x, 0.018, 0);
  }
  const passingCake = cake(w.scene, {scale: 0.48, logo});
  const lastCake = w.shelfCakes[1];
  const shelfSlots = w.shelfCakes.map(c => c.position.clone());
  const cast = [w.bea, w.shopper1, w.shopper2];

  function aim(from, to = from, amount = 0) {
    const coords = from.map((value, i) => lerp(value, to[i], amount));
    camera.position.set(...coords.slice(0, 3));
    camera.lookAt(...coords.slice(3));
  }

  function cameraTrack(keys) {
    return {
      keys,
      eye: new THREE.CatmullRomCurve3(keys.map(([, v]) => vec(...v.slice(0, 3)))),
      target: new THREE.CatmullRomCurve3(keys.map(([, v]) => vec(...v.slice(3)))),
    };
  }

  const aisleTrack = cameraTrack(aisleCamera);
  const queueTrack = cameraTrack(queueCamera);

  function follow(track, time) {
    const {keys, eye, target} = track;
    const segment = Math.max(0, keys.findLastIndex(([start]) => time >= start));
    const next = Math.min(segment + 1, keys.length - 1);
    const unit = next === segment ? 0 : THREE.MathUtils.clamp(
      (time - keys[segment][0]) / (keys[next][0] - keys[segment][0]), 0, 1,
    );
    const p = (segment + unit) / (keys.length - 1);
    camera.position.copy(eye.getPoint(p));
    camera.lookAt(target.getPoint(p));
  }

  function hand(actor, position) {
    actor.root.updateWorldMatrix(true, false);
    return actor.root.worldToLocal(position.clone());
  }

  function stage(actor, x, z, yaw = 0) {
    actor.root.position.set(x, 0, z);
    actor.root.rotation.y = yaw;
  }

  function pushCart(actor, cart, t, stride = 0, expression = {}) {
    cart.updateWorldMatrix(true, false);
    actor.pose(t, {
      stride,
      leftTarget: hand(actor, cart.localToWorld(vec(-0.28, 1.08, -0.56))),
      rightTarget: hand(actor, cart.localToWorld(vec(0.28, 1.08, -0.56))),
      ...expression,
    });
  }

  function reach(t) {
    const grip = beat(t, 2.46, 3.16);
    const beaPull = beat(t, 3.18, 3.54);
    const resist = beat(t, 3.64, 4.15);
    const counterPull = beat(t, 4.23, 4.83);
    const tug = -0.22 * beaPull + 0.41 * resist - 0.28 * counterPull;
    stage(w.bea, -1.33 + 0.06 * grip + Math.min(0, tug) * 0.55, -0.37, 0.58);
    stage(w.shopper1, 0.42 - 0.04 * grip + Math.max(0, tug) * 0.55, -0.35, -0.60);
    w.shopper2.root.visible = false;
    w.cartFull.visible = false;
    w.cartSide.visible = false;
    beaCart.position.set(-1.57, 0, 1.38);
    beaCart.rotation.y = 0.22;
    w.shelfCakes.forEach(c => {c.visible = c === lastCake;});
    lastCake.position.x = -0.48 + tug;
    lastCake.position.z = 0.14 - 0.04 * grip;
    const rim = lastCake.getWorldPosition(vec());
    w.bea.pose(t, {
      mood: grip > 0.99 ? 'surprised' : 'curious', lookPitch: 0.23, lookYaw: 0.20,
      leftTarget: hand(w.bea, vec(-1.58, 0.96, 0.25)),
      rightTarget: hand(w.bea, vec(-1.27, 1.05, 0.10).lerp(vec(rim.x - 0.36, 0.95, rim.z), grip)),
    });
    w.shopper1.pose(t, {
      mood: grip > 0.99 ? 'surprised' : 'curious', lookPitch: 0.24, lookYaw: -0.24,
      leftTarget: hand(w.shopper1, vec(0.38, 1.05, 0.10).lerp(vec(rim.x + 0.36, 0.95, rim.z), grip)),
      rightTarget: hand(w.shopper1, vec(0.70, 0.96, 0.25)),
    });
  }

  function resetWarehouse(t) {
    w.shelfCakes.forEach((c, i) => {
      c.visible = true;
      c.position.copy(shelfSlots[i]);
    });
    w.bakerGroup.visible = false;
    for (const prop of [passingCake, tray, plateSign, card, list, ...Object.values(phones)]) prop.visible = false;
    for (const actor of cast) actor.root.visible = true;
    stage(w.bea, -1.08, -0.54, 0.30);
    stage(w.shopper1, 0.63, -0.55, -0.12);
    stage(w.shopper2, 1.58, -0.33, -0.55);
    cast.forEach(actor => actor.pose(t, {mood: 'curious'}));
    w.cartFull.visible = true;
    w.cartSide.visible = true;
    w.cartFull.position.set(-1.68, 0, 1.52);
    w.cartFull.rotation.y = 0.58;
    w.cartSide.position.set(1.72, 0, 1.58);
    w.cartSide.rotation.y = -0.62;
    beaCart.visible = true;
    beaCart.position.set(-1.37, 0, 1.38);
    beaCart.rotation.y = 0;
    groceryPlates.visible = true;
    groceryPlates.position.set(0, 0.525, 0.12);
    shelfLabel.visible = false;
  }

  function displayPickup(actor, cakeProp, t, from, to, start, finish, lift) {
    const progress = beat(t, start, finish);
    cakeProp.visible = true;
    cakeProp.position.copy(from).lerp(to, progress);
    cakeProp.position.y += Math.sin(progress * Math.PI) * lift;
    const grip = cakeProp.position.clone().add(vec(0.24, 0.07, 0));
    actor.pose(t, {mood: 'curious', lookPitch: 0.24, rightTarget: hand(actor, grip)});
  }

  function showPhone(shot, t) {
    const swiped = beat(t, 0.72, 1.02);
    const secondSwipe = beat(t, 2.25, 2.52);
    const lowered = shot === 'social' ? 0 : shot === 'myth' ? beat(t, 4.22, 4.85) : beat(t, 4.52, 5.33);
    const mode = shot === 'social' ? (t < 0.86 ? 'dawn' : 'long')
      : shot === 'myth' ? (t < 2.53 ? 'long' : 'myth')
        : t < 0.86 ? 'long' : t < 2.38 ? 'empty' : 'empty-alt';
    const device = phones[mode];
    device.visible = lowered < 1;
    device.position.set(0.11, lerp(1.59, 0.86, lowered), 1.01);
    device.rotation.set(-0.62 * lowered, 0,
      0.10 * Math.sin(Math.PI * swiped) + 0.10 * Math.sin(Math.PI * secondSwipe));
    shelfLabel.visible = shot === 'myth';

    stage(w.bea, -0.43, 1.66, Math.PI - 0.30);
    w.bea.pose(t, {
      lookPitch: lerp(0.32, 0.06, lowered),
      leftTarget: hand(w.bea, device.position.clone().add(vec(-0.16, -0.23, -0.01))),
      rightTarget: hand(w.bea, device.position.clone().add(vec(0.21, -0.27 + 0.14 * Math.sin(Math.PI * swiped), 0.04))),
    });
    beaCart.visible = false;
    w.cartFull.visible = false;
    w.cartSide.visible = shot !== 'social';
    w.shelfCakes.forEach((c, i) => {c.visible = shot !== 'scroll' || i === 1;});
    aim([0.91, 2.11, 3.06, 0.08, 1.51, 0.99],
      [0.92, 2.25, 3.85, -0.10, 1.26, 0.46], lowered);
  }

  function drawWarehouse(shot, t, p, time) {
    resetWarehouse(t);

    switch (shot) {
      case 'hook':
      case 'loop': {
        const time = shot === 'loop' ? 0 : t;
        reach(time);
        aim(reachView, reachEnd, beat(time, 0, 6.20));
        break;
      }
      case 'title':
      case 'handaan':
      case 'carts': {
        const walk = beat(time, 13.90, 17.38);
        const place = beat(time, 17.40, 17.83);
        stage(w.bea, lerp(-2.96, -1.63, walk), 1.64, 1.42);
        beaCart.position.set(w.bea.root.position.x + 0.82, 0, 1.74);
        beaCart.rotation.y = 1.42;
        plateSign.visible = true;
        groceryPlates.visible = time >= 16.77;
        groceryPlates.position.y = lerp(1.17, 0.525, place);
        const platesPosition = groceryPlates.getWorldPosition(vec()).add(vec(0, 0.09, 0.19));
        const placing = time >= 16.77 && time < 18.34;
        pushCart(w.bea, beaCart, time, 0.29 * Math.sin(Math.PI * walk), {
          ...(placing ? {rightTarget: hand(w.bea, platesPosition.lerp(
            vec(beaCart.position.x - 0.57, 1.08, 1.98), beat(time, 17.92, 18.34),
          ))} : {}),
          lookYaw: -0.42 * place,
        });
        w.cartFull.position.set(lerp(-3.61, 0.29, beat(time, 18.62, 20.10)), 0, 2.48);
        w.cartSide.position.set(1.30, 0, 1.64);
        w.cartSide.rotation.y = 0;
        stage(w.shopper2, 1.76, 1.10, -0.63);
        w.shelfCakes[3].visible = time < 20.98;
        const from = w.shelfCakes[3].getWorldPosition(vec());
        const to = vec(1.30, 0.53, 1.40);
        if (time >= 20.98) {
          displayPickup(w.shopper2, passingCake, time, from, to, 20.98, 22.06, 0.34);
          if (time > 22.24) w.shopper2.pose(time, {lookPitch: 0.28});
        }
        follow(aisleTrack, time);
        break;
      }
      case 'social':
      case 'myth':
        showPhone(shot, t);
        break;
      case 'truth': {
        w.bakerGroup.visible = true;
        stage(w.baker, -0.43, 1.02, 0.40);
        w.shelfCakes[4].visible = w.shelfCakes[5].visible = false;
        const set = beat(t, 1.12, 1.88);
        tray.visible = true;
        tray.position.set(0.19, lerp(1.10, 0.92, set), lerp(-0.72, -0.04, set));
        w.baker.pose(t, {lookPitch: 0.16, rightTarget: hand(w.baker,
          tray.position.clone().add(vec(-0.49, 0.04, 0)).lerp(vec(-0.19, 0.75, -0.58), beat(t, 2.05, 2.62)))});
        stage(w.shopper1, 0.72, 1.26, Math.PI);
        stage(w.shopper2, 1.84 - 0.48 * beat(t, 3.42, 4.3), 1.93, -2.28);
        w.shelfCakes[2].visible = t < 2.76;
        if (t >= 2.76) {
          const from = w.shelfCakes[2].getWorldPosition(vec());
          displayPickup(w.shopper1, passingCake, t, from, vec(0.60, 1.10, 0.93), 2.76, 3.46, 0.16);
        }
        aim([-1.14, 2.35, 4.7, 0.20, 1.18, 0.23], [1.82, 2.35, 5.25, 0.73, 1.18, 0.94], beat(t, 2.2, 4.75));
        break;
      }
      case 'card': {
        const raise = beat(t, 0.14, 0.72);
        const turn = beat(t, 3.94, 5.38);
        stage(w.bea, -0.36 + 0.30 * turn, 0.95, -0.08 - 0.94 * turn);
        beaCart.position.set(-0.31 - 0.62 * turn, 0, 1.80 - 0.22 * turn);
        beaCart.rotation.y = -0.1 - 0.94 * turn;
        card.visible = list.visible = true;
        card.position.set(-0.58 - 0.06 * turn, lerp(0.97, 1.33, raise) - 0.34 * turn, 1.35 - 0.19 * turn);
        card.rotation.set(-0.15, -0.12 - 0.47 * turn, -0.09);
        list.position.copy(card.position).add(vec(0.36, -0.015, -0.018));
        list.rotation.copy(card.rotation);
        list.rotation.z = 0.12;
        pushCart(w.bea, beaCart, t, 0.31 * Math.sin(Math.PI * turn), {
          leftTarget: hand(w.bea, card.position.clone().add(vec(-0.10, -0.08, -0.01))),
          rightTarget: hand(w.bea, list.position.clone().add(vec(0.11, -0.12, -0.01))),
          lookYaw: -0.45 * turn,
          lookPitch: 0.29 * (1 - turn),
        });
        w.cartFull.visible = false;
        aim([-0.67, 1.95, 3.57, -0.33, 1.38, 1.20],
          [-1.65, 2.11, 4.35, -0.35, 1.27, 1.29], turn);
        break;
      }
      case 'fomo': {
        stage(w.bea, -1.27, -0.26, 0.26);
        stage(w.shopper1, 0.55, 1.20, Math.PI);
        w.shelfCakes.forEach((c, i) => {c.visible = i === 1 || (i === 2 && t < 0.60);});
        if (t >= 0.60) {
          displayPickup(w.shopper1, passingCake, t, w.shelfCakes[2].getWorldPosition(vec()),
            vec(0.72, 1.04, 1.16), 0.60, 1.42, 0.16);
          w.shopper1.root.position.x += 0.73 * beat(t, 1.49, 2.32);
          passingCake.position.x += 0.73 * beat(t, 1.49, 2.32);
        }
        w.bea.pose(t, {mood: t > 2.02 ? 'surprised' : 'curious', lookYaw: 0.30, lookPitch: 0.20});
        aim([0.13, 2.05, 4.94, -0.37, 1.19, 0.25], [-0.90, 2.16, 4.34, -0.63, 1.34, 0.20], beat(t, 1.65, 2.58));
        break;
      }
      case 'daily': {
        w.bakerGroup.visible = true;
        beaCart.visible = w.cartFull.visible = w.cartSide.visible = false;
        tray.visible = true;
        tray.position.set(0.85, 1.412, lerp(-1.38, -2.25, beat(t, 0.60, 1.53)));
        stage(w.baker, -0.62, 0, 0.90);
        w.baker.pose(t, {lookYaw: 0.29, lookPitch: 0.16,
          rightTarget: hand(w.baker, tray.position.clone().add(vec(-0.48, 0.03, 0.16)))});
        w.bea.root.visible = false;
        aim([-1.17, 2.25, 1.05, 0.28, 1.43, -2.09], [0.05, 2.23, 0.63, 0.66, 1.42, -2.12], beat(t, 0.45, 2.7));
        break;
      }
      case 'scroll':
      case 'join':
      case 'resolve': {
        if (time < 67.61) {
          showPhone('scroll', time - 63.18);
          follow(queueTrack, time);
          break;
        }
        const pocket = beat(time, 67.61, 69.85);
        const join = beat(time, 69.50, 72.04);
        const advance = beat(time, 72.69, 75.20);
        const clearAisle = beat(time, 76.77, 79.07);
        stage(w.bea, lerp(-0.43, -0.95, pocket) + 0.13 * join - 0.96 * clearAisle,
          1.66 + 1.13 * pocket - 0.67 * advance - 0.21 * clearAisle,
          Math.PI - 0.30 - 0.31 * pocket + 0.61 * join + 0.61 * clearAisle);
        beaCart.visible = true;
        beaCart.position.copy(w.bea.root.localToWorld(vec(0, 0, 0.84)));
        beaCart.rotation.y = w.bea.root.rotation.y;
        w.cartFull.visible = false;
        stage(w.shopper1, -0.18 + 0.96 * clearAisle, 1.46 - 0.25 * advance, Math.PI - 0.54 * clearAisle);
        w.cartSide.position.copy(w.shopper1.root.localToWorld(vec(0, 0, 0.84)));
        w.cartSide.rotation.y = w.shopper1.root.rotation.y;
        pushCart(w.shopper1, w.cartSide, time, 0.19 * Math.sin(Math.PI * advance));

        stage(w.shopper2, 1.37, lerp(2.56, 1.76, beat(time, 76.16, 78.33)), -2.78);
        const reader = phones['empty-alt'];
        const phoneDown = beat(time, 76.16, 77.12);
        reader.visible = time >= 74.55 && phoneDown < 1;
        reader.position.set(1.09, lerp(1.58, 0.83, phoneDown), w.shopper2.root.position.z - 0.21);
        reader.rotation.set(-0.15, 0.62, 0);
        w.shopper2.pose(time, {lookPitch: 0.20 * (1 - phoneDown),
          rightTarget: reader.visible ? hand(w.shopper2, reader.position.clone().add(vec(0, -0.18, 0))) : undefined});

        const firstPhone = phones['empty-alt'];
        if (time < 68.73) {
          firstPhone.visible = true;
          firstPhone.position.set(-0.40 + 0.48 * (1 - pocket), lerp(1.56, 0.87, pocket), lerp(1.01, 2.12, pocket));
          firstPhone.rotation.set(-0.62 * pocket, 0, 0);
        }
        const fold = beat(time, 74.46, 75.08);
        list.visible = (time >= 68.73 && time < 69.91) || (time >= 73.85 && fold < 1);
        card.visible = time >= 73.85 && fold < 1;
        card.position.set(w.bea.root.position.x - 0.26, lerp(1.32, 0.91, fold), w.bea.root.position.z - 0.34);
        card.rotation.set(0.10, -0.95, -0.10);
        list.position.copy(card.position).add(vec(lerp(0.23, 0.03, fold), 0.025, 0.08));
        list.rotation.copy(card.rotation);
        const handProps = time < 68.73 ? {
          leftTarget: hand(w.bea, firstPhone.position.clone().add(vec(-0.15, -0.20, 0))),
        } : list.visible ? {
          leftTarget: hand(w.bea, list.position.clone().add(vec(0.08, -0.08, 0))),
          ...(card.visible ? {rightTarget: hand(w.bea, card.position.clone().add(vec(-0.08, -0.06, 0)))} : {}),
        } : {};
        pushCart(w.bea, beaCart, time,
          0.28 * (Math.sin(Math.PI * join) + Math.sin(Math.PI * advance) + Math.sin(Math.PI * clearAisle)), handProps);
        w.shelfCakes.forEach((c, i) => {c.visible = i === 1;});

        follow(queueTrack, time);
        break;
      }
    }
    renderer.render(w.scene, camera);
  }

  return {
    draw(shot, t, duration, time) {
      const p = Math.min(1, t / duration);
      if (shot === 'compare') {
        const walk = beat(t, 0.15, 2.56);
        stage(bakery.customer, lerp(1.75, 0.60, walk), lerp(2.14, 1.08, walk), -2.6);
        bakery.customer.pose(t, {stride: 0.35 * Math.sin(Math.PI * walk),
          leftTarget: vec(-0.32, lerp(0.72, 1.05, beat(t, 2.64, 3.22)), 0.35)});
        bakery.clerk.pose(t, {mood: 'happy', lookYaw: 0.21});
        aim([-0.81, 1.97, 4.7, -0.53, 1.11, -0.18], [1.08, 2.20, 5.9, 0.22, 1.17, 0.39], beat(t, 0.16, 2.75));
        renderer.render(bakery.scene, camera);
      } else if (shot === 'size' && t < 1.15) {
        resetWarehouse(t);
        w.bea.pose(t, {lookPitch: lerp(0.08, 0.40, beat(t, 0.15, 0.88)), lookYaw: 0.26});
        aim([-1.1, 2.00, 3.87, -0.72, 1.48, 0.38], [-1.08, 1.95, 2.82, -0.56, 1.08, 0.61], beat(t, 0.29, 1.10));
        renderer.render(w.scene, camera);
      } else if (shot === 'size' || shot === 'compare_size') {
        const smallBoxes = shot === 'compare_size' && t >= 6.98;
        table.centerpiece.visible = !smallBoxes;
        table.boxes.visible = smallBoxes;
        table.slices.forEach((slice, i) => {
          const [x, z] = table.positions[i];
          const start = [0.83, 1.62, 2.43, 3.14][i];
          const travel = shot === 'compare_size' ? beat(t, start, start + 0.36) : 0;
          slice.visible = travel > 0;
          slice.position.set(lerp(x * 0.39, x, travel), lerp(1.11, 0.91, travel) + 0.22 * Math.sin(Math.PI * travel), lerp(z * 0.39, z, travel));
        });
        if (shot === 'size') {
          aim([-0.30, 2.24, 3.13, 0, 0.98, 0.15], tableView, beat(t, 1.15, 3.18));
        } else {
          aim(tableView);
        }
        renderer.render(table.scene, camera);
      } else {
        drawWarehouse(shot, t, p, time);
      }
    },
    dispose() {
      const disposal = new Set();
      for (const scene of [w.scene, bakery.scene, table.scene]) {
        scene.traverse(object => {
          if (object.geometry && ![sphere, spongeGeometry, chipGeometry].includes(object.geometry)) disposal.add(object.geometry);
          if (object.material) {
            if (object.material.map) disposal.add(object.material.map);
            if (object.material !== spongeSurface && !chipSurfaces.includes(object.material)) disposal.add(object.material);
          }
        });
      }
      disposal.forEach(resource => resource.dispose());
      renderer.dispose();
    },
  };
}
