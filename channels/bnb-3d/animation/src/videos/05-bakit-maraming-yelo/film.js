import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {applyAppearance} from '../../characters/appearance.js';
import appearance from './appearance.json';

const {lerp, smoothstep} = THREE.MathUtils;
const tau = Math.PI * 2;
const up = new THREE.Vector3(0, 1, 0);
const sphere = new THREE.SphereGeometry(1, 16, 12);
const amber = '#f4a844';
const teal = '#187e80';
const cream = '#fff0cf';
const navy = '#20374b';
const cherry = '#dd4a38';
const skin = '#cd8556';

function material(color, options = {}) {
  return new THREE.MeshStandardMaterial({color, roughness: 0.72, ...options});
}

function mesh(parent, geometry, surface, x, y, z) {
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

function box(parent, surface, w, h, d, x, y, z, radius = 0.035) {
  return mesh(parent, new RoundedBoxGeometry(w, h, d, 2, radius), surface, x, y, z);
}

function oval(parent, surface, w, h, d, x, y, z) {
  const object = mesh(parent, sphere, surface, x, y, z);
  object.scale.set(w, h, d);
  return object;
}

function cylinder(parent, surface, top, bottom, height, x, y, z, open = false, cut = false) {
  return mesh(parent, new THREE.CylinderGeometry(top, bottom, height, 32, 1, open,
    cut ? Math.PI / 2 : 0, cut ? Math.PI : tau), surface, x, y, z);
}

function tube(parent, surface, radius, points) {
  const curve = new THREE.CatmullRomCurve3(points.map(point => new THREE.Vector3(...point)));
  return mesh(parent, new THREE.TubeGeometry(curve, 24, radius, 8, false), surface, 0, 0, 0);
}

function ring(parent, surface, radius, thickness, x, y, z, arc = tau) {
  const object = mesh(parent, new THREE.TorusGeometry(radius, thickness, 8, 40, arc), surface, x, y, z);
  object.rotation.x = -Math.PI / 2;
  return object;
}

function printed(parent, width, height, x, y, z, paint) {
  const paper = document.createElement('canvas');
  paper.width = 768;
  paper.height = Math.round(768 * height / width);
  paint(paper.getContext('2d'), paper.width, paper.height);
  const texture = new THREE.CanvasTexture(paper);
  texture.colorSpace = THREE.SRGBColorSpace;
  return mesh(parent, new THREE.PlaneGeometry(width, height),
    new THREE.MeshBasicMaterial({map: texture, transparent: true}), x, y, z);
}

function shadow(parent, width, depth, x, z) {
  const object = printed(parent, width, depth, x, 0.009, z, (ctx, w, h) => {
    ctx.scale(w / 2, h / 2);
    const gradient = ctx.createRadialGradient(1, 1, 0, 1, 1, 1);
    gradient.addColorStop(0, '#44271a82');
    gradient.addColorStop(0.48, '#44271a42');
    gradient.addColorStop(1, '#44271a00');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 2, 2);
  });
  object.rotation.x = -Math.PI / 2;
  return object;
}

function setLighting(scene, palette) {
  scene.background = new THREE.Color(palette);
  scene.add(new THREE.HemisphereLight('#fff1db', '#a6b0d0', 2.15));
  const key = new THREE.DirectionalLight('#fff0d6', 2.5);
  key.position.set(-4, 6, 3);
  scene.add(key);
  const rim = new THREE.DirectionalLight('#b5eeff', 1.55);
  rim.position.set(3, 3, -4);
  scene.add(rim);
  return scene;
}

