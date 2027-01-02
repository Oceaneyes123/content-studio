import test from 'node:assert/strict';
import { auditOpening } from '../lib/opening-review.mjs';

const shots = [
  { id: 'A', startSec: 0, endSec: 2, camera: {mode: 'MOTIVATED_MOVE'} },
  { id: 'B', startSec: 2, endSec: 4, camera: {mode: 'LOCKED_EVIDENCE', reason: 'read clue'} },
  { id: 'C', startSec: 4, endSec: 8, camera: {mode: 'SUBTLE_DRIFT'} },
];
const frame = t => ({ id: t < 2 ? 'A' : t < 4 ? 'B' : 'C', position: [0,0, t < 2 ? t : t < 4 ? 2 : t], quaternion: [0,0,0,1], fov: 35, poses: {actor: {elbow: t}} });
const checksByShot = {A: [{label: 'elbow moves', test: f => f[0].poses.actor.elbow < f.at(-1).poses.actor.elbow}], B:[{label:'clue read', reason:'Inspect actual pixels'}], C:[{label:'deliberate pause', reason:'Visual review'}]};
const run = (sampleAt = frame, extra = {}) => auditOpening({shots, sampleAt, checksByShot, ...extra});
let result = run(frame, {until:5});
test.equal(result.numericPassed, true);
test.equal(result.shotsReviewed.length,3);
test.equal(result.windowEnd,5);
test.equal(result.visualReviewRequired,true);
test.equal(result.unreviewed.length,2);
test.ok(run(t=>({...frame(t),position:[0,0,0]})).failures.some(f=>f.code==='UNINTENDED_CAMERA_FREEZE'));
test.ok(run(t=>({...frame(t),position:[0,0,t]})).failures.some(f=>f.code==='EVIDENCE_CAMERA_DRIFT'));
test.ok(run(t=>({...frame(t),position:[0,0,t<2?0:t<4?2:t],fov:t<2?30+t:35})).numericPassed);
test.ok(run(t=>({...frame(t),position:[0,0,t<2?0:t<4?2:t],quaternion:t<2?[0,Math.sin(t/2),0,Math.cos(t/2)]:[0,0,0,1]})).numericPassed);
test.ok(run(t=>({...frame(t),position:[0,0,t<2?Math.min(t,.35):t<4?2:t]})).failures.some(f=>f.code==='UNINTENDED_CAMERA_FREEZE'));
test.ok(run(t=>({...frame(t),fov:NaN})).failures.some(f=>f.code==='SAMPLE_FAILURE'));
let counter=0;
test.ok(run(t=>({...frame(t),qaState:++counter})).failures.some(f=>f.code==='NONDETERMINISTIC_SEEK'));
test.ok(run(frame,{checksByShot:{A:[{label:'no contact',test:()=>false}]}}).failures.some(f=>f.code==='ACTION_CHECK_FAILED'));
test.equal(run(frame,{checksByShot:{}}).unreviewed.length,3);
test.throws(()=>run(frame,{shots:[shots[0],{...shots[2],startSec:3}]}),/continuous/);
test.throws(()=>run(frame,{maxStep:.5}),/maxStep/);
const shock = [{...shots[0], camera:{mode:'SHOCK_HOLD',reason:'recognition'}}];
test.ok(run(t=>({...frame(t),position:[0,0,0]}),{shots:shock}).numericPassed);
test.ok(run(frame,{shots:shock}).failures.some(f=>f.code==='SHOCK_CAMERA_DRIFT'));
const long = [{id:'L', startSec:0, endSec:6, camera:{mode:'MOTIVATED_MOVE'}}];
test.equal(run(t=>({...frame(t),id:'L',position:[0,0,t]}),{shots:long}).cadenceReview.length,1);
console.log('Opening review contracts passed; no visual approval implied.');
