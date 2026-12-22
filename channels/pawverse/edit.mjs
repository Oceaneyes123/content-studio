import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createReadStream, existsSync } from 'node:fs';
import {
  mkdir, link, mkdtemp,
  readdir,
  readFile,
  rename,
  rm,
  stat,
  writeFile,
} from 'node:fs/promises';
import { dirname, extname, isAbsolute, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const MODULE_DIR = dirname(fileURLToPath(import.meta.url));
const DEFAULT_CONFIG_PATH = join(MODULE_DIR, 'config.json');
const VIDEO_EXTS = new Set(['.mp4', '.mov', '.mkv', '.webm']);
const AUDIO_EXTS = new Set(['.mp3', '.wav', '.m4a', '.aac', '.ogg', '.flac']);
const COLLATOR = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });

export function runCommand(cmd, args, { cwd, allowFail = false } = {}) {
  return new Promise((resolvePromise, rejectPromise) => {
    const child = spawn(cmd, args, { cwd, windowsHide: true });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk) => { stdout += chunk.toString(); });
    child.stderr.on('data', (chunk) => { stderr += chunk.toString(); });
    child.on('error', rejectPromise);
    child.on('close', (code) => {
      if (code !== 0 && !allowFail) {
        rejectPromise(new Error(`${cmd} failed (exit ${code}): ${stderr.slice(-1500).trim()}`));
        return;
      }
      resolvePromise({ code, stdout, stderr });
    });
  });
}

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

function resolveInside(baseDir, inputPath, label) {
  if (typeof inputPath !== 'string' || !inputPath.trim()) {
    throw new Error(`Invalid ${label} path`);
  }
  const target = isAbsolute(inputPath) ? resolve(inputPath) : resolve(baseDir, inputPath);
  if (!isAbsolute(inputPath)) {
    const rel = relative(baseDir, target);
    if (rel.startsWith('..') || isAbsolute(rel)) {
      throw new Error(`${label} escapes episode directory: ${inputPath}`);
    }
  }
  return target;
}

export function parseFrameRate(raw) {
  if (!raw || raw === '0/0') return 0;
  const [n, d] = String(raw).split('/').map(Number);
  if (!Number.isFinite(n) || !Number.isFinite(d) || d === 0) return Number(raw) || 0;
  return n / d;
}

export async function probeMedia(filePath) {
  const { stdout } = await runCommand('ffprobe', [
    '-v', 'quiet',
    '-print_format', 'json',
    '-show_format',
    '-show_streams',
    filePath,
  ]);
  const info = JSON.parse(stdout);
  const video = info.streams?.find((s) => s.codec_type === 'video') ?? null;
  const audio = info.streams?.find((s) => s.codec_type === 'audio') ?? null;
  const duration = Number(video?.duration ?? info.format?.duration ?? audio?.duration ?? 0);
  if (!Number.isFinite(duration) || duration <= 0) {
    throw new Error(`Could not determine valid duration for ${filePath}`);
  }
  return {
    path: filePath,
    duration,
    width: video ? Number(video.width) : 0,
    height: video ? Number(video.height) : 0,
    fps: video ? parseFrameRate(video.avg_frame_rate || video.r_frame_rate) : 0,
    hasVideo: Boolean(video),
    hasAudio: Boolean(audio),
    sampleRate: audio ? Number(audio.sample_rate) : 0,
    channels: audio ? Number(audio.channels) : 0,
    codec: video?.codec_name ?? audio?.codec_name ?? 'unknown',
    sizeBytes: Number(info.format?.size ?? 0),
  };
}

export async function validateSource(file, widths = [360]) {
  const meta = await probeMedia(file);
  if (!widths.includes(meta.width) || meta.height !== meta.width * 16 / 9 || Math.abs(meta.duration - 10) > 0.05) {
    throw new Error('Expected 10 seconds of vertical video at the selected resolution. Replace ' + file);
  }
}

