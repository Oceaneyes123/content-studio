import * as THREE from 'three';
import {badgeCard, box, cartProp, character, cyl, group, mat, setLighting} from './models.js';
import {packageFace, packageMaterials} from './packaging.js';
import shots from './shots.json';

const {clamp, smoothstep, lerp} = THREE.MathUtils;
const vec = (x, y, z) => new THREE.Vector3(x, y, z);
const teal = '#136761';
const navy = '#233849';
const cream = '#f3e9d8';
const gold = '#ffbf48';
const white = mat('#fff7e5');
const dark = mat(navy);
const wood = mat('#c58f60');
const tealPaint = mat(teal);
const goldPaint = mat(gold);
const redPaint = mat('#d95b45');
const steel = mat('#9fb4b7');
const floorPaint = mat('#e4ddca');

function shadowSurface() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(32, 32, 5, 32, 32, 32);
  gradient.addColorStop(0, 'rgba(55, 42, 27, 0.27)');
  gradient.addColorStop(0.6, 'rgba(55, 42, 27, 0.14)');
  gradient.addColorStop(1, 'rgba(55, 42, 27, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.MeshBasicMaterial({map: new THREE.CanvasTexture(canvas), transparent: true, depthWrite: false});
}

function shadow(parent, surface, width, length, x = 0, z = 0) {
  const spot = new THREE.Mesh(new THREE.PlaneGeometry(width, length), surface);
  spot.position.set(x, 0.008, z);
  spot.rotation.x = -Math.PI / 2;
  parent.add(spot);
  return spot;
}

function sign(parent, x, y, z, width, height, text, {bg = teal, fg = cream} = {}) {
  return badgeCard(parent, width, height, x, y, z, bg, fg, text);
}

function wrappedBar(parent, x, y, z, material, isChocNut = false) {
  const bar = group(parent, x, y, z);
  const body = isChocNut ? '#fff1d4' : '#482019';
  const foil = mat(isChocNut ? '#c42932' : '#641e12');
  box(bar, mat(body, {roughness: 0.38}), 0.41, 0.19, 0.09, 0, 0, 0, 0.025);
  for (const side of [-1, 1]) {
    box(bar, foil, 0.052, 0.18, 0.036, side * 0.223, 0, 0);
    if (isChocNut) {
      for (const stripe of [0.061, 0.076]) {
        box(bar, foil, 0.365, 0.007, 0.003, 0, side * stripe, 0.047);
      }
    }
  }
  packageFace(bar, material, 0.39, isChocNut ? 0.116 : 0.17, 0, 0, 0.046);
  return bar;
}

function candy(parent, x, y, z, color, material) {
  const wrapper = mat(color, {roughness: 0.42});
  const width = 0.264;
  const height = 0.15;
  const depth = 0.09;
  box(parent, wrapper, width, height, depth, x, y, z, 0.028);

  for (const side of [-1, 1]) {
    box(parent, wrapper, 0.034, 0.137, 0.044, x + side * 0.142, y, z, 0.008);
  }
  packageFace(parent, material, 0.232, 0.117, x, y, z + depth / 2 + 0.001);
}

function batteries(parent, x, y, z, material, color) {
  box(parent, mat(color), 0.282, 0.32, 0.033, x, y, z, 0.029);
  packageFace(parent, material, 0.294, 0.335, x, y + 0.006, z + 0.018);
}

function rice(parent, x, y, z, material) {
  const sack = group(parent, x, y + 0.44, z);
  sack.rotation.z = -0.09;
  box(sack, mat('#e6b818'), 0.73, 0.89, 0.41, 0, 0, 0, 0.11);
  packageFace(sack, material, 0.57, 0.59, 0, -0.02, 0.207);
}

function oil(parent, x, y, z, material, scale = 1) {
  const jug = group(parent, x, y, z);
  jug.scale.setScalar(scale);
  box(jug, mat('#e8a541'), 0.45, 0.62, 0.34, 0, 0.31, 0, 0.095);
  cyl(jug, goldPaint, 0.10, 0.13, 0.16, -0.07, 0.66, 0);
  cyl(jug, mat('#ed8c23'), 0.105, 0.105, 0.067, -0.07, 0.77, 0);
  packageFace(jug, material, 0.37, 0.30, 0, 0.32, 0.171);
  return jug;
}

