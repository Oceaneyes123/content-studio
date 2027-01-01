import test from "node:test";
import assert from "node:assert/strict";
import { Vector3, PerspectiveCamera, Box3, Group, Scene, Mesh, BoxGeometry, MeshBasicMaterial, Quaternion } from "three";
import { evaluateCameraShots } from "./camera-director.js";
import {
  verifySample,
  verifyCards,
  verifyShots,
  verifyTiming,
  verifyMotionWindow,
} from "./review.js";
import { eventTimes } from "./events.js";
import { stepAt } from "./blocking.js";
import { reach } from "./interaction-ik.js";
import { captions, srt } from "./captions.js";
import { evaluateManifestPose } from "./story-manifest.js";
import { visible, projectBounds, verifySafeZones } from "./framing.js";
import { blendLayers } from "./pose-blender.js";
import { gripSocket, actorSeed } from "./performance.js";
import { createLowPolyActor } from "../characters/lowpoly-cast.js";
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
test("projectBounds and verifySafeZones catch caption overlap", () => {
  const cam = new PerspectiveCamera(45, 16 / 9, 0.1, 100);
  cam.position.set(0, 0, 5);
  cam.lookAt(0, 0, 0);
  const propBox = new Box3(new Vector3(-0.5, -0.5, -0.1), new Vector3(0.5, 0.5, 0.1));
  const rect = projectBounds(cam, propBox, { width: 1920, height: 1080 });
  assert(rect.visible && rect.width > 0 && rect.height > 0);
  const clearCaption = { x: 200, y: 900, width: 1520, height: 100 };
  const overlappingCaption = { x: rect.x + 5, y: rect.y + 5, width: 100, height: 50 };
  assert.equal(
    verifySafeZones({
      captionRect: clearCaption,
      protectedRects: [{ ...rect, label: "hero prop" }],
    }).ok,
    true,
  );
  assert.throws(
    () =>
      verifySafeZones({
        captionRect: overlappingCaption,
        protectedRects: [{ ...rect, label: "hero prop" }],
      }),
    /hero prop/,
  );
});
test("verifyMotionWindow enforces foot slip, hip pop and locked camera", () => {
  const ok = verifyMotionWindow(
    [
      { time: 0, hipY: 0.88, cameraPos: [0, 1.5, 3], cameraTarget: [0, 1, 0], feet: [{ point: [0, 0, 0], support: true }] },
      { time: 1 / 24, hipY: 0.875, cameraPos: [0, 1.5, 3], cameraTarget: [0, 1, 0], feet: [{ point: [0.004, 0, 0], support: true }] },
    ],
    { lockedCamera: true },
  );
  assert.equal(ok.ok, true);
  assert.throws(
    () =>
      verifyMotionWindow([
        { time: 0, feet: [{ point: [0, 0, 0], support: true }] },
        { time: 1 / 24, feet: [{ point: [0.02, 0, 0], support: true }] },
      ]),
    /foot slip/i,
  );
  assert.throws(
    () =>
      verifyMotionWindow([
        { time: 0, hipY: 0.88 },
        { time: 1 / 24, hipY: 0.83 },
      ]),
    /hip pop/i,
  );
  assert.throws(
    () =>
      verifyMotionWindow(
        [
          { time: 0, cameraPos: [0, 1.5, 3] },
          { time: 1 / 24, cameraPos: [0.01, 1.5, 3] },
        ],
        { lockedCamera: true },
      ),
    /camera drift/i,
  );
});
test("gripSocket offsets along rotated prop surface normal", () => {
  const prop = new Mesh(new BoxGeometry(0.2, 0.3, 0.01), new MeshBasicMaterial());
  prop.position.set(1, 1, 0);
  prop.rotation.y = Math.PI / 2; // local +Z normal now points along world +X
  const sock = gripSocket(prop, [0, 0, 0.005], 0.02, [0, 0, 0.1]);
  assert(Math.abs(sock.position.x - 1.025) < 1e-6);
  assert(Math.abs(sock.position.y - 1.0) < 1e-6);
  assert(sock.normal.distanceTo(new Vector3(1, 0, 0)) < 1e-6);
  assert(sock.quaternion.angleTo(prop.getWorldQuaternion(new Quaternion())) > 0.09);
});
test("actor blink seeds differ by id/position and stillness attenuates idle sway", () => {
  const scene = new Scene();
  const a = createLowPolyActor(scene, "staff", 0, 0, 0, { id: "clerk-a" });
  const b = createLowPolyActor(scene, "staff", 1, 0, 0, { id: "clerk-b" });
  assert.notEqual(actorSeed("clerk-a", 0, 0), actorSeed("clerk-b", 1, 0));
  assert.notEqual(a.blinkSchedule.interval, b.blinkSchedule.interval);
  assert.notEqual(a.blinkSchedule.phase, b.blinkSchedule.phase);

  a.pose(1.23, { stillness: 1 });
  const faceQ1 = a.face.getWorldQuaternion(new Quaternion());
  const chestX1 = a.chest.rotation.x;
  a.pose(2.77, { stillness: 1 });
  const faceQ2 = a.face.getWorldQuaternion(new Quaternion());
  const chestX2 = a.chest.rotation.x;
  assert(faceQ1.angleTo(faceQ2) < 1e-6);
  assert(Math.abs(chestX1 - chestX2) < 1e-6);
});

