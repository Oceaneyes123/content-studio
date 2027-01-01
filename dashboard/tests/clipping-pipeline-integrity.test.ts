import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { closeSync, mkdirSync, mkdtempSync, openSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";

const root = mkdtempSync(join(tmpdir(), "clipping-integrity-"));
const database = join(root, "test.sqlite");
const caps = ["ffmpeg", "verified-clipping-v3"];
const digest = (bytes: string) => createHash("sha256").update(bytes).digest("hex");

let db: typeof import("../src/server/db").db;
let jobs: typeof import("../src/server/clipping/jobs");
let pipeline: typeof import("../src/server/clipping/pipeline");
let review: typeof import("../src/server/clipping/review");
let transcriptLib: typeof import("../src/server/clipping/transcript");

beforeAll(async () => {
  vi.stubEnv("CONTENT_STUDIO_DB", database);
  vi.stubEnv("CLIPPING_MEDIA_ROOT", root);
  closeSync(openSync(database, "a"));
  execFileSync(process.execPath, [resolve("node_modules/prisma/build/index.js"), "migrate", "deploy"], { stdio: "pipe" });
  vi.resetModules();
  ({ db } = await import("../src/server/db"));
  jobs = await import("../src/server/clipping/jobs");
  pipeline = await import("../src/server/clipping/pipeline");
  review = await import("../src/server/clipping/review");
  transcriptLib = await import("../src/server/clipping/transcript");
});

beforeEach(async () => {
  await db.clipJob.deleteMany();
});

afterAll(async () => {
  await db?.$disconnect();
  vi.unstubAllEnvs();
  rmSync(root, { recursive: true, force: true });
});

async function fixture() {
  const now = new Date();
  const dir = mkdtempSync(join(root, "input-"));
  const localFilePath = join(dir, "video.mp4");
  const wordsJsonPath = join(dir, "words.json");
  const watermarkAssetPath = join(dir, "watermark.png");
  const words = '{"words":[]}';
  writeFileSync(localFilePath, "synthetic video");
  writeFileSync(wordsJsonPath, words);
  writeFileSync(watermarkAssetPath, "synthetic watermark");
  const source = await db.clippingSource.create({ data: {
    title: "Fixture", localFilePath, fileSha256: digest("synthetic video"), rightsAttested: true, durationMs: 10_000,
  } });
  const transcript = await db.clippingTranscript.create({ data: {
    sourceId: source.id, version: 1, audioSha256: digest("synthetic audio"), asrModel: "test",
    computeType: "test", language: "en", wordCount: 0, wordsJsonPath, segmentsJsonPath: wordsJsonPath,
    wordsSha256: digest(words), sourceFileSha256: source.fileSha256,
  } });
  await db.clippingSource.update({ where: { id: source.id }, data: { activeTranscriptId: transcript.id } });
  const campaign = await db.clippingCampaign.create({ data: {
    name: "Fixture", brand: "Fixture", status: "ACTIVE", briefConfirmedAt: now,
    expiresAt: new Date(now.getTime() + 60_000), minDurationMs: 5_000, watermarkAssetPath,
  } });
  const initial = await db.clipProject.create({ data: {
    sourceId: source.id, transcriptVersionId: transcript.id, campaignId: campaign.id, title: "Fixture",
    startMs: 0, endMs: 6_000, segmentsJson: [{ inMs: 0, outMs: 6_000 }], status: "EXPORT_QUEUED",
  } });
  const reviewSha256 = review.reviewSha256({
    identity: transcriptLib.transcriptIdentity(source, transcript.id, transcript.wordsSha256!),
  }, review.savedReviewInput(initial));
  const clip = await db.clipProject.update({
    where: { id: initial.id }, include: { source: true, campaign: true },
    data: { humanMeaningVerified: true, meaningReviewSha256: reviewSha256, complianceApprovedAt: now },
  });
  const enqueueFinal = async () => {
    const payload = { ...await pipeline.clipRenderInput(clip, transcript, [root]), reviewSha256 };
    return db.$transaction(tx => jobs.enqueueClipJob(tx, {
      type: "RENDER_FINAL", entityType: "clip", entityId: clip.id,
      activeKey: `final:${clip.id}:${clip.revision}:${reviewSha256}`, payload,
    }));
  };
  return { now, source, clip, transcript, campaign, enqueueFinal };
}

function writeArtifact(
  claim: NonNullable<Awaited<ReturnType<typeof jobs.claimNextClipJob>>>,
  name: string,
  content: string = claim.leaseId,
) {
  const path = pipeline.clipAttemptPath(root, claim.job.entityId, claim.job.id, claim.leaseId, name);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content);
  return { outputPath: path, sha256: digest(content), durationMs: 6000 };
}

