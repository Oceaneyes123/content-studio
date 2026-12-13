// Standalone camera regression check. No production audio or private timing data required.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
import ts from "typescript";
import {PerspectiveCamera, Vector3} from "three";

const require = createRequire(import.meta.url);
function load(url) {
  const source = readFileSync(url, "utf8");
  const {outputText} = ts.transpileModule(source, {compilerOptions: {
    module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020,
  }});
  const exports = {};
  const resolve = name => name.endsWith("/timing.json") ? {default:{duration_seconds:82}} :
    name.startsWith(".") ? load(new URL(name+".ts",url)) : require(name);
  new Function("exports", "require", outputText)(exports, resolve);
  return exports;
}
const {CameraDirector} = load(new URL("../src/engine/camera/CameraDirector.ts", import.meta.url));
const {shots, FPS, FRAMES} = load(new URL("../src/videos/mang-inasal-jollibee/PLAN.ts", import.meta.url));
const director = new CameraDirector(shots);
const camera = new PerspectiveCamera(40, 9/16, .2, 1200);
const signature = s => [...s.pos,...s.target,s.fov,s.roll,s.focusDist,s.dofBlur];
const sample = f => director.evaluate(f/FPS,FPS);
const frames = Array.from({length:FRAMES},(_,f)=>sample(f));
const outside = new Set();
for (let f=FRAMES-1; f>=0; f--) {
  const s = frames[f];
  assert.deepEqual(signature(sample(f)), signature(s));
  assert.ok(signature(s).every(Number.isFinite) && s.fov>0 && s.fov<90 && s.focusDist>0);
  assert.ok(s.shot.startSec<=f/FPS && f/FPS<s.shot.endSec);
  camera.position.copy(s.pos);
  camera.fov=s.fov;
  camera.lookAt(s.target);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  for(const p of s.shot.direction.landmarks ?? []) {
    const v=new Vector3(...p).project(camera);
    if(Math.abs(v.x)>.85 || Math.abs(v.y)>.78 || Math.abs(v.z)>1) outside.add(s.shot.id);
  }
}
assert.deepEqual([...outside],[], "Landmarks outside action area in shots "+[...outside]);
assert.deepEqual(signature(frames[0]),signature(frames.at(-1)));
const legacy = {...shots[0],direction:undefined,keys:[
  {sec:0,camPos:[0,1,4],target:[0,1,0]}, {sec:1,durSec:1,camPos:[0,1,2],target:[0,1,0]}
]};
assert.equal(new CameraDirector([legacy]).evaluate(2).pos.z,2);
console.log(shots.length,"shots,",FRAMES,"frames, reverse seek, landmarks, loop and legacy keys passed");

const probe = {...shots[0], startSec:0, endSec:31/30, camPos:[0,0,5], camPosEnd:[2,0,5],
  target:[0,0,0], targetEnd:[2,0,0], direction:{
    move:"arc", bend:[0,1,0], lens:"portrait",
    focus:{from:[3,0,3], to:[2,0,-1], during:[.25,.75]},
  }};
const path = new CameraDirector([probe]);
assert.deepEqual(path.evaluate(.5).pos.toArray(),[1,1,5]);
assert.equal(path.evaluate(0).focusDist,2); // axial focus, independent of lateral offset
assert.equal(path.evaluate(1).focusDist,6);
assert.equal(path.evaluate(1).fov,36);
assert.throws(()=>new CameraDirector([{...probe,keys:legacy.keys}]).evaluate(0),/without keys/);
const {lintShotContinuity,auditCoverage} = load(new URL("../src/engine/camera/linter.ts", import.meta.url));
const cut = {...probe,id:2,startSec:31/30,endSec:2,camPos:[2,5,0],target:[2,0,0],
  direction:{move:"hold"},transitionIn:"cut"};
assert.equal(lintShotContinuity([probe,cut]).warnings.length,0);
assert.equal(lintShotContinuity([probe,{...cut,camPos:[2,0,5]}]).warnings.length,1);
assert.deepEqual(lintShotContinuity(shots).warnings,[]);