function cup(parent, {cut = false, cold = true, coffee = false, brand} = {}) {
  const root = group(parent);
  const paper = material(cut ? '#c1e3e3' : '#e51c24', {side: THREE.DoubleSide,
    transparent: cut, opacity: cut ? 0.45 : 1});
  const stripe = material(cherry, {side: THREE.DoubleSide});
  const rim = material(cut ? '#efffff' : '#fff9dd', {roughness: 0.35});
  const soda = material(coffee ? '#753e22' : '#4a2118', {roughness: 0.22, metalness: 0.08});
  const iceSurface = material('#b9ebff', {transparent: true, opacity: 0.86, roughness: 0.22});
  const frost = material('#eefcff', {transparent: true, opacity: 0.62, roughness: 0.28});
  cylinder(root, paper, 0.37, 0.28, 0.82, 0, 0.43, 0, true, cut);
  if (cut) cylinder(root, stripe, 0.346, 0.315, 0.27, 0, 0.42, 0, true, true);
  cylinder(root, rim, 0.294, 0.277, 0.07, 0, 0.045, 0);
  ring(root, rim, 0.368, 0.024, 0, 0.84, 0, cut ? Math.PI : tau);
  if (brand) {
    const arc = 1.76;
    const decal = new THREE.CylinderGeometry(0.343, 0.322, 0.19, 32, 1, true, -arc / 2, arc);
    mesh(root, decal, new THREE.MeshBasicMaterial({map: brand, alphaTest: 0.12}), 0, 0.438, 0);
  }
  const liquid = cylinder(root, soda, 0.352, 0.276, 1, 0, 0.4, 0);
  const surface = ring(root, material('#ad6338', {roughness: 0.33}), 0.342, 0.008, 0, 0.77, 0);
  const straw = group(root, 0.11, 0.62, -0.13);
  straw.rotation.z = -0.19;
  cylinder(straw, material('#438d89'), 0.031, 0.031, 0.72, 0, 0.25, 0);
  for (let i = 0; i < 5; i++) {
    cylinder(straw, rim, 0.032, 0.032, 0.031, 0, 0.24 + i * 0.073, 0);
  }
  ring(straw, material('#225957'), 0.018, 0.008, 0, 0.612, 0);
  const strawTip = group(straw, 0, 0.616, 0);
  const cubes = Array.from({length: 13}, (_, i) => {
    const cube = group(root);
    box(cube, iceSurface, 0.183, 0.16, 0.174, 0, 0, 0, 0.035);
    box(cube, frost, 0.114, 0.031, 0.024, -0.012, 0.046, 0.079, 0.011);
    const angle = i * 2.39996;
    const radius = i < 5 ? 0.2 : 0.1 + i % 3 * 0.057;
    return {cube, x: Math.sin(angle) * radius, z: Math.cos(angle) * radius};
  });
  const bubbleMaterial = material(coffee ? '#d39b5b' : '#ffc988', {roughness: 0.27});
  const bubbles = Array.from({length: 30}, () => oval(root, bubbleMaterial, 1, 1, 1, 0, 0, 0));
  const droplets = Array.from({length: cold ? 17 : 0}, (_, i) => {
    const angle = (i * 2.39996) % Math.PI - Math.PI / 2;
    const y = 0.18 + ((i * 19) % 59) / 100;
    const r = 0.28 + y * 0.112;
    const bead = oval(root, frost, 0.016, 0.026, 0.013, Math.sin(angle) * r, y, Math.cos(angle) * r);
    bead.rotation.y = angle;
    return {bead, y};
  });
  return {root, strawTip, draw(t, {fill = 0.73, iced = true, fizz = 1, shake = 0, drop = 0, melt = 0,
    withStraw = false, condensation = iced} = {}) {
    const liquidHeight = Math.max(fill - 0.07, 0.01);
    liquid.position.y = 0.07 + liquidHeight / 2;
    liquid.scale.set(0.8 + fill * 0.23, liquidHeight, 0.8 + fill * 0.23);
    surface.position.y = fill + 0.006;
    surface.scale.setScalar(0.79 + fill * 0.25);
    straw.visible = withStraw;
    cubes.forEach(({cube, x, z}, i) => {
      cube.visible = iced;
      const row = i < 5 ? 0 : i < 9 ? 1 : 2;
      const y = cut ? 0.22 + row * 0.245 : Math.max(0.59, fill) - (2 - row) * 0.13;
      const fall = 1 - smoothstep(drop, i / 25, i / 25 + 0.46);
      cube.position.set(x + shake * Math.sin(t * 22 + i), y + fall * (0.55 + i * 0.076) -
        melt * 0.052 + shake * Math.cos(t * 24 + i), z);
      cube.rotation.set(i * 0.64 + shake * 5 + fall * 2, i * 0.81, i * 0.43 + fall * 2);
      cube.scale.setScalar(1 - melt * 0.25);
    });
    bubbles.forEach((bubble, i) => {
      const phase = (t * (0.36 + i % 4 * 0.077) + i * 0.613) % 1;
      const angle = i * 2.39996 + t * 0.36;
      const radius = 0.056 + i % 7 * 0.035;
      const y = cut ? lerp(0.08, fill + 0.28, phase) : fill + phase * 0.25;
      bubble.visible = i < fizz * bubbles.length && fill > 0.13;
      bubble.position.set(Math.sin(angle) * radius, y, Math.cos(angle) * radius + (cut && y < fill ? 0.23 : 0));
      bubble.scale.setScalar((0.006 + i % 4 * 0.0032) * (1 - smoothstep(phase, 0.77, 1)));
    });
    droplets.forEach(({bead, y}, i) => {
      bead.visible = condensation;
      bead.position.y = y - (i % 3 === 0 ? (t * 0.018 + i * 0.01) % 0.12 : 0);
    });
  }};
}

