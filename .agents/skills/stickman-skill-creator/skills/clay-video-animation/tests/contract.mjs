import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createScene as mani } from '../examples/mani.js';
import { createScene as cashier } from '../examples/cashier.js';
import { createScene as fan } from '../examples/fan.js';
import { createScene as turnaround } from '../examples/turnaround.js';

const localThree = new URL('../../../../channels/unwritten-stories/node_modules/three/build/three.module.js', import.meta.url);
const threeURL = process.env.CLAY_VIDEO_ANIMATION_THREE ? pathToFileURL(resolve(process.env.CLAY_VIDEO_ANIMATION_THREE)) : localThree;
const THREE = await import(threeURL.href).catch((error) => {
  throw new Error('Set CLAY_VIDEO_ANIMATION_THREE to the absolute path of an installed three.module.js.', { cause: error });
});
const stage = { THREE, width: 360, height: 640 };
const distance = (a, b) => Math.hypot(...a.map((value, axis) => value - b[axis]));
const vector = (p) => new THREE.Vector3(...p);

function snapshot(rig) {
  const objects = [];
  rig.scene.traverse((node) => {
    assert.ok(node.matrixWorld.elements.every(Number.isFinite), node.name);
    assert.ok(Math.abs(node.quaternion.length() - 1) < 1e-6, node.name);
    objects.push([node.name, node.visible, node.matrixWorld.elements.slice()]);
  });
  return { objects, state: structuredClone(rig.meta.state), camera: rig.camera.matrixWorld.elements.slice() };
}

function resources(scene) {
  const geometry = new Set(), material = new Set(), texture = new Set(), nodes = new Set();
  scene.traverse((node) => {
    nodes.add(node);
    if (node.geometry) geometry.add(node.geometry);
    if (node.material) {
      material.add(node.material);
      if (node.material.gradientMap) texture.add(node.material.gradientMap);
    }
  });
  return { geometry, material, texture, nodes };
}

function sample(rig, t) {
  rig.renderAt(t);
  return rig.meta.state;
}

function assertFramed(rig, position) {
  const point = vector(position).project(rig.camera);
  assert.ok(Math.abs(point.x) <= 0.90 && Math.abs(point.y) <= 0.88 && Math.abs(point.z) < 1,
    'evidence outside framing: ' + point.toArray());
}

// Broad-phase bounds for the authored solid cabinet, receiver and wrapper.
function bounds(root) {
  return new THREE.Box3().setFromObject(root, true);
}

function assertBoxFramed(rig, object, maxX = 0.90) {
  const { min, max } = bounds(object);
  for (const x of [min.x, max.x]) for (const y of [min.y, max.y]) {
    for (const z of [min.z, max.z]) {
      assertFramed(rig, [x, y, z]);
      assert.ok(vector([x, y, z]).project(rig.camera).x <= maxX, object.name + ' right evidence boundary');
    }
  }
}

function overlap(a, b) {
  return Math.min(a.max.x, b.max.x) > Math.max(a.min.x, b.min.x) &&
    Math.min(a.max.y, b.max.y) > Math.max(a.min.y, b.min.y) &&
    Math.min(a.max.z, b.max.z) > Math.max(a.min.z, b.min.z);
}