async function upscaleFrames(dir, stagedPath) {
  const exe = process.env.REALESRGAN_EXE || join(process.env.LOCALAPPDATA ?? '', 'Pawverse', 'RealESRGAN', 'realesrgan-ncnn-vulkan.exe');
  if (!existsSync(exe)) throw new Error('Install Real-ESRGAN and set REALESRGAN_EXE to its executable');
  const input = join(dir, 'frames');
  const output = join(dir, 'enhanced');
  await mkdir(input);
  await mkdir(output);
  await runCommand('ffmpeg', ['-v', 'error', '-i', stagedPath, '-fps_mode', 'passthrough', join(input, '%06d.png')]);
  const frames = (await readdir(input)).sort();
  if (frames.length !== 600) throw new Error('Expected 600 frames, got ' + frames.length);

  // Process identical frames once, including the shared boundary frame.
  const seen = new Map();
  const repeats = [];
  for (const name of frames) {
    const file = join(input, name);
    const digest = await sha256File(file);
    if (seen.has(digest)) {
      repeats.push([seen.get(digest), name]);
      await rm(file);
    } else seen.set(digest, name);
  }
  await runCommand(exe, ['-i', input, '-o', output, '-n', 'realesrgan-x4plus',
    '-s', '4', '-t', '128', '-j', '1:1:1', '-f', 'png'], { cwd: dirname(exe) });
  for (const [first, name] of repeats) await link(join(output, first), join(output, name));
  for (const name of frames) {
    if (!existsSync(join(output, name))) throw new Error('Missing Real-ESRGAN frame ' + name);
  }
}

export function chooseCasStrength(sourceWidth, sourceHeight, upscaleCfg) {
  const shortSide = Math.min(sourceWidth || 0, sourceHeight || 0);
  if (shortSide > 0 && shortSide <= 480) return upscaleCfg.casLowRes;
  if (shortSide > 0 && shortSide <= 720) return upscaleCfg.casMidRes;
  return upscaleCfg.casHighRes;
}

function hexToAssColor(hex, alphaHex = '00') {
  const clean = String(hex ?? '#FFFFFF').replace('#', '').trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return `&H${alphaHex}FFFFFF`;
  const r = clean.slice(0, 2).toUpperCase();
  const g = clean.slice(2, 4).toUpperCase();
  const b = clean.slice(4, 6).toUpperCase();
  return `&H${alphaHex}${b}${g}${r}`;
}

function formatAssTime(seconds) {
  const clamped = Math.max(0, Number(seconds) || 0);
  const totalCs = Math.round(clamped * 100);
  const cs = totalCs % 100;
  const totalS = Math.floor(totalCs / 100);
  const s = totalS % 60;
  const totalM = Math.floor(totalS / 60);
  const m = totalM % 60;
  const h = Math.floor(totalM / 60);
  return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
}

function escapeAssText(text) {
  return String(text ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/\{/g, '\\{')
    .replace(/\}/g, '\\}')
    .replace(/\r?\n/g, '\\N');
}

function parseSrtTimestamp(raw) {
  const match = raw.trim().match(/^(\d{2}):(\d{2}):(\d{2})[,.](\d{3})$/);
  if (!match) return null;
  const [, hh, mm, ss, ms] = match;
  return Number(hh) * 3600 + Number(mm) * 60 + Number(ss) + Number(ms) / 1000;
}

export function parseSrt(content) {
  const blocks = content.replace(/^\uFEFF/, '').trim().split(/\r?\n\r?\n+/);
  const entries = [];
  for (const block of blocks) {
    const lines = block.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (lines.length < 2) continue;
    const timeLineIdx = lines[0].includes('-->') ? 0 : 1;
    const timeLine = lines[timeLineIdx];
    if (!timeLine || !timeLine.includes('-->')) continue;
    const [startRaw, endRaw] = timeLine.split('-->');
    const start = parseSrtTimestamp(startRaw);
    const end = parseSrtTimestamp(endRaw.trim().split(/\s+/)[0]);
    if (start === null || end === null || end <= start) continue;
    let text = lines.slice(timeLineIdx + 1).join('\n');
    let speaker = 'default';
    const tagMatch = text.match(/^\[(chihuahua|rottweiler|narrator)\]\s*/i);
    if (tagMatch) {
      speaker = tagMatch[1].toLowerCase();
      text = text.slice(tagMatch[0].length);
    }
    entries.push({ start, end, text, speaker });
  }
  return entries;
}

