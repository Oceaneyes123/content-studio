import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const MODULE_DIR = dirname(fileURLToPath(import.meta.url));
const DEFAULT_CONFIG_PATH = join(MODULE_DIR, 'config.json');
const DEFAULT_BIBLE_PATH = join(MODULE_DIR, 'bible', 'bible.json');
const MAX_REFERENCE_IMAGES = 3;

function slugify(text) {
  return String(text ?? 'episode')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40) || 'episode';
}

export async function initEpisode(episodeDir, idea, { biblePath = DEFAULT_BIBLE_PATH } = {}) {
  const absDir = resolve(episodeDir);
  const shotsPath = join(absDir, 'shots.json');
  if (existsSync(shotsPath)) {
    throw new Error(`shots.json already exists at ${shotsPath}`);
  }
  const bible = JSON.parse(await readFile(biblePath, 'utf8'));
  await mkdir(join(absDir, 'clips'), { recursive: true });

  const cleanIdea = String(idea ?? '').trim() || 'Chihuahua steals something absurd from Rottweiler';
  const starter = {
    title: cleanIdea,
    downloadResolution: '720p Upscaled',
    idea: cleanIdea,
    continuity: bible.continuityTemplate,
    shots: bible.beatTemplate.map((beat) => ({
      id: beat.id,
      role: beat.role,
      characters: beat.characters,
      set: beat.set,
      camera: beat.camera,
      beats: beat.beats,
      action: `TODO (${beat.role}): describe the physical comedy beat for "${cleanIdea}"`,
      audio: 'natural room tone, subtle paws and dog reactions, no music',
      durationHint: beat.durationHint,
      captions: [],
    })),
  };

  await writeFile(shotsPath, `${JSON.stringify(starter, null, 2)}\n`, 'utf8');
  return { episodeDir: absDir, shotsPath, starter };
}

function resolveBibleRef(bibleDir, relPath) {
  const absPath = resolve(MODULE_DIR, relPath);
  if (!existsSync(absPath)) {
    throw new Error(`Bible reference image not found: ${absPath} (from ${bibleDir})`);
  }
  return absPath;
}

