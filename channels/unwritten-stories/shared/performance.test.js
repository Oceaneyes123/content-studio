import test from "node:test";
import assert from "node:assert/strict";
import { Scene, Quaternion } from "three";
import { createLowPolyActor } from "../characters/lowpoly-cast.js";
import { presets } from "../characters/presets.js";
import { V, world, expressionAt, gaits, stride } from "./performance.js";
import { expression } from "./acting.js";

test("blink reaches full coverage and releases, speech channels are independently timed", () => {
  const f = { mouth: { scale: {} } };
  for (const s of ["L", "R"])
    for (const k of ["pupil", "lid", "brow"])
      f[k + s] = { position: {}, rotation: {}, scale: {} };
  for (const t of [0, 1, 1.6]) {
    const v = expressionAt(t, {
      blinks: [1],
      words: [{ start: 0.8, end: 1.2 }],
    });
    expression(f, { lid: v.blink });
    assert.equal(f.lidL.scale.y, t === 1 ? 1 : 0.01);
    assert.equal(v.jaw, t === 1 ? 0.65 : 0);
  }
  assert.equal(
    expressionAt(0.3, { visemes: [{ start: 0, end: 1, jaw: 0.7, round: 0.6 }] })
      .round,
    0.6,
  );
});

for (const kind of Object.keys(presets)) {
  test(kind + " restores skinned geometry on reverse seek", () => {
    const scene = new Scene();
    const rig = createLowPolyActor(scene, kind);
    const sample = (t, controls) => {
      rig.pose(t, controls);
      scene.updateMatrixWorld(true);
      const points = [];
      scene.traverse(node => {
        if (node.isSkinnedMesh) {
          node.skeleton.update();
          points.push(...node.skeleton.boneMatrices);
        }
      });
      assert.ok(points.length && points.every(Number.isFinite));
      return points;
    };
    const rest = sample(1);
    assert.notDeepEqual(sample(2, {walk: 0.4, nod: 0.3}), rest);
    assert.deepEqual(sample(1), rest);
  });
}

test("guard holds a world target while leaning", () => {
  const rig = createLowPolyActor(new Scene(), "guard");
  const target = V(-.2, 1.1, .34);
  for (const bend of [0, .18, 0]) {
    rig.pose(1, {bend, targets:[target]});
    assert.ok(world(rig.arms[0].hand).distanceTo(target) < .001);
  }
});

test("gaits close the final step and keep each support planted", () => {
  for (const [name, [length, period]] of Object.entries(gaits)) {
    const last = [];
    for (let i = 0; i <= Math.ceil(period * 8 * 60); i++) {
      stride(i / 60, name).feet.forEach(({point, support}, j) => {
        if (support && last[j]) assert.ok(point.distanceTo(last[j]) < 1e-6);
        last[j] = support ? point : null;
      });
    }
    assert.ok(last.every(v => Math.abs(v.z - 6 * length) < 1e-6));
  }
});

test("episode cues do not leak to another actor at the same timestamp", () => {
  const scene = new Scene();
  const neutral = createLowPolyActor(scene);
  const actor = createLowPolyActor(scene, "staff", 0, 0, 0, {
    performanceAt: t => ({ headTurn: t === 89 ? 1 : 0 }),
  });
  for (const t of [1, 89, 1]) {
    neutral.pose(t);
    actor.pose(t);
    const posed = actor.face.getWorldQuaternion(new Quaternion());
    const reference = neutral.face.getWorldQuaternion(new Quaternion());
    assert.ok(Math.abs(posed.angleTo(reference) - (t === 89 ? .44 : 0)) < 1e-6);
  }
});