it.each(["expiration", "disclosure", "watermark"] as const)(
  "rejects a changed campaign %s at both claim and completion",
  async change => {
    for (const when of ["claim", "complete"]) {
      const { now, clip, campaign, enqueueFinal } = await fixture();
      const queued = await enqueueFinal();
      const worker = when === "complete" ? await jobs.claimNextClipJob("current", now, caps) : null;
      if (when === "complete") expect(worker?.job.id).toBe(queued.id);
      if (change === "watermark") writeFileSync(campaign.watermarkAssetPath, "replaced watermark at the same path");
      else await db.clippingCampaign.update({
        where: { id: campaign.id },
        data: change === "expiration" ? { expiresAt: new Date(now.getTime() - 1000) } : { requiredDisclosure: "#new-rule" },
      });
      if (worker) {
        const result = writeArtifact(worker, "export.mp4");
        expect(await jobs.completeClipJob({ jobId: worker.job.id, leaseId: worker.leaseId, result }, now))
          .toMatchObject({ adopted: false });
      } else expect(await jobs.claimNextClipJob("current", now, caps)).toBeNull();
      expect(await db.clipJob.findUnique({ where: { id: queued.id } })).toMatchObject({ status: "CANCELLED", activeKey: null });
      expect(await db.clipProject.findUnique({ where: { id: clip.id } })).toMatchObject({
        status: "DRAFT", exportVideoPath: "", complianceApprovedAt: null,
      });
    }
  },
);

it("deduplicates simultaneous finals and adopts only the current attempt's artifact", async () => {
  const { now, clip, campaign, enqueueFinal } = await fixture();
  // Keep the campaign live past the first lease to isolate attempt expiry.
  await db.clippingCampaign.update({ where: { id: campaign.id }, data: { expiresAt: new Date(now.getTime() + 300_000) } });
  const [a, b] = await Promise.all([enqueueFinal(), enqueueFinal()]);
  expect(a.id).toBe(b.id);
  expect(await db.clipJob.count()).toBe(1);
  expect(await jobs.claimNextClipJob("old", now, ["verified-clipping-v2"])).toBeNull();
  const first = (await jobs.claimNextClipJob("first", now, caps))!;
  const oldFile = writeArtifact(first, "export.mp4");
  const retryTime = new Date(now.getTime() + 120_001);
  expect(await jobs.heartbeatClipJob({ jobId: a.id, leaseId: first.leaseId, progressPct: 99, stageLabel: "Late" }, retryTime)).toBeNull();
  expect(await jobs.completeClipJob({ jobId: a.id, leaseId: first.leaseId, result: oldFile }, retryTime))
    .toMatchObject({ adopted: false });
  const second = (await jobs.claimNextClipJob("second", retryTime, caps))!;
  expect(second).toMatchObject({ retiredLeaseId: first.leaseId, job: { id: a.id } });
  const newFile = writeArtifact(second, "export.mp4");
  expect(await jobs.completeClipJob({ jobId: a.id, leaseId: second.leaseId, result: newFile }, retryTime))
    .toMatchObject({ adopted: true });
  expect(await jobs.completeClipJob({ jobId: a.id, leaseId: first.leaseId, result: oldFile }, retryTime))
    .toMatchObject({ adopted: false });
  expect(await jobs.completeClipJob({ jobId: a.id, leaseId: second.leaseId, result: newFile }, retryTime))
    .toMatchObject({ adopted: true });
  expect(readFileSync(newFile.outputPath, "utf8")).toBe(second.leaseId);
  expect(await db.clipProject.findUnique({ where: { id: clip.id } })).toMatchObject({
    status: "EXPORTED", exportVideoPath: newFile.outputPath, exportRevision: clip.revision,
  });
});