export function compileShotPrompt(shot, bible, { continuation = false, continuity } = {}) {
  const charDescriptions = [];
  const refs = [];
  const seenRefs = new Set();

  const pushRef = (absPath) => {
    if (!seenRefs.has(absPath) && refs.length < MAX_REFERENCE_IMAGES) {
      seenRefs.add(absPath);
      refs.push(absPath);
    }
  };

  for (const key of shot.characters ?? []) {
    const ch = bible.characters[key];
    if (!ch) throw new Error(`Unknown character "${key}" in shot "${shot.id}"`);
    charDescriptions.push(`${ch.name}: ${ch.description}`);
    if (ch.referenceImage) pushRef(resolveBibleRef(MODULE_DIR, ch.referenceImage));
  }

  let setDescription = '';
  if (shot.set) {
    const set = bible.sets[shot.set];
    if (!set) throw new Error(`Unknown set "${shot.set}" in shot "${shot.id}"`);
    setDescription = set.description;
    if (set.referenceImage) pushRef(resolveBibleRef(MODULE_DIR, set.referenceImage));
  }

  for (const extraRef of shot.extraReferences ?? []) {
    pushRef(resolve(extraRef));
  }

  const beats = shot.beats;
  if (beats !== undefined) {
    const duration = Number(shot.durationHint);
    if (!Array.isArray(beats) || beats[0]?.start !== 0 || !Number.isFinite(duration)) {
      throw new Error('Start the storyboard at 0 seconds and specify a clip duration');
    }
    for (const [i, beat] of beats.entries()) {
      if (!Number.isFinite(beat?.start) || beat.start >= duration || (i && beat.start <= beats[i - 1].start)) {
        throw new Error('Beat times must increase within the clip');
      }
      if (![beat.action, beat.transition, beat.camera, beat.sound].every(v => typeof v === 'string' && v.trim())) {
        throw new Error('Each beat needs action, transition, camera and sound');
      }
    }
  }
  const visual = continuation ? [
    beats ? 'Match the supplied start frame exactly on frame one, then follow the timed edits.'
      : 'Animate the supplied start frame in place. Match its exact pose and composition on frame one.',
    ...(beats && shot.camera ? [`Framing after the match: ${shot.camera}.`] : []),
    ...(beats ? [
      'Preserve screen direction, eyelines, furniture, background, lighting and props. Only scripted changes and listed camera moves or cuts are allowed.',
    ] : [
      'Lock the camera, framing and perspective. Keep the same room, furniture, background, lighting and props.',
      'No cuts, zooms, new subjects, extra limbs, added objects or text. Only the scripted action may change poses, expressions, prop positions or lighting.',
    ]),
  ] : [
    beats ? 'Photorealistic vertical 9:16 sitcom. Natural dog anatomy. No titles, subtitles or watermarks.' : bible.style,
    shot.camera ? `Camera: ${shot.camera}.` : '',
    !continuity && charDescriptions.length ? `Subjects: ${charDescriptions.join('; ')}.` : '',
    charDescriptions.length > 1 ? bible.scaleRule : '',
    setDescription ? `Setting: ${setDescription}.` : '',
  ];
  const parts = [
    ...visual,
    ...(continuity ? [
      `Cast: ${continuity.cast}`,
      `Props: ${continuity.props}`,
      `Geography: ${continuity.geography}`,
      'Keep the same objects across cuts. Show weight on paws or a surface, contact before motion and support after release. Two forepaws and two hind legs per dog.',
      continuation ? `Opening positions: ${continuity.handoff}` : '',
    ] : []),
    'Keep each dog identical throughout every frame. Preserve breed, face, muzzle, ears, coat length, markings and relative size. Keep the exact clothing, colors, patterns and accessories. No added fur, headwear or wardrobe changes.',
    `Action: ${String(shot.action ?? '').trim()}.`,
    shot.audio ? `Audio: ${String(shot.audio).trim()}.` : '',
    ...(beats ? [
      'Generate the finished edited sequence in this single video. Execute every timed cut and camera movement on screen. Keep audio continuous across cuts. Preserve identities, prop ownership and geography.',
      ...beats.map((b, i) => `${b.start}–${beats[i + 1]?.start ?? shot.durationHint}s: ${b.transition}. ${b.camera}. ${b.action}. Sound: ${b.sound}.`),
      continuation ? 'Hold the final reaction.' : 'End on a stable, unobstructed frame for the continuation.',
      continuity && !continuation ? `Last frame: ${continuity.handoff}` : '',
      continuity && continuation ? `Visible payoff: ${continuity.payoff}` : '',
    ] : []),
    bible.negative ? `Avoid: ${bible.negative}.` : '',
  ].filter(Boolean);

  return {
    prompt: parts.join(' '),
    references: continuation ? [] : refs,
  };
}

