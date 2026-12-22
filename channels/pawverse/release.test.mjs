import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { editEpisode, runCommand } from './edit.mjs';
import { packageEpisode, uploadFacebookReel, validateReelSpecs } from './publish.mjs';
import { runPipeline } from './run.mjs';

async function withTempDir(fn) {
  const dir = await mkdtemp(join(tmpdir(), 'pawverse-release-'));
  try {
    await fn(dir);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

async function makeClip(path, { duration = 4.0, width = 360, height = 640 } = {}) {
  await runCommand('ffmpeg', [
    '-y', '-hide_banner', '-loglevel', 'error',
    '-f', 'lavfi', '-i', `color=c=0x334455:s=${width}x${height}:r=24:d=${duration}`,
    '-f', 'lavfi', '-i', `sine=frequency=440:sample_rate=48000:duration=${duration}`,
    '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p',
    '-c:a', 'aac', '-ac', '2', '-ar', '48000',
    path,
  ]);
}

test('validateReelSpecs enforces Facebook Reels aspect, resolution, audio, and duration', () => {
  assert.equal(validateReelSpecs({ hasVideo: true, hasAudio: true, width: 1080, height: 1920, duration: 15 }).ok, true);
  assert.equal(validateReelSpecs({ hasVideo: true, hasAudio: true, width: 360, height: 640, duration: 15 }).ok, false);
  assert.equal(validateReelSpecs({ hasVideo: true, hasAudio: true, width: 1920, height: 1080, duration: 15 }).ok, false);
  assert.equal(validateReelSpecs({ hasVideo: true, hasAudio: false, width: 1080, height: 1920, duration: 15 }).ok, false);
  assert.equal(validateReelSpecs({ hasVideo: true, hasAudio: true, width: 1080, height: 1920, duration: 120 }).ok, false);
});

test('packageEpisode extracts cover.jpg, builds release.json, and preserves custom captions', async () => {
  await withTempDir(async (dir) => {
    await makeClip(join(dir, 'original.mp4'), { duration: 4.0 });
    await editEpisode(dir);

    const pkg = await packageEpisode(dir, { coverAt: 2.2 });
    assert.ok(existsSync(pkg.coverPath));
    assert.ok(existsSync(pkg.releasePath));
    assert.equal(pkg.release.platform, 'facebook-reels');
    assert.equal(pkg.release.videoState, 'DRAFT');
    assert.equal(pkg.release.coverAtSeconds, 2.2);
    assert.match(pkg.release.description, /#Pawverse/);

    // Re-packaging without --overwrite-release keeps custom caption/hashtags.
    const edited = { ...pkg.release, title: 'Custom Title', description: 'Custom caption #Pawverse' };
    await writeFile(pkg.releasePath, `${JSON.stringify(edited, null, 2)}\n`);
    const re = await packageEpisode(dir);
    assert.equal(re.release.title, 'Custom Title');
    assert.equal(re.release.description, 'Custom caption #Pawverse');
  });
});

test('uploadFacebookReel supports dry-run and executes 3-phase DRAFT & SCHEDULED uploads without leaking secrets', async () => {
  await withTempDir(async (dir) => {
    await makeClip(join(dir, 'original.mp4'), { duration: 4.0 });
    await editEpisode(dir);
    await packageEpisode(dir);

    const dry = await uploadFacebookReel(dir, {
      dryRun: true,
      pageId: '12345',
      pageToken: 'secret-token-should-not-leak',
    });
    assert.equal(dry.dryRun, true);
    assert.equal(dry.credentialsConfigured, true);
    assert.equal(dry.videoState, 'DRAFT');
    assert.equal(dry.isAiGenerated, true);
    assert.doesNotMatch(JSON.stringify(dry), /secret-token-should-not-leak/);

    // Missing credentials fail cleanly with actionable message.
    await assert.rejects(
      () => uploadFacebookReel(dir, { pageId: '', pageToken: '' }),
      /PAWVERSE_FB_PAGE_ID/,
    );

    // Mocked 3-phase Meta Graph API upload.
    const calls = [];
    const mockFetch = async (url, init) => {
      calls.push({ url, method: init.method, headers: init.headers, body: init.body });
      if (calls.length === 1) {
        return new Response(JSON.stringify({ video_id: '999888', upload_url: 'https://rupload.facebook.com/video-upload/v22.0/999888' }), { status: 200 });
      }
      if (calls.length === 2) {
        return new Response(JSON.stringify({ status: 'complete' }), { status: 200 });
      }
      return new Response(JSON.stringify({ success: true }), { status: 200 });
    };

    const futureUnix = Math.floor(Date.now() / 1000) + 3600;
    const up = await uploadFacebookReel(dir, {
      pageId: '12345',
      pageToken: 'secret-token-should-not-leak',
      videoState: 'SCHEDULED',
      schedule: futureUnix,
      fetchImpl: mockFetch,
    });
    assert.equal(calls.length, 3);
    assert.match(calls[0].url, /\/v22\.0\/12345\/video_reels$/);
    assert.equal(calls[0].body.get('upload_phase'), 'start');
    assert.equal(calls[1].url, 'https://rupload.facebook.com/video-upload/v22.0/999888');
    assert.equal(calls[1].headers.Authorization, 'OAuth secret-token-should-not-leak');
    assert.equal(calls[1].headers.offset, '0');
    assert.equal(calls[2].body.get('upload_phase'), 'finish');
    assert.equal(calls[2].body.get('video_id'), '999888');
    assert.equal(calls[2].body.get('video_state'), 'SCHEDULED');
    assert.equal(calls[2].body.get('is_ai_generated'), 'true');
    assert.equal(calls[2].body.get('scheduled_publish_time'), String(futureUnix));

    const saved = await readFile(up.reportPath, 'utf8');
    assert.doesNotMatch(saved, /secret-token-should-not-leak/);
    assert.equal(up.report.videoId, '999888');
  });
});

test('runPipeline --skip-flow runs edit + package end-to-end', async () => {
  await withTempDir(async (dir) => {
    await makeClip(join(dir, 'original.mp4'), { duration: 3.5 });
    const res = await runPipeline(dir, { skipFlow: true });
    assert.equal(res.stages.flow.status, 'skipped');
    assert.equal(res.stages.edit.status, 'done');
    assert.equal(res.stages.package.status, 'done');
    assert.equal(res.stages.upload.status, 'skipped');
    assert.ok(existsSync(join(dir, 'final.mp4')));
    assert.ok(existsSync(join(dir, 'cover.jpg')));
    assert.ok(existsSync(join(dir, 'release.json')));
  });
});