function burger(parent, x, z) {
  const root = group(parent, x, 0.043, z);
  const bun = material('#cc7636');
  oval(root, bun, 0.32, 0.07, 0.285, 0, 0.065, 0);
  oval(root, material('#683923'), 0.321, 0.074, 0.29, 0, 0.132, 0);
  const cheese = box(root, material('#ffbd4b'), 0.47, 0.023, 0.44, 0.015, 0.184, 0.018);
  cheese.rotation.y = 0.32;
  const lettuce = material('#6faa55');
  for (let i = 0; i < 11; i++) {
    oval(root, lettuce, 0.102, 0.028, 0.083, 0.255 * Math.sin(i * 0.59), 0.204, 0.235 * Math.cos(i * 0.59));
  }
  oval(root, bun, 0.32, 0.119, 0.286, 0, 0.272, 0);
  const seed = material('#ffe3a7');
  for (let i = 0; i < 22; i++) {
    const r = 0.23 * Math.sqrt(i / 22);
    const a = i * 2.39996;
    oval(root, seed, 0.018, 0.007, 0.009, r * Math.cos(a),
      0.272 + 0.119 * Math.sqrt(1 - (r / 0.29) ** 2), r * Math.sin(a)).rotation.y = a;
  }
  return root;
}

function diner(parent) {
  const root = group(parent, -0.22, 0, -0.79);
  const skinMat = material(skin);
  const shirt = material(teal);
  const dark = material('#382538');
  const white = material('#fffae8');
  oval(root, shirt, 0.57, 0.67, 0.30, 0, 0.55, 0);
  ring(root, material('#1c6d70'), 0.205, 0.046, 0, 1.025, 0.043);
  cylinder(root, skinMat, 0.16, 0.18, 0.25, 0, 1.12, 0.025);
  const head = group(root, 0, 1.53, 0.05);
  oval(head, skinMat, 0.555, 0.508, 0.502, 0, 0, 0);
  const hair = applyAppearance(head, appearance, 'nico');
  const eyes = [], brows = [], pupils = [];
  for (const side of [-1, 1]) {
    oval(head, skinMat, 0.115, 0.145, 0.083, side * 0.525, -0.007, -0.01);
    oval(head, material('#af6c4c'), 0.050, 0.077, 0.027, side * 0.56, -0.009, 0.049);
    const eye = group(head, side * 0.188, 0.065, 0.461);
    eye.rotation.y = side * 0.19;
    oval(eye, white, 0.104, 0.092, 0.049, 0, 0, 0);
    const iris = group(eye, 0.013, -0.008, 0.046);
    oval(iris, dark, 0.052, 0.063, 0.018, 0, 0, 0);
    oval(iris, white, 0.014, 0.016, 0.006, -0.014, 0.021, 0.016);
    eyes.push(eye);
    pupils.push(iris);
    brows.push(oval(head, dark, 0.112, 0.029, 0.034, side * 0.19, 0.212, 0.433));
  }
  oval(head, skinMat, 0.092, 0.075, 0.085, 0, -0.055, 0.484);
  const lips = oval(head, material('#733e3a'), 0.105, 0.036, 0.024, 0, -0.181, 0.469);
  const mouthContact = group(head, 0, -0.181, 0.495);
  const smile = tube(head, dark, 0.018, [[-0.10, -0.16, 0.474], [0, -0.198, 0.475], [0.10, -0.16, 0.474]]);
  const limbs = [-1, 1].map(side => {
    const sleeve = oval(root, shirt, 0.18, 1, 0.18, 0, 0, 0);
    const forearm = oval(root, skinMat, 0.102, 1, 0.103, 0, 0, 0);
    const hand = group(root);
    oval(hand, skinMat, 0.11, 0.083, 0.123, 0, 0, 0);
    oval(hand, skinMat, 0.052, 0.060, 0.074, -side * 0.069, 0.047, 0.038);
    return {sleeve, forearm, hand};
  });
  function limbBetween(object, start, end, padding) {
    const direction = end.clone().sub(start);
    object.position.copy(start).addScaledVector(direction, 0.5);
    object.scale.y = direction.length() / 2 + padding;
    object.quaternion.setFromUnitVectors(up, direction.normalize());
  }
  return {mouthContact, pose(t, shot, sip) {
    const curious = shot === 'doubt' || shot === 'sip';
    const happy = shot === 'resolve';
    const sample = time => ({
      yaw: 0.06 + Math.sin(time * 0.9) * 0.09 - 0.2 * sip,
      pitch: (curious ? 0.23 : 0.09) + 0.13 * sip + Math.sin(time * 1.2) * 0.04,
    });
    const {yaw, pitch} = sample(t);
    head.position.set(0.13 * sip, 1.53 + 0.12 * sip, 0.05 + 0.22 * sip);
    head.rotation.set(pitch, yaw, curious ? -0.09 : 0.025, 'YXZ');
    hair.updateMotion(t, sample);
    const blink = Math.max(0.08, Math.min(1, Math.abs(t % 3.65 - 2.4) * 11));
    eyes.forEach((eye, i) => {
      eye.scale.y = blink * (1 - 0.15 * sip);
      pupils[i].position.set(0.015, -0.014 - 0.028 * (curious ? 1 : sip), 0.046);
      brows[i].rotation.z = (i === 0 ? 1 : -1) * (curious ? -0.22 : 0.11);
      brows[i].position.y = 0.214 + (curious && i === 1 ? 0.042 : 0);
    });
    smile.visible = happy && sip < 0.15;
    lips.visible = !smile.visible;
    lips.scale.set(0.104 - 0.059 * sip, 0.029 + 0.019 * sip, 0.024);
  }, grip(sip, drinkPosition) {
    limbs.forEach(({sleeve, forearm, hand}, i) => {
      const side = i === 0 ? -1 : 1;
      const shoulder = new THREE.Vector3(side * 0.43, 0.92, 0.015);
      const elbow = new THREE.Vector3(side * 0.66, 0.185 + (i ? sip * 0.32 : 0), 0.37);
      const target = i ? new THREE.Vector3(drinkPosition.x + 0.22 + 0.315, drinkPosition.y + 0.46,
        drinkPosition.z + 0.79 + 0.10) : new THREE.Vector3(-0.48, 0.127, 0.88);
      limbBetween(sleeve, shoulder, elbow, 0.07);
      limbBetween(forearm, elbow, target, 0.045);
      hand.position.copy(target);
    });
  }};
}

