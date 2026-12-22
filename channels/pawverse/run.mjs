import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compileEpisode } from './compile.mjs';
import { editEpisode } from './edit.mjs';
import { runAssistedQueue } from './flow-runner.mjs';
import { packageEpisode, uploadFacebookReel } from './publish.mjs';

export async function runPipeline(episodeDir, {
  projectUrl,
  cdpUrl,
  userDataDir,
  skipFlow = false,
  dryRun = false,
  uploadDraft = false,
  coverAt,
} = {}) {
  const absDir = resolve(episodeDir);
  const summary = {
    episodeDir: absDir,
    dryRun,
    stages: {},
  };

  // Stage 1: Compile shots.json -> flow-queue.json + starter edit.json
  const shotsPath = join(absDir, 'shots.json');
  const queuePath = join(absDir, 'flow-queue.json');
  if (existsSync(shotsPath)) {
    if (!dryRun) {
      const compiled = await compileEpisode(absDir);
      summary.stages.compile = { status: 'done', shotCount: compiled.queue.shots.length };
    } else {
      summary.stages.compile = { status: existsSync(queuePath) ? 'ready' : 'pending' };
    }
  } else {
    summary.stages.compile = { status: 'skipped', reason: 'no shots.json' };
  }

  // Stage 2: Assisted Google Flow queue (Omni 1.2, 360p, 9:16)
  if (skipFlow) {
    summary.stages.flow = { status: 'skipped', reason: '--skip-flow' };
  } else if (existsSync(queuePath)) {
    const flowRes = await runAssistedQueue(absDir, {
      dryRun,
      projectUrl,
      cdpUrl,
      userDataDir,
      autoEdit: false,
    });
    summary.stages.flow = dryRun
      ? { status: 'planned', pendingCount: flowRes.pendingCount, generation: flowRes.generation }
      : { status: flowRes.remaining === 0 ? 'done' : 'partial', downloaded: flowRes.downloaded, remaining: flowRes.remaining };
    if (!dryRun && flowRes.remaining > 0) {
      return { ...summary, haltedAt: 'flow' };
    }
  } else {
    summary.stages.flow = { status: 'skipped', reason: 'no flow-queue.json' };
  }

  // Stage 3: Auto-edit (1080x1920, 30fps, adaptive CAS, captions, ducked music, -14 LUFS)
  if (dryRun) {
    const hasVideo = existsSync(join(absDir, 'clips')) || existsSync(join(absDir, 'original.mp4'));
    summary.stages.edit = { status: hasVideo ? 'ready' : 'waiting-for-clips' };
  } else {
    const editRes = await editEpisode(absDir);
    summary.stages.edit = {
      status: 'done',
      outputPath: editRes.report.outputPath,
      durationSeconds: editRes.report.durationSeconds,
      resolution: editRes.report.resolution,
    };
  }

  // Stage 4: Facebook Reels packaging (cover.jpg + release.json)
  if (dryRun) {
    summary.stages.package = { status: existsSync(join(absDir, 'final.mp4')) ? 'ready' : 'waiting-for-final' };
  } else {
    const pkgRes = await packageEpisode(absDir, { coverAt });
    summary.stages.package = {
      status: 'done',
      coverPath: pkgRes.coverPath,
      releasePath: pkgRes.releasePath,
      title: pkgRes.release.title,
    };
  }

  // Stage 5: Optional Meta Graph API draft upload
  if (uploadDraft) {
    const upRes = await uploadFacebookReel(absDir, { dryRun, videoState: 'DRAFT' });
    summary.stages.upload = dryRun
      ? { status: 'planned', credentialsConfigured: upRes.credentialsConfigured, videoState: upRes.videoState }
      : { status: 'done', videoId: upRes.report.videoId, videoState: upRes.report.videoState };
  } else {
    summary.stages.upload = { status: 'skipped', reason: 'pass --upload-draft to push to Facebook Page' };
  }

  return summary;
}

function parseCliArgs(argv) {
  const args = {
    episodeDir: null,
    projectUrl: undefined,
    cdpUrl: undefined,
    userDataDir: undefined,
    skipFlow: false,
    dryRun: false,
    uploadDraft: false,
    coverAt: undefined,
    help: false,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === '--project-url') args.projectUrl = argv[++i];
    else if (token === '--cdp-url') args.cdpUrl = argv[++i];
    else if (token === '--user-data-dir') args.userDataDir = argv[++i];
    else if (token === '--skip-flow') args.skipFlow = true;
    else if (token === '--dry-run') args.dryRun = true;
    else if (token === '--upload-draft') args.uploadDraft = true;
    else if (token === '--cover-at') args.coverAt = argv[++i];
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
        '  node channels/pawverse/run.mjs <episode-dir> [--project-url URL] [--skip-flow] [--dry-run] [--upload-draft] [--cover-at seconds]',
      );
      process.exit(cli.help ? 0 : 1);
    }
    const result = await runPipeline(cli.episodeDir, cli);
    console.log(JSON.stringify(result, null, 2));
  } catch (err) {
    console.error(`pawverse run failed: ${err.message}`);
    process.exit(1);
  }
}