export function buildAssContent({ captions = [], hook = null, output, style }) {
  const colors = style.colors ?? {};
  const styleLine = (name, fontSize, colorHex, alignment, marginV, borderStyle = 1, backAlpha = '80') =>
    `Style: ${name},${style.font},${fontSize},${hexToAssColor(colorHex)},&H000000FF,&H00000000,&H${backAlpha}000000,-1,0,0,0,100,100,0,0,${borderStyle},${style.outline},${style.shadow},${alignment},${style.marginX},${style.marginX},${marginV},1`;

  const styles = [
    styleLine('Default', style.fontSize, colors.default ?? '#FFFFFF', 2, style.marginBottom),
    styleLine('Chihuahua', style.fontSize, colors.chihuahua ?? '#FFD84D', 2, style.marginBottom),
    styleLine('Rottweiler', style.fontSize, colors.rottweiler ?? '#8ED8FF', 2, style.marginBottom),
    styleLine('Narrator', style.fontSize, colors.narrator ?? '#FFFFFF', 2, style.marginBottom),
    styleLine('Hook', style.hookFontSize ?? style.fontSize, colors.hook ?? '#FFFFFF', 8, style.marginTop, 3, '90'),
  ];

  const events = [];
  if (hook?.text?.trim()) {
    const start = Number(hook.start ?? 0);
    const end = Number(hook.end ?? 2.8);
    if (end > start) {
      events.push(`Dialogue: 1,${formatAssTime(start)},${formatAssTime(end)},Hook,,0,0,0,,${escapeAssText(hook.text.trim())}`);
    }
  }

  for (const cap of captions) {
    const start = Number(cap.start);
    const end = Number(cap.end);
    if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start || !cap.text?.trim()) continue;
    const speakerKey = String(cap.speaker ?? 'default').toLowerCase();
    const styleName =
      speakerKey === 'chihuahua' ? 'Chihuahua'
        : speakerKey === 'rottweiler' ? 'Rottweiler'
          : speakerKey === 'narrator' ? 'Narrator'
            : 'Default';
    events.push(`Dialogue: 0,${formatAssTime(start)},${formatAssTime(end)},${styleName},,0,0,0,,${escapeAssText(cap.text.trim())}`);
  }

  return [
    '[Script Info]',
    'ScriptType: v4.00+',
    `PlayResX: ${output.width}`,
    `PlayResY: ${output.height}`,
    'WrapStyle: 0',
    'ScaledBorderAndShadow: yes',
    '',
    '[V4+ Styles]',
    'Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding',
    ...styles,
    '',
    '[Events]',
    'Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text',
    ...events,
    '',
  ].join('\n');
}

async function discoverClips(episodeDir) {
  const clipsDir = join(episodeDir, 'clips');
  if (existsSync(clipsDir)) {
    const entries = await readdir(clipsDir, { withFileTypes: true });
    const files = entries
      .filter((e) => e.isFile() && VIDEO_EXTS.has(extname(e.name).toLowerCase()))
      .map((e) => e.name)
      .sort((a, b) => COLLATOR.compare(a, b));
    if (files.length > 0) {
      return files.map((name) => ({ file: join('clips', name) }));
    }
  }
  const originalPath = join(episodeDir, 'original.mp4');
  if (existsSync(originalPath)) {
    return [{ file: 'original.mp4' }];
  }
  throw new Error(`No clips found in ${episodeDir} (expected clips/*.mp4 or original.mp4)`);
}

async function discoverOptionalFile(episodeDir, stem, allowedExts) {
  const entries = await readdir(episodeDir, { withFileTypes: true });
  const match = entries.find(
    (e) => e.isFile() &&
      e.name.toLowerCase().startsWith(`${stem}.`) &&
      allowedExts.has(extname(e.name).toLowerCase()),
  );
  return match ? match.name : null;
}