function booth(brand) {
  const scene = setLighting(new THREE.Scene(), '#ffe4b2');
  const wall = material('#f1b66b');
  const bench = material('#c84f40');
  const wood = material('#da9d66');
  const edge = material('#96563b');
  box(scene, wall, 11, 7, 0.12, 0, 1.7, -2.25);
  box(scene, material('#e18b5d'), 11, 0.13, 0.14, 0, 1.13, -2.13);
  box(scene, material('#82524b'), 7.5, 1.38, 0.39, 0, 0.29, -1.78);
  for (let i = -4; i <= 4; i++) {
    box(scene, bench, 0.79, 1.25, 0.31, i * 0.825, 0.33, -1.56, 0.11);
  }
  box(scene, bench, 7.5, 0.25, 0.95, 0, -0.41, -1.39, 0.1);
  const frame = material(navy);
  box(scene, frame, 2.85, 2.02, 0.13, -1.57, 2.24, -2.08, 0.06);
  box(scene, material('#96cfcd'), 2.72, 1.88, 0.09, -1.57, 2.24, -1.99);
  for (let i = 0; i < 6; i++) {
    const h = 0.30 + i % 3 * 0.24;
    box(scene, material(i % 2 ? '#9eb5a3' : '#d7cc9e'), 0.44, h, 0.038,
      -2.72 + i * 0.46, 1.32 + h / 2, -1.92);
  }
  box(scene, frame, 0.085, 1.88, 0.095, -1.57, 2.24, -1.89);
  box(scene, frame, 2.72, 0.082, 0.095, -1.57, 2.29, -1.88);
  box(scene, material(cream), 1.26, 1.56, 0.09, 1.19, 2.13, -2.10, 0.045);
  printed(scene, 1.10, 1.4, 1.19, 2.13, -2.045, (ctx, w, h) => {
    ctx.fillStyle = '#247f80';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffdf88';
    ctx.beginPath();
    ctx.arc(w / 2, h * 0.39, w * 0.32, 0, tau);
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff0cf';
    ctx.font = '900 94px Arial';
    ctx.fillText('MERIENDA', w / 2, h * 0.82, w * 0.87);
  });
  box(scene, edge, 4.9, 0.17, 2.52, 0, -0.115, 0.55, 0.064);
  box(scene, wood, 4.92, 0.085, 2.55, 0, -0.043, 0.55, 0.04);
  box(scene, material('#db654c'), 1.93, 0.054, 1.05, 0.22, 0.028, 0.50, 0.045);
  const liner = box(scene, material(cream), 1.79, 0.013, 0.91, 0.22, 0.057, 0.50, 0.024);
  liner.rotation.y = 0.025;
  shadow(scene, 0.85, 0.67, -0.05, 0.4).position.y = 0.068;
  burger(scene, 0.64, 0.68);
  const fries = group(scene, 1.08, 0.057, 0.22);
  box(fries, material(cherry), 0.31, 0.29, 0.19, 0, 0.145, 0, 0.07);
  for (let i = 0; i < 9; i++) {
    box(fries, material(i % 2 ? amber : '#ffce64'), 0.039, 0.24 + i % 3 * 0.056, 0.043,
      (i % 5 - 2) * 0.055, 0.31, i < 5 ? 0.046 : -0.046, 0.011).rotation.z = (i % 5 - 2) * 0.11;
  }
  const actor = diner(scene);
  const drink = cup(scene, {brand});
  return {scene, actor, drink};
}

