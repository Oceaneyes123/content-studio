import test from "node:test";
import assert from "node:assert/strict";
import { Scene, Quaternion } from "three";
import { actor } from "../performance/actor.js";
import { buildFace } from "../performance/face-mesh.js";
import { V, world, expressionAt, gaits, stride, grip } from "./performance.js";
import { expression } from "./acting.js";
test("faceted face blends moving surface normals and resets on backward seek", () => {
  const root = new Scene();
  const pose = buildFace(root, { skin: 0xad714a });
  const skull = root.children.find((node) => node.isMesh && node.material.vertexColors);
  assert.equal(skull.material.flatShading, false);
  const shader = { fragmentShader: "#include <normal_fragment_begin>" };
  skull.material.onBeforeCompile(shader);
  assert.match(shader.fragmentShader, /mix\(normal, planeNormal, 0\.55\)/);
  const normals = skull.geometry.attributes.normal.array;
  pose({ jaw: 0 });
  const rest = normals.slice();
  pose({ jaw: 0.85 });
  assert.ok(normals.every(Number.isFinite));
  assert.notDeepEqual(normals, rest);
  pose({ jaw: 0 });
  assert.deepEqual(normals, rest);
});
test("both pupils disappear at full blink and return on seek", () => {
  const root = new Scene();
  const pose = buildFace(root, { skin: 0xad714a });
  for (const blink of [0, 1, 0]) {
    pose({ blink, gaze: 0.8 });
    let count = 0;
    root.traverseVisible((node) => {
      if (node.name === "pupil") count++;
    });
    assert.equal(count, blink ? 0 : 2);
  }
});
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
test("plant in world space for each gait and close the final step", () => {
  const rig = actor(new Scene());
  for (const [name, [length, period]] of Object.entries(gaits)) {
    let last = [];
    for (let i = 0; i <= Math.ceil(period * 8 * 60); i++) {
      const t = i / 60;
      const { feet, z, phase } = stride(t, name);
      const err = rig.pose(t, {
        position: V(
          -0.035 * Math.sin(phase),
          0.916 - 0.011 * Math.cos(phase * 2),
          z,
        ),
        feet,
      });
      assert.ok(err < 0.001, name + " reach " + err);
      for (let j = 0; j < 2; j++) {
        const actual = world(rig.legs[j].hand);
        if (feet[j].support && last[j])
          assert.ok(actual.distanceTo(last[j]) < 1e-6);
        last[j] = feet[j].support ? actual : null;
      }
    }
    assert.ok(last.every((v) => Math.abs(v.z - 6 * length) < 1e-6));
  }
});
test("grip survives torso rotation and backward seek", () => {
  const rig = actor(new Scene());
  const hold = V(0.25, 1.16, 0.41);
  const rotation = new Quaternion().setFromAxisAngle(V(0, 1, 0), 0.65);
  const frame = (t) => {
    assert.ok(
      rig.pose(t, {
        twist: 0.25 * Math.sin(t),
        hands: [null, { point: hold, rotation, curl: 0.6 }],
      }) < 0.001,
    );
    const arm = rig.arms[1];
    assert.ok(
      arm.hand.getWorldQuaternion(new Quaternion()).angleTo(rotation) < 1e-6,
    );
    assert.ok(world(arm.hand).distanceTo(hold) < 1e-6);
    return arm.tips.map(world);
  };
  const before = frame(0.8);
  const { thumb, thumbTip } = rig.arms[1];
  const held = thumb.quaternion.clone();
  const distal = thumbTip.quaternion.clone();
  rig.pose(0);
  assert.ok(thumb.quaternion.angleTo(held) > 0.1);
  assert.ok(thumbTip.quaternion.angleTo(distal) > 0.1);
  frame(4);
  assert.ok(thumb.quaternion.angleTo(held) < 1e-6);
  assert.ok(thumbTip.quaternion.angleTo(distal) < 1e-6);
  frame(0.8).forEach((v, i) => assert.ok(v.distanceTo(before[i]) < 1e-6));
  const arm = rig.arms[1];
  grip(arm, 1, true);
  assert.equal(arm.fingers[0][1].rotation.z, 0);
  assert.ok(arm.fingers[1][1].rotation.z > 1);
});
