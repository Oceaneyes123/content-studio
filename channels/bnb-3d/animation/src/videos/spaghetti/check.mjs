import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {shots} from './timeline.js';

const episode = new URL('../../../../../../productions/bnb-3d/03-jollibee-spaghetti/', import.meta.url);
const read = file => readFileSync(new URL(file, episode));
const timing = JSON.parse(read('jesse/timing.json'));
assert.equal(createHash('sha256').update(read('jesse/narration.wav')).digest('hex'), timing.audio_sha256);
const starts = timing.segments.map(c=>c.start);
assert.equal(starts.length, 49);
assert.deepEqual(shots, starts);
assert.equal(timing.words.length, 295);
for (const [i, word] of timing.words.entries()) {
  assert.ok(word.start >= (timing.words[i-1]?.start ?? 0) && word.end >= word.start && word.end <= timing.duration_seconds, word.word);
}
if (process.argv[2]) {
  const {streams} = JSON.parse(execFileSync('ffprobe', ['-v','error','-show_streams','-of','json',process.argv[2]]));
  const video = streams.find(s => s.codec_type === 'video');
  const audio = streams.find(s => s.codec_type === 'audio');
  assert.equal(video.width * 16, video.height * 9);
  assert.equal(video.avg_frame_rate, '30/1');
  assert.equal(Number(video.nb_frames), Math.ceil(timing.duration_seconds * 30));
  assert.ok(Math.abs(audio.duration - video.duration) < 1/30);
}
console.log('Spaghetti checks passed');