function sardines(parent, x, y, z, material, price) {
  const can = group(parent, x, y, z);
  cyl(can, mat('#257b47'), 0.13, 0.13, 0.31, 0, 0.154, 0.02);
  for (const rim of [0.004, 0.308]) {
    cyl(can, steel, 0.135, 0.135, 0.016, 0, rim, 0.02);
  }
  const front = new THREE.Mesh(new THREE.CylinderGeometry(0.131, 0.131, 0.285,
    24, 1, true, -0.95, 1.9), material);
  front.position.set(0, 0.154, 0.02);
  can.add(front);
  if (price) sign(can, 0, 0.044, 0.151, 0.15, 0.066, price, {bg: gold, fg: navy});
  return can;
}

function basket(parent, oilArt) {
  const root = group(parent, -0.93, 0.77, 1.50);
  box(root, redPaint, 1, 0.07, 0.68, 0, 0.04, 0);
  for (const side of [-1, 1]) {
    box(root, redPaint, 1.02, 0.075, 0.055, 0, 0.34, side * 0.34);
    box(root, redPaint, 0.055, 0.075, 0.68, side * 0.51, 0.34, 0);
    for (let column = -4; column <= 4; column++) {
      box(root, redPaint, 0.036, 0.27, 0.037, column * 0.11, 0.18, side * 0.33);
    }
    for (let row = -2; row <= 2; row++) {
      box(root, redPaint, 0.037, 0.27, 0.04, side * 0.49, 0.18, row * 0.13);
    }
  }
  oil(root, -0.19, 0.08, -0.09, oilArt, 0.47).rotation.z = -0.29;
  box(root, white, 0.36, 0.13, 0.31, 0.21, 0.135, 0.07, 0.05);
  box(root, mat('#7c9e6d'), 0.34, 0.033, 0.11, 0.21, 0.207, 0.07);
}

function supermarket() {
  const scene = setLighting(new THREE.Scene(), '#d0e6dd', '#fff0d4', '#bde9eb', '#9caaa4', 1.55);
  box(scene, floorPaint, 26, 0.14, 15, 3, -0.075, 0, 0.005);
  const grout = mat('#d0c7b5');
  for (let x = -8; x <= 14; x++) box(scene, grout, 0.016, 0.004, 15, x, 0.001, 0);
  for (let z = -6; z <= 7; z++) box(scene, grout, 26, 0.004, 0.016, 3, 0.002, z);
  box(scene, mat('#eaf3e8'), 26, 8, 0.22, 3, 3.9, -5.1);
  box(scene, tealPaint, 26, 0.27, 0.24, 3, 3.55, -4.98);
  for (const x of [-4, 0, 4, 8, 12]) {
    box(scene, white, 2.9, 0.09, 0.45, x, 4.35, -2.8);
    box(scene, steel, 0.035, 0.5, 0.035, x, 4.55, -2.8);
  }
  return scene;
}

function shelf(parent, x, z, width, levels, color = tealPaint) {
  const unit = group(parent, x, 0, z);
  const height = levels.at(-1) + 0.42;
  box(unit, color, width, height, 0.10, 0, height / 2, -0.32);
  for (const side of [-1, 1]) {
    box(unit, color, 0.09, height, 0.63, side * (width / 2 - 0.045), height / 2, -0.055);
  }
  for (const y of levels) {
    box(unit, white, width - 0.08, 0.052, 0.64, 0, y, 0);
    box(unit, goldPaint, width - 0.10, 0.052, 0.027, 0, y, 0.325);
  }
  return unit;
}