export async function resolveEditPlan(episodeDir, { configPath = DEFAULT_CONFIG_PATH, editPath, outPath } = {}) {
  const absEpisodeDir = resolve(episodeDir);
  const dirStat = await stat(absEpisodeDir).catch(() => null);
  if (!dirStat?.isDirectory()) {
    throw new Error(`Episode directory not found: ${absEpisodeDir}`);
  }

  const config = JSON.parse(await readFile(configPath, 'utf8'));
  const resolvedEditPath = editPath
    ? resolve(editPath)
    : join(absEpisodeDir, 'edit.json');
  const hasEditFile = existsSync(resolvedEditPath);
  if (editPath && !hasEditFile) {
    throw new Error(`Edit file not found: ${resolvedEditPath}`);
  }
  const edit = hasEditFile ? JSON.parse(await readFile(resolvedEditPath, 'utf8')) : {};

  const output = { ...config.output, ...(edit.output ?? {}) };
  const upscale = { ...config.upscale, ...(edit.upscale ?? {}) };
  const editing = {
    ...config.editing,
    ...(edit.editing ?? {}),
    captions: {
      ...config.editing.captions,
      ...(edit.editing?.captions ?? {}),
      colors: {
        ...config.editing.captions.colors,
        ...(edit.editing?.captions?.colors ?? {}),
      },
    },
  };

  const rawClips = Array.isArray(edit.clips) && edit.clips.length > 0
    ? edit.clips
    : await discoverClips(absEpisodeDir);

  const clips = [];
  let timelineCursor = 0;
  for (let i = 0; i < rawClips.length; i += 1) {
    const entry = typeof rawClips[i] === 'string' ? { file: rawClips[i] } : rawClips[i];
    const absPath = resolveInside(absEpisodeDir, entry.file, `clip[${i}]`);
    const meta = await probeMedia(absPath);
    if (!meta.hasVideo) {
      throw new Error(`Clip has no video stream: ${absPath}`);
    }
    const trimIn = Number(entry.in ?? 0);
    const trimOut = entry.out !== undefined && entry.out !== null ? Number(entry.out) : meta.duration;
    if (!Number.isFinite(trimIn) || trimIn < 0) {
      throw new Error(`Invalid trim "in" for clip[${i}]: ${entry.in}`);
    }
    if (!Number.isFinite(trimOut) || trimOut <= trimIn || trimOut > meta.duration + 0.05) {
      throw new Error(`Invalid trim range [${trimIn}, ${trimOut}] for clip[${i}] (duration ${meta.duration.toFixed(3)}s)`);
    }
    const clampedOut = Math.min(trimOut, meta.duration);
    const effectiveDuration = clampedOut - trimIn;
    const cas = entry.cas !== undefined ? Number(entry.cas) : chooseCasStrength(meta.width, meta.height, upscale);
    const zoom = Number(entry.zoom ?? 1);
    if (!Number.isFinite(zoom) || zoom < 1 || zoom > 3) {
      throw new Error(`Invalid zoom for clip[${i}]: ${entry.zoom} (expected 1.0–3.0)`);
    }
    const zoomX = Number(entry.zoomX ?? 0.5);
    const zoomY = Number(entry.zoomY ?? 0.5);
    if (zoomX < 0 || zoomX > 1 || zoomY < 0 || zoomY > 1) {
      throw new Error(`Invalid zoomX/zoomY for clip[${i}] (expected 0.0–1.0)`);
    }

    clips.push({
      index: i,
      file: absPath,
      label: entry.file,
      in: trimIn,
      out: clampedOut,
      duration: effectiveDuration,
      timelineStart: timelineCursor,
      timelineEnd: timelineCursor + effectiveDuration,
      meta,
      cas,
      zoom,
      zoomX,
      zoomY,
      mute: Boolean(entry.mute),
      volume: entry.volume !== undefined ? Number(entry.volume) : 1,
    });
    timelineCursor += effectiveDuration;
  }

  // Optional music discovery
  let music = null;
  if (edit.music !== null && edit.music !== false) {
    const musicFile = typeof edit.music === 'string'
      ? edit.music
      : edit.music?.file ?? await discoverOptionalFile(absEpisodeDir, 'music', AUDIO_EXTS);
    if (musicFile) {
      const absMusic = resolveInside(absEpisodeDir, musicFile, 'music');
      if (!existsSync(absMusic)) throw new Error(`Music file not found: ${absMusic}`);
      const musicMeta = await probeMedia(absMusic);
      if (!musicMeta.hasAudio) throw new Error(`Music file has no audio stream: ${absMusic}`);
      music = {
        file: absMusic,
        volume: Number(edit.music?.volume ?? editing.musicVolume),
        fadeOut: Number(edit.music?.fadeOut ?? editing.musicFadeOut),
      };
    }
  }

  // Optional SFX hits
  const sfx = [];
  if (Array.isArray(edit.sfx)) {
    for (let i = 0; i < edit.sfx.length; i += 1) {
      const item = edit.sfx[i];
      const absSfx = resolveInside(absEpisodeDir, item.file, `sfx[${i}]`);
      if (!existsSync(absSfx)) throw new Error(`SFX file not found: ${absSfx}`);
      const at = Number(item.at ?? 0);
      if (!Number.isFinite(at) || at < 0 || at > timelineCursor) {
        throw new Error(`Invalid SFX timestamp "at" for sfx[${i}]: ${item.at} (timeline ${timelineCursor.toFixed(3)}s)`);
      }
      sfx.push({
        file: absSfx,
        at,
        volume: Number(item.volume ?? editing.sfxVolume),
      });
    }
  }

  // Optional captions
  let captions = [];
  if (Array.isArray(edit.captions)) {
    captions = edit.captions;
  } else if (typeof edit.captions === 'string') {
    const absCaps = resolveInside(absEpisodeDir, edit.captions, 'captions');
    const raw = await readFile(absCaps, 'utf8');
    captions = extname(absCaps).toLowerCase() === '.json' ? JSON.parse(raw) : parseSrt(raw);
  } else {
    const autoSrt = join(absEpisodeDir, 'captions.srt');
    const autoJson = join(absEpisodeDir, 'captions.json');
    if (existsSync(autoJson)) {
      captions = JSON.parse(await readFile(autoJson, 'utf8'));
    } else if (existsSync(autoSrt)) {
      captions = parseSrt(await readFile(autoSrt, 'utf8'));
    }
  }

  const hook = edit.hook?.text ? edit.hook : null;
  const resolvedOutPath = outPath
    ? resolve(outPath)
    : resolveInside(absEpisodeDir, edit.output?.file ?? 'final.mp4', 'output.file');

  return {
    channel: config.channel,
    generation: config.generation,
    episodeDir: absEpisodeDir,
    editFile: hasEditFile ? resolvedEditPath : null,
    outputPath: resolvedOutPath,
    reportPath: join(dirname(resolvedOutPath), 'edit-report.json'),
    totalDuration: timelineCursor,
    output,
    upscale,
    editing,
    clips,
    music,
    sfx,
    captions,
    hook,
  };
}

