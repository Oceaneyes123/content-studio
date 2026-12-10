import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";
import ts from "typescript";

const require = createRequire(import.meta.url);
const cache = new Map();
function load(file, sourceFile = file) {
  file = path.resolve(file);
  if (cache.has(file)) return cache.get(file);
  const exports = {};
  cache.set(file, exports);
  vm.runInNewContext(ts.transpileModule(fs.readFileSync(sourceFile, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText, {
    exports,
    require: (name) => name.startsWith(".") ? load(path.resolve(path.dirname(file), `${name}.ts`)) : require(name),
    document: { createElement: () => ({ getContext: () => new Proxy({}, {
      get: () => () => ({ addColorStop() {} }),
    }) }) },
  });
  return exports;
}

// Record real drawing commands without requiring a DOM or a canvas dependency.
function draw(renderer, character, pose, tier = 1) {
  const commands = [];
  let depth = 0;
  const g = new Proxy({}, {
    get: (_, name) => (...args) => {
      for (const v of args) if (typeof v === "number") assert(Number.isFinite(v), `${String(name)} must be finite`);
      commands.push([name, ...args]);
      if (name === "save") depth++;
      if (name === "restore") assert(--depth >= 0, "Balanced canvas restores");
      if (String(name).startsWith("create")) return { addColorStop() {} };
    },
    set: (_, name, value) => { commands.push([name, value]); return true; },
  });
  const canvas = { width: 600 * tier, height: 1000 * tier, getContext: () => g };
  renderer(canvas, character, pose, tier);
  assert.equal(depth, 0, "No canvas state leaks");
  return commands;
}

const file = "src/engine/character/rig.ts";
const { drawCharacterRig, SILHOUETTES } = load(file);
const pose = { turn: "S", stretchY: 1, torsoLean: 0, headTilt: 0, gazeX: 0, gazeY: 0, brow: "neutral", eye: "open", mouth: "smile", hopY: 0, secondaryLag: 0 };
const character = { id: "profile-check", build: "child", heightM: 1.24, skin: "#dfa477", hair: "none", hairColor: "#2b2030", top: "plain", topColor: "#e76343", pantsColor: "#354c75" };
let checks = 0;
for (const build of Object.keys(SILHOUETTES)) {
  const char = { ...character, build };
  for (const tier of [1, 1.8, 3]) for (const turn of ["S", "E", "W", "N"]) {
    const commands = draw(drawCharacterRig, char, { ...pose, turn }, tier);
    assert.equal(JSON.stringify(draw(drawCharacterRig, char, { ...pose, turn, walkPhase: 0.25, walkAmp: 1 }, tier)), JSON.stringify(commands), "Legacy gait inputs cannot animate the rig");
    if (turn === "W") assert(commands.some(c => c[0] === "scale" && c[1] === -1 && c[2] === 1), "West profile is mirrored");
    checks++;
  }
  // A profile nose is a three-point open stroke with the legacy 44/47.5/43 offsets.
  const commands = draw(drawCharacterRig, char, { ...pose, turn: "E" });
  const u = 2 * SILHOUETTES[build].a / 100;
  assert(commands.some((c, i) => c[0] === "moveTo" && Math.abs(c[1] - (300 + 48 * u)) < 1e-8 &&
    commands[i + 1]?.[0] === "lineTo" && Math.abs(commands[i + 1][1] - (300 + 51.5 * u)) < 1e-8 &&
    commands[i + 2]?.[0] === "lineTo" && Math.abs(commands[i + 2][1] - (300 + 47 * u)) < 1e-8), "Dedicated profile nose is drawn");
  const raised = draw(drawCharacterRig, char, { ...pose, turn: "E", rightArm: { wristX: 60, wristY: -100, handPose: "point", heldProp: "pen" } });
  assert.notEqual(JSON.stringify(commands), JSON.stringify(raised), "Profile retains authored hand targets and props");
}
const source = fs.readFileSync(file, "utf8");
assert(!source.includes("bodyWidthScale") && !source.includes("viewMetrics") && !source.includes("isProfile ? 6"), "Simplified profile geometry is removed");
if (process.argv[2]) {
  cache.delete(path.resolve(file));
  const before = load(file, process.argv[2]).drawCharacterRig;
  for (const build of Object.keys(SILHOUETTES)) for (const turn of ["S", "E", "W", "N"]) {
    const char = { ...character, build, hair: "spiky", top: "striped", accessory: "eyeglasses" };
    const p = { ...pose, turn, torsoLean: 0.07, headTilt: 0.04, mouth: "talkOpen" };
    assert.equal(JSON.stringify(draw(drawCharacterRig, char, p)), JSON.stringify(draw(before, char, { ...p, walkPhase: 0, walkAmp: 0 })), "Non-walking drawing commands stay unchanged");
  }
  console.log("PASS: non-walking drawing commands match the pre-change renderer for every build and view.");
}
console.log(`PASS: ${checks} build/view/tier combinations with no gait, plus profile noses, mirroring, hand targets, and canvas state.`);

const { ChoreographyStage } = load("src/engine/choreo/timeline.ts");
const { Group, PerspectiveCamera, Vector3 } = require("three");
const camera = new PerspectiveCamera();
camera.position.set(0, 2, 4);
const stage = new ChoreographyStage(new Group(), [{ character, setId: "test", initialPos: [0, 0, 0],
  waypoints: [{ sec: 2, pos: [2, 0, 0] }], beats: [{ startSec: 2, endSec: 3, gesture: "excitedHop" }] }]);
const sample = t => stage.updateFrame("test", undefined, t, t * 30, camera, new Vector3(0, 1, 0), "#fff", "#fff", "#fff", 0, [], {});
const actor = stage.actors[0];
for (const [time, x] of [[0.5, 0.3125], [1, 1], [1.5, 1.6875]]) {
  sample(time);
  assert.equal(actor.root.position.x, x, "Authored waypoint interpolation still runs");
  assert.equal(actor.cardMesh.position.y, 0, "Travel never adds walk bob");
}
sample(2.225);
assert(actor.cardMesh.position.y > 0, "Authored hop still animates");
stage.dispose();
console.log("PASS: waypoint travel has no walk bob; authored hops still run.");
