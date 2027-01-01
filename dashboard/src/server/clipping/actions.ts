"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import {
  CLIPPING_PLATFORMS,
  estimateClipPayoutCents,
  splitCsv,
} from "../../domain/clipping";
import type { Prisma } from "../../generated/prisma/client";
import { contextInputSchema } from "../../domain/clip-context";
import { reviewInput, reviewSegments } from "../../domain/clip-review";
import type { FormState } from "../actions";
import { activity, CommandError } from "../commands";
import { databasePath } from "../database-path";
import { db } from "../db";
import { clippingSecretVault, type ClippingSecretKey } from "../vault";
import { enqueueClipJob, getOrCreateWorkerToken, hashJobInput } from "./jobs";
import { renderInputSha256, reviewSnapshot, savedReviewInput } from "./review";
import { pinRenderFile, verifySourceVideo } from "./media-file";
import { matchesSubmissionExport, requireSubmissionExport } from "./submission-export";
import { loadClipTranscript, sha256Pattern } from "./transcript";
import { clipInput, clipRenderInput, currentCompliance, recommendationInput, renderArtifactIdentity, sourceInput, sourceIdentity } from "./pipeline";
import { extractCampaignBriefWithLlm, LlmConfigError } from "./llm";
import { assertContainedFile, getAllowedSourceRoots, PathBoundaryError, resolveClippingMediaRoot } from "./paths";
import {
  campaignFormSchema,
  clipEditsSchema,
  clippingSettingsSchema,
  sourceIngestSchema,
  submissionCreateSchema,
  submissionUpdateSchema,
  type ExtractedBrief,
} from "./validation";

function parseOrThrow<T extends z.ZodType>(schema: T, raw: unknown): z.output<T> {
  const result = schema.safeParse(raw);
  if (!result.success) {
    const issue = result.error.issues[0];
    throw new CommandError(`${issue.path.join(" ").replace(/([a-z])([A-Z])/g, "$1 $2") || "Form"}: ${issue.message}`);
  }
  return result.data;
}

type ClipFormState = FormState & { revision?: number };

async function runTx(operation: (tx: Prisma.TransactionClient) => Promise<string | number | void>, success = "Saved."): Promise<ClipFormState> {
  let result: string | number | void;
  try {
    result = await db.$transaction(operation);
  } catch (error) {
    if (error instanceof CommandError || error instanceof PathBoundaryError) return { error: error.message };
    console.error(JSON.stringify({ event: "clipping_mutation_failed", type: error instanceof Error ? error.name : "Unknown" }));
    return { error: "Could not save Clipping Studio change. Check database availability and try again." };
  }
  revalidatePath("/clipping", "layout");
  revalidatePath("/activity");
  if (typeof result === "string") redirect(result);
  return typeof result === "number" ? { success, revision: result } : { success };
}

export async function extractCampaignBriefAction(rawBriefText: string): Promise<{ data?: ExtractedBrief; error?: string }> {
  try {
    const data = await extractCampaignBriefWithLlm(rawBriefText);
    return { data };
  } catch (error) {
    if (error instanceof LlmConfigError) return { error: error.message };
    return { error: "Failed to extract campaign brief. Enter fields manually." };
  }
}

