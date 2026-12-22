import { createHash } from 'node:crypto';
import { createReadStream, existsSync } from 'node:fs';
import { readFile, rename, rm, stat, writeFile, mkdtemp } from 'node:fs/promises';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { probeMedia, runCommand } from './edit.mjs';

const MODULE_DIR = dirname(fileURLToPath(import.meta.url));
const DEFAULT_CONFIG_PATH = join(MODULE_DIR, 'config.json');
const DEFAULT_GRAPH_VERSION = 'v22.0';
const DEFAULT_HASHTAGS = ['#Pawverse', '#Chihuahua', '#Rottweiler', '#FunnyDogs', '#DogComedy'];
const VALID_VIDEO_STATES = new Set(['DRAFT', 'SCHEDULED', 'PUBLISHED']);

async function sha256File(filePath) {
  const hash = createHash('sha256');
  await new Promise((res, rej) => {
    const stream = createReadStream(filePath);
    stream.on('data', (chunk) => hash.update(chunk));
    stream.on('end', res);
    stream.on('error', rej);
  });
  return hash.digest('hex');
}

function titleFromFolder(episodeDir) {
  const raw = basename(episodeDir).replace(/^\d+[-_]?/, '').replace(/[-_]+/g, ' ').trim();
  if (!raw) return 'Pawverse Skit';
  return raw.replace(/\b\w/g, (c) => c.toUpperCase());
}

export function validateReelSpecs(meta) {
  const issues = [];
  if (!meta.hasVideo) issues.push('Missing video stream');
  if (!meta.hasAudio) issues.push('Missing audio stream');
  if (meta.width < 540 || meta.height < 960) {
    issues.push(`Resolution ${meta.width}x${meta.height} is below Facebook Reels minimum (540x960)`);
  }
  const ratio = meta.width / Math.max(1, meta.height);
  if (Math.abs(ratio - 9 / 16) > 0.04) {
    issues.push(`Aspect ratio ${ratio.toFixed(3)} is not 9:16`);
  }
  if (meta.duration < 3 || meta.duration > 90) {
    issues.push(`Duration ${meta.duration.toFixed(2)}s is outside Facebook Reels range (3–90s)`);
  }
  return { ok: issues.length === 0, issues };
}

function buildCaption(title, hashtags) {
  const tags = (hashtags ?? DEFAULT_HASHTAGS).map((t) => (t.startsWith('#') ? t : `#${t}`)).join(' ');
  return `${title}\n\n${tags}`.trim();
}

export async function packageEpisode(episodeDir, {
  videoFile = 'final.mp4',
  coverAt,
  overwriteRelease = false,
  hashtags = DEFAULT_HASHTAGS,
  configPath = DEFAULT_CONFIG_PATH,
} = {}) {
  const absDir = resolve(episodeDir);
  const config = JSON.parse(await readFile(configPath, 'utf8'));
  const videoPath = resolve(absDir, videoFile);
  if (!existsSync(videoPath)) {
    throw new Error(`Missing rendered video: ${videoPath} (run edit.mjs first)`);
  }

  const meta = await probeMedia(videoPath);
  const check = validateReelSpecs(meta);
  if (!check.ok) {
    throw new Error(`Video does not meet Facebook Reels specs: ${check.issues.join('; ')}`);
  }

  const coverSeconds = coverAt !== undefined
    ? Math.max(0, Math.min(Number(coverAt), Math.max(0, meta.duration - 0.1)))
    : Number((meta.duration * 0.65).toFixed(2));
  if (!Number.isFinite(coverSeconds)) {
    throw new Error(`Invalid --cover-at timestamp: ${coverAt}`);
  }

  const coverPath = join(absDir, 'cover.jpg');
  const tempDir = await mkdtemp(join(absDir, '.pawverse-pkg-'));
  try {
    const tempCover = join(tempDir, 'cover.jpg');
    await runCommand('ffmpeg', [
      '-y', '-hide_banner', '-loglevel', 'error',
      '-ss', coverSeconds.toFixed(3),
      '-i', videoPath,
      '-frames:v', '1',
      '-q:v', '2',
      tempCover,
    ]);
    await rename(tempCover, coverPath);
  } finally {
    await rm(tempDir, { recursive: true, force: true });
  }

  const releasePath = join(absDir, 'release.json');
  const shotsPath = join(absDir, 'shots.json');
  const shots = existsSync(shotsPath) ? JSON.parse(await readFile(shotsPath, 'utf8')) : null;
  const videoSha256 = await sha256File(videoPath);

  let release;
  if (existsSync(releasePath) && !overwriteRelease) {
    const existing = JSON.parse(await readFile(releasePath, 'utf8'));
    release = {
      ...existing,
      platform: config.platform ?? 'facebook-reels',
      videoPath,
      videoSha256,
      durationSeconds: Number(meta.duration.toFixed(3)),
      resolution: `${meta.width}x${meta.height}`,
      fps: Number(meta.fps.toFixed(2)),
      coverPath,
      coverAtSeconds: coverSeconds,
      packagedAt: new Date().toISOString(),
    };
  } else {
    const title = shots?.hook?.text?.trim() || shots?.title?.trim() || titleFromFolder(absDir);
    release = {
      channel: config.channel,
      platform: config.platform ?? 'facebook-reels',
      episodeDir: absDir,
      videoPath,
      videoSha256,
      durationSeconds: Number(meta.duration.toFixed(3)),
      resolution: `${meta.width}x${meta.height}`,
      fps: Number(meta.fps.toFixed(2)),
      sizeBytes: meta.sizeBytes,
      coverPath,
      coverAtSeconds: coverSeconds,
      title,
      hashtags,
      description: buildCaption(title, hashtags),
      videoState: 'DRAFT',
      packagedAt: new Date().toISOString(),
    };
  }

  await writeFile(releasePath, `${JSON.stringify(release, null, 2)}\n`, 'utf8');
  return { releasePath, coverPath, release };
}

