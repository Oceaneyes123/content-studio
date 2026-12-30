import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { fileURLToPath } from 'node:url';
import { downloadOriginal } from './download.mjs';
import { editEpisode, runCommand, validateSource } from './edit.mjs';

const FLOW_ORIGIN = 'https://flow.google.com';

export function assertFlowProjectUrl(url) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error(`Invalid Flow project URL: ${url}`);
  }
  if (parsed.origin !== FLOW_ORIGIN) {
    throw new Error(`Expected a ${FLOW_ORIGIN} URL, got ${parsed.origin}`);
  }
  return parsed.toString();
}

export async function loadQueue(episodeDir) {
  const absDir = resolve(episodeDir);
  const queuePath = join(absDir, 'flow-queue.json');
  if (!existsSync(queuePath)) {
    throw new Error(`Missing flow-queue.json in ${absDir} (run compile.mjs first)`);
  }
  const queue = JSON.parse(await readFile(queuePath, 'utf8'));
  if (!Array.isArray(queue.shots) || queue.shots.length === 0) {
    throw new Error('flow-queue.json must contain a non-empty "shots" array');
  }
  return { absDir, queuePath, queue };
}

export async function loadState(episodeDir) {
  const statePath = join(resolve(episodeDir), 'flow-state.json');
  if (!existsSync(statePath)) return { statePath, state: { shots: {} } };
  return { statePath, state: JSON.parse(await readFile(statePath, 'utf8')) };
}

async function saveState(statePath, state) {
  state.updatedAt = new Date().toISOString();
  await writeFile(statePath, `${JSON.stringify(state, null, 2)}\n`, 'utf8');
}

export function planQueueWork(absDir, queue, state) {
  const items = queue.shots.map((shot) => {
    const absOutput = resolve(absDir, shot.outputFile);
    const fileExists = existsSync(absOutput);
    const status = fileExists ? 'downloaded' : (state.shots?.[shot.id]?.status ?? 'pending');
    return {
      ...shot,
      absOutput,
      fileExists,
      status,
      skip: fileExists,
    };
  });
  return items;
}

async function connectPlaywright({ cdpUrl, userDataDir }) {
  const { chromium } = await import('../../dashboard/node_modules/playwright/index.mjs');
  if (cdpUrl) {
    const browser = await chromium.connectOverCDP(cdpUrl);
    const context = browser.contexts()[0] ?? await browser.newContext({ acceptDownloads: true });
    const page = context.pages().find((p) => p.url().startsWith(FLOW_ORIGIN)) ?? await context.newPage();
    return {
      page,
      close: async () => {
        // Disconnect cleanly without closing the user's Chrome session.
        await browser.close().catch(() => {});
      },
    };
  }
  const profileDir = resolve(userDataDir ?? join(process.env.LOCALAPPDATA ?? '.', 'pawverse-flow-profile'));
  await mkdir(profileDir, { recursive: true });
  const context = await chromium.launchPersistentContext(profileDir, {
    channel: 'chrome',
    headless: false,
    acceptDownloads: true,
  });
  const page = context.pages()[0] ?? await context.newPage();
  return {
    page,
    close: async () => {
      await context.close().catch(() => {});
    },
  };
}

async function tryPrefillPrompt(page, promptText) {
  try {
    const box = page.locator('textarea, [contenteditable="true"][role="textbox"]').first();
    if (await box.isVisible({ timeout: 2000 })) {
      await box.click();
      await box.fill(promptText);
      return true;
    }
  } catch {
    // Selector drift in Flow UI falls back cleanly to manual copy/paste.
  }
  return false;
}