// Camera rails, optical defaults and delayed subject tracking.
const {railPosition} = load(new URL("../src/engine/camera/Cinematography.ts", import.meta.url));
const orbit = railPosition([0,1,3],[0,0,0],[0,1,0], {kind:"orbit",degrees:90,rise:.5},1);
assert.ok(orbit.distanceTo(new Vector3(3,1.5,0)) < 1e-9);
const cubic = railPosition([0,0,0],[2,0,0],[0,0,0],{kind:"cubic",controls:[[0,2,0],[2,2,0]]},.5);
assert.deepEqual(cubic.toArray(),[1,1.5,0]);
const follow = new CameraDirector([{...probe, direction:{move:"track",coverage:"pursuit",
  follow:{at:t=>[t,0,0],weight:1,lagSec:.1}}}]);
assert.equal(follow.evaluate(.5).target.x,.4);
assert.equal(follow.evaluate(1).fov,40);
assert.equal(follow.evaluate(0).target.x,0);

const {EXPRESSIONS,expressionAt} = load(new URL("../src/engine/character/expressions.ts", import.meta.url));
for(const emotion of Object.keys(EXPRESSIONS)) {
  const cue = {emotion,delay:.2,settleTo:"concentration"};
  assert.equal(expressionAt(cue,.1,2),undefined);
  assert.equal(expressionAt(cue,.21,2).blink,true);
  const peak = expressionAt(cue,.6,2);
  assert.equal(peak.mouth,EXPRESSIONS[emotion].mouth);
  assert.equal(peak.tilt,EXPRESSIONS[emotion].tilt);
  assert.equal(expressionAt(cue,1.4,2).eye,EXPRESSIONS.concentration.eye);
  assert.equal(expressionAt(cue,2,2),undefined);
  assert.deepEqual(peak,expressionAt(cue,.6,2));
}
console.log("Orbit, cubic rail, pursuit and expression timing passed");
const {fit,verticalFov} = load(new URL("../src/engine/camera/framing.ts",import.meta.url));
assert.equal(verticalFov(18),90);
assert.throws(()=>verticalFov(0));
const cameraPos = new Vector3(0,0,6);
const adjusted = fit(cameraPos,new Vector3(),25,{platform:"shorts",points:()=>[[.4,0,0]],
  obstacles:[[[-1,-1,3],[1,1,4]]]},0);
assert.ok(adjusted>25 && cameraPos.z<3);
const spline = {kind:"spline", via:[[0,1,0],[2,1,0]]};
assert.deepEqual(railPosition([0,0,0],[2,2,0],[0,0,0],spline,1).toArray(),[2,2,0]);
const {posture,responseChain,kneeDrop,cardContact} = load(new URL("../src/engine/character/performance.ts",import.meta.url));
assert.equal(kneeDrop(undefined,.5),0);
assert.equal(kneeDrop([0,1],.5),72.5);
assert.equal(kneeDrop([1,0],1),0);
assert.equal(kneeDrop([1,1],.25),145);
// Halfway to the camera, the socket projects to double its lateral offset.
assert.deepEqual(cardContact(new Vector3(0,2,4),new Vector3(),new Vector3(.2,1.5,2)),{x:.4,y:1});
assert.deepEqual(cardContact(new Vector3(4,2,0),new Vector3(),new Vector3(2,1.5,-.2)),{x:.4,y:1});
assert.equal(responseChain(1,["panic","curiosity"],"lamp")[1].startSec,1.21);
assert.ok(posture("celebrate",.5).stretch>0);

const flat = Array.from({length:4},(_,i)=>({
  id:i+1,startSec:i*4,endSec:i*4+4,setId:String(i),transitionIn:"matchFollow",
  archetype:"mediumGroup",camPos:[0,1,4],target:[0,1,0],fov:42,
}));
const inspect = plan => auditCoverage(plan,new CameraDirector(plan),30,16);
assert.match(inspect(flat).errors.join(),/No substantial/);
assert.match(inspect(flat).warnings.join(),/Similar framing/);
const drift = flat.map(s=>({...s,camPosEnd:[.04,1,4]}));
assert.match(inspect(drift).errors.join(),/One framing/);
const travel = flat.map((s,i)=>({...s,camPosEnd:[1+i,1,4]}));
assert.deepEqual(inspect(travel).errors,[]);
assert.equal(inspect(travel).ranges.at(-1).b,480);
assert.ok(inspect(travel.slice(1)).errors.length);
assert.deepEqual(auditCoverage(shots,director,FPS,FRAMES/FPS).errors,[]);
