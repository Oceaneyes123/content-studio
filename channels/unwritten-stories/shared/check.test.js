import test from "node:test";
import assert from "node:assert/strict";
import { Vector3, PerspectiveCamera, Box3, Group } from "three";
import { evaluateCameraShots } from "./camera-director.js";
import {
  verifySample,
  verifyCards,
  verifyShots,
  verifyTiming,
} from "./review.js";
import { eventTimes } from "./events.js";
import { stepAt } from "./blocking.js";
import { reach } from "./interaction-ik.js";
import { captions, srt } from "./captions.js";
import { evaluateManifestPose } from "./story-manifest.js";
import { visible } from "./framing.js";
import { blendLayers } from "./pose-blender.js";
test("locked camera survives seeks including legacy impacts", () => {
  const c = new PerspectiveCamera(),
    shots = [{ start: 0, pos: [0, 0, 3], target: [0, 0, 0] }];
  for (const t of [294.4, 0, 0.55, 12, 0]) {
    evaluateCameraShots(shots, t, c);
    assert.deepEqual(c.position.toArray(), [0, 0, 3]);
    assert(visible(c, new Vector3()));
  }
  shots[0].targetDrift = [1, 0, 0];
  evaluateCameraShots(shots, 4, c);
  assert(c.rotation.y < 0);
});
test("reject invalid timelines and stale script", () => {
  assert.throws(() => verifyShots([{ start: 0 }, { start: 0 }], 2));
  assert.throws(() => eventTimes([{ id: "x", time: 2 }], 2));
  assert.equal(evaluateManifestPose([], 0), null);
  assert.throws(
    () => verifyTiming({}, new URL(import.meta.url)),
    /hash mismatch/,
  );
});
test("grip and plant", () => {
  const shoulder = new Group(),
    elbow = new Group(),
    hand = new Group();
  new Group().add(shoulder);
  shoulder.add(elbow);
  elbow.add(hand);
  hand.position.y = elbow.position.y = -0.28;
  assert(reach({ shoulder, elbow, hand }, new Vector3(0.2, -0.3, 0.2)) < 1e-6);
  assert.equal(stepAt(0, 0.8).along, stepAt(0.3, 0.8).along);
  assert.equal(blendLayers({ x: 0 }, [{ weight: 0.5, pose: { x: 4 } }]).x, 2);
});
test("detect bad samples", () => {
  const a = new Vector3(),
    b = new Vector3(1, 1, 1),
    box = new Box3(a, b);
  for (const sample of [
    { contacts: [[a, b, 0.01]] },
    { plants: [[a, b, 0.01]] },
    { collisions: [[box, box]] },
    { props: [{ id: 1, owner: "A", expected: "B" }] },
    { time: 1, reveals: [[true, 2]] },
    { audio: [[6.423, 6.22]] },
  ])
    assert.throws(() => verifySample(sample));
});
test("protect reveal, preserve subtitles and detect overflow", () => {
  const words = ["The", "chair", "moved."].map((word, i) => ({
    word,
    start: i,
    end: i + 1,
  }));
  const cards = captions(words, "clean", [2]);
  assert.equal(cards.length, 2);
  assert(!cards[0].burn);
  assert(srt(cards).includes("00:00:02,000"));
  verifyCards(cards, words, 20, (x) => x.length);
  assert.throws(() => verifyCards(cards, words, 2, (x) => x.length));
});
