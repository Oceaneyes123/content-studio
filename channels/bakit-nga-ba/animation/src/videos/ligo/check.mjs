// Run from the repo root: node --experimental-strip-types src/videos/ligo/check.mjs
// Read-only numerical check. This does not render images or certify final browser appearance.
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import path from "node:path";
import {createRequire} from "node:module";
import * as T from "three";
import ts from "typescript";
import {PLAN,SHOTS,CUE,EVENTS,FPS,FRAMES,CAST,SEATED,checkPlan,snap} from "./PLAN.ts";
const require=createRequire(import.meta.url),exports={};
vm.runInNewContext(ts.transpileModule(fs.readFileSync("src/engine/camera/CameraDirector.ts","utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,{exports,require});
const director=new exports.CameraDirector(SHOTS,PLAN.kicks),cam=new T.PerspectiveCamera(50,1080/1920,.05,400);
checkPlan();
const words=JSON.parse(fs.readFileSync("archive/033-ligo-kapag-pagod/shorts/words.json","utf8")).words;
const measured={court:7,lastGame:18,thirdGame:21,home:29,tap:47,warning:57,belief:66,pour:87,startle:92,lolaProof:95,notIllness:106,okay:122,comfortable:134,sit:147,thirst:153,drink:160,rinse:168,noTimer:175,danger:186,dizzy:204,stop:209,shade:213,cool:221,confused:224,emergency:231,actNow:244,ask:254,lolaQuestion:264,answer:273,washed:283,jersey:299,laundry:309,loop:312};
for(const [name,index] of Object.entries(measured)){const lead=words[index].start-snap(CUE[name]);assert(lead>=-1e-7&&lead<=.101,`${name} must lead its measured word by 0-3 frames, got ${lead}`);}
const types=new Set(["whipPan","basketballBounce","faucet","coolWater","fabric","emergencyPhone"]);
for(const e of EVENTS){assert(types.has(e.type));assert(Math.abs(e.sec*FPS-Math.round(e.sec*FPS))<1e-7);}
for(let i=0;i<words.length;i++){assert(words[i].end>words[i].start);assert(words[i].end<=PLAN.durationSec);if(i)assert(words[i].start>=words[i-1].end-1e-7);}
const V=a=>new T.Vector3(...a);
function posAt(a,t){let prev={sec:0,pos:a.initialPos};for(const next of a.waypoints??[]){if(t<=next.sec)return V(prev.pos).lerp(V(next.pos),Math.max(0,(t-prev.sec)/(next.sec-prev.sec)));prev=next;}return V(prev.pos);}
function camera(t){const s=director.evaluate(t,FPS);cam.position.copy(s.pos);cam.up.set(Math.sin(s.roll),Math.cos(s.roll),0);cam.lookAt(s.target);cam.fov=s.fov;cam.updateProjectionMatrix();cam.updateMatrixWorld();return s;}
let finiteFrames=0,motionShots=0;
for(let f=0;f<FRAMES;f++){const s=camera(f/FPS);assert([...s.pos.toArray(),...s.target.toArray(),s.fov,s.roll,s.focusDist].every(Number.isFinite));assert(s.fov>15&&s.fov<90);assert(s.pos.distanceTo(s.target)>.7);finiteFrames++;}
for(const s of SHOTS){const a=director.evaluate(s.startSec+.15),b=director.evaluate(s.endSec-.15);assert(a.pos.distanceTo(b.pos)>.05,`shot ${s.id} must move`);motionShots++;for(const k of s.keys.slice(1)){assert(k.sec>s.startSec);assert(k.sec+k.durSec<s.endSec,`shot ${s.id} glide completion`);}}
const first=director.evaluate(0),last=director.evaluate((FRAMES-1)/FPS);assert(first.pos.distanceTo(last.pos)<1e-8);assert(first.target.distanceTo(last.target)<1e-8);assert(Math.abs(first.fov-last.fov)<1e-8&&Math.abs(first.roll-last.roll)<1e-8);
// Explicit hero points, including the local seated cards absent from PLAN. Verify actual moving cameras.
const subjects={
  1:[[-.45,1.35,-.05],[.75,1.3,-.15]],2:[[-.55,1.35,.1],[.7,1.3,-.45]],3:[[-.2,1.35,-.3]],4:[[-.65,1.35,.2],[.7,1.3,-.45]],
  5:[[-.45,1.35,-.05]],6:[[.12,1.12,-1.15]],7:[[.75,1.3,-.15]],8:[[-.45,1.35,-.05],[.75,1.3,-.15]],9:[[.38,1,-1.08]],
  10:[[-.15,1.55,-2]],11:[[-.15,1.55,-2]],12:[[.75,1.3,-.15]],13:[[-.45,1.35,-.05],[.75,1.3,-.15]],14:[[-.45,1.35,-.05]],15:[[.12,1.12,-1.15]],
  16:[[-.58,1.3,1],[.75,1.3,-.15]],17:[[-.58,1.3,1]],18:[[-.15,1.55,-2]],19:[[-.45,1.35,-.05],[.75,1.3,-.15]],
  20:[[-.65,1.35,.2],[.35,1.3,-.15]],21:[[.35,1.3,-.15]],22:[[.35,1.3,-.15]],
  23:[[3.2,1.3,-.3]],24:[[4.1,1.3,-.3],[3.3,1.35,.25],[5.3,1.3,-.3]],25:[[4.1,1.3,-.3]],26:[[4.1,1.3,-.3],[3.3,1.35,.25],[5.3,1.3,-.3]],27:[[4.1,1.3,-.3],[3.3,1.35,.25],[5.3,1.3,-.3]],
  28:[[-.45,1.35,-.05],[.75,1.3,-.15]],29:[[-.45,1.35,-.05]],30:[[-.45,1.35,-.05],[.75,1.3,-.15]],31:[[1.5,.68,-.25]],32:[[-.45,1.35,-.05],[.75,1.3,-.15]],
};
let projectedPoints=0;const framing=[];
for(const s of SHOTS)for(const t of [s.startSec+.2,(s.startSec+s.endSec)/2,s.endSec-.15]){camera(t);for(const p of subjects[s.id]){const n=V(p).project(cam);if(Math.abs(n.x)>.93||Math.abs(n.y)>.90||n.z>1)framing.push({shot:s.id,t:+t.toFixed(2),point:p,ndc:n.toArray().map(x=>+x.toFixed(3))});projectedPoints++;}}
assert.equal(framing.length,0,`Hero framing outside safe region: ${JSON.stringify(framing)}`);
// Swept solid clearance at every ordinary frame, not just waypoint endpoints.
// A .30m silhouette radius conservatively covers this cast's drawn head/torso, not transparent card padding.
const solids={home:[[-.58,.85,1.18,.46],[.12,-1.29,.69,.37],[0,-1.62,2.66,.08],[-1.43,-1.4,.12,.16],[1.43,-1.4,.12,.16],[1.7,-1.18,.92,.63],[1.5,-.25,.8,.64]],court:[[2.6,1.05,.09,.09],[5.9,1.05,.09,.09],[2.6,-2.2,.09,.09],[5.9,-2.2,.09,.09],[4.1,-.42,1.6,.46],[5.35,-1.65,.68,.50]]};
const collisions=[];let pathSamples=0;
for(let f=0;f<FRAMES;f++){const t=f/FPS,s=director.findShot(t).shot;if(t-s.startSec<.08||s.endSec-t<.08)continue;for(const a of PLAN.actors.filter(a=>a.setId===s.setId)){const p=posAt(a,t);if(p.x<-10)continue;for(const [x,z,w,d] of solids[s.setId]){const dx=Math.max(0,Math.abs(p.x-x)-w/2),dz=Math.max(0,Math.abs(p.z-z)-d/2);if(Math.hypot(dx,dz)<.30)collisions.push({frame:f,who:a.character.id,solid:[x,z]});}pathSamples++;}}
assert.equal(collisions.length,0,`Solid clearance failures: ${JSON.stringify(collisions.slice(0,12))}`);
// Drinks are only the alert home card. The heat patient never receives a cup or drink target.
assert(SEATED.home[1]<CUE.danger);assert(PLAN.actors.filter(a=>a.setId==="court").every(a=>a.beats.every(b=>!JSON.stringify(b).includes("cup"))));
assert(CAST.player.topColor!=="#609bc0");
// Execute the real set builder without a renderer. Canvas methods are no-ops, but reject NaN drawing calls.
// This tests geometry construction and onTick/reverse-seek paths, not pixel appearance or wrist alignment.
let drawingCalls=0;
const document={createElement(){const canvas={width:300,height:150};const ctx=new Proxy({
  canvas,measureText:()=>({width:10}),getImageData:()=>({data:new Uint8ClampedArray(canvas.width*canvas.height*4)}),
  createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
  createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}}),
  getTransform:()=>({a:1,b:0,c:0,d:1,e:0,f:0}),
},{get(o,k){if(k in o)return o[k];return (...args)=>{drawingCalls++;assert(args.filter(x=>typeof x==="number").every(Number.isFinite),`nonfinite canvas ${String(k)}`);};}});canvas.getContext=()=>ctx;return canvas;}};
const modules=new Map();
function load(file){file=path.resolve(file);if(modules.has(file))return modules.get(file).exports;const module={exports:{}};modules.set(file,module);
  const localRequire=id=>{if(!id.startsWith("."))return require(id);const base=path.resolve(path.dirname(file),id),candidate=[base,base+".ts",base+".tsx",path.join(base,"index.ts")].find(p=>fs.existsSync(p)&&fs.statSync(p).isFile());assert(candidate,`Cannot load ${id} from ${file}`);return load(candidate);};
  vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}}).outputText,{exports:module.exports,module,require:localRequire,document,console,Uint8ClampedArray},{filename:file});return module.exports;
}
const setModule=load("src/videos/ligo/sets.ts"),sets=setModule.buildSets();assert.deepEqual(Array.from(sets,s=>s.id),["court","home"]);
for(const set of sets)set.group.traverse(o=>{if(o.name.startsWith("seated-")){assert(o.material.depthWrite&&o.material.alphaTest>=.5,"Seated cards must occlude background ink");}});
let meshes=0,tickChecks=0;const seekTimes=[0,CUE.tap,CUE.pour,CUE.startle,CUE.sit,CUE.drink+.5,CUE.rinse,CUE.cool,CUE.confused,CUE.emergency,CUE.jersey,CUE.laundry,PLAN.durationSec-1/FPS,0];
for(const t of seekTimes)for(const set of sets){set.onTick(t,Math.round(t*FPS));set.group.updateMatrixWorld(true);set.group.traverse(o=>{assert([...o.position.toArray(),...o.scale.toArray(),...o.rotation.toArray().slice(0,3)].every(Number.isFinite));if(o.isMesh&&t===0){meshes++;assert(o.geometry.attributes.position.count>0);}});tickChecks++;}
assert(meshes>25&&drawingCalls>100);
const raycaster=new T.Raycaster(),occluded=[];let sightlineChecks=0;
for(const s of SHOTS)for(const t of [s.startSec+.2,(s.startSec+s.endSec)/2,s.endSec-.15]){const state=camera(t),set=sets.find(x=>x.id===s.setId);set.onTick(t,Math.round(t*FPS));set.group.updateMatrixWorld(true);
  for(const p of subjects[s.id]){const target=V(p),delta=target.clone().sub(state.pos);raycaster.set(state.pos,delta.clone().normalize());raycaster.far=delta.length()-.12;
    const hits=raycaster.intersectObject(set.group,true).filter(h=>{const o=h.object,m=o.material;return o.visible&&!o.name.startsWith("seated-")&&(!m.transparent||m.opacity>.9);});
    if(hits.length)occluded.push({shot:s.id,t:+t.toFixed(2),point:p,hit:hits[0].point.toArray().map(n=>+n.toFixed(2))});sightlineChecks++;
  }
}
assert.equal(occluded.length,0,`World geometry blocks hero sightline: ${JSON.stringify(occluded)}`);
if(process.argv.includes("--json"))fs.writeFileSync("src/videos/ligo/plan_summary.json",JSON.stringify(PLAN,null,2));
console.log(JSON.stringify({status:"PASS",frames:finiteFrames,shots:motionShots,projectedPoints,pathSamples,collisions:collisions.length,wordCueChecks:Object.keys(measured).length,eventTypes:[...types],setTickChecks:tickChecks,finiteCanvasCalls:drawingCalls,sightlineChecks,occluded:occluded.length,loop:"exact final-frame camera match",note:"Numerical staging checks only. Live pixels and audio remain parent QA."},null,2));