function fountain(brand) {
  const scene = setLighting(new THREE.Scene(), '#317b80');
  const shell = material('#294652', {metalness: 0.3});
  const silver = material('#b0c7c5', {metalness: 0.46, roughness: 0.37});
  const black = material('#27323c');
  const wall = material('#79a9a4');
  box(scene, wall, 10, 5, 0.11, 0, 1.7, -1.46);
  const grout = material('#a7c4b8');
  for (let i = -7; i <= 7; i++) box(scene, grout, 0.016, 4, 0.018, i * 0.6, 1.52, -1.396);
  for (let i = 0; i < 7; i++) box(scene, grout, 8.5, 0.016, 0.018, 0, i * 0.45, -1.396);
  box(scene, material('#deb07a'), 9, 0.17, 3, 0, -0.10, 0);
  box(scene, shell, 2.74, 2.27, 0.44, 0, 1.26, -0.86, 0.13);
  box(scene, shell, 2.74, 0.74, 0.88, 0, 2.02, -0.48, 0.12);
  box(scene, black, 2.52, 0.52, 0.061, 0, 2.02, -0.012, 0.08);
  for (const [x, color] of [[-0.83, '#efa747'], [0, cherry], [0.83, '#77b9a2']]) {
    box(scene, material(color), 0.57, 0.32, 0.038, x, 2.02, 0.028, 0.055);
    oval(scene, material(cream), 0.065, 0.066, 0.012, x, 2.02, 0.05);
    cylinder(scene, silver, 0.123, 0.09, 0.18, x, 1.574, -0.075);
    box(scene, black, 0.15, 0.38, 0.11, x, 1.28, -0.32);
  }
  box(scene, silver, 2.7, 0.15, 0.92, 0, 0.087, -0.28, 0.055);
  for (let i = -12; i <= 12; i++) box(scene, black, 0.022, 0.016, 0.69, i * 0.099, 0.17, -0.26);
  const drink = cup(scene, {brand});
  drink.root.position.set(0, 0.18, -0.045);
  const stream = cylinder(scene, material('#77402a', {roughness: 0.3}), 0.035, 0.045, 1, 0, 1.2, -0.053);
  return {scene, draw(t, p, shot) {
    const pouring = shot === 'title' || p > 0.43;
    const amount = smoothstep(p, shot === 'title' ? 0.12 : 0.43, 0.9);
    stream.visible = pouring && p < 0.92;
    const bottom = 0.35 + amount * 0.57;
    stream.position.y = (1.49 + bottom) / 2;
    stream.scale.y = 1.49 - bottom;
    drink.draw(t, {fill: 0.14 + amount * 0.58, fizz: amount, drop: p * 2.4});
  }};
}