function counter(parent) {
  const lane = group(parent, -1.64, 0, -0.77);
  box(lane, tealPaint, 1.12, 0.86, 3.0, 0, 0.44, 0);
  box(lane, steel, 1.25, 0.12, 3.10, 0, 0.91, 0);
  box(lane, dark, 0.91, 0.035, 1.72, 0, 0.986, 0.52);
  box(lane, dark, 0.47, 0.045, 0.34, 0.05, 0.986, -0.55);
  box(lane, mat('#ad3653'), 0.42, 0.009, 0.015, 0.05, 1.014, -0.55);
  box(lane, steel, 0.11, 0.40, 0.11, -0.33, 1.15, -0.9);
  box(lane, dark, 0.49, 0.33, 0.13, -0.33, 1.42, -0.91).rotation.y = 0.2;
  box(lane, dark, 0.195, 0.11, 0.29, 0.58, 1.035, 0.15).rotation.x = -0.21;
  box(lane, mat('#83bcad'), 0.135, 0.010, 0.12, 0.58, 1.103, 0.106).rotation.x = -0.21;
  sign(lane, 0.04, 3.10, -0.60, 1.72, 0.40, 'CASHIER 03');
  box(lane, steel, 0.025, 1.55, 0.027, 0.04, 4, -0.60);
  box(parent, wood, 1.22, 0.11, 0.91, -0.98, 0.718, 1.50);
  box(parent, tealPaint, 0.94, 0.68, 0.72, -0.98, 0.34, 1.50);
}

function cameraPose(camera, positions, phase) {
  const [from, aim, slide, pan = [0, 0, 0]] = positions;
  camera.position.fromArray(from).addScaledVector(vec(...slide), phase);
  camera.lookAt(vec(...aim).addScaledVector(vec(...pan), phase));
}

const basketView = [[0.56, 2.57, 3.84], [-0.91, 1.17, 1.52], [-0.16, -0.09, -0.15]];
const cameraByShot = {
  hook: basketView,
  display: [[2.60, 2.28, 3.83], [1.33, 1.50, 0.16], [-0.64, -0.26, -0.25]],
  hypothesis: [[2.80, 2.62, 5.65], [1.34, 1.12, 0.19], [-0.44, 0.13, -0.26]],
  establish: [[4.10, 6.60, 8.40], [-0.28, 1.23, 0.25], [-1.15, -0.75, -0.45], [0.12, -0.08, 0.08]],
  queue: [[-4.60, 5.00, 6.35], [-0.62, 1.10, -0.30], [-0.70, -0.36, -0.65], [-0.58, 0.10, -0.55]],
  notice: [[4.10, 4.04, 5.24], [0.73, 1.33, 0.45], [-1.28, -1.03, -0.88], [0.56, 0.05, -0.21]],
  reminder: [[4.35, 5.15, 6.90], [0.10, 1.16, 0.55], [-1.00, -0.40, -0.45], [0.32, 0.02, -0.12]],
  reveal: [[3.35, 4.75, 6.45], [0.42, 1.18, 0.43], [1.50, 0.65, -0.90], [-0.42, -0.13, -0.18]],
  compare: [[12.14, 4.74, 3.61], [8.32, 1.30, 0.23], [-0.90, -0.65, 0.15], [-0.13, -0.04, 0.03]],
  tired: [[3.65, 5.15, 6.48], [-0.02, 1.17, 0.55], [-0.58, -0.43, -0.60], [0.25, -0.09, -0.02]],
  price: [[3.07, 4.72, 5.88], [0.23, 1.08, 0.53], [1.12, -0.72, -1.32], [0.77, 0.03, -0.33]],
  eyeline: [[2.62, 1.63, 2.68], [1.19, 1.06, 0.49], [0.14, -0.08, -0.22]],
  reach: [[-2.25, 5.35, 6.60], [-0.85, 1.20, 0.12], [5.60, -2.05, -1.95], [1.79, -0.20, 0.40]],
  nod: [[3.36, 4.85, 6.83], [-0.20, 1.28, 0.80], [-0.62, -0.47, -0.68], [0, -0.10, 0.30]],
  carry: [[2.74, 4.38, 6.15], [-0.20, 1.18, 1.10], [-1.46, -0.52, -0.70], [-0.24, -0.03, 0.34]],
  drop: [[0.58, 2.63, 3.95], [-0.91, 1.17, 1.52], [-0.02, -0.06, -0.11]],
  loop: basketView,
};