function checkMarket(rig, state, previous, t) {
  assert.equal(state.reading, state.contentsGrams + (state.tared ? 0 : state.emptyJarGrams));
  let measuredInside = 0;
  rig.scene.traverse((part) => {
    if (!part.visible || !part.name.startsWith('portion-peanut-')) return;
    const { x, y, z } = part.getWorldPosition(new THREE.Vector3());
    const radius = Math.hypot(x - state.jarBase[0], z - state.jarBase[2]);
    if (y >= state.jarBase[1] && y <= state.rimY && radius < 0.32) measuredInside++;
  });
  assert.equal(state.inside, measuredInside, 'physical count inside the sectioned jar');
  assert.equal(state.contentsGrams, measuredInside * 5);
  assert.ok(distance(state.jarBase, state.platform) < 0.00001);
  if (previous && state.inside < previous.inside) assert.ok(state.diagram && state.removing > 0);
  if (previous && state.inside > previous.inside) assert.ok(state.diagram && state.scoopVisible);
  if (state.diagram && !state.scoopVisible) assertBoxFramed(rig, rig.scene.getObjectByName('peanut-tray'));
  if (state.scoopVisible) {
    assert.ok(state.fillSource[1] > state.rimY + 0.10);
    assert.ok(!overlap(bounds(rig.scene.getObjectByName('diagram-scoop')), bounds(rig.scene.getObjectByName('digital-scale'))));
    assert.ok(!overlap(bounds(rig.scene.getObjectByName('diagram-scoop')),
      bounds(rig.scene.getObjectByName('vendor').getObjectByName('head-shape'))));
  }
  const cabinet = bounds(rig.scene.getObjectByName('palengke-counter').getObjectByName('cabinet'));
  rig.scene.getObjectByName('vendor').traverse((part) => {
    if (part.name === 'shoe' || part.name === 'lower-leg') assert.ok(!overlap(bounds(part), cabinet), part.name);
  });
  if (t < 0.65 || t > 8.10) {
    for (const performer of ['vendor', 'shopper']) {
      assertBoxFramed(rig, rig.scene.getObjectByName(performer).getObjectByName('head-shape'));
    }
  }
}

function checkBasketWires(pack, basket) {
  const body = bounds(pack);
  basket.traverse((part) => {
    if (part.isMesh && /^basket-(rim|wall|end)-/.test(part.name)) {
      assert.ok(!overlap(body, bounds(part)), 'wrapper overlaps ' + part.name);
    }
  });
}

function checkCheckout(rig, state, previous, previousOrientation, t) {
  const pack = rig.scene.getObjectByName('feature-snack');
  const basket = rig.scene.getObjectByName('wire-basket');
  const grip = pack.getObjectByName('wrapper-grip').getWorldPosition(new THREE.Vector3());
  if (t >= 2.14 && t <= 6.13) {
    // A projected normalized x of 0.68 is the rightmost 84% working edge.
    assertBoxFramed(rig, pack, 0.68);
    assertBoxFramed(rig, rig.scene.getObjectByName('snack-display'), 0.68);
  }
  if (state.payoff) {
    checkBasketWires(pack, basket);
    assertBoxFramed(rig, pack);
    assertBoxFramed(rig, basket);
    assertBoxFramed(rig, rig.scene.getObjectByName('shopper').getObjectByName('head-shape'));
    assertFramed(rig, state.hand);
    assert.ok(!overlap(bounds(pack), bounds(basket.getObjectByName('folded-shopping-bag'))));
    const upright = new THREE.Vector3(0, 1, 0).transformDirection(pack.matrixWorld);
    assert.ok(upright.y >= 0.95, 'wrapper tips too far during transfer');
  }
  if (state.holding) {
    assert.ok(distance(grip.toArray(), state.hand) < 0.025, 'independent grip marker');
    const orientation = pack.getWorldQuaternion(new THREE.Quaternion());
    if (previousOrientation) assert.ok(orientation.angleTo(previousOrientation) < 0.10, 'wrapper rotation stays continuous');
    const before = previous?.snack;
    if (before) assert.ok(distance(before, state.snack) < 0.10, 'no jumps in held packet path at ' + t);
  }
  if (state.landed) {
    const body = bounds(pack);
    const base = bounds(basket.getObjectByName('basket-base'));
    assert.ok(Math.abs(body.min.y - base.max.y) < 0.025, 'wrapper sits on basket base');
    assert.ok(body.min.x > state.receiver.center[0] - 0.23 && body.max.x < state.receiver.center[0] + 0.23);
    assert.ok(body.min.z > state.basketLip[2] - 0.18 && body.max.z < state.basketLip[2] + 0.18);
  }
}