it("guards stale previews, foreign output paths, and manual framing", async () => {
  const { now, clip, transcript } = await fixture();
  const current = await db.clipProject.update({
    where: { id: clip.id }, include: { campaign: true, source: true },
    data: { status: "PREVIEW_QUEUED", framingMode: "STATIC_MANUAL" },
  });
  const framing = await db.$transaction(tx => jobs.enqueueClipJob(tx, {
    type: "ANALYZE_SCENES_FACES", entityType: "clip", entityId: clip.id,
    payload: { ...pipeline.clipInput(current, transcript), enqueuePreview: true },
  }));
  const frameLease = (await jobs.claimNextClipJob("worker", now, caps))!;
  const frame = writeArtifact(frameLease, "framing.json", "{}");
  expect(await jobs.completeClipJob({
    jobId: framing.id, leaseId: frameLease.leaseId,
    result: { framingDataPath: frame.outputPath, recommendedFramingMode: "AUTO_ACTIVE_SPEAKER" },
  }, now)).toMatchObject({ adopted: true });
  expect(await db.clipProject.findUnique({ where: { id: clip.id } })).toMatchObject({ framingMode: "STATIC_MANUAL" });

  const previewLease = (await jobs.claimNextClipJob("worker", now, caps))!;
  const preview = writeArtifact(previewLease, "preview.mp4");
  await db.clipProject.update({ where: { id: clip.id }, data: { revision: { increment: 1 }, status: "DRAFT" } });
  expect(await jobs.completeClipJob({ jobId: previewLease.job.id, leaseId: previewLease.leaseId, result: preview }, now))
    .toMatchObject({ adopted: false });
  expect(await db.clipProject.findUnique({ where: { id: clip.id } })).toMatchObject({ status: "DRAFT", previewVideoPath: "" });

  const { enqueueFinal } = await fixture();
  await enqueueFinal();
  const finalLease = (await jobs.claimNextClipJob("worker", now, caps))!;
  expect(await jobs.completeClipJob({ jobId: finalLease.job.id, leaseId: finalLease.leaseId, result: preview }, now))
    .toMatchObject({ adopted: false });
});

it("rejects legacy jobs and revoked sources before a worker can consume them or call AI", async () => {
  const { now, source, transcript } = await fixture();
  const legacy = await db.$transaction(tx => jobs.enqueueClipJob(tx, {
    type: "RECOMMEND_CANDIDATES", entityType: "source", entityId: source.id, payload: { wordsJsonPath: transcript.wordsJsonPath },
  }));
  expect(await jobs.claimNextClipJob("current", now, caps)).toBeNull();
  expect(await db.clipJob.findUnique({ where: { id: legacy.id } })).toMatchObject({ status: "CANCELLED" });
  const work = await db.$transaction(tx => jobs.enqueueClipJob(tx, {
    type: "RECOMMEND_CANDIDATES", entityType: "source", entityId: source.id,
    payload: pipeline.recommendationInput(source, transcript, null),
  }));
  const lease = (await jobs.claimNextClipJob("current", now, caps))!;
  expect(await jobs.authorizeClipJobLlm(work.id, lease.leaseId)).toBe(true);
  await db.clippingSource.update({ where: { id: source.id }, data: { rightsAttested: false } });
  expect(await jobs.authorizeClipJobLlm(work.id, lease.leaseId)).toBe(false);
  expect(await jobs.completeClipJob({ jobId: work.id, leaseId: lease.leaseId, result: {} }, now)).toMatchObject({ adopted: false });
});

