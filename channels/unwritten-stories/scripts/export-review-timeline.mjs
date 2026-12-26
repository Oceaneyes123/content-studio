#!/usr/bin/env node
import { readFile, realpath, writeFile } from "node:fs/promises";
import { dirname, relative, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const fail = (message) => { throw new Error(message); };
const text = (v, max = 500) => typeof v === "string" && v.trim().length > 0 && v.length <= max;
const number = (v) => typeof v === "number" && Number.isFinite(v);
const near = (a, b) => Math.abs(a - b) < 0.000001;
export function convertReviewTimeline(timing, audit) {
  if (!timing || !audit || timing.schemaVersion !== 1 || audit.schemaVersion !== 1 || timing.timingBasis !== "published-cut" || /estimat/i.test(String(timing.sourceDescription ?? "")) || !text(timing.productionId) || !/^[A-Za-z0-9_-]{11}$/.test(timing.videoId ?? "") || !text(timing.revision) || !number(timing.durationSeconds) || timing.durationSeconds <= 0 || timing.durationSeconds > 86400 || !timing.source || !text(timing.source.timingRevision) || !text(timing.source.cameraRevision) || audit.timingRevision !== timing.source.timingRevision || audit.cameraRevision !== timing.source.cameraRevision || audit.cutRevision !== timing.revision || !number(audit.durationSeconds) || !near(audit.durationSeconds, timing.durationSeconds)) fail("Final-cut identity, revision, or duration is missing or inconsistent.");
  for (const key of ["scriptRevision", "audioRevision", "alignmentRevision"]) if (timing.source[key] !== undefined && !text(timing.source[key])) fail("Invalid source revision.");
  if (!Array.isArray(timing.shots) || !timing.shots.length || timing.shots.length > 10000 || !Array.isArray(timing.stages) || !timing.stages.length || timing.stages.length > 10000 || !Array.isArray(audit.observed) || audit.observed.length !== timing.shots.length || !Array.isArray(audit.coverage) || audit.coverage.length !== timing.shots.length) fail("Shot, stage, and audit coverage must be complete.");
  const stageIds = new Set(); let end = 0;
  for (const stage of timing.stages) { if (!text(stage.id) || stageIds.has(stage.id) || !number(stage.start) || !number(stage.end) || stage.start < end || stage.end <= stage.start || stage.end > timing.durationSeconds) fail("Invalid stage boundaries."); stageIds.add(stage.id); end = stage.end; }
  const observed = new Map(), coverage = new Map();
  for (const row of audit.observed) { if (!text(row?.shot) || observed.has(row.shot)) fail("Invalid observed shot."); observed.set(row.shot, row); }
  for (const row of audit.coverage) { if (!text(row?.shot) || coverage.has(row.shot)) fail("Invalid camera coverage."); coverage.set(row.shot, row); }
  const ids = new Set(); end = 0;
  const shots = timing.shots.map((shot) => {
    if (!text(shot?.id) || ids.has(shot.id) || !text(shot.sceneId) || (shot.sceneLabel !== undefined && !text(shot.sceneLabel)) || (shot.text !== undefined && !text(shot.text, 4000)) || !number(shot.start) || !number(shot.end) || shot.start < end || shot.end <= shot.start || shot.end > timing.durationSeconds) fail("Invalid or overlapping shot bounds or ID.");
    ids.add(shot.id); end = shot.end; const row = observed.get(shot.id), design = coverage.get(shot.id), stage = timing.stages.find((s) => s.id === shot.stageId);
    if (!stage || shot.start < stage.start || shot.end > stage.end || !row || !design || row.stageId !== stage.id || !number(row.t) || !near(row.t, (shot.start + shot.end) / 2) || !text(row.recipe) || row.recipe !== design.recipe || (design.reason !== undefined && !text(design.reason, 2000)) || (row.set !== undefined && !text(String(row.set)))) fail("Shot midpoint, stage, or camera audit does not match the timing.");
    return { id: shot.id, sceneId: shot.sceneId, ...(shot.sceneLabel && { sceneLabel: shot.sceneLabel }), start: shot.start, end: shot.end, ...(shot.text && { text: shot.text }), camera: { recipe: row.recipe, ...(design.reason && { reason: design.reason }), ...(row.set !== undefined && { set: String(row.set) }) } };
  });
  const source = { timingRevision: timing.source.timingRevision, cameraRevision: timing.source.cameraRevision };
  for (const key of ["scriptRevision", "audioRevision", "alignmentRevision"]) if (timing.source[key]) source[key] = timing.source[key];
  return { schemaVersion: 1, productionId: timing.productionId, videoId: timing.videoId, revision: timing.revision, timingBasis: "published-cut", durationSeconds: timing.durationSeconds, source, shots };
}
async function main() {
  const [timing, audit, output, ...extra] = process.argv.slice(2); if (!timing || !audit || !output || extra.length) fail("Usage: export-review-timeline.mjs <timing.json> <audit.json> <new-output.json>");
  const root = resolve(dirname(fileURLToPath(import.meta.url)), "../../.."); const localRoot = await realpath(resolve(root, "productions")); const parent = await realpath(dirname(resolve(output))); const inside = relative(localRoot, parent);
  if (inside === ".." || inside.startsWith(`..${sep}`)) fail("Output must be a new file in the ignored productions directory.");
  const read = async (path) => { const content = await readFile(path, "utf8"); if (content.length > 4000000) fail("Input too large."); return JSON.parse(content); };
  const result = convertReviewTimeline(await read(timing), await read(audit)); await writeFile(resolve(output), JSON.stringify(result, null, 2) + "\n", { flag: "wx" }); process.stdout.write("Wrote local review manifest; verify and confirm the published cut.\n");
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) main().catch((error) => { process.stderr.write(`Cannot export: ${error.message}\n`); process.exitCode = 1; });