for (const [name, factory] of Object.entries({ mani, cashier, fan, turnaround })) {
  const rig = factory(stage);
  assert.equal(rig.meta.silent, true);
  const baseline = resources(rig.scene);
  const seen = new Map();
  for (const time of [0, 4, 1, 4, 0]) {
    rig.renderAt(time);
    const frame = snapshot(rig);
    if (seen.has(time)) assert.deepEqual(frame, seen.get(time), name + ' seek');
    seen.set(time, frame);
  }
  const angles = ['front', 'three-quarter', 'side', 'shot'].map((cameraPreset) => {
    rig.renderAt(1, { cameraPreset });
    return rig.camera.position.toArray().map((n) => n.toFixed(5)).join(',');
  });
  assert.equal(new Set(angles).size, 4);
  const frames = Math.ceil(30 * rig.meta.duration);
  const forward = [];
  let previousOrientation;
  for (let frame = 0; frame <= frames; frame++) {
    const t = frame / 30;
    const state = sample(rig, t);
    for (const person of state.performers ?? []) {
      for (const sole of person.soles) assert.ok(Math.abs(sole[1]) < 0.00001, name + ' sole contact');
      const upper = distance(person.shoulder, person.elbow);
      const fore = distance(person.elbow, person.hand);
      assert.ok(Math.abs(upper / fore - 0.38 / 0.41) < 0.00001, name + ' arm link lengths');
    }
    if (state.contact) assert.ok(distance(state.contact.hand, state.contact.anchor) < 0.025,
      name + ' grip: ' + JSON.stringify(state.contact));
    if (name === 'mani') checkMarket(rig, state, forward.at(-1)?.state, t);
    if (name === 'cashier') {
      checkCheckout(rig, state, forward.at(-1)?.state, previousOrientation, t);
      previousOrientation = rig.scene.getObjectByName('feature-snack').getWorldQuaternion(new THREE.Quaternion());
    }
    if (name === 'fan' && t >= 1.77 && t < 6.17) {
      assertBoxFramed(rig, rig.scene.getObjectByName('wire-cage'));
    }
    forward.push({ state: structuredClone(state), camera: rig.camera.matrixWorld.elements.slice() });
    const current = resources(rig.scene);
    for (const key of Object.keys(current)) {
      assert.deepEqual(current[key], baseline[key], name + ' stable ' + key);
    }
  }
  for (let frame = frames; frame >= 0; frame--) {
    const state = sample(rig, frame / 30);
    assert.deepEqual({ state, camera: rig.camera.matrixWorld.elements }, forward[frame], name + ' reverse frame ' + frame);
  }
  console.log(name + ': ' + baseline.nodes.size + ' nodes, ' + baseline.geometry.size +
    ' geometries, ' + baseline.material.size + ' materials, ' + baseline.texture.size + ' textures');
  assert.ok(baseline.geometry.size <= 100 && baseline.nodes.size <= 700);
  assert.throws(() => rig.renderAt(NaN), TypeError);
  assert.throws(() => rig.renderAt(0, { cameraPreset: 'bad' }), RangeError);
  let releases = 0;
  const owned = [...baseline.geometry, ...baseline.material, ...baseline.texture];
  for (const item of owned) item.addEventListener('dispose', () => releases++);
  rig.dispose();
  assert.equal(rig.scene.children.length, 0);
  assert.equal(releases, owned.length);
  rig.dispose();
  assert.equal(releases, owned.length);
  assert.throws(() => rig.renderAt(0), /disposed/);
}

const weights = mani(stage);
for (const [t, reading, net, tared] of [[0, 250, 150, false], [2.8, 100, 0, false],
  [4.74, 100, 0, false], [4.75, 0, 0, true], [8, 250, 250, true]]) {
  const state = sample(weights, t);
  assert.deepEqual([state.reading, state.contentsGrams, state.tared], [reading, net, tared]);
  assertFramed(weights, state.jar);
}
weights.dispose();

