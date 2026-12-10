import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {EVENTS, FPS, FRAMES, PLAN, SHOTS} from './PLAN.ts';

const frameAligned = sec => Math.abs(Math.round(sec*FPS)-sec*FPS)<1e-7;
assert.equal(PLAN.durationSec, FRAMES/FPS);
assert.equal(SHOTS[0].startSec, 0);
assert.equal(SHOTS.at(-1).endSec, PLAN.durationSec);
for (const [i, shot] of SHOTS.entries()) {
  assert.equal(shot.startSec, i ? SHOTS[i-1].endSec : 0);
  assert.ok(shot.endSec > shot.startSec && frameAligned(shot.startSec) && frameAligned(shot.endSec), shot.name);
  assert.ok(shot.keys.length>=2 && shot.keys[1].sec+shot.keys[1].durSec<=shot.endSec, shot.name);
  assert.ok(shot.keys.flatMap(k => [k.sec,k.fov,k.roll,...k.camPos,...k.target]).every(Number.isFinite), shot.name);
}
assert.deepEqual(SHOTS.at(-1).camPosEnd,SHOTS[0].camPos);
assert.deepEqual(SHOTS.at(-1).targetEnd,SHOTS[0].target);
for (const actor of PLAN.actors) {
  assert.ok(actor.beats.every((b,i,a)=>b.endSec>b.startSec && b.startSec>=(a[i-1]?.endSec??0)), actor.character.id);
  assert.ok(actor.waypoints?.every((b,i,a)=>b.sec>(a[i-1]?.sec??0))??true, actor.character.id);
}
assert.ok(EVENTS.every(e=>frameAligned(e.sec)&&e.sec>=0&&e.sec+(e.dur??0)<=PLAN.durationSec&&Math.abs(e.pan)<=1));
const {words}=JSON.parse(readFileSync(new URL('../../../../../../productions/bakit-nga-ba/37-toothpaste-sa-paso/words.json',import.meta.url),'utf8'));
assert.equal(words[0].word,'Bakit');
assert.ok(words.every((w,i)=>w.start>=(words[i-1]?.end??0)&&w.end>w.start&&w.end<=PLAN.durationSec));
console.log(`PASS: ${SHOTS.length} shots, ${FRAMES} frames, ${words.length} subtitle words, ${EVENTS.length} synchronized audio events.`);