function endOfDayInTimeZone(dateIso: string, timeZone: string): Date {
  // Compute UTC timestamp corresponding to 23:59:59.999 in the configured IANA timeZone.
  const [y, m, d] = dateIso.split("-").map(Number);
  const roughUtc = new Date(Date.UTC(y, (m ?? 1) - 1, d ?? 1, 23, 59, 59, 999));
  try {
    const formatter = new Intl.DateTimeFormat("en-US", {
      timeZone,
      hour12: false,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    const parts = Object.fromEntries(formatter.formatToParts(roughUtc).map((p) => [p.type, p.value]));
    const asLocalMs = Date.UTC(
      Number(parts.year),
      Number(parts.month) - 1,
      Number(parts.day),
      Number(parts.hour === "24" ? "0" : parts.hour),
      Number(parts.minute),
      Number(parts.second),
      999,
    );
    const offsetMs = asLocalMs - roughUtc.getTime();
    return new Date(roughUtc.getTime() - offsetMs);
  } catch {
    return roughUtc;
  }
}

export async function saveCampaignAction(id: string | null, _prev: FormState, form: FormData): Promise<FormState> {
  return runTx(async (tx) => {
    const platforms = form.getAll("targetPlatforms").map(String).filter((p) =>
      (CLIPPING_PLATFORMS as readonly string[]).includes(p),
    );
    const values = parseOrThrow(campaignFormSchema, {
      ...Object.fromEntries(form),
      targetPlatforms: platforms,
      allowJumpCuts: form.has("allowJumpCuts"),
      allowZooms: form.has("allowZooms"),
      allowOverlays: form.has("allowOverlays"),
      allowBackgroundMusic: form.has("allowBackgroundMusic"),
      confirmBrief: form.has("confirmBrief"),
    });

    const settings = await tx.settings.findUnique({ where: { id: "workspace" }, select: { timeZone: true } });
    const tz = settings?.timeZone || "Asia/Manila";

    const confirmedAt = values.confirmBrief ? new Date() : null;
    const status = values.status === "ACTIVE" && !confirmedAt && !id ? "DRAFT" : values.status;

    const existing = id ? await tx.clippingCampaign.findUnique({ where: { id } }) : null;
    const briefConfirmedAt = confirmedAt ?? existing?.briefConfirmedAt ?? null;
    if (status === "ACTIVE" && !briefConfirmedAt) {
      throw new CommandError("Confirm the campaign rules before setting status to Active.");
    }

    const data = {
      name: values.name,
      brand: values.brand,
      campaignUrl: values.campaignUrl,
      niche: values.niche,
      targetPlatforms: values.targetPlatforms.join(","),
      status,
      expiresAt: values.expiresAt ? endOfDayInTimeZone(values.expiresAt, tz) : null,
      rpmCents: values.rpmDollars,
      minPayoutCents: values.minPayoutDollars,
      maxPayoutPerClipCents: values.maxPayoutPerClipDollars,
      totalBudgetCents: values.totalBudgetDollars,
      remainingBudgetCents: values.remainingBudgetDollars,
      platformFeeBps: values.platformFeePct,
      audienceCountries: values.audienceCountries,
      eligibilityRules: values.eligibilityRules,
      minDurationMs: values.minDurationSeconds,
      maxDurationMs: values.maxDurationSeconds,
      requiredHashtags: values.requiredHashtags,
      requiredDisclosure: values.requiredDisclosure,
      watermarkAssetPath: values.watermarkAssetPath,
      brandingNotes: values.brandingNotes,
      allowJumpCuts: values.allowJumpCuts,
      allowZooms: values.allowZooms,
      allowOverlays: values.allowOverlays,
      allowBackgroundMusic: values.allowBackgroundMusic,
      editingRestrictions: values.editingRestrictions,
      submissionMode: values.submissionMode,
      submitWindowMinutes: values.submitWindowMinutes,
      effortTier: values.effortTier,
      geoFitScore: values.geoFitScore,
      rawBriefText: values.rawBriefText,
      briefConfirmedAt,
    };

    const campaign = id
      ? await tx.clippingCampaign.update({ where: { id }, data })
      : await tx.clippingCampaign.create({ data });
    await activity(tx, "clippingCampaign", campaign.id, `${id ? "Updated" : "Created"} clipping campaign “${campaign.name}”`);
    return id ? undefined : `/clipping/campaigns/${campaign.id}`;
  });
}

export async function confirmCampaignBriefAction(id: string): Promise<FormState> {
  return runTx(async (tx) => {
    const campaign = await tx.clippingCampaign.update({
      where: { id },
      data: { briefConfirmedAt: new Date(), status: "ACTIVE" },
    });
    await activity(tx, "clippingCampaign", id, `Confirmed & activated campaign “${campaign.name}”`);
  }, "Campaign rules confirmed and activated.");
}

export async function saveClippingSettingsAction(_prev: FormState, form: FormData): Promise<FormState> {
  return runTx(async (tx) => {
    const values = parseOrThrow(clippingSettingsSchema, Object.fromEntries(form));
    await tx.settings.upsert({
      where: { id: "workspace" },
      create: { id: "workspace", ...values },
      update: values,
    });
    await activity(tx, "settings", "workspace", "Updated Clipping Studio settings");
  }, "Clipping settings saved.");
}

export async function saveVaultSecretAction(key: ClippingSecretKey, _prev: FormState, form: FormData): Promise<FormState> {
  const value = String(form.get("secretValue") ?? "").trim();
  const clear = form.has("clearSecret");
  try {
    const vault = clippingSecretVault(databasePath);
    if (clear) {
      await vault.removeSecret(key);
      revalidatePath("/clipping/settings");
      return { success: "Removed protected secret." };
    }
    if (value.length < 6) return { error: "Enter a valid API key or secret value." };
    await vault.setSecret(key, value);
    revalidatePath("/clipping/settings");
    return { success: "Encrypted and stored via Windows DPAPI (CurrentUser)." };
  } catch {
    return { error: "Could not access Windows DPAPI vault. You can set environment variables in .env.local instead." };
  }
}

export async function generateWorkerTokenAction(): Promise<{ token?: string; error?: string }> {
  try {
    const token = await getOrCreateWorkerToken();
    revalidatePath("/clipping/settings");
    return { token };
  } catch {
    return { error: "Could not read or generate worker token. Set CLIPPING_WORKER_TOKEN in .env.local." };
  }
}

export async function ingestSourceAction(_prev: FormState, form: FormData): Promise<FormState> {
  let containedPath: string;
  try {
    const raw = {
      ...Object.fromEntries(form),
      rightsAttested: form.has("rightsAttested"),
      autoRecommend: form.has("autoRecommend"),
    };
    const values = parseOrThrow(sourceIngestSchema, raw);
    const allowedRoots = await getAllowedSourceRoots();
    containedPath = await assertContainedFile(values.localFilePath, allowedRoots);

    return runTx(async (tx) => {
      const campaignId = values.defaultCampaignId || null;
      const existingByPath = await tx.clippingSource.findFirst({
        where: {
          localFilePath: containedPath,
          defaultCampaignId: campaignId,
        },
        select: { id: true },
      });
      if (existingByPath) {
        return `/clipping/sources/${existingByPath.id}`;
      }
      const placeholderHash = `pending-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      const source = await tx.clippingSource.create({
        data: {
          title: values.title,
          originType: values.originType,
          channelId: values.channelId || null,
          defaultCampaignId: campaignId,
          sourceUrl: values.sourceUrl,
          creatorAttribution: values.creatorAttribution,
          rightsAttested: true,
          rightsAttestedAt: new Date(),
          localFilePath: containedPath,
          fileSha256: placeholderHash,
        },
      });
      await enqueueClipJob(tx, {
        type: "INGEST_PROBE",
        entityType: "source",
        entityId: source.id,
        priority: 30,
        payload: {
          localFilePath: containedPath,
          expectedSourceSha256: placeholderHash,
          autoRecommend: values.autoRecommend,
          campaignId,
        },
      });
      await activity(tx, "clippingSource", source.id, `Ingested source “${source.title}” and queued probe/ASR`);
      return `/clipping/sources/${source.id}`;
    });
  } catch (error) {
    if (error instanceof CommandError || error instanceof PathBoundaryError) return { error: error.message };
    return { error: "Failed to validate source file path." };
  }
}

export async function requeueSourcePipelineAction(sourceId: string): Promise<FormState> {
  return queueSourcePipeline(sourceId, false);
}

export async function reingestSourceAction(sourceId: string): Promise<FormState> {
  return queueSourcePipeline(sourceId, true);
}

async function queueSourcePipeline(sourceId: string, reingest: boolean): Promise<FormState> {
  return runTx(async (tx) => {
    const source = await tx.clippingSource.findUniqueOrThrow({ where: { id: sourceId } });
    if (!source.rightsAttested) throw new CommandError("Rights attestation is required before processing.");
    const transcript = source.activeTranscriptId && !reingest
      ? await tx.clippingTranscript.findUnique({ where: { id: source.activeTranscriptId } }) : null;
    const campaign = source.defaultCampaignId
      ? await tx.clippingCampaign.findUnique({ where: { id: source.defaultCampaignId } }) : null;
    const options = { autoRecommend: true, campaignId: source.defaultCampaignId };
    if (transcript?.sourceId === source.id && transcript.sourceFileSha256 === source.fileSha256 && transcript.wordsSha256) {
      await enqueueClipJob(tx, {
        type: "RECOMMEND_CANDIDATES", entityType: "source", entityId: source.id, priority: 40,
        payload: recommendationInput(source, transcript, campaign),
      });
    } else if (!reingest && sha256Pattern.test(source.fileSha256)) {
      await enqueueClipJob(tx, {
        type: "EXTRACT_TRANSCRIBE", entityType: "source", entityId: source.id, priority: 40,
        payload: { ...sourceInput(source), ...options },
      });
    } else {
      await enqueueClipJob(tx, {
        type: "INGEST_PROBE", entityType: "source", entityId: source.id, priority: 30,
        payload: { localFilePath: source.localFilePath, expectedSourceSha256: source.fileSha256, ...options },
      });
    }
    await activity(tx, "clippingSource", source.id, `Queued source processing for “${source.title}”`);
  }, "Source pipeline queued.");
}

export async function triageCandidateAction(input: {
  candidateId: string;
  action: "APPROVE" | "REJECT";
  startMs?: number;
  endMs?: number;
  rejectionReason?: string;
  triageSeconds?: number;
}): Promise<FormState> {
  return runTx(async (tx) => {
    const candidate = await tx.clipCandidate.findUniqueOrThrow({
      where: { id: input.candidateId },
      include: { source: true, campaign: true, transcript: true, clipProject: true },
    });
    const startMs = Math.max(0, Math.round(input.startMs ?? candidate.startMs));
    const endMs = Math.max(startMs + 2000, Math.round(input.endMs ?? candidate.endMs));
    const addTriageSec = Math.max(0, Math.min(3600, Math.round(input.triageSeconds ?? 0)));

    if (input.action === "REJECT") {
      await tx.clipCandidate.update({
        where: { id: candidate.id },
        data: {
          status: "REJECTED",
          startMs,
          endMs,
          rejectionReason: (input.rejectionReason ?? "").slice(0, 200),
          triageSeconds: { increment: addTriageSec },
        },
      });
      await activity(tx, "clippingSource", candidate.sourceId, `Rejected candidate #${candidate.rankOrder} (${input.rejectionReason || "no reason"})`);
      return;
    }

    if (candidate.clipProject) {
      return `/clipping/clips/${candidate.clipProject.id}`;
    }

    await tx.clipCandidate.update({
      where: { id: candidate.id },
      data: {
        status: "PROMOTED",
        startMs,
        endMs,
        triageSeconds: { increment: addTriageSec },
      },
    });

    const title = candidate.suggestedTitle || candidate.hookExcerpt.slice(0, 72) || `Clip #${candidate.rankOrder}`;
    const clip = await tx.clipProject.create({
      data: {
        candidateId: candidate.id,
        sourceId: candidate.sourceId,
        campaignId: candidate.campaignId,
        transcriptVersionId: candidate.transcriptId,
        title,
        startMs,
        endMs,
        segmentsJson: [{ inMs: startMs, outMs: endMs }],
        suggestedTitle: title,
        suggestedCaption: candidate.hookExcerpt,
        suggestedHashtags: candidate.campaign?.requiredHashtags ?? "",
        disclosureText: candidate.campaign?.requiredDisclosure ?? "#ad",
        status: "PREVIEW_QUEUED",
      },
    });

    await enqueueClipJob(tx, {
      type: "ANALYZE_SCENES_FACES",
      entityType: "clip",
      entityId: clip.id,
      priority: 20,
      payload: { ...clipInput({ ...clip, source: candidate.source, campaign: candidate.campaign }, candidate.transcript), enqueuePreview: true },
    });

    await activity(tx, "clipProject", clip.id, `Promoted candidate #${candidate.rankOrder} to review queue`);
    return `/clipping/clips/${clip.id}`;
  });
}

export async function reorderCandidateAction(sourceId: string, candidateId: string, direction: "UP" | "DOWN"): Promise<FormState> {
  return runTx(async (tx) => {
    const list = await tx.clipCandidate.findMany({
      where: { sourceId },
      orderBy: [{ rankOrder: "asc" }, { id: "asc" }],
      select: { id: true, rankOrder: true },
    });
    const idx = list.findIndex((item) => item.id === candidateId);
    if (idx < 0) throw new CommandError("Candidate not found.");
    const swapIdx = direction === "UP" ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= list.length) return;
    const current = list[idx];
    const target = list[swapIdx];
    await tx.clipCandidate.update({ where: { id: current.id }, data: { rankOrder: target.rankOrder } });
    await tx.clipCandidate.update({ where: { id: target.id }, data: { rankOrder: current.rankOrder } });
  }, "Candidate order updated.");
}

async function verifyClipVideo(clipId: string, roots: string[]) {
  const clip = await db.clipProject.findUnique({ where: { id: clipId }, include: { source: true } });
  if (!clip) throw new CommandError("The clip no longer exists.");
  await verifySourceVideo(clip.source, roots);
  return sourceIdentity(clip.source);
}

const staleClip = "This clip changed in another editor. Reload to review the latest revision. Copy any unsaved edits first.";

export async function saveClipEditsAction(clipId: string, _prev: FormState, form: FormData): Promise<ClipFormState> {
  const roots = await getAllowedSourceRoots();
  let verifiedSource: string | undefined;
  if (form.has("humanMeaningVerified") || form.get("renderPreview") === "1") {
    try { verifiedSource = await verifyClipVideo(clipId, roots); } catch (error) {
      return { error: error instanceof CommandError ? error.message : "Could not verify the source video." };
    }
  }
  return runTx(async (tx) => {
    const existing = await tx.clipProject.findUniqueOrThrow({
      where: { id: clipId },
      include: { source: true, campaign: true },
    });
    if (form.get("revision") !== String(existing.revision) ||
        (verifiedSource && verifiedSource !== sourceIdentity(existing.source))) throw new CommandError(staleClip);
    const values = parseOrThrow(clipEditsSchema, {
      ...Object.fromEntries(form),
      denoiseAudio: form.has("denoiseAudio"),
      humanMeaningVerified: form.has("humanMeaningVerified"),
    });
    if (values.endMs <= values.startMs + 1000) {
      throw new CommandError("Clip end time must be at least 1 second after start time.");
    }

    let segments = [{ inMs: values.startMs, outMs: values.endMs }];
    if (values.segmentsJson?.trim()) {
      try {
        segments = reviewSegments(JSON.parse(values.segmentsJson), values.startMs, values.endMs);
      } catch {
        throw new CommandError("Invalid segment cut JSON.");
      }
    }

    let captionOverrides = savedReviewInput(existing).overrides;
    if (values.captionOverridesJson?.trim()) {
      try {
        captionOverrides = contextInputSchema.shape.overrides.parse(JSON.parse(values.captionOverridesJson));
      } catch {
        throw new CommandError("Invalid caption overrides JSON.");
      }
    }
    const renderPreview = form.get("renderPreview") === "1";
    const transcript = values.humanMeaningVerified || renderPreview ? await loadClipTranscript(tx, existing, roots) : null;
    let meaningReviewSha256: string | null = null;
    if (values.humanMeaningVerified && transcript) {
      const snapshot = reviewSnapshot(transcript, reviewInput(values, segments, captionOverrides), existing.source.durationMs);
      if (form.get("reviewSha256") !== snapshot.reviewSha256) {
        throw new CommandError("The draft or transcript changed. Refresh transcript context, verify speaker meaning again, and save.");
      }
      meaningReviewSha256 = snapshot.reviewSha256;
    }

    const manualFraming = values.manualCropX !== undefined
      ? { cropX: values.manualCropX }
      : existing.manualFramingJson ?? undefined;

    const windowChanged = existing.startMs !== values.startMs || existing.endMs !== values.endMs;
    const changed =
      windowChanged ||
      JSON.stringify(existing.segmentsJson) !== JSON.stringify(segments) ||
      existing.framingMode !== values.framingMode ||
      existing.captionTemplate !== values.captionTemplate ||
      existing.hookBannerText !== values.hookBannerText ||
      existing.denoiseAudio !== values.denoiseAudio ||
      existing.targetLufs !== values.targetLufs ||
      JSON.stringify(existing.manualFramingJson) !== JSON.stringify(manualFraming) ||
      JSON.stringify(existing.captionOverridesJson) !== JSON.stringify(captionOverrides) ||
      existing.title !== values.title ||
      existing.suggestedTitle !== values.suggestedTitle ||
      existing.suggestedCaption !== values.suggestedCaption ||
      existing.suggestedHashtags !== values.suggestedHashtags ||
      existing.disclosureText !== values.disclosureText ||
      existing.meaningReviewSha256 !== meaningReviewSha256 ||
      existing.humanMeaningVerified !== !!meaningReviewSha256;

    const nextRevision = changed ? existing.revision + 1 : existing.revision;

    const updated = await tx.clipProject.update({
      where: { id: clipId, revision: existing.revision },
      data: {
        title: values.title,
        startMs: values.startMs,
        endMs: values.endMs,
        segmentsJson: segments as Prisma.InputJsonValue,
        framingMode: values.framingMode,
        manualFramingJson: manualFraming as Prisma.InputJsonValue | undefined,
        captionTemplate: values.captionTemplate,
        captionOverridesJson: captionOverrides,
        hookBannerText: values.hookBannerText,
        denoiseAudio: values.denoiseAudio,
        targetLufs: values.targetLufs,
        suggestedTitle: values.suggestedTitle,
        suggestedCaption: values.suggestedCaption,
        suggestedHashtags: values.suggestedHashtags,
        disclosureText: values.disclosureText,
        humanMeaningVerified: !!meaningReviewSha256,
        meaningReviewSha256,
        framingDataPath: windowChanged ? "" : existing.framingDataPath,
        framingSha256: windowChanged ? null : existing.framingSha256,
        activeEditSeconds: { increment: values.elapsedSeconds },
        revision: nextRevision,
        complianceApprovedAt: changed ? null : existing.complianceApprovedAt,
        status: existing.status === "ARCHIVED" ? "ARCHIVED"
          : renderPreview && (changed || !["EXPORTED", "EXPORT_QUEUED"].includes(existing.status)) ? "PREVIEW_QUEUED"
          : changed ? "DRAFT" : existing.status,
      },
    });

    if (changed) {
      await tx.clipJob.updateMany({
        where: { type: { in: ["RENDER_FINAL", "RENDER_PREVIEW", "ANALYZE_SCENES_FACES"] },
          entityType: "clip", entityId: clipId, status: "QUEUED" },
        data: { status: "CANCELLED", activeKey: null, stageLabel: "Clip changed. Queue the current revision.", finishedAt: new Date() },
      });
    }
    if (renderPreview && transcript) {
      const current = { ...updated, source: existing.source, campaign: existing.campaign };
      const pinned = await tx.clippingTranscript.findUniqueOrThrow({ where: { id: updated.transcriptVersionId } });
      const framing = updated.framingMode !== "STATIC_MANUAL" && updated.framingSha256 && updated.framingDataPath
        ? await pinRenderFile(updated.framingDataPath, roots).catch(() => null) : null;
      if (updated.framingMode !== "STATIC_MANUAL" && (!framing || framing.sha256 !== updated.framingSha256)) {
        const cleared = await tx.clipProject.update({
          where: { id: updated.id }, data: { framingDataPath: "", framingSha256: null },
        });
        await enqueueClipJob(tx, {
          type: "ANALYZE_SCENES_FACES", entityType: "clip", entityId: updated.id, priority: 15,
          payload: { ...clipInput({ ...current, ...cleared }, pinned), enqueuePreview: true },
        });
      } else {
        await enqueueClipJob(tx, {
          type: "RENDER_PREVIEW", entityType: "clip", entityId: updated.id, priority: 15,
          payload: await clipRenderInput(current, pinned, roots),
        });
      }
    }

    await activity(tx, "clipProject", clipId, `Updated clip “${updated.title}” (rev ${nextRevision})`);
    return nextRevision;
  }, form.get("renderPreview") === "1" ? "Saved edits and queued preview render." : "Clip edits saved.");
}

export async function approveAndExportClipAction(clipId: string, form: FormData): Promise<FormState> {
  const allowedRoots = await getAllowedSourceRoots();
  let verifiedSource: string;
  try { verifiedSource = await verifyClipVideo(clipId, allowedRoots); } catch (error) {
    return { error: error instanceof CommandError ? error.message : "Could not verify the source video." };
  }
  return runTx(async (tx) => {
    const clip = await tx.clipProject.findUniqueOrThrow({
      where: { id: clipId },
      include: { source: true, campaign: true },
    });
    if (form.get("revision") !== String(clip.revision) || verifiedSource !== sourceIdentity(clip.source) ||
        form.get("renderInputSha256") !== renderInputSha256(clip, clip.source)) {
      throw new CommandError(staleClip);
    }
    const transcript = await loadClipTranscript(tx, clip, allowedRoots);
    const input = savedReviewInput(clip);
    const snapshot = reviewSnapshot(transcript, input, clip.source.durationMs);
    if (form.get("reviewSha256") !== snapshot.reviewSha256) {
      throw new CommandError("The reviewed cut or transcript changed. Reload and review the latest revision before exporting.");
    }
    const pinned = await tx.clippingTranscript.findUniqueOrThrow({ where: { id: clip.transcriptVersionId } });
    const renderInput = await clipRenderInput(clip, pinned, allowedRoots);
    const result = currentCompliance(clip, clip.humanMeaningVerified && clip.meaningReviewSha256 === snapshot.reviewSha256,
      !!renderInput.watermarkSha256, new Date());
    if (!result.passed) {
      throw new CommandError(`Compliance gate blocked export: ${result.blockers[0]}`);
    }

    await tx.clipProject.update({
      where: { id: clip.id },
      data: {
        complianceSnapshot: result as unknown as Prisma.InputJsonValue,
        complianceApprovedAt: new Date(),
        status: "EXPORT_QUEUED",
      },
    });
    const payload = { ...renderInput, reviewSha256: snapshot.reviewSha256 };
    const inputHash = hashJobInput({ type: "RENDER_FINAL", entityId: clip.id, payload });
    const activeKey = `final:${clip.id}:${clip.revision}:${hashJobInput([snapshot.reviewSha256, renderArtifactIdentity(renderInput)])}`;
    await tx.clipJob.updateMany({
      where: { type: "RENDER_FINAL", entityType: "clip", entityId: clip.id,
        status: { in: ["QUEUED", "CLAIMED", "RUNNING"] }, OR: [{ activeKey: null }, { activeKey: { not: activeKey } }, { inputHash: { not: inputHash } }] },
      data: { status: "CANCELLED", activeKey: null, leaseId: null, leaseUntil: null,
        stageLabel: "Replaced by export with current dependencies.", finishedAt: new Date() },
    });
    await enqueueClipJob(tx, {
      type: "RENDER_FINAL",
      entityType: "clip",
      entityId: clip.id,
      priority: 10,
      activeKey,
      payload,
    });
    await activity(tx, "clipProject", clip.id, `Passed compliance gate & queued 1080×1920 export for “${clip.title}”`);
  }, "Compliance passed! Final 1080×1920 MP4 export queued.");
}

export async function createSubmissionAction(_prev: FormState, form: FormData): Promise<FormState> {
  const [roots, mediaRoot] = await Promise.all([getAllowedSourceRoots(), resolveClippingMediaRoot()]);
  return runTx(async (tx) => {
    const values = parseOrThrow(submissionCreateSchema, Object.fromEntries(form));
    const clip = await tx.clipProject.findUniqueOrThrow({ where: { id: values.clipExport.clipProjectId }, include: { campaign: true, source: true } });
    const artifact = await requireSubmissionExport(tx, clip, roots, mediaRoot);
    if (!matchesSubmissionExport({
      exportRevision: values.clipExport.revision, exportArtifactSha256: values.clipExport.sha256,
    }, artifact)) throw new CommandError(staleClip);
    const sub = await tx.clipSubmission.create({
      data: {
        clipProjectId: clip.id,
        campaignId: clip.campaignId,
        ...artifact,
        platform: values.platform,
        accountHandle: values.accountHandle,
        approvalStatus: clip.campaign?.submissionMode === "DRAFT_APPROVAL_FIRST" ? "DRAFT_SUBMITTED" : "READY_TO_POST",
        notes: values.notes,
      },
    });
    await activity(tx, "clipProject", clip.id, `Added ${values.platform} submission slot for “${clip.title}” (${sub.id.slice(-5)})`);
  }, "Submission tracker row created.");
}

export async function updateSubmissionAction(_prev: FormState, form: FormData): Promise<FormState> {
  const [roots, mediaRoot] = await Promise.all([getAllowedSourceRoots(), resolveClippingMediaRoot()]);
  return runTx(async (tx) => {
    const values = parseOrThrow(submissionUpdateSchema, {
      ...Object.fromEntries(form),
      markPostedNow: form.has("markPostedNow"),
      markSubmittedNow: form.has("markSubmittedNow"),
      markSettledNow: form.has("markSettledNow"),
    });
    const existing = await tx.clipSubmission.findUniqueOrThrow({
      where: { id: values.submissionId },
      include: { campaign: true, clipProject: { include: { campaign: true, source: true } } },
    });

    const prePost = ["READY_TO_POST", "DRAFT_SUBMITTED"];
    const enablingPosting = values.approvalStatus !== existing.approvalStatus && prePost.includes(values.approvalStatus);
    const recordingFirstPost = prePost.includes(existing.approvalStatus) && !existing.postedAt &&
      (values.markPostedNow || !!values.postUrl || values.approvalStatus === "POSTED_UNSUBMITTED");
    if (enablingPosting || recordingFirstPost) {
      const artifact = await requireSubmissionExport(tx, existing.clipProject, roots, mediaRoot);
      if (!matchesSubmissionExport(existing, artifact)) {
        throw new CommandError("This is a historical submission. Create a new slot for the current export.");
      }
    }
    const now = new Date();
    const postedAt = values.markPostedNow || (values.postUrl && !existing.postedAt) ? now : existing.postedAt;
    const submitWindow = existing.campaign?.submitWindowMinutes ?? null;
    const submitDeadlineAt =
      postedAt && submitWindow && !values.markSubmittedNow && !existing.submittedAt
        ? new Date(postedAt.getTime() + submitWindow * 60_000)
        : existing.submitDeadlineAt;
    const submittedAt = values.markSubmittedNow || (values.campaignSubmitUrl && !existing.submittedAt) ? now : existing.submittedAt;
    const settledAt = values.markSettledNow || (values.approvalStatus === "SETTLED" && !existing.settledAt) ? now : existing.settledAt;

    let approvalStatus = values.approvalStatus;
    if (values.markPostedNow && !submittedAt && approvalStatus === "READY_TO_POST") {
      approvalStatus = "POSTED_UNSUBMITTED";
    }
    if (values.markSubmittedNow && approvalStatus === "POSTED_UNSUBMITTED") {
      approvalStatus = "SUBMITTED_PENDING";
    }

    const est = existing.campaign
      ? estimateClipPayoutCents({
          eligibleViews: values.eligibleViews,
          rpmCents: existing.campaign.rpmCents,
          minPayoutCents: existing.campaign.minPayoutCents,
          maxPayoutPerClipCents: existing.campaign.maxPayoutPerClipCents,
          remainingBudgetCents: existing.campaign.remainingBudgetCents,
          platformFeeBps: existing.campaign.platformFeeBps,
        })
      : { grossCents: 0, feeCents: 0, netCents: 0 };

    await tx.clipSubmission.update({
      where: { id: existing.id },
      data: {
        approvalStatus,
        postUrl: values.postUrl,
        postedAt,
        submitDeadlineAt,
        campaignSubmitUrl: values.campaignSubmitUrl,
        submittedAt,
        accountHandle: values.accountHandle,
        rejectionReason: values.rejectionReason,
        organicViews: BigInt(values.organicViews),
        eligibleViews: BigInt(values.eligibleViews),
        likes: BigInt(values.likes),
        comments: BigInt(values.comments),
        shares: BigInt(values.shares),
        estimatedGrossCents: est.grossCents,
        estimatedFeeCents: est.feeCents,
        settledPayoutCents: values.settledPayoutDollars,
        settledFeeCents: values.settledFeeDollars,
        settledAt,
        payoutReference: values.payoutReference,
        notes: values.notes,
      },
    });

    await activity(
      tx,
      "clipProject",
      existing.clipProjectId,
      `Updated ${existing.platform} submission (${approvalStatus}) for “${existing.clipProject.title}”`,
    );
  }, "Submission updated.");
}

export async function createDefaultSubmissionsForClipAction(clipId: string, revision: number, sha256: string): Promise<FormState> {
  const [roots, mediaRoot] = await Promise.all([getAllowedSourceRoots(), resolveClippingMediaRoot()]);
  return runTx(async (tx) => {
    const clip = await tx.clipProject.findUniqueOrThrow({ where: { id: clipId }, include: { campaign: true, source: true } });
    const artifact = await requireSubmissionExport(tx, clip, roots, mediaRoot);
    if (artifact.exportRevision !== revision || artifact.exportArtifactSha256 !== sha256) throw new CommandError(staleClip);
    const platforms = clip.campaign ? splitCsv(clip.campaign.targetPlatforms) : ["TikTok", "Instagram", "YouTube"];
    const existing = await tx.clipSubmission.findMany({ where: { clipProjectId: clip.id, ...artifact }, select: { platform: true } });
    const known = new Set(existing.map((e) => e.platform));
    let created = 0;
    for (const platform of platforms) {
      if (known.has(platform)) continue;
      await tx.clipSubmission.create({
        data: {
          clipProjectId: clip.id, campaignId: clip.campaignId, ...artifact, platform,
          approvalStatus: clip.campaign?.submissionMode === "DRAFT_APPROVAL_FIRST" ? "DRAFT_SUBMITTED" : "READY_TO_POST",
        },
      });
      created++;
    }
    if (created) await activity(tx, "clipProject", clip.id, `Created ${created} platform submission rows for “${clip.title}”`);
    return "/clipping/submissions";
  });
}