async function runDownloadOnly({ absDir, queue, statePath, state, shotId, title, projectUrl, cdpUrl, userDataDir, autoEdit }) {
  const shot = queue.shots.find((s) => s.id === shotId);
  if (!shot) throw new Error(`Shot "${shotId}" not found in flow-queue.json`);
  const absOutput = resolve(absDir, shot.outputFile);
  if (existsSync(absOutput)) {
    console.log(`Skipping ${shot.id}: ${absOutput} already exists.`);
    return;
  }
  const safeUrl = assertFlowProjectUrl(projectUrl);
  const resolution = queue.downloadResolution ?? shot.generation?.resolution ?? queue.generation?.resolution ?? '360p';

  const session = await connectPlaywright({ cdpUrl, userDataDir });
  try {
    if (!session.page.url().startsWith(FLOW_ORIGIN)) {
      await session.page.goto(safeUrl, { waitUntil: 'domcontentloaded' });
    }
    if (new URL(session.page.url()).origin !== FLOW_ORIGIN) {
      throw new Error(`Not signed in to Flow (current origin: ${new URL(session.page.url()).origin}). Sign in manually in Chrome and re-run.`);
    }
    await mkdir(dirname(absOutput), { recursive: true });
    await downloadOriginal(session.page, title, absOutput, { resolution });
    if (queue.shots[1]?.startFrameFrom === shot.outputFile) {
      await extractStartFrame(absOutput, join(absDir, 'start-frame.png'));
    }
    state.shots[shot.id] = { status: 'downloaded', title, resolution, outputFile: shot.outputFile, downloadedAt: new Date().toISOString() };
    await saveState(statePath, state);
    console.log(`Downloaded ${shot.id} (${resolution}) -> ${absOutput}`);
  } finally {
    await session.close();
  }

  if (autoEdit && planQueueWork(absDir, queue, state).every((i) => i.fileExists)) {
    await editEpisode(absDir);
  }
}

export async function extractStartFrame(source, target) {
  await validateSource(source, [360, 720]);
  await runCommand('ffmpeg', ['-v', 'error', '-xerror', '-y', '-i', source,
    '-an', '-fps_mode', 'passthrough', '-update', '1', target]);
  if (!existsSync(target)) throw new Error('No start frame decoded');
}

export async function runAssistedQueue(episodeDir, options = {}) {
  const { absDir, queue } = await loadQueue(episodeDir);
  const { statePath, state } = await loadState(absDir);
  const items = planQueueWork(absDir, queue, state);

  if (options.dryRun) {
    return {
      dryRun: true,
      episodeDir: absDir,
      generation: queue.generation,
      pendingCount: items.filter((i) => !i.skip).length,
      items: items.map((i) => ({
        id: i.id,
        status: i.status,
        skip: i.skip,
        resolution: i.generation?.resolution ?? queue.generation?.resolution,
        model: i.generation?.model ?? queue.generation?.model,
        outputFile: i.outputFile,
        flowTitle: i.flowTitle,
        downloadResolution: queue.downloadResolution,
        duration: i.durationHint,
        startFrameFrom: i.startFrameFrom,
        references: i.references,
        prompt: i.prompt,
      })),
    };
  }

  if (options.downloadOnly) {
    if (!options.shotId || !options.title || !options.projectUrl) {
      throw new Error('--download-only requires --shot, --title, and --project-url');
    }
    await runDownloadOnly({ absDir, queue, statePath, state, ...options });
    return { dryRun: false, downloadOnly: true };
  }

  const pending = items.filter((i) => !i.skip);
  if (pending.length === 0) {
    console.log('All shots already downloaded in clips/.');
    if (options.autoEdit) {
      const res = await editEpisode(absDir);
      console.log(`Auto-edited final video -> ${res.report.outputPath}`);
    }
    return { dryRun: false, downloaded: 0, skipped: items.length };
  }

  if (!options.projectUrl) {
    throw new Error('Missing --project-url https://flow.google.com/project/...');
  }
  const safeUrl = assertFlowProjectUrl(options.projectUrl);

  const session = await connectPlaywright({ cdpUrl: options.cdpUrl, userDataDir: options.userDataDir });
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  let downloaded = 0;

  try {
    if (!session.page.url().startsWith(FLOW_ORIGIN)) {
      await session.page.goto(safeUrl, { waitUntil: 'domcontentloaded' });
    }
    if (new URL(session.page.url()).origin !== FLOW_ORIGIN) {
      await rl.question(`Sign in to Google Flow in the open Chrome window, open your project (${safeUrl}), then press Enter... `);
    }
    if (new URL(session.page.url()).origin !== FLOW_ORIGIN) {
      throw new Error(`Still not on ${FLOW_ORIGIN}. Aborting cleanly.`);
    }

    for (const shot of pending) {
      const model = shot.generation?.model ?? queue.generation?.model ?? 'omni-1.2';
      const resolution = shot.generation?.resolution ?? queue.generation?.resolution ?? '360p';
      const aspectRatio = shot.generation?.aspectRatio ?? queue.generation?.aspectRatio ?? '9:16';

      console.log(`\n=== ${shot.id} (${model} | ${resolution} | ${aspectRatio}) ===`);
      console.log(`Reference images (${shot.references.length}):`);
      for (const ref of shot.references) console.log(`  - ${ref}`);
      console.log(`Prompt:\n  ${shot.prompt}\n`);

      console.log('Set length to ' + shot.durationHint + ' seconds, one output.');
      if (shot.startFrameFrom) {
        const source = resolve(absDir, shot.startFrameFrom);
        if (!existsSync(source)) break;
        const frame = join(absDir, 'start-frame.png');
        await extractStartFrame(source, frame);
        console.log('Use Flow Save frame > Animate on the last frame, or attach this START FRAME: ' + frame);
        const ready = await rl.question('Check A against the opening positions above. Verify the Start thumbnail, cast, accessories, screen sides, complete props and paw support. Type yes to continue, or stop to revise and recompile: ');
        if (ready.trim().toLowerCase() !== 'yes') break;
      }
      const prefilled = await tryPrefillPrompt(session.page, shot.prompt);
      console.log(prefilled ? 'Prompt box pre-filled in Flow.' : 'Paste the prompt above into Flow.');
      console.log(shot.startFrameFrom ? 'Use only the verified start frame.' : 'Attach the listed reference images.');
      console.log('Verify Omni 1.2 + 360p + 9:16, then click Generate.');

      console.log('Review before accepting: check limbs, contact, prop identity and audio across cuts. Reject floating objects or an unclear cause and effect.');
      console.log(shot.startFrameFrom ? 'Check the opening match and visible payoff through the last frame.' : 'Check the handoff frame shows the evidence needed by the next clip.');
      const answer = (await rl.question(`For an accepted take, enter the exact Flow clip title (Enter for "${shot.flowTitle}", or "s" to skip, "q" to quit): `)).trim();
      if (answer.toLowerCase() === 'q') break;
      if (answer.toLowerCase() === 's') {
        state.shots[shot.id] = { status: 'skipped', updatedAt: new Date().toISOString() };
        await saveState(statePath, state);
        continue;
      }
      const clipTitle = answer || shot.flowTitle;
      await mkdir(dirname(shot.absOutput), { recursive: true });
      const downloadResolution = queue.downloadResolution ?? resolution;
      await downloadOriginal(session.page, clipTitle, shot.absOutput, { resolution: downloadResolution });
      state.shots[shot.id] = {
        status: 'downloaded',
        title: clipTitle,
        model,
        resolution: downloadResolution,
        outputFile: shot.outputFile,
        downloadedAt: new Date().toISOString(),
      };
      await saveState(statePath, state);
      downloaded += 1;
      console.log(`Saved ${shot.id} (${downloadResolution}) -> ${shot.absOutput}`);
    }
  } finally {
    rl.close();
    await session.close();
  }

  const remaining = planQueueWork(absDir, queue, state).filter((i) => !i.fileExists).length;
  if (remaining === 0 && options.autoEdit) {
    const res = await editEpisode(absDir);
    console.log(`\nAuto-edited final video -> ${res.report.outputPath}`);
  } else if (remaining === 0) {
    console.log(`\nAll shots downloaded. Run: node channels/pawverse/edit.mjs "${episodeDir}"`);
  }
  return { dryRun: false, downloaded, remaining };
}