function parseScheduleTimestamp(raw) {
  if (raw === undefined || raw === null || raw === '') return undefined;
  const num = Number(raw);
  const unix = Number.isFinite(num) ? Math.floor(num) : Math.floor(Date.parse(String(raw)) / 1000);
  if (!Number.isFinite(unix)) {
    throw new Error(`Invalid --schedule timestamp: ${raw}`);
  }
  const now = Math.floor(Date.now() / 1000);
  if (unix <= now + 60) {
    throw new Error(`Scheduled publish time must be in the future (got ${unix}, now ${now})`);
  }
  return unix;
}

export async function uploadFacebookReel(episodeDir, {
  pageId = process.env.PAWVERSE_FB_PAGE_ID,
  pageToken = process.env.PAWVERSE_FB_PAGE_TOKEN,
  graphVersion = process.env.PAWVERSE_FB_GRAPH_VERSION ?? DEFAULT_GRAPH_VERSION,
  videoState,
  schedule,
  dryRun = false,
  fetchImpl = globalThis.fetch,
} = {}) {
  const absDir = resolve(episodeDir);
  const releasePath = join(absDir, 'release.json');
  const { release } = existsSync(releasePath)
    ? { release: JSON.parse(await readFile(releasePath, 'utf8')) }
    : await packageEpisode(absDir);

  if (!existsSync(release.videoPath)) {
    throw new Error(`Video not found: ${release.videoPath}`);
  }
  const targetState = String(videoState ?? release.videoState ?? 'DRAFT').toUpperCase();
  if (!VALID_VIDEO_STATES.has(targetState)) {
    throw new Error(`Invalid videoState "${targetState}" (expected DRAFT, SCHEDULED, or PUBLISHED)`);
  }
  const scheduledPublishTime = targetState === 'SCHEDULED'
    ? parseScheduleTimestamp(schedule ?? release.scheduledPublishTime)
    : undefined;
  if (targetState === 'SCHEDULED' && !scheduledPublishTime) {
    throw new Error('videoState=SCHEDULED requires --schedule <ISO-date or unix-seconds>');
  }

  const fileStat = await stat(release.videoPath);
  const safePageId = pageId || '<PAWVERSE_FB_PAGE_ID>';
  const startUrl = `https://graph.facebook.com/${graphVersion}/${safePageId}/video_reels`;

  if (dryRun) {
    return {
      dryRun: true,
      platform: 'facebook-reels',
      startUrl,
      videoPath: release.videoPath,
      fileSizeBytes: fileStat.size,
      videoState: targetState,
      isAiGenerated: true,
      scheduledPublishTime: scheduledPublishTime ?? null,
      title: release.title,
      description: release.description,
      coverPath: release.coverPath,
      credentialsConfigured: Boolean(pageId && pageToken),
    };
  }

  if (!pageId || !pageToken) {
    throw new Error('Missing PAWVERSE_FB_PAGE_ID or PAWVERSE_FB_PAGE_TOKEN environment variables');
  }

  // Phase 1: Initialize upload session
  const startBody = new URLSearchParams({
    access_token: pageToken,
    upload_phase: 'start',
  });
  const startRes = await fetchImpl(startUrl, { method: 'POST', body: startBody });
  const startJson = await startRes.json();
  if (!startRes.ok || !startJson.video_id || !startJson.upload_url) {
    throw new Error(`Meta start phase failed (${startRes.status}): ${JSON.stringify(startJson)}`);
  }

  // Phase 2: Binary upload to rupload endpoint
  const videoBytes = await readFile(release.videoPath);
  const uploadRes = await fetchImpl(startJson.upload_url, {
    method: 'POST',
    headers: {
      Authorization: `OAuth ${pageToken}`,
      offset: '0',
      file_size: String(videoBytes.byteLength),
    },
    body: videoBytes,
  });
  const uploadJson = await uploadRes.json().catch(() => ({}));
  if (!uploadRes.ok) {
    throw new Error(`Meta upload phase failed (${uploadRes.status}): ${JSON.stringify(uploadJson)}`);
  }

  // Phase 3: Finish upload and persist state (DRAFT by default)
  const finishParams = {
    access_token: pageToken,
    upload_phase: 'finish',
    video_id: startJson.video_id,
    video_state: targetState,
    is_ai_generated: 'true',
    title: release.title ?? '',
    description: release.description ?? '',
  };
  if (scheduledPublishTime) {
    finishParams.scheduled_publish_time = String(scheduledPublishTime);
  }
  const finishRes = await fetchImpl(startUrl, {
    method: 'POST',
    body: new URLSearchParams(finishParams),
  });
  const finishJson = await finishRes.json();
  if (!finishRes.ok || finishJson.success === false) {
    throw new Error(`Meta finish phase failed (${finishRes.status}): ${JSON.stringify(finishJson)}`);
  }

  const report = {
    platform: 'facebook-reels',
    pageId,
    videoId: startJson.video_id,
    videoState: targetState,
    isAiGenerated: true,
    scheduledPublishTime: scheduledPublishTime ?? null,
    videoSha256: release.videoSha256,
    uploadedAt: new Date().toISOString(),
  };
  const reportPath = join(absDir, 'upload-report.json');
  await writeFile(reportPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
  return { dryRun: false, reportPath, report };
}

function parseCliArgs(argv) {
  const args = {
    episodeDir: null,
    coverAt: undefined,
    overwriteRelease: false,
    upload: false,
    dryRun: false,
    videoState: undefined,
    schedule: undefined,
    help: false,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === '--cover-at') args.coverAt = argv[++i];
    else if (token === '--overwrite-release') args.overwriteRelease = true;
    else if (token === '--upload') args.upload = true;
    else if (token === '--dry-run') args.dryRun = true;
    else if (token === '--state') args.videoState = argv[++i];
    else if (token === '--schedule') args.schedule = argv[++i];
    else if (token === '--help' || token === '-h') args.help = true;
    else if (!args.episodeDir) args.episodeDir = token;
    else throw new Error(`Unexpected argument: ${token}`);
  }
  return args;
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  try {
    const cli = parseCliArgs(process.argv.slice(2));
    if (cli.help || !cli.episodeDir) {
      console.log(
        'Usage:\n' +
        '  node channels/pawverse/publish.mjs <episode-dir> [--cover-at seconds] [--overwrite-release]\n' +
        '  node channels/pawverse/publish.mjs <episode-dir> --upload [--dry-run] [--state DRAFT|SCHEDULED|PUBLISHED] [--schedule ISO]',
      );
      process.exit(cli.help ? 0 : 1);
    }
    if (cli.upload) {
      const res = await uploadFacebookReel(cli.episodeDir, {
        dryRun: cli.dryRun,
        videoState: cli.videoState,
        schedule: cli.schedule,
      });
      console.log(JSON.stringify(res, null, 2));
    } else {
      const res = await packageEpisode(cli.episodeDir, {
        coverAt: cli.coverAt,
        overwriteRelease: cli.overwriteRelease,
      });
      console.log(JSON.stringify(res.release, null, 2));
    }
  } catch (err) {
    console.error(`pawverse publish failed: ${err.message}`);
    process.exit(1);
  }
}
