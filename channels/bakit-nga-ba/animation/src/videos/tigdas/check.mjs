import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { PLAN, EVENTS, FPS, FRAMES } from './PLAN.ts';

const ep = new URL('../../../shorts/39-pulang-damit-tigdas/', import.meta.url);
const read = (name) => readFileSync(new URL(name, ep));
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex');
const report = JSON.parse(read('mix-report.json').toString());
const words = JSON.parse(read('words.json').toString()).words;
const script = read('SCRIPT.md')
  .toString()
  .split('## Salaysay')[1]
  .trim()
  .split(/\s+/)
  .map((w) => w.replace(/^[“”]+|[“”]+$/g, ''));
const frame = (t) => Math.round(t * FPS);

assert.equal(report.planSha256, hash(readFileSync(new URL('./PLAN.ts', import.meta.url))));
assert.equal(report.sourceSha256, hash(read('narration.wav')));
assert.equal(report.mixSha256, hash(read('../../public/tigdas/mix.wav')));
assert.equal(report.frames, FRAMES);
assert.deepEqual(words.map((w) => w.word), script);
assert(words.every((w, i) => (i === 0 || words[i - 1].end <= w.start) && w.start < w.end && w.end <= PLAN.durationSec));

let end = 0;
for (const shot of PLAN.shots) {
  assert.equal(frame(shot.startSec), end, shot.name);
  end = frame(shot.endSec);
  assert(end > frame(shot.startSec));
  assert(shot.keys.every((k) => [...k.camPos, ...k.target, k.fov, k.sec].every(Number.isFinite) && k.sec >= shot.startSec && k.sec + (k.durSec ?? 0) <= shot.endSec));
}
assert.equal(end, FRAMES);

for (const actor of PLAN.actors) {
  assert(actor.beats.every((b, i) => b.startSec < b.endSec && (!i || actor.beats[i - 1].endSec <= b.startSec)));
  assert((actor.waypoints ?? []).every((p, i) => !i || actor.waypoints[i - 1].sec < p.sec));
}
assert.deepEqual(report.foley.map(({ type, sec }) => [type, sec]), EVENTS.map(({ type, sec }) => [type, sec]));
console.log(`TigdasShort: ${FRAMES} frames, ${PLAN.shots.length} continuous shots, ${words.length} aligned words, ${EVENTS.length} verified mix cues.`);
