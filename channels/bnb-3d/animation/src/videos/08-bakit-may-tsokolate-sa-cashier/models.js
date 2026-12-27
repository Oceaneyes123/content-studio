import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {applyAppearance} from '../../characters/appearance.js';
import appearance from './appearance.json';

const {lerp} = THREE.MathUtils;
const tau = Math.PI * 2;
const up = new THREE.Vector3(0, 1, 0);
const sphere = new THREE.SphereGeometry(1, 18, 14);

const teal = '#0f6e74';
const promoRed = '#d9323f';
const skinLight = '#d89566';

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

      const blinkOffset = id === 'mara' ? 0.4 : id === 'cashier' ? 1.5 : 2.2;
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

export {badgeCard, box, cartProp, character, cyl, group, mat, oval, setLighting};
