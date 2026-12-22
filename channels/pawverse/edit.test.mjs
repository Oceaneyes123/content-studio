import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  buildAssContent,
  chooseCasStrength,
  editEpisode,
  parseSrt,
  probeMedia,
  runCommand,
} from './edit.mjs';

async function withTempDir(fn) {
  const dir = await mkdtemp(join(tmpdir(), 'pawverse-edit-test-'));
  try {
    await fn(dir);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

async function makeVideo(path, { width = 360, height = 640, fps = 24, duration = 2, withAudio = true, color = '0x446688', freq = 440, volume = 0.2 } = {}) {
  const args = [
    '-y', '-hide_banner', '-loglevel', 'error',
    '-f', 'lavfi', '-i', `color=c=${color}:s=${width}x${height}:r=${fps}:d=${duration}`,
  ];
  if (withAudio) {
    args.push('-f', 'lavfi', '-i', `sine=frequency=${freq}:sample_rate=48000:duration=${duration}`);
    args.push('-af', `volume=${volume}`);
  }
  args.push('-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p');
  if (withAudio) {
    args.push('-c:a', 'aac', '-ac', '2', '-ar', '48000');
  }
  args.push(path);
  await runCommand('ffmpeg', args);
}

async function makeTone(path, { duration = 1, freq = 660, volume = 0.3 } = {}) {
  await runCommand('ffmpeg', [
    '-y', '-hide_banner', '-loglevel', 'error',
    '-f', 'lavfi', '-i', `sine=frequency=${freq}:sample_rate=48000:duration=${duration}`,
    '-af', `volume=${volume}`,
    '-c:a', 'pcm_s16le',
    path,
  ]);
}

test('chooseCasStrength applies stronger sharpening to Omni 1.2 360p clips', () => {
  const cfg = { casLowRes: 0.45, casMidRes: 0.25, casHighRes: 0 };
  assert.equal(chooseCasStrength(360, 640, cfg), 0.45);
  assert.equal(chooseCasStrength(640, 360, cfg), 0.45);
  assert.equal(chooseCasStrength(720, 1280, cfg), 0.25);
  assert.equal(chooseCasStrength(1080, 1920, cfg), 0);
});

test('parseSrt extracts speaker tags and timestamps cleanly', () => {
  const srt = `\uFEFF1
00:00:00,250 --> 00:00:01,500
[chihuahua] My bed now!

2
00:00:01,600 --> 00:00:03,000
[rottweiler] ...Seriously?
`;
  const parsed = parseSrt(srt);
  assert.deepEqual(parsed, [
    { start: 0.25, end: 1.5, text: 'My bed now!', speaker: 'chihuahua' },
    { start: 1.6, end: 3, text: '...Seriously?', speaker: 'rottweiler' },
  ]);
});

test('buildAssContent escapes braces and emits speaker styles and hook', () => {
  const ass = buildAssContent({
    output: { width: 1080, height: 1920 },
    style: {
      font: 'Impact',
      fontSize: 66,
      hookFontSize: 60,
      outline: 5,
      shadow: 2,
      marginBottom: 340,
      marginTop: 190,
      marginX: 72,
      colors: { default: '#FFFFFF', chihuahua: '#FFD84D', rottweiler: '#8ED8FF' },
    },
    hook: { text: 'WAIT FOR {IT}', start: 0, end: 2 },
    captions: [
      { start: 0.5, end: 1.5, speaker: 'chihuahua', text: 'I claimed it!' },
      { start: 1.5, end: 2.5, speaker: 'rottweiler', text: 'Okay.' },
    ],
  });
  assert.match(ass, /PlayResX: 1080/);
  assert.match(ass, /Style: Chihuahua,Impact,66,&H004DD8FF/);
  assert.match(ass, /WAIT FOR \\\{IT\\\}/);
  assert.match(ass, /Dialogue: 0,0:00:00\.50,0:00:01\.50,Chihuahua/);
  assert.match(ass, /Dialogue: 0,0:00:01\.50,0:00:02\.50,Rottweiler/);
});

test('single-clip original.mp4 fallback renders 1080x1920 30fps with report', async () => {
  await withTempDir(async (dir) => {
    await makeVideo(join(dir, 'original.mp4'), { width: 360, height: 640, duration: 1.5 });
    const dry = await editEpisode(dir, { dryRun: true });
    assert.equal(dry.dryRun, true);
    assert.equal(dry.plan.clips[0].cas, 0.45);
    assert.equal(existsSync(join(dir, 'final.mp4')), false);

    const { report } = await editEpisode(dir);
    assert.equal(report.resolution, '1080x1920');
    assert.equal(report.fps, 30);
    assert.ok(Math.abs(report.durationSeconds - 1.5) < 0.15);
    assert.equal(report.loudness.normalized, true);
    assert.ok(existsSync(join(dir, 'edit-report.json')));
    assert.match(report.sha256, /^[0-9a-f]{64}$/);
  });
});

test('multi-clip 360p edit handles silent clip, trim, zoom, captions, hook, music, and sfx', async () => {
  await withTempDir(async (dir) => {
    const clipsDir = join(dir, 'clips');
    await mkdir(clipsDir);
    await makeVideo(join(clipsDir, 'shot_01.mp4'), { width: 360, height: 640, duration: 2.0, withAudio: true, color: '0x223344', freq: 330 });
    await makeVideo(join(clipsDir, 'shot_02.mp4'), { width: 360, height: 640, duration: 2.0, withAudio: false, color: '0x883322' });
    await makeTone(join(dir, 'music.wav'), { duration: 1.0, freq: 220, volume: 0.2 });
    await makeTone(join(dir, 'boom.wav'), { duration: 0.4, freq: 110, volume: 0.5 });

    await writeFile(join(dir, 'edit.json'), JSON.stringify({
      clips: [
        { file: 'clips/shot_01.mp4', in: 0.2, out: 1.7 },
        { file: 'clips/shot_02.mp4', in: 0.0, out: 1.5, zoom: 1.2, zoomX: 0.7, zoomY: 0.3 },
      ],
      music: { file: 'music.wav', volume: 0.2, fadeOut: 0.5 },
      sfx: [{ file: 'boom.wav', at: 1.5, volume: 0.8 }],
      hook: { text: 'BIG BED ENERGY', start: 0, end: 1.4 },
      captions: [
        { start: 0.2, end: 1.3, speaker: 'chihuahua', text: 'Move over!' },
        { start: 1.6, end: 2.8, speaker: 'rottweiler', text: 'No.' },
      ],
    }, null, 2));

    const { report } = await editEpisode(dir);
    assert.equal(report.resolution, '1080x1920');
    assert.equal(report.fps, 30);
    assert.equal(report.clips.length, 2);
    assert.equal(report.clips[1].sourceHasAudio, false);
    assert.equal(report.hasMusic, true);
    assert.equal(report.sfxCount, 1);
    assert.equal(report.captionCount, 2);
    assert.equal(report.hasHook, true);
    assert.ok(Math.abs(report.durationSeconds - 3.0) < 0.15, `expected ~3.0s, got ${report.durationSeconds}s`);

    const probed = await probeMedia(report.outputPath);
    assert.equal(probed.width, 1080);
    assert.equal(probed.height, 1920);
    assert.equal(probed.hasAudio, true);
    assert.equal(probed.sampleRate, 48000);
    assert.equal(probed.channels, 2);
  });
});

test('silent clip skips loudnorm cleanly without failing', async () => {
  await withTempDir(async (dir) => {
    await makeVideo(join(dir, 'original.mp4'), { width: 360, height: 640, duration: 1.0, withAudio: false });
    const { report } = await editEpisode(dir);
    assert.equal(report.loudness.normalized, false);
    assert.equal(report.resolution, '1080x1920');
  });
});

test('rejects invalid trims and path traversal in edit.json', async () => {
  await withTempDir(async (dir) => {
    await makeVideo(join(dir, 'original.mp4'), { width: 360, height: 640, duration: 1.0 });
    await writeFile(join(dir, 'edit.json'), JSON.stringify({
      clips: [{ file: '../escape.mp4' }],
    }));
    await assert.rejects(() => editEpisode(dir), /escapes episode directory/);

    await writeFile(join(dir, 'edit.json'), JSON.stringify({
      clips: [{ file: 'original.mp4', in: 0.8, out: 0.3 }],
    }));
    await assert.rejects(() => editEpisode(dir), /Invalid trim range/);
  });
});