function buildFilterGraph(plan, assFileName) {
  const { output, upscale, editing, clips, music, sfx, totalDuration } = plan;
  const filters = [];
  const concatInputs = [];

  for (const clip of clips) {
    const idx = clip.index;
    const scaledW = Math.round(output.width * clip.zoom);
    const scaledH = Math.round(output.height * clip.zoom);
    const cropX = Math.round((scaledW - output.width) * clip.zoomX);
    const cropY = Math.round((scaledH - output.height) * clip.zoomY);

    const vChain = [
      `trim=start=${clip.in.toFixed(4)}:end=${clip.out.toFixed(4)}`,
      'setpts=PTS-STARTPTS',
      `scale=${scaledW}:${scaledH}:force_original_aspect_ratio=increase:flags=${upscale.flags}`,
      `crop=${output.width}:${output.height}:${cropX}:${cropY}`,
      'setsar=1',
      `fps=${output.fps}`,
    ];
    if (clip.cas > 0) {
      vChain.push(`cas=strength=${clip.cas.toFixed(3)}`);
    }
    vChain.push('format=yuv420p');
    filters.push(`[${idx}:v]${vChain.join(',')}[v${idx}]`);

    if (clip.meta.hasAudio && !clip.mute) {
      const aChain = [
        `atrim=start=${clip.in.toFixed(4)}:end=${clip.out.toFixed(4)}`,
        'asetpts=PTS-STARTPTS',
        `aresample=${output.sampleRate}`,
        `aformat=sample_fmts=fltp:channel_layouts=stereo`,
      ];
      if (clip.volume !== 1) aChain.push(`volume=${clip.volume.toFixed(3)}`);
      filters.push(`[${idx}:a]${aChain.join(',')}[a${idx}]`);
    } else {
      filters.push(`anullsrc=r=${output.sampleRate}:cl=stereo,atrim=duration=${clip.duration.toFixed(4)},asetpts=PTS-STARTPTS[a${idx}]`);
    }

    concatInputs.push(`[v${idx}][a${idx}]`);
  }

  let videoLabel = 'v0';
  let audioLabel = 'a0';
  if (clips.length > 1) {
    filters.push(`${concatInputs.join('')}concat=n=${clips.length}:v=1:a=1[vcat][acat]`);
    videoLabel = 'vcat';
    audioLabel = 'acat';
  }

  if (assFileName) {
    // Runs with cwd set to tempDir so assFileName has no drive-letter escaping quirks on Windows.
    filters.push(`[${videoLabel}]ass=${assFileName}[vout]`);
    videoLabel = 'vout';
  }

  let inputOffset = clips.length;
  const mixLabels = [];

  if (music) {
    const musicIdx = inputOffset++;
    const fadeStart = Math.max(0, totalDuration - Math.max(0.05, music.fadeOut));
    filters.push(
      `[${musicIdx}:a]aresample=${output.sampleRate},aformat=sample_fmts=fltp:channel_layouts=stereo,` +
      `atrim=duration=${totalDuration.toFixed(4)},asetpts=PTS-STARTPTS,` +
      `volume=${music.volume.toFixed(3)},afade=t=out:st=${fadeStart.toFixed(4)}:d=${Math.max(0.05, music.fadeOut).toFixed(4)}[mus]`,
    );
    // Split foreground audio to drive sidechain ducking for the music bed.
    filters.push(`[${audioLabel}]asplit=2[fgmain][fgsc]`);
    filters.push(
      `[mus][fgsc]sidechaincompress=threshold=${editing.duckingThreshold}:ratio=${editing.duckingRatio}:attack=20:release=250[musduck]`,
    );
    mixLabels.push('[fgmain]', '[musduck]');
  } else {
    mixLabels.push(`[${audioLabel}]`);
  }

  for (let i = 0; i < sfx.length; i += 1) {
    const sfxIdx = inputOffset++;
    const delayMs = Math.max(0, Math.round(sfx[i].at * 1000));
    filters.push(
      `[${sfxIdx}:a]aresample=${output.sampleRate},aformat=sample_fmts=fltp:channel_layouts=stereo,` +
      `volume=${sfx[i].volume.toFixed(3)},adelay=${delayMs}|${delayMs}[sfx${i}]`,
    );
    mixLabels.push(`[sfx${i}]`);
  }

  if (mixLabels.length > 1) {
    // normalize=0 prevents amix from dropping foreground level by 1/N.
    filters.push(`${mixLabels.join('')}amix=inputs=${mixLabels.length}:duration=first:dropout_transition=0:normalize=0[amixout]`);
    audioLabel = 'amixout';
  } else {
    audioLabel = mixLabels[0].slice(1, -1);
  }

  return { filterComplex: filters.join(';'), videoLabel, audioLabel };
}