test("creative camera trace samples actual moving and held camera poses without mixing cuts", async () => {
  const { captureCreativeCameraTrace } = await import("./creative-camera-trace.js");
  const camera = new PerspectiveCamera();
  const shots = [
    { id: "move", start: 0, duration: 2, pos: [0, 1, 4], drift: [1, 0, 0], target: [0, 1, 0], motionTag: "MOTIVATED_MOVE" },
    { id: "hold", start: 2, duration: 2, pos: [10, 1, 4], target: [0, 1, 0], trans: "cut", motionTag: "SHOCK_HOLD", exceptionReason: "Reaction hold" },
  ];
  const trace = captureCreativeCameraTrace({ production: "fixture", shots, duration: 4, camera,
    evaluateAt: t => evaluateCameraShots(shots, t, camera) });
  assert.equal(trace.shots.length, 2);
  assert(trace.shots[0].samples[0].position[0] < trace.shots[0].samples.at(-1).position[0]);
  assert(trace.shots[0].samples.at(-1).position[0] < 2);
  assert(trace.shots[1].samples.every(s => s.position[0] === 10));
  assert.equal(trace.shots[1].samples.at(-1).time, 2);
  assert.equal(trace.shots[1].motionTag, "SHOCK_HOLD");
});

test("real Three.js zoom-only trace passes the taste CLI and a stationary camera warns", async () => {
  const { mkdtempSync, rmSync, writeFileSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  const { spawnSync } = await import("node:child_process");
  const { fileURLToPath } = await import("node:url");
  const { OrthographicCamera } = await import("three");
  const { captureCreativeCameraTrace } = await import("./creative-camera-trace.js");
  const cwd = fileURLToPath(new URL("../../../dashboard/", import.meta.url));
  const directory = mkdtempSync(join(tmpdir(), "taste-camera-"));
  const env = { ...process.env, CONTENT_STUDIO_FEEDBACK_DIR: directory };
  const channel = "unwritten-stories";
  const cli = (...args) => spawnSync(process.execPath, ["--import", "tsx", "scripts/creative-feedback.ts", ...args],
    { cwd, env, encoding: "utf8" });
  try {
    const packet = {
      version: 1, channelId: channel, sourceTool: "test", sourceSession: "test", sourceEvent: "zoom",
      ownerExcerpt: "Keep movement going.",
      feedback: { category: "Lighting", decision: "REJECTED", title: "Avoid frozen shots",
        reason: "Static shot", guidance: "Keep movement going", regressionCheck: "CONTINUOUS_CAMERA" },
    };
    const file = join(directory, "packet.json");
    writeFileSync(file, JSON.stringify(packet));
    const rejected = cli("record", channel, file);
    assert.equal(rejected.status, 1);
    assert.match(rejected.stderr, /only for Camera/);
    packet.feedback.category = "Camera";
    writeFileSync(file, JSON.stringify(packet));
    const recorded = cli("record", channel, file);
    assert.equal(recorded.status, 0, recorded.stderr);

    const input = { production: "fixture", shots: [{ start: 0, id: "zoom", motionTag: "MOTIVATED_MOVE" }], duration: 2 };
    const camera = new PerspectiveCamera(50);
    const report = (animate) => {
      const trace = captureCreativeCameraTrace({ ...input, camera, evaluateAt: time => {
        camera.zoom = animate ? 1 + time : 1;
        camera.updateProjectionMatrix();
      } });
      assert.equal(camera.fov, 50);
      const path = join(directory, "trace.json");
      writeFileSync(path, JSON.stringify(trace));
      const result = cli("check", channel, path);
      return { status: result.status, report: JSON.parse(result.stdout), trace };
    };
    const zoom = report(true);
    assert.equal(zoom.status, 0);
    assert.equal(zoom.report.status, "PASS");
    assert.equal(zoom.trace.shots[0].samples[0].fov, 50);
    assert(Math.abs(zoom.trace.shots[0].samples.at(-1).fov - 17.67) < 0.01);
    const held = report(false);
    assert.equal(held.status, 2);
    assert.equal(held.report.status, "WARN");
    assert.throws(() => captureCreativeCameraTrace({ ...input, camera: new OrthographicCamera(), evaluateAt() {} }), /PerspectiveCamera/);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});