export async function compileEpisode(episodeDir, {
  configPath = DEFAULT_CONFIG_PATH,
  biblePath = DEFAULT_BIBLE_PATH,
  overwriteEdit = false,
} = {}) {
  const absDir = resolve(episodeDir);
  const shotsPath = join(absDir, 'shots.json');
  if (!existsSync(shotsPath)) {
    throw new Error(`Missing shots.json in ${absDir} (run with --init first)`);
  }

  const config = JSON.parse(await readFile(configPath, 'utf8'));
  const bible = JSON.parse(await readFile(biblePath, 'utf8'));
  const episode = JSON.parse(await readFile(shotsPath, 'utf8'));
  if (!Array.isArray(episode.shots) || episode.shots.length === 0) {
    throw new Error('shots.json must contain a non-empty "shots" array');
  }

  await mkdir(join(absDir, 'clips'), { recursive: true });

  const compiledShots = [];
  const seenIds = new Set();
  const paired = episode.shots.length === 2 && episode.shots.every(s => Number(s.durationHint) === 10);
  const { continuity } = episode;
  if (continuity !== undefined) {
    if (!paired) throw new Error('Continuity requires two 10-second shots');
    for (const key of ['cast', 'props', 'geography', 'handoff', 'payoff']) {
      if (typeof continuity?.[key] !== 'string' || !continuity[key].trim() || /\bTODO\b/i.test(continuity[key])) {
        throw new Error(`Complete continuity.${key} in shots.json`);
      }
    }
  }
  for (let i = 0; i < episode.shots.length; i += 1) {
    const shot = episode.shots[i];
    const id = String(shot.id ?? `shot_${String(i + 1).padStart(2, '0')}`).trim();
    if (!id || seenIds.has(id)) {
      throw new Error(`Invalid or duplicate shot id: "${id}"`);
    }
    seenIds.add(id);
    if (!String(shot.action ?? '').trim()) {
      throw new Error(`Shot "${id}" is missing an action description`);
    }

    const continuation = paired && i === 1;
    if (continuity && !shot.beats?.length) throw new Error(`Add timed beats for ${id}`);
    const { prompt, references } = compileShotPrompt({ ...shot, id }, bible, { continuation, continuity });
    if (continuity && /\bTODO\b/i.test(prompt)) throw new Error(`Replace TODO directions in ${id}`);
    compiledShots.push({
      id,
      role: shot.role ?? null,
      outputFile: `clips/${id}.mp4`,
      flowTitle: shot.flowTitle ?? `${slugify(episode.title)}-${id}`,
      durationHint: Number(shot.durationHint ?? 4),
      prompt,
      ...(continuation ? { startFrameFrom: compiledShots[0].outputFile } : {}),
      references,
      generation: {
        provider: config.generation.provider,
        model: config.generation.model,
        resolution: config.generation.resolution,
        aspectRatio: config.generation.aspectRatio,
      },
      edit: {
        in: shot.in ?? 0,
        out: shot.out ?? null,
        zoom: shot.beats ? 1 : shot.zoom ?? 1,
        zoomX: shot.zoomX ?? 0.5,
        zoomY: shot.zoomY ?? 0.5,
      },
    });
  }

  const queue = {
    channel: config.channel,
    episodeDir: absDir,
    title: episode.title ?? slugify(absDir),
    idea: episode.idea ?? null,
    compiledAt: new Date().toISOString(),
    generation: config.generation,
    downloadResolution: episode.downloadResolution ?? '360p',
    shots: compiledShots,
  };

  const queuePath = join(absDir, 'flow-queue.json');
  await writeFile(queuePath, `${JSON.stringify(queue, null, 2)}\n`, 'utf8');

  const editPath = join(absDir, 'edit.json');
  let wroteEdit = false;
  if (overwriteEdit || !existsSync(editPath)) {
    const captions = [];
    let cursor = 0;
    for (let i = 0; i < episode.shots.length; i += 1) {
      const s = episode.shots[i];
      const dur = Number(s.durationHint ?? 4);
      if (Array.isArray(s.captions)) {
        for (const cap of s.captions) {
          captions.push({
            start: Number((cursor + Number(cap.start ?? 0)).toFixed(2)),
            end: Number((cursor + Number(cap.end ?? Math.min(dur, 2))).toFixed(2)),
            speaker: cap.speaker ?? 'default',
            text: cap.text,
          });
        }
      }
      cursor += dur;
    }

    const editManifest = {
      ...(paired ? { upscale: { engine: episode.downloadResolution === '720p Upscaled' ? 'flow720' : 'realesrgan' } } : {}),
      clips: compiledShots.map((s) => ({
        file: s.outputFile,
        in: s.edit.in,
        ...(s.edit.out !== null ? { out: s.edit.out } : {}),
        ...(s.edit.zoom !== 1 ? { zoom: s.edit.zoom, zoomX: s.edit.zoomX, zoomY: s.edit.zoomY } : {}),
      })),
      ...(episode.hook?.text ? { hook: episode.hook } : {}),
      ...(captions.length ? { captions } : {}),
    };
    await writeFile(editPath, `${JSON.stringify(editManifest, null, 2)}\n`, 'utf8');
    wroteEdit = true;
  }

  return { queuePath, editPath, wroteEdit, queue };
}

function parseCliArgs(argv) {
  const args = { episodeDir: null, init: false, idea: '', overwriteEdit: false, help: false };
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === '--init') args.init = true;
    else if (token === '--idea') args.idea = argv[++i] ?? '';
    else if (token === '--overwrite-edit') args.overwriteEdit = true;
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
      console.log('Usage:\n  node channels/pawverse/compile.mjs <episode-dir> [--overwrite-edit]\n  node channels/pawverse/compile.mjs <episode-dir> --init --idea "..."');
      process.exit(cli.help ? 0 : 1);
    }
    if (cli.init) {
      const res = await initEpisode(cli.episodeDir, cli.idea);
      console.log(`Initialized ${res.shotsPath}`);
    } else {
      const res = await compileEpisode(cli.episodeDir, { overwriteEdit: cli.overwriteEdit });
      console.log(JSON.stringify({
        queuePath: res.queuePath,
        editPath: res.editPath,
        wroteEdit: res.wroteEdit,
        shotCount: res.queue.shots.length,
        generation: res.queue.generation,
      }, null, 2));
    }
  } catch (err) {
    console.error(`pawverse compile failed: ${err.message}`);
    process.exit(1);
  }
}