function parseLoudnormJson(stderr) {
  const matches = stderr.match(/\{[\s\S]*?"input_i"[\s\S]*?\}/g);
  if (!matches || matches.length === 0) return null;
  try {
    return JSON.parse(matches[matches.length - 1]);
  } catch {
    return null;
  }
}

export async function editEpisode(episodeDir, options = {}) {
  const plan = await resolveEditPlan(episodeDir, options);
  if (options.dryRun) {
    return { dryRun: true, plan };
  }

  const tempDir = await mkdtemp(join(dirname(plan.outputPath), '.pawverse-edit-'));
  try {
    let assFileName = null;
    if (plan.captions.length > 0 || plan.hook) {
      assFileName = 'overlay.ass';
      const assContent = buildAssContent({
        captions: plan.captions,
        hook: plan.hook,
        output: plan.output,
        style: plan.editing.captions,
      });
      await writeFile(join(tempDir, assFileName), assContent, 'utf8');
    }

    const inputArgs = [];
    for (const clip of plan.clips) {
      inputArgs.push('-i', clip.file);
    }
    if (plan.music) {
      inputArgs.push('-stream_loop', '-1', '-i', plan.music.file);
    }
    for (const item of plan.sfx) {
      inputArgs.push('-i', item.file);
    }

    const ai = plan.upscale.engine === 'realesrgan';
    if (plan.upscale.engine === 'flow720') {
      if (plan.clips.length !== 2 || plan.clips.some(c => c.in !== 0 || Math.abs(c.duration - 10) > 0.05)) {
        throw new Error('Expected two full 10s Flow clips');
      }
      for (const clip of plan.clips) await validateSource(clip.file, [720]);
    }
    let stage = plan;
    if (ai) {
      if (plan.clips.length !== 2 || plan.output.width !== 1080 || plan.output.height !== 1920 ||
          plan.output.fps !== 30 || plan.clips.some(c => c.in !== 0 || Math.abs(c.duration - 10) > 0.05)) {
        throw new Error('Real-ESRGAN requires two full 10s clips and 1080x1920 at 30fps');
      }
      for (const clip of plan.clips) await validateSource(clip.file);
      stage = { ...plan, output: { ...plan.output, width: 360, height: 640 },
        clips: plan.clips.map(c => ({ ...c, cas: 0 })) };
    }
    const { filterComplex, videoLabel, audioLabel } = buildFilterGraph(stage, ai ? null : assFileName);

    // Stage 1: assemble video + mixed audio into temp master (lossless PCM audio for clean 2-pass loudnorm).
    const stagedPath = join(tempDir, 'staged.mkv');
    await runCommand('ffmpeg', [
      '-y', '-hide_banner', '-loglevel', 'error',
      ...inputArgs,
      '-filter_complex', filterComplex,
      '-map', `[${videoLabel}]`,
      '-map', `[${audioLabel}]`,
      '-c:v', 'libx264',
      '-preset', plan.output.preset,
      '-crf', ai ? '0' : String(plan.output.crf),
      '-pix_fmt', 'yuv420p',
      '-r', String(plan.output.fps),
      '-c:a', 'pcm_s16le',
      '-t', plan.totalDuration.toFixed(4),
      stagedPath,
    ], { cwd: tempDir });

    if (ai) await upscaleFrames(tempDir, stagedPath);
    const finish = ['scale=1080:1920:flags=lanczos', 'setsar=1'];
    if (assFileName) finish.push('ass=' + assFileName);
    const { targetLufs, truePeak, lra } = plan.output;
    const measure = await runCommand('ffmpeg', [
      '-hide_banner', '-i', stagedPath,
      '-vn',
      '-af', `loudnorm=I=${targetLufs}:TP=${truePeak}:LRA=${lra}:print_format=json`,
      '-f', 'null', '-',
    ], { cwd: tempDir });
    const stats = parseLoudnormJson(measure.stderr);
    const hasFiniteLoudness =
      stats &&
      Number.isFinite(Number(stats.input_i)) &&
      Number(stats.input_i) > -70;

    const finalTempPath = join(tempDir, 'final.mp4');
    const loudnormFilter = hasFiniteLoudness
      ? `loudnorm=I=${targetLufs}:TP=${truePeak}:LRA=${lra}:measured_I=${stats.input_i}:measured_TP=${stats.input_tp}:measured_LRA=${stats.input_lra}:measured_thresh=${stats.input_thresh}:offset=${stats.target_offset}:linear=true`
      : 'anull';

    await runCommand('ffmpeg', [
      '-y', '-hide_banner', '-loglevel', 'error',
      '-i', stagedPath,
      ...(ai ? ['-framerate', '30', '-i', 'enhanced/%06d.png'] : []),
      '-map', ai ? '1:v:0' : '0:v:0',
      '-map', '0:a:0',
      ...(ai ? ['-vf', finish.join(','), '-c:v', 'libx264', '-preset', plan.output.preset,
        '-crf', String(plan.output.crf), '-pix_fmt', 'yuv420p'] : ['-c:v', 'copy']),
      '-af', loudnormFilter,
      '-c:a', plan.output.audioCodec,
      '-b:a', plan.output.audioBitrate,
      '-ar', String(plan.output.sampleRate),
      '-ac', String(plan.output.channels),
      '-movflags', '+faststart',
      finalTempPath,
    ], { cwd: tempDir });

    const outMeta = await probeMedia(finalTempPath);
    if (!outMeta.hasVideo || !outMeta.hasAudio) {
      throw new Error('Rendered output is missing video or audio stream');
    }

    const sha256 = await sha256File(finalTempPath);
    await rename(finalTempPath, plan.outputPath);

    const report = {
      channel: plan.channel,
      generation: plan.generation,
      episodeDir: plan.episodeDir,
      editFile: plan.editFile,
      outputPath: plan.outputPath,
      ...(plan.upscale.engine === 'flow720' ? { upscaler: 'Flow 720p + local Lanczos' } : {}),
      ...(ai ? { upscaler: 'realesrgan-x4plus' } : {}),
      sha256,
      renderedAt: new Date().toISOString(),
      durationSeconds: Number(outMeta.duration.toFixed(3)),
      resolution: `${outMeta.width}x${outMeta.height}`,
      fps: Number(outMeta.fps.toFixed(2)),
      sizeBytes: outMeta.sizeBytes,
      clips: plan.clips.map((c) => ({
        label: c.label,
        sourceResolution: `${c.meta.width}x${c.meta.height}`,
        sourceHasAudio: c.meta.hasAudio,
        in: Number(c.in.toFixed(3)),
        out: Number(c.out.toFixed(3)),
        cas: plan.upscale.engine === 'realesrgan' ? 0 : c.cas,
        zoom: c.zoom,
      })),
      hasMusic: Boolean(plan.music),
      sfxCount: plan.sfx.length,
      captionCount: plan.captions.length,
      hasHook: Boolean(plan.hook),
      loudness: {
        normalized: hasFiniteLoudness,
        targetLufs,
        measuredInputI: stats?.input_i ?? null,
        measuredInputTp: stats?.input_tp ?? null,
        measuredInputLra: stats?.input_lra ?? null,
      },
    };
    const tempReportPath = join(tempDir, 'edit-report.json');
    await writeFile(tempReportPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
    await rename(tempReportPath, plan.reportPath);

    return { dryRun: false, plan, report };
  } finally {
    await rm(tempDir, { recursive: true, force: true });
  }
}

function parseCliArgs(argv) {
  const args = { episodeDir: null, editPath: undefined, outPath: undefined, dryRun: false };
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === '--dry-run') {
      args.dryRun = true;
    } else if (token === '--edit') {
      args.editPath = argv[++i];
    } else if (token === '--out') {
      args.outPath = argv[++i];
    } else if (token === '--help' || token === '-h') {
      args.help = true;
    } else if (!args.episodeDir) {
      args.episodeDir = token;
    } else {
      throw new Error(`Unexpected argument: ${token}`);
    }
  }
  return args;
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  try {
    const cli = parseCliArgs(process.argv.slice(2));
    if (cli.help || !cli.episodeDir) {
      console.log('Usage: node channels/pawverse/edit.mjs <episode-dir> [--edit path] [--out path] [--dry-run]');
      process.exit(cli.help ? 0 : 1);
    }
    const result = await editEpisode(cli.episodeDir, {
      editPath: cli.editPath,
      outPath: cli.outPath,
      dryRun: cli.dryRun,
    });
    if (result.dryRun) {
      console.log(JSON.stringify({
        dryRun: true,
        outputPath: result.plan.outputPath,
        totalDuration: Number(result.plan.totalDuration.toFixed(3)),
        clips: result.plan.clips.map((c) => ({
          label: c.label,
          source: `${c.meta.width}x${c.meta.height}`,
          in: c.in,
          out: c.out,
          cas: plan.upscale.engine === 'realesrgan' ? 0 : c.cas,
          zoom: c.zoom,
          hasAudio: c.meta.hasAudio,
        })),
        music: result.plan.music?.file ?? null,
        sfxCount: result.plan.sfx.length,
        captionCount: result.plan.captions.length,
        hasHook: Boolean(result.plan.hook),
      }, null, 2));
    } else {
      console.log(JSON.stringify(result.report, null, 2));
    }
  } catch (err) {
    console.error(`pawverse edit failed: ${err.message}`);
    process.exit(1);
  }
}
