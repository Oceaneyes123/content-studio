import { createHash, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import type { ClipJobStatus, ClipJobType, Prisma } from "../../generated/prisma/client";
import { activity } from "../commands";
import { databasePath } from "../database-path";
import { db } from "../db";
import { clippingSecretVault } from "../vault";
import { getAllowedSourceRoots, resolveClippingMediaRoot } from "./paths";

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
    maxAttempts?: number;
  },
) {
  const inputHash = hashJobInput({ type: input.type, entityId: input.entityId, payload: input.payload });
  const idempotencyKey = input.idempotencyKey ?? `${input.type}:${input.entityId}:${inputHash}`;
  const existing = await tx.clipJob.findUnique({ where: { idempotencyKey } });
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
      inputHash,
      payload: input.payload,
      priority: input.priority ?? 50,
      maxAttempts: input.maxAttempts ?? 3,
      stageLabel: "Queued",
    },
  });
}

export async function claimNextClipJob(workerId: string, now = new Date()) {
  const [mediaRoot, allowedSourceRoots] = await Promise.all([
    resolveClippingMediaRoot(),
    getAllowedSourceRoots(),
  ]);
  return db.$transaction(async (tx) => {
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
    if (candidate.attempt >= candidate.maxAttempts) {
      await tx.clipJob.update({
        where: { id: candidate.id },
        data: {
          status: "FAILED",
          errorSanitized: "Job lease expired after maximum retry attempts.",
          finishedAt: now,
          leaseId: null,
          leaseUntil: null,
        },
      });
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
      mediaRoot,
      allowedSourceRoots,
    };
  });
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
}, now = new Date()) {
  return db.$transaction(async (tx) => {
    const job = await tx.clipJob.findFirst({
      where: { id: input.jobId, leaseId: input.leaseId, status: { in: ["CLAIMED", "RUNNING"] } },
    });
    if (!job) return null;

    const payload = (job.payload && typeof job.payload === "object" ? job.payload : {}) as Record<string, unknown>;
    const r = input.result;
    const fallbackWarning = asString(r.fallbackWarning);

    if (job.type === "INGEST_PROBE" && job.entityType === "source") {
      const realHash = asString(r.fileSha256);
      const source = await tx.clippingSource.findUniqueOrThrow({ where: { id: job.entityId } });
      if (realHash) {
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
          return { ok: true, jobId: job.id, duplicateOf: duplicate.id };
        }
      }

      await tx.clipJob.update({
        where: { id: job.id },
        data: {
          status: "SUCCEEDED",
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
      await tx.clippingSource.update({
        where: { id: job.entityId },
        data: {
          fileSha256: realHash || undefined,
          fileSizeBytes: BigInt(Math.max(0, Math.round(asNumber(r.fileSizeBytes)))),
          durationMs: Math.round(asNumber(r.durationMs)),
          width: Math.round(asNumber(r.width)),
          height: Math.round(asNumber(r.height)),
          fps: asNumber(r.fps),
        },
      });
      await enqueueClipJob(tx, {
        type: "EXTRACT_TRANSCRIBE",
        entityType: "source",
        entityId: job.entityId,
        priority: 40,
        payload: {
          localFilePath: asString(payload.localFilePath),
          autoRecommend: Boolean(payload.autoRecommend),
          campaignId: asString(payload.campaignId) || null,
        },
      });
      return { ok: true, jobId: job.id };
    }

    await tx.clipJob.update({
      where: { id: job.id },
      data: {
        status: "SUCCEEDED",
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
          segmentsJsonPath: asString(r.segmentsJsonPath),
        },
      });
      await tx.clippingSource.update({
        where: { id: source.id },
        data: {
          audioWavPath: asString(r.audioWavPath),
          audioSha256: asString(r.audioSha256),
          activeTranscriptId: transcript.id,
        },
      });
      await activity(tx, "clippingSource", source.id, `Transcribed “${source.title}” (${transcript.wordCount} words)`);

      if (payload.autoRecommend) {
        const campaignId = asString(payload.campaignId) || source.defaultCampaignId;
        const campaign = campaignId ? await tx.clippingCampaign.findUnique({ where: { id: campaignId } }) : null;
        await enqueueClipJob(tx, {
          type: "RECOMMEND_CANDIDATES",
          entityType: "source",
          entityId: source.id,
          priority: 45,
          payload: {
            transcriptId: transcript.id,
            wordsJsonPath: transcript.wordsJsonPath,
            audioWavPath: asString(r.audioWavPath),
            campaignId: campaign?.id ?? null,
            campaignRules: campaign
              ? {
                  name: campaign.name,
                  brand: campaign.brand,
                  niche: campaign.niche,
                  minDurationMs: campaign.minDurationMs,
                  maxDurationMs: campaign.maxDurationMs,
                  allowJumpCuts: campaign.allowJumpCuts,
                  editingRestrictions: campaign.editingRestrictions,
                }
              : null,
          },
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
    } else if (job.type === "ANALYZE_SCENES_FACES" && job.entityType === "clip") {
      const clip = await tx.clipProject.update({
        where: { id: job.entityId },
        data: {
          framingDataPath: asString(r.framingDataPath),
          framingMode: (["AUTO_ACTIVE_SPEAKER", "SPLIT_TWO_SPEAKER", "STATIC_MANUAL", "CENTER_CARD_16_9"].includes(
            asString(r.recommendedFramingMode),
          )
            ? asString(r.recommendedFramingMode)
            : undefined) as "AUTO_ACTIVE_SPEAKER" | "SPLIT_TWO_SPEAKER" | "STATIC_MANUAL" | "CENTER_CARD_16_9" | undefined,
        },
      });
      if (payload.enqueuePreview) {
        const source = await tx.clippingSource.findUniqueOrThrow({ where: { id: clip.sourceId } });
        const transcript = await tx.clippingTranscript.findUnique({ where: { id: clip.transcriptVersionId } });
        await enqueueClipJob(tx, {
          type: "RENDER_PREVIEW",
          entityType: "clip",
          entityId: clip.id,
          priority: 25,
          payload: {
            sourceVideoPath: source.localFilePath,
            wordsJsonPath: transcript?.wordsJsonPath ?? "",
            framingDataPath: asString(r.framingDataPath),
            framingMode: clip.framingMode,
            manualFramingJson: clip.manualFramingJson,
            startMs: clip.startMs,
            endMs: clip.endMs,
            segmentsJson: clip.segmentsJson,
            captionTemplate: clip.captionTemplate,
            captionOverridesJson: clip.captionOverridesJson,
            hookBannerText: clip.hookBannerText,
            denoiseAudio: clip.denoiseAudio,
            targetLufs: clip.targetLufs,
            revision: clip.revision,
          },
        });
      }
    } else if (job.type === "RENDER_PREVIEW" && job.entityType === "clip") {
      const clip = await tx.clipProject.update({
        where: { id: job.entityId },
        data: {
          previewVideoPath: asString(r.outputPath),
          previewRevision: Math.round(asNumber(payload.revision, 1)),
          status: "PREVIEW_READY",
        },
      });
      await activity(tx, "clipProject", clip.id, `Rendered preview for “${clip.title}”`);
    } else if (job.type === "RENDER_FINAL" && job.entityType === "clip") {
      const clip = await tx.clipProject.update({
        where: { id: job.entityId },
        data: {
          exportVideoPath: asString(r.outputPath),
          exportSha256: asString(r.sha256),
          exportDurationMs: Math.round(asNumber(r.durationMs)),
          exportRevision: Math.round(asNumber(payload.revision, 1)),
          status: "EXPORTED",
        },
      });
      await activity(tx, "clipProject", clip.id, `Exported 1080×1920 final for “${clip.title}”`);
    }

    return { ok: true, jobId: job.id };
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
      where: { id: input.jobId, leaseId: input.leaseId, status: { in: ["CLAIMED", "RUNNING"] } },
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
        leaseId: null,
        leaseUntil: null,
        finishedAt: now,
        stageLabel: "Failed",
        errorSanitized: sanitized,
        ...(input.logPath ? { logPath: input.logPath.slice(0, 500) } : {}),
      },
    });
    return { ok: true, status: "FAILED" };
  });
}