export function createFilm(canvas, starts, images) {
  if (starts.length !== shots.length || starts[0] !== 0 ||
      starts.some((start, i) => !Number.isFinite(start) || (i > 0 && start <= starts[i - 1]))) {
    throw new Error('Checkout needs one increasing start per shot, starting at zero.');
  }

  const scene = supermarket();
  const camera = new THREE.PerspectiveCamera(34, canvas.width / canvas.height, 0.1, 36);
  const renderer = new THREE.WebGLRenderer({canvas, antialias: true, alpha: false});
  renderer.setSize(canvas.width, canvas.height, false);
  renderer.setClearColor('#e3eadb');
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.09;

  const art = packageMaterials(images);
  const candyMaterials = [[art.maxx, '#ffd82c'], [art.dynamite, '#19a6bf'], [art.xo, '#824136']];
  const sardineMaterials = [art.sardines555, art.mega];
  const checkout = group(scene);
  const shade = shadowSurface();
  shadow(checkout, shade, 1.9, 3.6, -1.62, -0.76);
  shadow(checkout, shade, 1.9, 1.45, 1.49, 0.10);
  shadow(checkout, shade, 1.49, 1.3, -0.98, 1.50);
  counter(checkout);
  basket(checkout, art.oil);
  const rack = shelf(checkout, 1.49, 0.10, 1.23, [0.84, 1.32, 1.95]);
  sign(rack, 0, 0.843, 0.351, 0.42, 0.132, '₱15', {bg: gold, fg: navy});
  sign(rack, 0, 1.322, 0.352, 0.42, 0.12, '₱12', {bg: gold, fg: navy});
  sign(rack, 0, 2.48, -0.20, 1.19, 0.27, 'MERYENDA');
  wrappedBar(rack, 0.29, 0.965, 0.25, art.chocNut, true);
  wrappedBar(rack, -0.20, 1.00, 0.09, art.cloud9);
  wrappedBar(rack, 0.29, 1.00, 0.09, art.chocNut, true);
  for (const [index, x] of [-0.35, 0, 0.35].entries()) {
    const [material, color] = candyMaterials[index];
    candy(rack, x, 1.421, 0.24, color, material);
    candy(rack, x, 1.421, 0.09, color, material);
    batteries(rack, x, 2.123, 0.20, index === 0 ? art.duracell : art.energizer, index === 0 ? '#242126' : '#b5b9bf');
  }
  const staples = group(checkout);
  for (const x of [-0.15, 0.57, 1.29]) rice(staples, x, 0, 0.06, art.rice);
  oil(staples, 1.95, 0, 0.17, art.oil, 1.47);
  oil(staples, 2.54, 0, 0.06, art.oil, 1.32);

  const aisle = shelf(scene, 8.2, -0.77, 3.7, [0.38, 1.13, 1.89]);
  sign(aisle, 0, 2.72, -0.24, 1.62, 0.32, 'MGA PANLAHOK');
  const palette = ['#7867a3', '#d97146', '#598e74', '#dba647', '#507c99', '#c66c73'];
  for (const base of [0.38, 1.89]) {
    for (let i = 0; i < 9; i++) {
      const x = -1.52 + 0.38 * i;
      const color = palette[(i + Math.floor(base * 3)) % palette.length];
      box(aisle, mat(color), 0.28, 0.42, 0.27, x, base + 0.238, 0.11, 0.05);
      box(aisle, white, 0.25, 0.07, 0.008, x, base + 0.25, 0.249);
    }
  }
  for (let i = 0; i < 9; i++) {
    sardines(aisle, -1.52 + 0.38 * i, 1.161, 0.11, sardineMaterials[i < 4 ? 0 : 1]);
  }
  sign(aisle, -0.55, 1.15, 0.355, 0.53, 0.15, '₱48', {bg: gold, fg: navy});
  sign(aisle, 0.59, 1.15, 0.355, 0.53, 0.15, '₱56', {bg: gold, fg: navy});

  for (const x of [-4.2, -0.7, 2.6, 5.7, 11.9]) {
    const back = shelf(scene, x, -3.6, 2.64, [0.4, 1.07, 1.72], dark);
    for (const y of [0.4, 1.07, 1.72]) {
      for (let i = 0; i < 7; i++) {
        box(back, mat(palette[(i + Math.floor(y * 5)) % palette.length]),
          0.23, 0.34, 0.28, -1.02 + i * 0.34, y + 0.20, 0.06, 0.025);
      }
    }
  }

  const mara = character(checkout, {id: 'mara', shirtColor: '#377d70', pantsColor: '#405977'});
  const lia = character(checkout, {id: 'lia', shirtColor: '#eba945', pantsColor: '#9e5771', skinColor: '#ca865d'});
  lia.root.scale.setScalar(0.59);
  const cashier = character(checkout, {id: 'cashier', shirtColor: '#865164', skinColor: '#ba7654', x: -2.34, z: -0.91});
  cashier.root.rotation.y = 0.85;
  box(cashier.root, goldPaint, 0.17, 0.07, 0.018, -0.19, 1.10, 0.276);
  const shopper = character(scene, {id: 'shopper', shirtColor: '#6a719d', skinColor: '#ae6c4e'});
  shopper.root.scale.setScalar(0.81);
  const comparisonMara = character(scene, {id: 'mara', shirtColor: '#377d70', pantsColor: '#405977'});
  shadow(cashier.root, shade, 1.18, 0.84);
  shadow(mara.root, shade, 1.18, 0.84);
  shadow(lia.root, shade, 1.18, 0.84);
  shadow(shopper.root, shade, 1.18, 0.84);
  shadow(comparisonMara.root, shade, 1.18, 0.84);
  const samples = ['₱48', '₱56'].map((price, i) =>
    sardines(comparisonMara.root, 0, 0, 0, sardineMaterials[i], price));
  const cart = cartProp(checkout, '#ce523e', 0.83);
  shadow(cart, shade, 0.94, 1.27);
  const chocolate = wrappedBar(checkout, 0, 0, 0, art.cloud9);
  const scannerItem = oil(checkout, 0, 0, 0, art.oil, 0.59);
  const paymentCard = group(checkout);
  box(paymentCard, mat('#448dc1'), 0.18, 0.020, 0.12, 0, 0, 0, 0.012);
  box(paymentCard, goldPaint, 0.035, 0.004, 0.027, -0.042, 0.012, 0.013, 0.002);
  const shoppingList = group(checkout);
  box(shoppingList, white, 0.225, 0.30, 0.012, 0, 0, 0, 0.01);
  for (const y of [0.06, 0, -0.06]) {
    box(shoppingList, tealPaint, 0.024, 0.019, 0.003, -0.066, y, 0.008);
    box(shoppingList, steel, 0.104, 0.012, 0.003, 0.017, y, 0.008);
  }
  const scannerFlash = box(checkout, mat('#ff5971', {emissive: '#ff264e', emissiveIntensity: 1.2}),
    0.42, 0.008, 0.016, -1.59, 1.022, -1.32);

  const rackBar = vec(1.24, 0.966, 0.371);
  const landed = vec(-0.74, 1.07, 1.59);
  const release = vec(-0.57, 1.27, 1.55);
  const holding = vec(0.42, 0.86, 1.17);
  const grip = vec(-0.11, -0.015, 0.06);
  const contact = {opening: 0.48, scan: 1.20, grab: 1.85, drop: 0.48};

  function draw(seconds) {
    const index = Math.max(0, starts.findLastIndex(start => seconds >= start));
    const shot = shots[index].id;
    const t = seconds - starts[index];
    const span = (starts[index + 1] ?? starts[index] + 1.3) - starts[index];
    const phase = clamp(t / span, 0, 1);
    const move = (start, end) => smoothstep(t, start, end);
    const isFlashback = shot === 'compare';
    const isLoop = shot === 'loop';
    checkout.visible = !isFlashback;
    comparisonMara.root.visible = isFlashback;
    shopper.root.position.set(isFlashback ? 10.6 : -2.65 + 0.45 * Math.sin(seconds * 0.28), 0, -2.17);
    shopper.root.rotation.y = isFlashback ? -0.35 : 0.9;
    shopper.pose(seconds, {stride: 0.13, bobPhase: 1.3});
    const cameraProgress = shot === 'reach' ? move(0.30, contact.grab) : smoothstep(phase, 0, 1);
    cameraPose(camera, cameraByShot[shot], isLoop ? 0 : cameraProgress);

    if (isFlashback) {
      const choice = Math.sin(t * 1.75);
      comparisonMara.root.position.set(8.08, 0, 0.42);
      comparisonMara.root.rotation.y = 0.99;
      const leftTarget = vec(-0.35, 0.99 + choice * 0.20, 0.46);
      const rightTarget = vec(0.37, 0.99 - choice * 0.20, 0.46);
      samples[0].position.copy(leftTarget);
      samples[1].position.copy(rightTarget);
      comparisonMara.pose(t, {
        mood: 'curious', lookYaw: -0.42 * choice, lookPitch: 0.23,
        rightTarget, leftTarget,
      });
    } else {
      const childAtRack = shot === 'eyeline' || shot === 'reach';
      const childHolding = shot === 'nod' || shot === 'carry' || (shot === 'reach' && t >= contact.grab);
      const readyToDrop = shot === 'drop';
      const walk = shot === 'carry' ? move(0.25, Math.max(0.85, span - 0.25)) : 0;
      const queuing = shot === 'queue' ? move(0, 1.5) : 1;
      const heavy = shot === 'tired' || shot === 'price';
      const parentNod = shot === 'nod' ? Math.sin(move(0.55, 1.4) * Math.PI) * 0.42 : 0;
      const scanProgress = shot === 'queue' ? move(0.12, contact.scan) : 0;
      const itemZ = lerp(-0.56, -1.32, scanProgress) - (shot === 'queue' ? 0.37 * move(contact.scan, 1.88) : 0);
      scannerItem.visible = ['establish', 'queue', 'notice', 'reminder', 'reveal', 'tired', 'price'].includes(shot);
      scannerItem.position.set(-1.52, 1.008, itemZ);
      scannerFlash.visible = shot === 'queue' && Math.abs(t - contact.scan) <= 0.065;
      const cashierHand = shot === 'queue' ?
        cashier.root.worldToLocal(vec(-1.65, 1.24, itemZ)) : undefined;
      cashier.pose(seconds, {lookYaw: 0.26, lookPitch: 0.28, rightTarget: cashierHand});

      const paying = shot === 'reach';
      const slump = shot === 'tired' ? move(0, 0.65) : shot === 'price' ? 1 : 0;
      mara.root.position.set(paying ? -0.62 : -0.51, -0.09 * slump, paying ? -0.09 : 0.71 - queuing * 0.31);
      mara.root.rotation.y = heavy ? 0.27 : shot === 'queue' ? -0.45 : 0.05;
      mara.root.rotation.x = 0.10 * slump;
      cart.position.set(-0.34, 0, 1.27 - 0.32 * queuing);
      cart.rotation.y = 0;
      const handleLeft = mara.root.worldToLocal(vec(-0.57, 0.84, cart.position.z - 0.44));
      const handleRight = mara.root.worldToLocal(vec(-0.10, 0.84, cart.position.z - 0.44));
      const checkingList = shot === 'reminder';
      const listLift = checkingList ? move(0.08, 0.68) * (1 - smoothstep(phase, 0.76, 0.98)) : 0;
      shoppingList.visible = checkingList && listLift > 0.03;
      shoppingList.position.set(-0.65 - 0.11 * listLift, 0.75 + 0.47 * listLift, 0.61 + 0.22 * listLift);
      shoppingList.rotation.set(-0.70, 0.22, -0.14);
      const listHand = mara.root.worldToLocal(shoppingList.position.clone().add(vec(0.045, -0.12, -0.025)));
      paymentCard.visible = paying;
      paymentCard.position.copy(vec(-0.90, 1.18, 0.10).lerp(vec(-1.06, 1.12, -0.64), move(0, 1.25)));
      const payHand = mara.root.worldToLocal(paymentCard.position.clone().add(vec(0.095, 0.024, 0.035)));
      const lookTowardRack = checkingList ? smoothstep(phase, 0.28, 0.66) : 0;
      const lookUpFromPayment = move(1.08, 1.78);
      const headYaw = paying ? lerp(-0.36, 0.43, lookUpFromPayment) : shot === 'queue' ? -0.28 : 0.35;
      const headPitch = paying ? lerp(0.28, 0.19, lookUpFromPayment)
        : heavy ? lerp(0.075, 0.31, slump) : shot === 'nod' ? 0.30 : 0.075;
      mara.pose(seconds, {
        mood: shot === 'nod' ? 'happy' : heavy ? 'worry' : 'curious',
        lookYaw: checkingList ? lerp(-0.16, 0.49, lookTowardRack) : headYaw,
        lookPitch: lerp(headPitch + parentNod, 0.29, listLift * (1 - lookTowardRack)),
        leftTarget: paying ? payHand : handleLeft.lerp(listHand, listLift), rightTarget: paying ? undefined : handleRight,
        stride: shot === 'queue' ? Math.sin(Math.PI * queuing) * 0.25 : 0,
      });

      const turn = shot === 'reach' ? move(contact.grab + 0.12, contact.grab + 0.95) : 0;
      const carryX = smoothstep(walk, 0.38, 1);
      const carryZ = smoothstep(walk, 0, 0.62);
      lia.root.position.set(
        readyToDrop ? -0.18 : lerp(childAtRack ? lerp(0.91, 0.58, turn) : 0.58, -0.18, carryX), 0,
        readyToDrop ? 1.62 : lerp(childAtRack ? lerp(0.78, 0.98, turn) : 0.98, 1.62, carryZ),
      );
      lia.root.rotation.y = childAtRack ? lerp(2.17, -0.20, turn) : -0.20 - walk * 0.75;
      const heldPosition = vec(lerp(holding.x, release.x, carryX),
        lerp(holding.y, release.y, carryX), lerp(holding.z, release.z, carryZ));
      if (shot === 'reach') {
        heldPosition.copy(rackBar).lerp(holding, move(contact.grab, contact.grab + 0.95));
      }

      let hand;
      chocolate.position.copy(rackBar);
      chocolate.rotation.set(0, 0, 0);
      if (shot === 'reach' && !childHolding) {
        hand = vec(0.99, 0.55, 0.70).lerp(rackBar.clone().add(grip), move(0.55, contact.grab));
      }
      if (childHolding) {
        chocolate.position.copy(heldPosition);
        chocolate.rotation.set(0, -walk * 0.60, 0.12 * move(0, 0.8));
        hand = heldPosition.clone().add(grip);
      }
      if (shot === 'hook' || readyToDrop || isLoop) {
        const land = readyToDrop ? contact.drop : contact.opening;
        const falling = isLoop ? 1 : clamp(t / land, 0, 1);
        chocolate.position.copy(release).lerp(landed, falling ** 2);
        chocolate.rotation.set(-1.12 * falling, 0.48 * falling, -0.38 * falling);
        if (readyToDrop) hand = release.clone().add(vec(0.1, 0, -0.02)).lerp(vec(-0.28, 0.83, 1.76), move(0.05, 0.66));
      }
      lia.pose(seconds, {
        mood: childHolding || childAtRack ? 'happy' : 'calm',
        lookYaw: childAtRack ? 0.1 : -0.28,
        lookPitch: shot === 'nod' ? -0.28 : childAtRack ? 0.10 : 0.03,
        leftTarget: hand ? lia.root.worldToLocal(hand) : undefined,
        stride: Math.sin(Math.PI * walk) * 0.34,
      });
      staples.visible = shot === 'hypothesis';
      rack.visible = !staples.visible;
      chocolate.visible = !staples.visible;
    }
    renderer.render(scene, camera);
  }

  return {
    draw,
    dispose() {
      const geometries = new Set();
      const materials = new Set();
      scene.traverse(obj => {
        if (obj.geometry) geometries.add(obj.geometry);
        if (obj.material) materials.add(obj.material);
      });
      geometries.forEach(geometry => geometry.dispose());
      materials.forEach(material => {
        material.map?.dispose();
        material.dispose();
      });
      renderer.dispose();
    },
  };
}