function mixing() {
  const scene = setLighting(new THREE.Scene(), '#173d51');
  const metal = material('#c5dcdd', {metalness: 0.47, roughness: 0.34});
  const colors = ['#cf713f', '#8de5ef'];
  const paths = [
    [[-0.72, 2.91, 0], [-0.72, 2.46, 0], [-0.58, 2.17, 0], [-0.17, 1.96, 0], [0, 1.77, 0]],
    [[0.72, 2.91, 0], [0.72, 2.46, 0], [0.58, 2.17, 0], [0.17, 1.96, 0], [0, 1.77, 0]],
  ];
  const routes = paths.map((points, i) => {
    const x = i ? 0.72 : -0.72;
    const color = colors[i];
    const content = material(color);
    box(scene, content, 0.87, 0.48, 0.48, x, 2.93, 0, 0.12);
    box(scene, metal, 0.74, 0.09, 0.43, x, 3.21, 0, 0.02);
    tube(scene, content, 0.069, points);
    tube(scene, material('#dcedf3', {transparent: true, opacity: 0.19}), 0.119, points);
    const curve = new THREE.CatmullRomCurve3(points.map(point => new THREE.Vector3(...point)));
    const pulse = material(i ? '#f6ffff' : '#ffe0a0', {emissive: color, emissiveIntensity: 0.43});
    const beads = Array.from({length: 7}, () => oval(scene, pulse, 0.047, 0.065, 0.055, 0, 0, 0));
    return {curve, beads};
  });
  cylinder(scene, metal, 0.19, 0.095, 0.26, 0, 1.72, 0);
  const out = cylinder(scene, material('#994d29'), 0.051, 0.068, 1, 0, 1.0, 0);
  const drink = cup(scene, {cut: true});
  return {scene, draw(t, p) {
    const fill = lerp(0.16, 0.79, smoothstep(p, 0.18, 0.92));
    routes.forEach(({curve, beads}) => beads.forEach((bead, i) => {
      const phase = (t * 0.82 + i / beads.length) % 1;
      bead.position.copy(curve.getPointAt(phase));
      bead.position.z += 0.087;
      bead.visible = p > 0.10 + i * 0.014;
    }));
    out.visible = p > 0.18 && p < 0.96;
    out.position.y = (1.58 + fill) / 2;
    out.scale.y = 1.58 - fill;
    drink.draw(t, {fill, drop: 1, fizz: smoothstep(p, 0.18, 0.48)});
  }};
}

