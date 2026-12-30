import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { compileEpisode, initEpisode } from './compile.mjs';
import { assertFlowProjectUrl, runAssistedQueue } from './flow-runner.mjs';

async function withTempDir(fn) {
  const dir = await mkdtemp(join(tmpdir(), 'pawverse-pipe-'));
  try {
    await fn(dir);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

async function directEpisode({ starter, shotsPath }) {
  starter.continuity = {
    cast: 'Tiny fawn Chihuahua Chuwy in red and large black-and-tan Rottweiler Rotty in blue.',
    props: 'One round woven basket with a red handle belongs to Rotty.',
    geography: 'Sofa left, basket right, seen from the door.',
    handoff: 'Both dogs visible. Rotty pins the handle to the floor with his left paw.',
    payoff: 'Chuwy sleeps inside the basket as Rotty looks at camera.',
  };
  for (const shot of starter.shots) {
    shot.action = shot.role;
    for (const beat of shot.beats) beat.action = `Rotty watches Chuwy at ${beat.start}s`;
  }
  await writeFile(shotsPath, JSON.stringify(starter));
}

test('initEpisode and compileEpisode build Omni 1.2 360p flow queue and starter edit.json', async () => {
  await withTempDir(async (dir) => {
    const init = await initEpisode(dir, 'Chihuahua steals Rottweiler sofa');
    assert.ok(existsSync(init.shotsPath));
    assert.equal(init.starter.shots.length, 2);

    // Prevent accidental overwrite on second init.
    await assert.rejects(() => initEpisode(dir, 'Duplicate'));
    await assert.rejects(() => compileEpisode(dir), /continuity.cast/);
    await directEpisode(init);

    const compiled = await compileEpisode(dir);
    assert.ok(existsSync(compiled.queuePath));
    assert.ok(existsSync(compiled.editPath));
    assert.equal(compiled.wroteEdit, true);

    const queue = JSON.parse(await readFile(compiled.queuePath, 'utf8'));
    assert.equal(queue.generation.model, 'omni-1.2');
    assert.equal(queue.generation.resolution, '360p');
    assert.equal(queue.generation.aspectRatio, '9:16');
    assert.equal(queue.shots.length, 2);
    assert.deepEqual(queue.shots.map(s => s.durationHint), [10, 10]);
    assert.equal(queue.shots[1].startFrameFrom, queue.shots[0].outputFile);
    const [setup, continuation] = queue.shots;
    const { cast, props, geography, handoff, payoff } = init.starter.continuity;
    assert.ok(!setup.prompt.includes(payoff));
    assert.ok(continuation.prompt.includes(payoff));
    assert.ok(setup.prompt.indexOf(handoff) > setup.prompt.indexOf('7.5–10s'));
    assert.ok(continuation.prompt.indexOf(handoff) < continuation.prompt.indexOf('0–'));
    assert.doesNotMatch(setup.prompt, /no collar/);
    for (const shot of queue.shots) {
      for (const detail of [cast, props, geography, handoff]) assert.ok(shot.prompt.includes(detail));
      assert.match(shot.prompt, /coat length, markings and relative size/);
      assert.match(shot.prompt, /exact clothing, colors, patterns and accessories/);
    }
    assert.ok(setup.references.length > 0);
    assert.deepEqual(continuation.references, []);
    assert.match(continuation.prompt, /^Match the supplied start frame/);
    assert.match(continuation.prompt, /listed camera moves/);
    assert.doesNotMatch(continuation.prompt, /Lock the camera|No cuts/);
    const edit = JSON.parse(await readFile(compiled.editPath));
    for (const [i, shot] of queue.shots.entries()) {
      assert.deepEqual(edit.clips[i], { file: shot.outputFile, in: 0 });
      assert.equal(edit.hook, undefined);
      const beats = init.starter.shots[i].beats;
      assert.equal(beats.length, 4);
      for (const [index, beat] of beats.entries()) {
        const end = beats[index + 1]?.start ?? 10;
        assert.ok(end - beat.start >= 2 && end - beat.start <= 3);
        assert.ok(shot.prompt.includes(`${beat.start}–${end}s: ${beat.transition}.`));
        assert.ok(shot.prompt.includes(beat.camera));
        assert.ok(shot.prompt.includes(beat.sound));
      }
    }
    assert.match(continuation.prompt, /furniture, background, lighting and props/);
    assert.doesNotMatch(continuation.prompt, /handheld|sunbeams|Setting:|Camera:/);
    assert.ok(continuation.prompt.includes(init.starter.shots[1].action));
    assert.ok(continuation.prompt.includes(init.starter.shots[1].audio));
    assert.equal(JSON.parse(await readFile(compiled.editPath)).upscale.engine, 'flow720');
    assert.ok(queue.shots[0].references.length <= 3);
    assert.ok(queue.shots[0].references.every((ref) => existsSync(ref)));
    assert.match(queue.shots[0].prompt, /Chihuahua/);
    assert.match(queue.shots[0].prompt, /Rottweiler/);
    assert.match(queue.shots[0].prompt, /Strict size contrast/);

    // Recompiling without --overwrite-edit preserves existing edit.json tweaks.
    await writeFile(compiled.editPath, '{"custom":true}\n');
    const recompiled = await compileEpisode(dir);
    assert.equal(recompiled.wroteEdit, false);
    assert.equal(await readFile(compiled.editPath, 'utf8'), '{"custom":true}\n');
  });
});

test('incomplete direction cannot replace a queue and legacy shots keep their defaults', async () => {
  await withTempDir(async dir => {
    const init = await initEpisode(dir, 'Basket');
    await directEpisode(init);
    const { starter, shotsPath } = init;
    starter.shots[1].beats[2].action = 'TODO: finish the gag';
    await writeFile(shotsPath, JSON.stringify(starter));
    await assert.rejects(() => compileEpisode(dir), /TODO directions in shot_02/);
    assert.equal(existsSync(join(dir, 'flow-queue.json')), false);
    delete starter.continuity;
    for (const shot of starter.shots) delete shot.beats;
    await writeFile(shotsPath, JSON.stringify(starter));
    const { queue } = await compileEpisode(dir);
    assert.match(queue.shots[0].prompt, /no collar/);
    assert.match(queue.shots[1].prompt, /Lock the camera/);
  });
});

test('flow-runner dry-run skips already downloaded clips and rejects non-Flow URLs', async () => {
  await withTempDir(async (dir) => {
    await directEpisode(await initEpisode(dir, 'Tiny bed standoff'));
    await compileEpisode(dir);
    await writeFile(join(dir, 'clips', 'shot_01.mp4'), Buffer.from('existing'));

    const dry = await runAssistedQueue(dir, { dryRun: true });
    assert.equal(dry.dryRun, true);
    assert.equal(dry.generation.resolution, '360p');
    assert.equal(dry.items.length, 2);
    assert.equal(dry.items[0].skip, true);
    assert.equal(dry.items[0].status, 'downloaded');
    assert.equal(dry.items[0].downloadResolution, '720p Upscaled');
    assert.equal(dry.pendingCount, 1);

    assert.equal(assertFlowProjectUrl('https://flow.google.com/project/abc'), 'https://flow.google.com/project/abc');
    assert.throws(() => assertFlowProjectUrl('https://example.com/project/abc'), /flow\.google\.com/);
    assert.throws(() => assertFlowProjectUrl('not-a-url'), /Invalid Flow project URL/);
  });
});

test('paired GPU export preserves last frame, cut order and 600 frames', {
  skip: process.env.PAWVERSE_GPU_TEST !== '1',
}, async () => {
  const { runCommand, editEpisode } = await import('./edit.mjs');
  const { extractStartFrame } = await import('./flow-runner.mjs');
  await withTempDir(async dir => {
    const { starter, shotsPath } = await initEpisode(dir, 'test');
    delete starter.downloadResolution;
    delete starter.continuity;
    for (const shot of starter.shots) delete shot.beats;
    await writeFile(shotsPath, JSON.stringify(starter));
    const { queue } = await compileEpisode(dir);
    const [a, b] = queue.shots.map(s => join(dir, s.outputFile));
    const frame = join(dir, 'start.png');
    const make = (filter, file) => runCommand('ffmpeg', ['-v', 'error', '-f', 'lavfi',
      '-i', filter, '-c:v', 'libx264', '-crf', '0', file]);
    await make("color=blue:s=360x640:r=30:d=10,drawbox=color=red:t=fill:enable='eq(n,299)'", a);
    await make('color=green:s=360x640:r=30:d=10', b);
    await extractStartFrame(a, frame);
    const { report } = await editEpisode(dir);
    assert.equal(report.resolution, '1080x1920');
    assert.equal(report.upscaler, 'realesrgan-x4plus');
    const { stdout } = await runCommand('ffprobe', ['-v', 'error', '-select_streams', 'v',
      '-show_entries', 'stream=nb_frames', '-of', 'csv=p=0', report.outputPath]);
    assert.equal(Number(stdout), 600);
    const colors = async (file, filter, name) => {
      const raw = join(dir, name);
      await runCommand('ffmpeg', ['-v', 'error', '-i', file, '-vf', filter + ',scale=1:1',
        '-fps_mode', 'passthrough', '-pix_fmt', 'rgb24', '-f', 'rawvideo', raw]);
      const bytes = await readFile(raw);
      const result = [];
      for (let i = 0; i < bytes.length; i += 3) {
        const rgb = [...bytes.subarray(i, i + 3)];
        result.push('RGB'[rgb.indexOf(Math.max(...rgb))]);
      }
      return result.join('');
    };
    assert.equal(await colors(frame, 'null', 'frame.raw'), 'R');
    assert.equal(await colors(report.outputPath, "select='between(n,298,300)'", 'cut.raw'), 'BRG');
  });
});
