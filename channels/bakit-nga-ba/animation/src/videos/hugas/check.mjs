import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import ts from 'typescript';
import { CUE, EVENTS, FPS, FRAMES, PLAN, SHOTS } from './PLAN.ts';

// Match episode 33's read-only TS camera check without changing engine imports.
const exports = {};
const cameraSource = fs.readFileSync(new URL('../../engine/camera/CameraDirector.ts',import.meta.url),'utf8');
vm.runInNewContext(ts.transpileModule(cameraSource,{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,{exports,require:createRequire(import.meta.url)});
const director = new exports.CameraDirector(SHOTS, PLAN.kicks ?? []);
assert.equal(PLAN.durationSec, FRAMES / FPS);
assert.equal(SHOTS[0].startSec, 0);
assert.equal(SHOTS.at(-1).endSec, PLAN.durationSec);
for (const [i, shot] of SHOTS.entries()) {
  if (i) assert.equal(shot.startSec, SHOTS[i-1].endSec);
  assert.ok(shot.endSec > shot.startSec && shot.holdStyle === 'authored' && shot.keys.length > 1);
  const keys = shot.keys.flatMap(k => [...k.camPos, ...k.target, k.fov, k.roll, k.sec]);
  assert.ok(keys.every(Number.isFinite));
  assert.ok(shot.keys[1].sec + shot.keys[1].durSec <= shot.endSec, shot.name);
}
for (const actor of PLAN.actors) {
  for (const [i, beat] of actor.beats.entries()) {
    assert.ok(beat.startSec >= (actor.beats[i-1]?.endSec ?? 0) && beat.endSec > beat.startSec && beat.endSec <= PLAN.durationSec, actor.character.id + ' beat ' + i);
  }
  (actor.waypoints ?? []).forEach((point,i,a) => assert.ok(point.sec > (a[i-1]?.sec ?? 0), actor.character.id + ' waypoint ' + i));
}
const opening = director.evaluate(0,FPS), final = director.evaluate((FRAMES-1)/FPS,FPS);
for (const key of ['pos','target']) assert.ok(opening[key].distanceTo(final[key])<.01, key);
for (let i=0;i<FRAMES;i++) {
  const {pos,target,fov,roll,focusDist} = director.evaluate(i/FPS,FPS);
  assert.ok([...pos.toArray(),...target.toArray(),fov,roll,focusDist].every(Number.isFinite));
}
assert.ok(Math.abs(opening.fov-final.fov)<.01 && Math.abs(opening.roll-final.roll)<.01);
assert.ok(EVENTS.every(e=>e.sec>=0 && e.sec+(e.dur??0)<=PLAN.durationSec && Math.abs(Math.round(e.sec*FPS)-e.sec*FPS)<1e-7 && Math.abs(e.pan)<=1));
for (const k of ['wet','soap','scrub','backs','fingers','nails','rinse','dry']) assert.ok(SHOTS.some(s=>s.startSec===Math.round(CUE[k]*FPS)/FPS),k);
const {words}=JSON.parse(fs.readFileSync(new URL('../../../../../../productions/bakit-nga-ba/36-hugas-kamay-pasma/words.json',import.meta.url),'utf8'));
assert.ok(words.every((w,i)=>w.start>=(words[i-1]?.end??0) && w.end>w.start && w.end<=PLAN.durationSec));
console.log(`PASS: ${SHOTS.length} contiguous shots, ${FRAMES} frames, ${words.length} words, ${EVENTS.length} foley events.`);
