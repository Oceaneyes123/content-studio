import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const [timingPath, audio, anchorPath] = process.argv.slice(2);
if (!timingPath || !audio) {
  throw new Error('Pass the reviewed timing.json path and its WAV path relative to Remotion public/.');
}

const shots = JSON.parse(readFileSync(new URL('./shots.json', import.meta.url), 'utf8'));
const timing = JSON.parse(readFileSync(timingPath, 'utf8').replace(/^\uFEFF/, ''));
const publicDirectory = new URL('../../../public/', import.meta.url);
const wav = new URL(audio, publicDirectory);
if (!wav.href.startsWith(publicDirectory.href)) {
  throw new Error('The WAV must be in the Remotion public directory.');
}
const hash = createHash('sha256').update(readFileSync(fileURLToPath(wav))).digest('hex');
if (hash !== timing.audio_sha256) {
  throw new Error('The reviewed timing refers to a different WAV.');
}

const normalize = word => word.normalize('NFKD').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
let offset = 0;
const tokens = shots.map(({text}) => text.split(/\s+/).map(normalize));
const anchors = anchorPath ? JSON.parse(readFileSync(anchorPath, 'utf8')) : tokens.map(words => {
  const start = offset;
  offset += words.length;
  return start;
});
if (!anchorPath) {
  const expected = tokens.flat();
  const actual = timing.words.map(({word}) => normalize(word));
  if (expected.length !== actual.length || expected.some((word, index) => word !== actual[index])) {
    throw new Error('Pass reviewed shot word indexes when ASR tokenization differs from the locked script.');
  }
}
if (!Array.isArray(anchors) || anchors.length !== shots.length) {
  throw new Error('Supply one reviewed timing word index for every shot.');
}
const starts = anchors.map((anchor, index) => {
  const word = timing.words[anchor];
  if (!Number.isInteger(anchor) || !word || normalize(word.word) !== tokens[index][0] ||
    (index > 0 && anchor <= anchors[index - 1])) {
    throw new Error('Invalid timing word index for shot ' + shots[index].id);
  }
  return index === 0 ? 0 : word.start;
});
console.log(JSON.stringify({audio, starts, seconds: timing.duration_seconds}));