const checkout = cashier(stage);
const near = sample(checkout, 2.74);
const nearCamera = checkout.camera.matrixWorld.elements.slice();
const far = sample(checkout, 4.87);
assert.deepEqual(checkout.camera.matrixWorld.elements, nearCamera);
assert.ok(distance(near.hand, far.hand) < 0.00001);
assert.ok(distance(near.hand, near.target) < 0.17 && distance(far.hand, far.target) > 0.75);
assertFramed(checkout, far.target);
for (let frame = 0; frame <= 33; frame++) {
  const elapsed = frame / 30;
  const firstReach = sample(checkout, 2.14 + elapsed);
  const secondReach = sample(checkout, 4.27 + elapsed);
  assert.deepEqual(checkout.camera.matrixWorld.elements, nearCamera);
  assert.ok(distance(firstReach.hand, secondReach.hand) < 1e-6, 'matched reach trajectory');
}
// Sample between 30 fps frames as well as at both phone aspect presets.
for (const [width, height] of [[270, 480], [360, 640]]) {
  const phone = cashier({ THREE, width, height });
  const reviewFps = 120;
  const comparisonStart = Math.ceil(2.14 * reviewFps);
  const comparisonEnd = Math.floor(6.13 * reviewFps);
  for (let i = comparisonStart; i <= comparisonEnd; i++) {
    const time = i / reviewFps;
    sample(phone, time);
    assertBoxFramed(phone, phone.scene.getObjectByName('feature-snack'), 0.68);
    assertBoxFramed(phone, phone.scene.getObjectByName('snack-display'), 0.68);
  }
  const packet = phone.scene.getObjectByName('feature-snack');
  const wires = phone.scene.getObjectByName('wire-basket');
  const transferStart = Math.ceil(6.70 * reviewFps);
  const transferEnd = Math.floor(7.75 * reviewFps);
  for (let i = transferStart; i <= transferEnd; i++) {
    sample(phone, i / reviewFps);
    checkBasketWires(packet, wires);
  }
  const aboveBasket = sample(phone, 7.32);
  assert.ok(Math.abs(aboveBasket.snack[0] - aboveBasket.receiver.center[0]) < 1e-6);
  assert.ok(Math.abs(aboveBasket.snack[2] - aboveBasket.receiver.center[2]) < 1e-6);
  assert.ok(bounds(packet).min.y > aboveBasket.basketLip[1] + 0.10);
  assert.equal(sample(phone, 7.75).landed, true);
  assert.ok(Math.abs(phone.meta.duration - 7.75 - 1.10) < 1e-6);
  phone.dispose();
}
checkout.renderAt(8.15, { cameraPreset: 'three-quarter' });
const delivery = checkout.scene.getObjectByName('feature-snack');
const basketForReview = checkout.scene.getObjectByName('wire-basket');
assert.ok(!overlap(bounds(delivery), bounds(basketForReview.getObjectByName('folded-shopping-bag'))));
assertFramed(checkout, checkout.meta.state.snack);
checkout.dispose();

const air = fan(stage);
const at = (t) => sample(air, t);
assert.ok(at(3).force > 0.95 && at(5.36).force < 0.10);
assert.ok(at(3).traceEnd[0] - at(3).source[0] > 1.4);
assert.ok(at(5.36).traceEnd[0] - at(5.36).source[0] < 0.15);
const start = at(0), end = at(7);
assert.ok(distance(start.fabricHem, end.fabricHem) < 1e-10);
assert.deepEqual(start.header, at(3.5).header);
const step = 0.0001;
const before = at(7 - step).fabricHem;
const after = at(step).fabricHem;
assert.ok(distance(start.fabricHem.map((n, i) => n - before[i]), after.map((n, i) => n - start.fabricHem[i])) < 1e-7);
air.dispose();
console.log('Clay Video Animation contract passed for all scenes and all sampled 30 fps states.');
