import { createHash, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import { realpath, rm } from "node:fs/promises";
import { dirname, join } from "node:path";
import type { ClipJob, ClipJobStatus, ClipJobType, Prisma } from "../../generated/prisma/client";
import { activity, CommandError } from "../commands";
import { databasePath } from "../database-path";
import { db } from "../db";
import { clippingSecretVault } from "../vault";
import { getAllowedSourceRoots, PathBoundaryError, resolveClippingMediaRoot } from "./paths";
import { reviewSha256, savedReviewInput } from "./review";
import { clipArtifactName, clipAttemptPath, clipInput, clipRenderInput, currentCompliance, recommendationInput,
  renderArtifactIdentity, sourceIdentity, sourceInput, verifiedWorkerCapability } from "./pipeline";
import { measureClippingFile, measuredFileIsCurrent, readPinnedRenderJson } from "./media-file";
import { sha256Pattern, transcriptIdentity } from "./transcript";

const LEASE_DURATION_MS = 120_000;

export function sanitizeWorkerError(message: string): string {
  return message
    .replace(/[A-Za-z]:\\Users\\[^\\\s]+/gi, "[USER_DIR]")
    .replace(/\/Users\/[^/\s]+/gi, "[USER_DIR]")
    .replace(/\/home\/[^/\s]+/gi, "[USER_DIR]")
    .replace(/Bearer\s+[A-Za-z0-9._~+/=-]+/gi, "Bearer [REDACTED]")
    .replace(/((?:api[_-]?key|token|secret)=)[^&\s]+/gi, "$1[REDACTED]")
    .slice(0, 600);
}

export async function getOrCreateWorkerToken(): Promise<string> {
  const envToken = process.env.CLIPPING_WORKER_TOKEN?.trim();
  if (envToken) return envToken;
  const vault = clippingSecretVault(databasePath);
  const existing = await vault.getSecret("worker-token");
  if (existing?.trim()) return existing.trim();
  const generated = randomBytes(24).toString("base64url");
  await vault.setSecret("worker-token", generated);
  return generated;
}

export async function verifyWorkerBearerToken(authHeader: string | null): Promise<boolean> {
  if (!authHeader || !authHeader.startsWith("Bearer ")) return false;
  const supplied = authHeader.slice(7).trim();
  if (!supplied) return false;

  const expected = process.env.CLIPPING_WORKER_TOKEN?.trim()
    || (await clippingSecretVault(databasePath).getSecret("worker-token").catch(() => null))?.trim()
    || "";
  if (!expected) return false;

  const a = Buffer.from(supplied, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export function hashJobInput(value: unknown): string {
  return createHash("sha256").update(JSON.stringify(value)).digest("hex").slice(0, 24);
}

export async function enqueueClipJob(
  tx: Prisma.TransactionClient,
  input: {
    type: ClipJobType;
    entityType: "source" | "clip";
    entityId: string;
    payload: Prisma.InputJsonValue;
    priority?: number;
    idempotencyKey?: string;
    activeKey?: string;
    maxAttempts?: number;
  },
) {
  const inputHash = hashJobInput({ type: input.type, entityId: input.entityId, payload: input.payload });
  const artifact = clipArtifactName(input.type);
  const activeKey = input.activeKey ?? (artifact ? `${input.type}:${input.entityId}:${inputHash}` : null);
  const idempotencyKey = activeKey ? `${activeKey}:${randomUUID()}` :
    input.idempotencyKey ?? `${input.type}:${input.entityId}:${inputHash}`;
  const existing = await tx.clipJob.findUnique({ where: activeKey ? { activeKey } : { idempotencyKey } });
  if (existing && ["QUEUED", "CLAIMED", "RUNNING"].includes(existing.status)) {
    return existing;
  }
  if (existing) {
    return tx.clipJob.update({
      where: { id: existing.id },
      data: {
        status: "QUEUED",
        payload: input.payload,
        priority: input.priority ?? existing.priority,
        workerId: null,
        leaseId: null,
        leaseUntil: null,
        nextEligibleAt: null,
        progressPct: 0,
        stageLabel: "Queued",
        attempt: 0,
        errorSanitized: null,
        startedAt: null,
        finishedAt: null,
      },
    });
  }
  return tx.clipJob.create({
    data: {
      type: input.type,
      entityType: input.entityType,
      entityId: input.entityId,
      idempotencyKey,
      activeKey,
      inputHash,
      payload: input.payload,
      priority: input.priority ?? 50,
      maxAttempts: input.maxAttempts ?? 3,
      stageLabel: "Queued",
    },
  });
}

function payloadOf(job: Pick<ClipJob, "payload">): Prisma.JsonObject {
  return job.payload && typeof job.payload === "object" && !Array.isArray(job.payload) ? job.payload : {};
}

function matchesPayload(payload: Prisma.JsonObject, expected: object) {
  return Object.entries(expected).every(([key, value]) => JSON.stringify(value) === JSON.stringify(payload[key]));
}

async function jobBlocker(tx: Prisma.TransactionClient, job: ClipJob, roots: string[], now: Date): Promise<string | null> {
  const payload = payloadOf(job);
  try {
    if (job.entityType === "source") {
      const source = await tx.clippingSource.findUnique({ where: { id: job.entityId } });
      if (!source?.rightsAttested) return "Source rights are missing or were revoked.";
      if (job.type === "INGEST_PROBE") {
        return payload.localFilePath === source.localFilePath && payload.expectedSourceSha256 === source.fileSha256
          ? null : "The source changed. Re-ingest its current video.";
      }
      if (!matchesPayload(payload, sourceInput(source))) return "The source changed. Re-ingest its current video.";
      if (job.type === "EXTRACT_TRANSCRIBE") return null;
      if (job.type !== "RECOMMEND_CANDIDATES") return "Unsupported source job.";
      const transcript = source.activeTranscriptId
        ? await tx.clippingTranscript.findUnique({ where: { id: source.activeTranscriptId } }) : null;
      const campaign = source.defaultCampaignId
        ? await tx.clippingCampaign.findUnique({ where: { id: source.defaultCampaignId } }) : null;
      return transcript && matchesPayload(payload, recommendationInput(source, transcript, campaign))
        ? null : "The transcript or campaign changed. Re-rank the current source.";
    }

    const clip = await tx.clipProject.findUnique({
      where: { id: job.entityId }, include: { source: true, campaign: true },
    });
    if (!clip?.source.rightsAttested) return "Source rights are missing or were revoked.";
    if (clip.status === "ARCHIVED") return "This clip is archived.";
    const transcript = await tx.clippingTranscript.findUnique({ where: { id: clip.transcriptVersionId } });
    if (!transcript || !matchesPayload(payload, clipInput(clip, transcript))) {
      return "The clip, source, or transcript changed. Review and queue the current revision.";
    }
    if (job.type === "ANALYZE_SCENES_FACES") return null;
    if (job.type !== "RENDER_PREVIEW" && job.type !== "RENDER_FINAL") return "Unsupported clip job.";
    const render = await clipRenderInput(clip, transcript, roots);
    if (!matchesPayload(payload, render)) return "A render dependency changed. Review and queue the current revision.";
    if (job.type === "RENDER_PREVIEW") return null;

    const approved = clip.humanMeaningVerified && clip.meaningReviewSha256 === payload.reviewSha256 &&
      reviewSha256({ identity: transcriptIdentity(clip.source, transcript.id, render.wordsSha256) }, savedReviewInput(clip)) === payload.reviewSha256;
    const compliance = currentCompliance(clip, approved, !!render.watermarkSha256, now);
    return compliance.passed ? null : `Compliance gate: ${compliance.blockers[0]}`;
  } catch (error) {
    if (error instanceof CommandError || error instanceof PathBoundaryError) return error.message;
    throw error;
  }
}

async function restoreClipStatus(tx: Prisma.TransactionClient, job: ClipJob) {
  if (job.entityType !== "clip") return;
  const revision = payloadOf(job).revision;
  if (typeof revision !== "number") return;
  const final = job.type === "RENDER_FINAL";
  const newer = await tx.clipJob.findFirst({
    where: { id: { not: job.id }, entityType: "clip", entityId: job.entityId, type: job.type,
      createdAt: { gte: job.createdAt }, status: { in: ["QUEUED", "CLAIMED", "RUNNING"] } },
    select: { id: true },
  });
  if (newer) return;
  await tx.clipProject.updateMany({
    where: { id: job.entityId, revision, status: final ? "EXPORT_QUEUED" : "PREVIEW_QUEUED" },
    data: { status: "DRAFT", ...(final ? { complianceApprovedAt: null } : {}) },
  });
}

async function cancelJob(tx: Prisma.TransactionClient, job: ClipJob, reason: string, now: Date) {
  await tx.clipJob.update({
    where: { id: job.id },
    data: { status: "CANCELLED", activeKey: null, stageLabel: reason.slice(0, 200),
      errorSanitized: sanitizeWorkerError(reason), finishedAt: now, leaseId: null, leaseUntil: null },
  });
  await restoreClipStatus(tx, job);
}

async function measureAttemptArtifacts(job: ClipJob, leaseId: string, result: Record<string, unknown>, mediaRoot: string) {
  const name = clipArtifactName(job.type);
  if (!name && job.type !== "EXTRACT_TRANSCRIBE") return [];
  const root = await realpath(mediaRoot);
  const normalize = (path: string) => process.platform === "win32" ? path.toLowerCase() : path;
  async function inspect(reported: unknown, expected: string, digest?: string, maxBytes?: number) {
    const measured = await measureClippingFile(asString(reported), [root], maxBytes);
    if (normalize(measured.path) !== normalize(expected) || (digest !== undefined && measured.sha256 !== digest)) {
      throw new CommandError("The worker output path or digest does not match this attempt.");
    }
    return measured;
  }
  if (name) {
    const framing = job.type === "ANALYZE_SCENES_FACES";
    return [await inspect(result[framing ? "framingDataPath" : "outputPath"],
      clipAttemptPath(root, job.entityId, job.id, leaseId, name),
      framing ? undefined : asString(result.sha256), framing ? 64_000_000 : undefined)];
  }
  const version = asString(result.version);
  if (!/^[a-f0-9]{32}$/.test(version)) throw new CommandError("The transcript artifact version is invalid.");
  const source = join(root, "sources", job.entityId);
  const audioSha256 = asString(result.audioSha256);
  const wav = await inspect(result.audioWavPath, join(source, "audio", `${job.id}-${leaseId}.wav`), audioSha256);
  const artifact = join(source, "transcripts", version);
  const words = await inspect(result.wordsJsonPath, join(artifact, "words.json"), asString(result.wordsSha256), 40_000_000);
  const segments = await inspect(result.segmentsJsonPath, join(artifact, "segments.json"), asString(result.segmentsSha256), 40_000_000);
  for (const measured of [words, segments]) {
    const data = await readPinnedRenderJson(measured.path, measured.sha256, [root]) as Record<string, unknown> | null;
    if (!data || data.audioSha256 !== audioSha256 || data.asrModel !== result.asrModel ||
        !Array.isArray(data[measured === words ? "words" : "segments"])) {
      throw new CommandError("The transcript does not match the extracted audio or model.");
    }
  }
  return [wav, words, segments];
}

export async function authorizeClipJobLlm(jobId: string, leaseId: string) {
  const now = new Date();
  const roots = await getAllowedSourceRoots();
  return db.$transaction(async tx => {
    const job = await tx.clipJob.findFirst({
      where: { id: jobId, leaseId, leaseUntil: { gt: now }, type: "RECOMMEND_CANDIDATES",
        status: { in: ["CLAIMED", "RUNNING"] } },
    });
    return !!job && !await jobBlocker(tx, job, roots, now);
  });
}

async function discardAbandonedAttempt(mediaRoot: string, job: ClipJob) {
  const { id, entityId, leaseId, completedLeaseId } = job;
  if (!leaseId || leaseId === completedLeaseId ||
      ![id, entityId, leaseId].every(value => /^[A-Za-z0-9_-]{1,120}$/.test(value))) return;
  const root = await realpath(mediaRoot).catch(() => null);
  if (!root) return;
  const name = clipArtifactName(job.type);
  const directories = [join(root, "staging", id, leaseId)];
  if (name) directories.push(dirname(clipAttemptPath(root, entityId, id, leaseId, name)));
  const files = job.type === "EXTRACT_TRANSCRIBE" ? [join(root, "sources", entityId, "audio", `${id}-${leaseId}.wav`)] : [];
  for (const [paths, recursive] of [[directories, true], [files, false]] as const) {
    for (const path of paths) {
      // These locations belong only to a rejected attempt. Never follow substitutions.
      if (await realpath(path).catch(() => null) !== path) continue;
      await rm(path, { recursive, force: true }).catch(() => undefined);
    }
  }
}

export async function claimNextClipJob(workerId: string, now = new Date(), capabilities: string[] = []) {
  if (!capabilities.includes(verifiedWorkerCapability)) return null;
  const [mediaRoot, allowedSourceRoots] = await Promise.all([
    resolveClippingMediaRoot(),
    getAllowedSourceRoots(),
  ]);
  let abandoned: ClipJob | undefined;
  const claimedJob = await db.$transaction(async (tx) => {
    const candidate = await tx.clipJob.findFirst({
      where: {
        OR: [
          {
            status: "QUEUED",
            OR: [{ nextEligibleAt: null }, { nextEligibleAt: { lte: now } }],
          },
          {
            status: { in: ["CLAIMED", "RUNNING"] as ClipJobStatus[] },
            leaseUntil: { lte: now },
          },
        ],
      },
      orderBy: [{ priority: "asc" }, { createdAt: "asc" }],
    });
    if (!candidate) return null;
    const blocker = await jobBlocker(tx, candidate, allowedSourceRoots, now);
    if (blocker) {
      await cancelJob(tx, candidate, blocker, now);
      abandoned = candidate;
      return null;
    }
    if (candidate.attempt >= candidate.maxAttempts) {
      await tx.clipJob.update({
        where: { id: candidate.id },
        data: {
          status: "FAILED",
          activeKey: null,
          errorSanitized: "Job lease expired after maximum retry attempts.",
          finishedAt: now,
          leaseId: null,
          leaseUntil: null,
        },
      });
      await restoreClipStatus(tx, candidate);
      abandoned = candidate;
      return null;
    }

    const leaseId = randomUUID();
    const leaseUntil = new Date(now.getTime() + LEASE_DURATION_MS);
    const claimed = await tx.clipJob.updateMany({
      where: {
        id: candidate.id,
        status: candidate.status,
        attempt: candidate.attempt,
      },
      data: {
        status: "CLAIMED",
        workerId,
        leaseId,
        leaseUntil,
        attempt: { increment: 1 },
        startedAt: candidate.startedAt ?? now,
        stageLabel: "Claimed by worker",
      },
    });
    if (!claimed.count) return null;
    const job = await tx.clipJob.findUniqueOrThrow({ where: { id: candidate.id } });
    return {
      job: {
        id: job.id,
        type: job.type,
        entityType: job.entityType,
        entityId: job.entityId,
        payload: job.payload,
        attempt: job.attempt,
        maxAttempts: job.maxAttempts,
      },
      leaseId,
      leaseUntil: leaseUntil.toISOString(),
      retiredLeaseId: candidate.leaseId,
      protocol: verifiedWorkerCapability,
      mediaRoot,
      allowedSourceRoots,
    };
  });
  if (abandoned) await discardAbandonedAttempt(mediaRoot, abandoned);
  return claimedJob;
}

export async function heartbeatClipJob(input: {
  jobId: string;
  leaseId: string;
  progressPct: number;
  stageLabel: string;
  logPath?: string;
}, now = new Date()) {
  const leaseUntil = new Date(now.getTime() + LEASE_DURATION_MS);
  const updated = await db.clipJob.updateMany({
    where: {
      id: input.jobId,
      leaseId: input.leaseId,
      leaseUntil: { gt: now },
      status: { in: ["CLAIMED", "RUNNING"] },
    },
    data: {
      status: "RUNNING",
      leaseUntil,
      progressPct: Math.max(0, Math.min(100, input.progressPct)),
      stageLabel: input.stageLabel.slice(0, 200),
      ...(input.logPath ? { logPath: input.logPath.slice(0, 500) } : {}),
    },
  });
  return updated.count > 0 ? { ok: true, leaseUntil: leaseUntil.toISOString() } : null;
}

function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function asNumber(value: unknown, fallback = 0): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

export async function completeClipJob(input: {
  jobId: string;
  leaseId: string;
  result: Record<string, unknown>;
  logPath?: string;
}, at?: Date) {
  const now = at ?? new Date();
  const roots = await getAllowedSourceRoots();
  const mediaRoot = await resolveClippingMediaRoot();
  // Read large artifacts without holding the SQLite write transaction or blocking heartbeats.
  const attempt = await db.clipJob.findUnique({ where: { id: input.jobId } });
  if (!attempt) return null;
  let measured: Awaited<ReturnType<typeof measureAttemptArtifacts>> | undefined;
  if (attempt.leaseId === input.leaseId && attempt.leaseUntil && attempt.leaseUntil > now &&
      ["CLAIMED", "RUNNING"].includes(attempt.status)) {
    try { measured = await measureAttemptArtifacts(attempt, input.leaseId, input.result, mediaRoot); }
    catch { /* An unavailable or inconsistent output is rejected under the current lease. */ }
  }

  return db.$transaction(async (tx) => {
    const job = await tx.clipJob.findUnique({ where: { id: input.jobId } });
    if (!job) return null;
    const receipt = { ok: true, jobId: job.id };
    if (job.completedLeaseId === input.leaseId) return { ...receipt, adopted: true };
    if (job.leaseId !== input.leaseId || !job.leaseUntil || job.leaseUntil <= now ||
        !["CLAIMED", "RUNNING"].includes(job.status)) {
      return { ...receipt, adopted: false };
    }

    const checkedAt = at ?? new Date();
    if (job.leaseUntil <= checkedAt) return { ...receipt, adopted: false };
    const payload = payloadOf(job);
    const blocker = await jobBlocker(tx, job, roots, checkedAt);
    if (blocker) {
      await cancelJob(tx, job, blocker, checkedAt);
      return { ...receipt, adopted: false };
    }

    if (attempt.type !== job.type || attempt.entityId !== job.entityId || attempt.inputHash !== job.inputHash ||
        !measured || !(await Promise.all(measured.map(file => measuredFileIsCurrent(file, mediaRoot)))).every(Boolean)) {
      await cancelJob(tx, job, "Verified output for this worker attempt is unavailable or has changed. Re-queue this job.", checkedAt);
      return { ...receipt, adopted: false };
    }
    const r = input.result;
    const fallbackWarning = asString(r.fallbackWarning);
    const artifact = clipArtifactName(job.type) ? measured[0] : null;
    if (job.leaseUntil <= (at ?? new Date())) return { ...receipt, adopted: false };

    if (job.type === "INGEST_PROBE" && job.entityType === "source") {
      const realHash = asString(r.fileSha256);
      const source = await tx.clippingSource.findUniqueOrThrow({ where: { id: job.entityId } });
      if (!sha256Pattern.test(realHash)) {
        await cancelJob(tx, job, "The worker did not provide a verified source digest. Re-ingest the video.", now);
        return { ...receipt, adopted: false };
      }
      {
        const duplicate = await tx.clippingSource.findFirst({
          where: {
            id: { not: source.id },
            fileSha256: realHash,
            defaultCampaignId: source.defaultCampaignId,
          },
          select: { id: true, title: true },
        });
        if (duplicate) {
          await tx.clipJob.update({
            where: { id: job.id },
            data: {
              status: "FAILED",
              progressPct: 100,
              stageLabel: "Duplicate source detected",
              errorSanitized: `Duplicate file (matches “${duplicate.title}” for the same campaign). Open the existing source instead.`,
              leaseId: null,
              leaseUntil: null,
              finishedAt: now,
              ...(input.logPath ? { logPath: input.logPath.slice(0, 500) } : {}),
            },
          });
          await activity(tx, "clippingSource", source.id, `Skipped duplicate source “${source.title}” (matches “${duplicate.title}”)`);
          return { ...receipt, adopted: false, duplicateOf: duplicate.id };
        }
      }

      await tx.clipJob.update({
        where: { id: job.id },
        data: {
          status: "SUCCEEDED",
          completedLeaseId: input.leaseId,
          activeKey: null,
          progressPct: 100,
          stageLabel: "Completed",
          result: input.result as Prisma.InputJsonValue,
          leaseId: null,
          leaseUntil: null,
          finishedAt: now,
          errorSanitized: null,
          ...(input.logPath ? { logPath: input.logPath.slice(0, 500) } : {}),
        },
      });
      const sourceChanged = realHash !== source.fileSha256;
      const updated = await tx.clippingSource.update({
        where: { id: source.id },
        data: {
          fileSha256: realHash,
          fileSizeBytes: BigInt(Math.max(0, Math.round(asNumber(r.fileSizeBytes)))),
          durationMs: Math.round(asNumber(r.durationMs)),
          width: Math.round(asNumber(r.width)),
          height: Math.round(asNumber(r.height)),
          fps: asNumber(r.fps),
          ...(sourceChanged ? { activeTranscriptId: null, audioWavPath: "", audioSha256: "" } : {}),
        },
      });
      if (sourceChanged) {
        await tx.clipCandidate.deleteMany({ where: { sourceId: source.id, status: "SUGGESTED" } });
        await tx.clipProject.updateMany({
          where: { sourceId: source.id, status: { not: "ARCHIVED" } },
          data: { revision: { increment: 1 }, status: "DRAFT", humanMeaningVerified: false,
            meaningReviewSha256: null, complianceApprovedAt: null },
        });
      }
      await enqueueClipJob(tx, {
        type: "EXTRACT_TRANSCRIBE", entityType: "source", entityId: source.id, priority: 40,
        payload: { ...sourceInput(updated), autoRecommend: Boolean(payload.autoRecommend), campaignId: asString(payload.campaignId) || null },
      });
      return { ...receipt, adopted: true };
    }

    if (job.type === "EXTRACT_TRANSCRIBE" && (
      r.sourceFileSha256 !== payload.sourceSha256 || !sha256Pattern.test(asString(r.wordsSha256)) ||
      !sha256Pattern.test(asString(r.audioSha256))
    )) {
      await cancelJob(tx, job, "The transcript has no verified source or artifact digest. Re-queue source processing.", now);
      return { ...receipt, adopted: false };
    }

    await tx.clipJob.update({
      where: { id: job.id },
      data: {
        status: "SUCCEEDED",
        completedLeaseId: input.leaseId,
        activeKey: null,
        progressPct: 100,
        stageLabel: fallbackWarning ? "Completed (heuristic fallback)" : "Completed",
        result: input.result as Prisma.InputJsonValue,
        leaseId: null,
        leaseUntil: null,
        finishedAt: now,
        errorSanitized: fallbackWarning ? sanitizeWorkerError(fallbackWarning) : null,
        ...(input.logPath ? { logPath: input.logPath.slice(0, 500) } : {}),
      },
    });

    if (job.type === "EXTRACT_TRANSCRIBE" && job.entityType === "source") {
      const source = await tx.clippingSource.findUniqueOrThrow({ where: { id: job.entityId } });
      const latest = await tx.clippingTranscript.findFirst({
        where: { sourceId: source.id },
        orderBy: { version: "desc" },
      });
      const version = (latest?.version ?? 0) + 1;
      const transcript = await tx.clippingTranscript.create({
        data: {
          sourceId: source.id,
          version,
          audioSha256: asString(r.audioSha256),
          asrModel: asString(r.asrModel, "unknown"),
          computeType: asString(r.computeType, "int8"),
          language: asString(r.language, "en"),
          wordCount: Math.round(asNumber(r.wordCount)),
          wordsJsonPath: asString(r.wordsJsonPath),
          wordsSha256: asString(r.wordsSha256),
          sourceFileSha256: asString(r.sourceFileSha256),
          segmentsJsonPath: asString(r.segmentsJsonPath),
        },
      });
      const updated = await tx.clippingSource.update({
        where: { id: source.id },
        data: { audioWavPath: asString(r.audioWavPath), audioSha256: transcript.audioSha256, activeTranscriptId: transcript.id },
      });
      await activity(tx, "clippingSource", source.id, `Transcribed “${source.title}” (${transcript.wordCount} words)`);

      if (payload.autoRecommend) {
        const campaign = updated.defaultCampaignId ? await tx.clippingCampaign.findUnique({ where: { id: updated.defaultCampaignId } }) : null;
        await enqueueClipJob(tx, {
          type: "RECOMMEND_CANDIDATES", entityType: "source", entityId: source.id, priority: 45,
          payload: recommendationInput(updated, transcript, campaign),
        });
      }
    } else if (job.type === "RECOMMEND_CANDIDATES" && job.entityType === "source") {
      const items = Array.isArray(r.candidates) ? r.candidates : [];
      const source = await tx.clippingSource.findUniqueOrThrow({ where: { id: job.entityId } });
      const transcriptId = asString(payload.transcriptId) || source.activeTranscriptId;
      if (transcriptId && items.length) {
        await tx.clipCandidate.deleteMany({
          where: { sourceId: source.id, status: "SUGGESTED" },
        });
        let rank = 1;
        for (const raw of items) {
          if (!raw || typeof raw !== "object") continue;
          const item = raw as Record<string, unknown>;
          const startMs = Math.max(0, Math.round(asNumber(item.startMs)));
          const endMs = Math.max(startMs + 1000, Math.round(asNumber(item.endMs, startMs + 30000)));
          await tx.clipCandidate.create({
            data: {
              sourceId: source.id,
              transcriptId,
              campaignId: asString(payload.campaignId) || source.defaultCampaignId || null,
              startMs,
              endMs,
              hookExcerpt: asString(item.hookExcerpt).slice(0, 400),
              suggestedTitle: asString(item.suggestedTitle).slice(0, 160),
              hookCategory: asString(item.hookCategory, "STORY").slice(0, 40),
              topicTag: asString(item.topicTag).slice(0, 80),
              rationale: asString(item.rationale, "Selected by highlight recommender.").slice(0, 1000),
              contextNote: asString(item.contextNote).slice(0, 500),
              scoreOverall: asNumber(item.scoreOverall),
              scoreHook: asNumber(item.scoreHook),
              scoreClarity: asNumber(item.scoreClarity),
              scoreEmotion: asNumber(item.scoreEmotion),
              scorePayoff: asNumber(item.scorePayoff),
              scorePacing: asNumber(item.scorePacing),
              scoreFreshness: asNumber(item.scoreFreshness),
              scoreRelevance: asNumber(item.scoreRelevance),
              overlapGroupId: asString(item.overlapGroupId) || null,
              maxOverlapIou: asNumber(item.maxOverlapIou),
              llmProvider: asString(r.llmProvider, "heuristic"),
              llmModel: asString(r.llmModel, "local"),
              promptHash: asString(r.promptHash, "v1"),
              rankOrder: rank++,
            },
          });
        }
        await activity(
          tx,
          "clippingSource",
          source.id,
          `Ranked ${rank - 1} clip candidates for “${source.title}”${fallbackWarning ? " (heuristic fallback)" : ""}`,
        );
      }
    } else if (artifact && job.type === "ANALYZE_SCENES_FACES") {
      const clip = await tx.clipProject.update({
        where: { id: job.entityId }, include: { source: true, campaign: true },
        // Analysis can update crop data. The framing mode belongs to the editor.
        data: { framingDataPath: artifact.path, framingSha256: artifact.sha256 },
      });
      if (payload.enqueuePreview) {
        const transcript = await tx.clippingTranscript.findUniqueOrThrow({ where: { id: clip.transcriptVersionId } });
        await enqueueClipJob(tx, {
          type: "RENDER_PREVIEW", entityType: "clip", entityId: clip.id, priority: 25,
          payload: await clipRenderInput(clip, transcript, roots),
        });
      }
    } else if (artifact && (job.type === "RENDER_PREVIEW" || job.type === "RENDER_FINAL")) {
      const existing = await tx.clipProject.findUniqueOrThrow({ where: { id: job.entityId }, include: { source: true } });
      const final = job.type === "RENDER_FINAL";
      const clip = await tx.clipProject.update({
        where: { id: job.entityId, revision: existing.revision },
        data: final ? {
          exportVideoPath: artifact.path, exportSha256: artifact.sha256,
          exportDurationMs: Math.round(asNumber(r.durationMs)),
          exportRevision: existing.revision, exportSourceIdentity: sourceIdentity(existing.source),
          exportRenderIdentity: renderArtifactIdentity(payload), status: "EXPORTED",
        } : {
          previewVideoPath: artifact.path, previewSha256: artifact.sha256,
          previewRevision: existing.revision, previewSourceIdentity: sourceIdentity(existing.source),
          previewRenderIdentity: renderArtifactIdentity(payload),
          status: existing.status === "EXPORT_QUEUED" || existing.status === "EXPORTED" ? existing.status : "PREVIEW_READY",
        },
      });
      await activity(tx, "clipProject", clip.id, final ? `Exported 1080×1920 final for “${clip.title}”` : `Rendered preview for “${clip.title}”`);
    }

    return { ...receipt, adopted: true };
  });
}

export async function failClipJob(input: {
  jobId: string;
  leaseId: string;
  errorCode: string;
  message: string;
  retryable: boolean;
  logPath?: string;
}, now = new Date()) {
  const sanitized = sanitizeWorkerError(`${input.errorCode}: ${input.message}`);
  return db.$transaction(async (tx) => {
    const job = await tx.clipJob.findFirst({
      where: { id: input.jobId, leaseId: input.leaseId, leaseUntil: { gt: now }, status: { in: ["CLAIMED", "RUNNING"] } },
    });
    if (!job) return null;

    const shouldRetry = input.retryable && job.attempt < job.maxAttempts;
    if (shouldRetry) {
      const backoffMs = Math.min(300_000, 10_000 * Math.pow(2, Math.max(0, job.attempt - 1)));
      const nextEligibleAt = new Date(now.getTime() + backoffMs);
      await tx.clipJob.update({
        where: { id: job.id },
        data: {
          status: "QUEUED",
          leaseId: null,
          leaseUntil: null,
          nextEligibleAt,
          stageLabel: `Retrying (${job.attempt}/${job.maxAttempts})`,
          errorSanitized: sanitized,
          ...(input.logPath ? { logPath: input.logPath.slice(0, 500) } : {}),
        },
      });
      return { ok: true, status: "QUEUED", nextEligibleAt: nextEligibleAt.toISOString() };
    }

    await tx.clipJob.update({
      where: { id: job.id },
      data: {
        status: "FAILED",
        activeKey: null,
        leaseId: null,
        leaseUntil: null,
        finishedAt: now,
        stageLabel: "Failed",
        errorSanitized: sanitized,
        ...(input.logPath ? { logPath: input.logPath.slice(0, 500) } : {}),
      },
    });
    await restoreClipStatus(tx, job);
    return { ok: true, status: "FAILED" };
  });
}