function demonstration() {
  const scene = setLighting(new THREE.Scene(), '#79bdbe');
  const ground = material('#72a6a8');
  box(scene, ground, 40, 0.15, 28, 0, -0.08, 0);
  const backdrop = box(scene, material('#8bc4bf'), 40, 12, 0.13, 0, 5.8, -2.1);
  const podium = material('#c6e4da');
  const center = group(scene);
  const comparison = group(scene);
  const coffeeSet = group(scene);
  cylinder(center, podium, 0.77, 0.85, 0.17, 0, 0.08, 0);
  cylinder(coffeeSet, material('#e8c2a0'), 0.77, 0.85, 0.17, 0, 0.08, 0);
  const single = cup(center, {cut: true});
  const coffee = cup(coffeeSet, {cut: true, coffee: true});
  single.root.position.y = coffee.root.position.y = 0.17;
  const measure = [-0.49, 0.49].map((x, i) => {
    cylinder(comparison, podium, 0.47, 0.51, 0.14, x, 0.069, 0);
    const model = cup(comparison, {cut: true, cold: !i});
    model.root.position.set(x, 0.14, 0);
    const stream = cylinder(comparison, material('#995c35'), 0.027, 0.04, 1, x, 1.42, 0);
    cylinder(comparison, material(navy), 0.083, 0.068, 0.15, x, 1.62, 0);
    return {model, stream};
  });
  const fillMarker = box(comparison, material('#f5df91'), 1.81, 0.019, 0.033, 0, 0.86, -0.38);
  const coloredGround = new THREE.Color();
  const coloredWall = new THREE.Color();
  return {scene, draw(t, p, shot) {
    const paired = shot === 'cost' || shot === 'tradeoff';
    const warm = ['empty', 'warm', 'coffee'].includes(shot);
    const isCoffee = shot === 'coffee';
    comparison.visible = paired;
    coffeeSet.visible = isCoffee;
    center.visible = !paired && !isCoffee;
    coloredGround.set(warm ? '#cc946e' : '#72a6a8');
    coloredWall.set(warm ? '#dda981' : '#8bc4bf');
    ground.color.copy(coloredGround);
    backdrop.material.color.copy(coloredWall);
    if (paired) {
      fillMarker.visible = p > 0.71;
      measure.forEach(({model, stream}, i) => {
        const stop = i === 0 ? 0.54 : 0.72;
        const fill = lerp(0.19, 0.72, smoothstep(p, 0.18, stop));
        stream.visible = p > 0.18 && p < stop;
        stream.scale.y = 1.55 - (0.14 + fill);
        stream.position.y = (1.55 + 0.14 + fill) / 2;
        model.draw(t, {fill, iced: !i, drop: 1, fizz: 0.21 + 0.39 * Math.sin(Math.PI * p)});
      });
    } else {
      const model = isCoffee ? coffee : single;
      model.root.rotation.y = Math.sin(p * Math.PI) * 0.18;
      model.draw(t, {
        fill: shot === 'melt' || isCoffee ? lerp(0.67, 0.77, p) : 0.76,
        iced: !warm || isCoffee,
        melt: shot === 'melt' || isCoffee ? p : 0,
        drop: 1,
        fizz: isCoffee ? 0.12 : warm ? lerp(0.89, 0.025, smoothstep(p, 0.05, 0.86)) : 0.91,
      });
    }
  }};
}

const cameras = {
  hook: [[0.42, 2.24, 2.65, -0.04, 0.59, 0.34], [0.25, 2.11, 2.85, 0.04, 0.89, 0.22]],
  empty: [[0.67, 1.55, 2.88, 0, 0.59, 0], [0.15, 1.70, 2.52, 0, 0.58, 0]],
  title: [[0.35, 1.67, 3.26, 0, 1.06, 0], [-0.2, 1.49, 3.11, 0, 1.0, 0]],
  doubt: [[0.23, 1.97, 4.05, 0.03, 1.14, -0.08], [0.15, 1.77, 3.72, -0.06, 1.12, -0.13]],
  sip: [[0.84, 1.84, 4.08, -0.01, 0.99, 0.08], [0.51, 1.96, 3.75, 0.02, 0.88, 0.12]],
  cost: [[0.12, 2.19, 5.76, 0, 0.92, 0], [0, 1.78, 5.47, 0, 0.94, 0]],
  machine: [[1.09, 2.21, 4.06, 0, 1.33, -0.27], [0.14, 1.82, 3.6, 0, 1.24, -0.14]],
  mix: [[0.02, 1.89, 6.96, 0, 1.69, 0], [0.13, 1.51, 6.82, 0, 1.57, 0]],
  melt: [[-0.29, 1.66, 2.76, 0, 0.68, 0], [0.17, 1.24, 2.68, 0, 0.6, 0]],
  coffee: [[0.51, 1.49, 2.72, 0, 0.62, 0], [0.25, 1.43, 2.51, 0, 0.62, 0]],
  cold: [[-0.36, 1.21, 2.73, 0, 0.6, 0], [0.10, 1.47, 2.49, 0, 0.65, 0]],
  warm: [[0.14, 1.49, 2.53, 0, 0.65, 0], [0.30, 1.53, 2.77, 0, 0.59, 0]],
  tradeoff: [[-0.12, 1.94, 5.70, 0, 0.94, 0], [0, 1.80, 5.47, 0, 0.92, 0]],
  resolve: [[0.04, 1.8, 3.97, 0.03, 1.09, -0.08], [0.23, 1.78, 3.62, 0, 1.12, -0.09]],
  loop: [[0.33, 1.96, 3.37, 0.08, 0.99, 0.13], [0.42, 2.24, 2.65, -0.04, 0.59, 0.34]],
};