function parseCliArgs(argv) {
  const args = {
    episodeDir: null,
    projectUrl: undefined,
    cdpUrl: undefined,
    userDataDir: undefined,
    dryRun: false,
    downloadOnly: false,
    shotId: undefined,
    title: undefined,
    autoEdit: false,
    help: false,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === '--project-url') args.projectUrl = argv[++i];
    else if (token === '--cdp-url') args.cdpUrl = argv[++i];
    else if (token === '--user-data-dir') args.userDataDir = argv[++i];
    else if (token === '--dry-run') args.dryRun = true;
    else if (token === '--download-only') args.downloadOnly = true;
    else if (token === '--shot') args.shotId = argv[++i];
    else if (token === '--title') args.title = argv[++i];
    else if (token === '--auto-edit') args.autoEdit = true;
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
        '  node channels/pawverse/flow-runner.mjs <episode-dir> --dry-run\n' +
        '  node channels/pawverse/flow-runner.mjs <episode-dir> --project-url https://flow.google.com/project/... [--cdp-url http://127.0.0.1:9222] [--auto-edit]\n' +
        '  node channels/pawverse/flow-runner.mjs <episode-dir> --download-only --shot shot_01 --title "Exact Title" --project-url https://flow.google.com/project/...',
      );
      process.exit(cli.help ? 0 : 1);
    }
    const result = await runAssistedQueue(cli.episodeDir, cli);
    if (result.dryRun) {
      console.log(JSON.stringify(result, null, 2));
    }
  } catch (err) {
    console.error(`pawverse flow-runner failed: ${err.message}`);
    process.exit(1);
  }
}