it("cleans only the staging and output of an expired terminal attempt", async () => {
  const { now, campaign, enqueueFinal } = await fixture();
  await db.clippingCampaign.update({ where: { id: campaign.id }, data: { expiresAt: new Date(now.getTime() + 300_000) } });
  const queued = await enqueueFinal();
  await db.clipJob.update({ where: { id: queued.id }, data: { maxAttempts: 1 } });
  const abandoned = (await jobs.claimNextClipJob("abandoned", now, caps))!;
  const result = writeArtifact(abandoned, "export.mp4");
  const staging = join(root, "staging", queued.id, abandoned.leaseId, "source.mp4");
  mkdirSync(dirname(staging), { recursive: true });
  writeFileSync(staging, "orphan staging bytes");
  const neighboring = pipeline.clipAttemptPath(root, abandoned.job.entityId, queued.id, "separate-lease", "export.mp4");
  mkdirSync(dirname(neighboring), { recursive: true });
  writeFileSync(neighboring, "do not remove");
  expect(await jobs.claimNextClipJob("retry", new Date(now.getTime() + 120_001), caps)).toBeNull();
  expect(await db.clipJob.findUnique({ where: { id: queued.id } })).toMatchObject({ status: "FAILED", activeKey: null });
  expect(() => readFileSync(result.outputPath)).toThrow(/ENOENT/);
  expect(() => readFileSync(staging)).toThrow(/ENOENT/);
  expect(readFileSync(neighboring, "utf8")).toBe("do not remove");
});

it("rejects a false render digest before publishing an export", async () => {
  const { now, clip, enqueueFinal } = await fixture();
  await enqueueFinal();
  const claim = (await jobs.claimNextClipJob("worker", now, caps))!;
  const result = writeArtifact(claim, "export.mp4");
  expect(await jobs.completeClipJob({
    jobId: claim.job.id, leaseId: claim.leaseId, result: { ...result, sha256: digest("different output") },
  }, now)).toMatchObject({ adopted: false });
  expect(await db.clipProject.findUnique({ where: { id: clip.id } })).toMatchObject({ exportVideoPath: "", status: "DRAFT" });
});

it("adopts only measured ASR artifacts and the WAV owned by the current extraction lease", async () => {
  const { now, source, transcript } = await fixture();
  for (const scenario of ["missing", "foreign lease", "valid"]) {
    await db.$transaction(tx => jobs.enqueueClipJob(tx, {
      type: "EXTRACT_TRANSCRIBE", entityType: "source", entityId: source.id,
      payload: pipeline.sourceInput(source),
    }));
    const claim = (await jobs.claimNextClipJob("asr", now, caps))!;
    const dir = join(root, "sources", source.id);
    const version = "a".repeat(32);
    const audioWavPath = join(dir, "audio", `${claim.job.id}-${scenario === "foreign lease" ? "old-lease" : claim.leaseId}.wav`);
    const wordsJsonPath = join(dir, "transcripts", version, "words.json");
    const segmentsJsonPath = join(dir, "transcripts", version, "segments.json");
    const audioSha256 = digest("fixture wav");
    const words = JSON.stringify({ audioSha256, asrModel: "mock", words: [] });
    const segments = JSON.stringify({ audioSha256, asrModel: "mock", segments: [] });
    if (scenario !== "missing") {
      for (const [path, data] of [[audioWavPath, "fixture wav"], [wordsJsonPath, words], [segmentsJsonPath, segments]]) {
        mkdirSync(dirname(path), { recursive: true });
        writeFileSync(path, data);
      }
    }
    expect(await jobs.completeClipJob({
      jobId: claim.job.id, leaseId: claim.leaseId,
      result: { version, audioWavPath, wordsJsonPath, segmentsJsonPath, audioSha256, asrModel: "mock",
        wordsSha256: digest(words), segmentsSha256: digest(segments), sourceFileSha256: source.fileSha256 },
    }, now)).toMatchObject({ adopted: scenario === "valid" });
    if (scenario !== "valid") {
      expect(await db.clippingSource.findUnique({ where: { id: source.id } })).toMatchObject({ activeTranscriptId: transcript.id });
    } else {
      expect(await db.clippingSource.findUnique({ where: { id: source.id } })).toMatchObject({ audioWavPath, audioSha256 });
    }
  }
});