export function createFilm(canvas, logo) {
  const renderer = new THREE.WebGLRenderer({canvas, antialias: true, preserveDrawingBuffer: true});
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.03;
  const camera = new THREE.PerspectiveCamera(35, canvas.width / canvas.height, 0.05, 75);
  const brand = new THREE.Texture(logo);
  brand.colorSpace = THREE.SRGBColorSpace;
  brand.needsUpdate = true;
  const dining = booth(brand);
  const station = fountain(brand);
  const lines = mixing();
  const demo = demonstration();
  const setups = [dining, station, lines, demo];
  return {
    draw(shot, t, duration) {
      const p = Math.min(1, t / duration);
      const setup = ['hook', 'doubt', 'sip', 'resolve', 'loop'].includes(shot) ? dining
        : ['title', 'machine'].includes(shot) ? station : shot === 'mix' ? lines : demo;
      if (setup === dining) {
        const drinking = shot === 'sip' || shot === 'resolve';
        const sip = drinking ? smoothstep(p, 0.08, 0.25) - smoothstep(p, 0.41, 0.62) : 0;
        const shake = shot === 'hook' ? Math.exp(-t * 2.8) * 0.065
          : shot === 'sip' ? (smoothstep(p, 0.61, 0.68) - smoothstep(p, 0.74, 0.86)) * 0.038
          : shot === 'loop' ? smoothstep(p, 0.65, 1) * 0.065 : 0;
        const motionTime = shot === 'loop' ? t * (1 - smoothstep(p, 0.57, 1)) : t;
        const drink = dining.drink;
        const fill = shot === 'sip' ? lerp(0.62, 0.19, smoothstep(p, 0.21, 0.56)) : 0.74;
        drink.root.position.set(lerp(-0.14, -0.30, sip), 0.068 + 0.075 * sip,
          lerp(0.36, 0.17, sip));
        drink.root.rotation.set(-0.075 * sip, 0.10 * Math.sin(motionTime * 0.63) * (1 - sip),
          0.015 * sip + Math.sin(motionTime * 21) * shake);
        dining.actor.pose(motionTime, shot, sip);
        if (sip > 0) {
          const mouth = dining.actor.mouthContact.getWorldPosition(new THREE.Vector3());
          const tip = drink.strawTip.getWorldPosition(new THREE.Vector3());
          drink.root.position.addScaledVector(mouth.sub(tip), sip);
        }
        drink.draw(motionTime, {fill, shake, drop: 1, fizz: fill, withStraw: true});
        dining.actor.grip(sip, drink.root.position);
      } else {
        setup.draw(t, p, shot);
      }
      const [start, end] = cameras[shot];
      const values = start.map((a, i) => lerp(a, end[i], smoothstep(p, 0, 1)));
      camera.position.set(...values.slice(0, 3));
      camera.lookAt(...values.slice(3));
      renderer.render(setup.scene, camera);
    },
    dispose() {
      const resources = new Set();
      for (const {scene} of setups) scene.traverse(object => {
        if (object.geometry && object.geometry !== sphere) resources.add(object.geometry);
        if (object.material) {
          resources.add(object.material);
          if (object.material.map) resources.add(object.material.map);
        }
      });
      resources.forEach(resource => resource.dispose());
      renderer.dispose();
    },
  };
}
