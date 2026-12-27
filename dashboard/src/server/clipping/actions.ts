"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import {
  CLIPPING_PLATFORMS,
  estimateClipPayoutCents,
  evaluateClipCompliance,
  parseSegments,
  splitCsv,
} from "../../domain/clipping";
import type { Prisma } from "../../generated/prisma/client";
import type { FormState } from "../actions";
import { activity, CommandError } from "../commands";
import { databasePath } from "../database-path";
import { db } from "../db";
import { clippingSecretVault, type ClippingSecretKey } from "../vault";
import { enqueueClipJob, getOrCreateWorkerToken } from "./jobs";
import { extractCampaignBriefWithLlm, LlmConfigError } from "./llm";
import { assertContainedFile, getAllowedSourceRoots, PathBoundaryError } from "./paths";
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

async function runTx(operation: (tx: Prisma.TransactionClient) => Promise<string | void>, success = "Saved."): Promise<FormState> {
  let destination: string | void;
  try {
    destination = await db.$transaction(operation);
  } catch (error) {
    if (error instanceof CommandError || error instanceof PathBoundaryError) return { error: error.message };
    console.error(JSON.stringify({ event: "clipping_mutation_failed", type: error instanceof Error ? error.name : "Unknown" }));
    return { error: "Could not save Clipping Studio change. Check database availability and try again." };
  }
  revalidatePath("/clipping", "layout");
  revalidatePath("/activity");
  if (destination) redirect(destination);
  return { success };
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
  return runTx(async (tx) => {
    const source = await tx.clippingSource.findUniqueOrThrow({ where: { id: sourceId } });
    if (!source.rightsAttested) throw new CommandError("Rights attestation is required before processing.");
    if (source.activeTranscriptId) {
      const transcript = await tx.clippingTranscript.findUniqueOrThrow({ where: { id: source.activeTranscriptId } });
      const campaign = source.defaultCampaignId
        ? await tx.clippingCampaign.findUnique({ where: { id: source.defaultCampaignId } })
        : null;
      await enqueueClipJob(tx, {
        type: "RECOMMEND_CANDIDATES",
        entityType: "source",
        entityId: source.id,
        priority: 40,
        idempotencyKey: `RECOMMEND_CANDIDATES:${source.id}:${Date.now()}`,
        payload: {
          transcriptId: transcript.id,
          wordsJsonPath: transcript.wordsJsonPath,
          audioWavPath: source.audioWavPath,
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
    } else {
      await enqueueClipJob(tx, {
        type: "INGEST_PROBE",
        entityType: "source",
        entityId: source.id,
        priority: 30,
        idempotencyKey: `INGEST_PROBE:${source.id}:${Date.now()}`,
        payload: {
          localFilePath: source.localFilePath,
          autoRecommend: true,
          campaignId: source.defaultCampaignId,
        },
      });
    }
    await activity(tx, "clippingSource", source.id, `Re-queued pipeline for “${source.title}”`);
  }, "Job added to worker queue.");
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
      payload: {
        sourceVideoPath: candidate.source.localFilePath,
        wordsJsonPath: candidate.transcript.wordsJsonPath,
        startMs,
        endMs,
        enqueuePreview: true,
      },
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

export async function saveClipEditsAction(clipId: string, _prev: FormState, form: FormData): Promise<FormState> {
  return runTx(async (tx) => {
    const existing = await tx.clipProject.findUniqueOrThrow({
      where: { id: clipId },
      include: { source: true, campaign: true },
    });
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
        segments = parseSegments(JSON.parse(values.segmentsJson), values.startMs, values.endMs);
      } catch {
        throw new CommandError("Invalid segment cut JSON.");
      }
    }

    let captionOverrides: Prisma.InputJsonValue | undefined;
    if (values.captionOverridesJson?.trim()) {
      try {
        captionOverrides = JSON.parse(values.captionOverridesJson) as Prisma.InputJsonValue;
      } catch {
        throw new CommandError("Invalid caption overrides JSON.");
      }
    }

    const manualFraming = values.manualCropX !== undefined
      ? { cropX: values.manualCropX }
      : existing.manualFramingJson ?? undefined;

    const windowChanged = existing.startMs !== values.startMs || existing.endMs !== values.endMs;
    const timelineChanged =
      windowChanged ||
      JSON.stringify(existing.segmentsJson) !== JSON.stringify(segments) ||
      existing.framingMode !== values.framingMode ||
      existing.captionTemplate !== values.captionTemplate ||
      existing.hookBannerText !== values.hookBannerText ||
      existing.denoiseAudio !== values.denoiseAudio ||
      JSON.stringify(existing.manualFramingJson) !== JSON.stringify(manualFraming) ||
      (captionOverrides !== undefined && JSON.stringify(existing.captionOverridesJson) !== JSON.stringify(captionOverrides));

    const nextRevision = timelineChanged ? existing.revision + 1 : existing.revision;
    const renderPreview = form.get("renderPreview") === "1";

    const updated = await tx.clipProject.update({
      where: { id: clipId },
      data: {
        title: values.title,
        startMs: values.startMs,
        endMs: values.endMs,
        segmentsJson: segments as Prisma.InputJsonValue,
        framingMode: values.framingMode,
        manualFramingJson: manualFraming as Prisma.InputJsonValue | undefined,
        captionTemplate: values.captionTemplate,
        captionOverridesJson: captionOverrides ?? existing.captionOverridesJson ?? undefined,
        hookBannerText: values.hookBannerText,
        denoiseAudio: values.denoiseAudio,
        targetLufs: values.targetLufs,
        suggestedTitle: values.suggestedTitle,
        suggestedCaption: values.suggestedCaption,
        suggestedHashtags: values.suggestedHashtags,
        disclosureText: values.disclosureText,
        humanMeaningVerified: values.humanMeaningVerified,
        framingDataPath: windowChanged ? "" : existing.framingDataPath,
        activeEditSeconds: { increment: values.elapsedSeconds },
        revision: nextRevision,
        complianceApprovedAt: timelineChanged ? null : existing.complianceApprovedAt,
        status: renderPreview ? "PREVIEW_QUEUED" : existing.status,
      },
    });

    if (renderPreview) {
      const transcript = await tx.clippingTranscript.findUnique({ where: { id: updated.transcriptVersionId } });
      if (windowChanged || !updated.framingDataPath) {
        await enqueueClipJob(tx, {
          type: "ANALYZE_SCENES_FACES",
          entityType: "clip",
          entityId: updated.id,
          priority: 15,
          idempotencyKey: `ANALYZE_SCENES_FACES:${updated.id}:r${nextRevision}:${Date.now()}`,
          payload: {
            sourceVideoPath: existing.source.localFilePath,
            wordsJsonPath: transcript?.wordsJsonPath ?? "",
            startMs: updated.startMs,
            endMs: updated.endMs,
            enqueuePreview: true,
          },
        });
      } else {
        await enqueueClipJob(tx, {
          type: "RENDER_PREVIEW",
          entityType: "clip",
          entityId: updated.id,
          priority: 15,
          idempotencyKey: `RENDER_PREVIEW:${updated.id}:r${nextRevision}:${Date.now()}`,
          payload: {
            sourceVideoPath: existing.source.localFilePath,
            wordsJsonPath: transcript?.wordsJsonPath ?? "",
            framingDataPath: updated.framingDataPath,
            framingMode: updated.framingMode,
            manualFramingJson: updated.manualFramingJson,
            startMs: updated.startMs,
            endMs: updated.endMs,
            segmentsJson: updated.segmentsJson,
            captionTemplate: updated.captionTemplate,
            captionOverridesJson: updated.captionOverridesJson,
            hookBannerText: updated.hookBannerText,
            denoiseAudio: updated.denoiseAudio,
            targetLufs: updated.targetLufs,
            watermarkAssetPath: existing.campaign?.watermarkAssetPath ?? "",
            revision: nextRevision,
          },
        });
      }
    }

    await activity(tx, "clipProject", clipId, `Updated clip “${updated.title}” (rev ${nextRevision})`);
  }, form.get("renderPreview") === "1" ? "Saved edits and queued preview render." : "Clip edits saved.");
}

export async function approveAndExportClipAction(clipId: string): Promise<FormState> {
  const allowedRoots = await getAllowedSourceRoots();
  return runTx(async (tx) => {
    const clip = await tx.clipProject.findUniqueOrThrow({
      where: { id: clipId },
      include: { source: true, campaign: true },
    });
    const wmPath = clip.campaign?.watermarkAssetPath?.trim() ?? "";
    let watermarkExists = false;
    if (wmPath) {
      try {
        await assertContainedFile(wmPath, allowedRoots);
        watermarkExists = true;
      } catch {
        watermarkExists = false;
      }
    }
    const segments = parseSegments(clip.segmentsJson, clip.startMs, clip.endMs);
    const result = evaluateClipCompliance({
      segments,
      suggestedCaption: clip.suggestedCaption,
      suggestedHashtags: clip.suggestedHashtags,
      disclosureText: clip.disclosureText,
      hookBannerText: clip.hookBannerText,
      humanMeaningVerified: clip.humanMeaningVerified,
      watermarkExists,
      campaign: clip.campaign,
    });
    if (!result.passed) {
      throw new CommandError(`Compliance gate blocked export: ${result.blockers[0]}`);
    }

    const transcript = await tx.clippingTranscript.findUnique({ where: { id: clip.transcriptVersionId } });
    await tx.clipProject.update({
      where: { id: clip.id },
      data: {
        complianceSnapshot: result as unknown as Prisma.InputJsonValue,
        complianceApprovedAt: new Date(),
        status: "EXPORT_QUEUED",
      },
    });
    await enqueueClipJob(tx, {
      type: "RENDER_FINAL",
      entityType: "clip",
      entityId: clip.id,
      priority: 10,
      idempotencyKey: `RENDER_FINAL:${clip.id}:r${clip.revision}:${Date.now()}`,
      payload: {
        sourceVideoPath: clip.source.localFilePath,
        wordsJsonPath: transcript?.wordsJsonPath ?? "",
        framingDataPath: clip.framingDataPath,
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
        watermarkAssetPath: clip.campaign?.watermarkAssetPath ?? "",
        revision: clip.revision,
      },
    });
    await activity(tx, "clipProject", clip.id, `Passed compliance gate & queued 1080×1920 export for “${clip.title}”`);
  }, "Compliance passed! Final 1080×1920 MP4 export queued.");
}

export async function createSubmissionAction(_prev: FormState, form: FormData): Promise<FormState> {
  return runTx(async (tx) => {
    const values = parseOrThrow(submissionCreateSchema, Object.fromEntries(form));
    const clip = await tx.clipProject.findUniqueOrThrow({ where: { id: values.clipProjectId }, include: { campaign: true } });
    const sub = await tx.clipSubmission.create({
      data: {
        clipProjectId: clip.id,
        campaignId: clip.campaignId,
        exportRevision: clip.exportRevision || clip.revision,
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
  return runTx(async (tx) => {
    const values = parseOrThrow(submissionUpdateSchema, {
      ...Object.fromEntries(form),
      markPostedNow: form.has("markPostedNow"),
      markSubmittedNow: form.has("markSubmittedNow"),
      markSettledNow: form.has("markSettledNow"),
    });
    const existing = await tx.clipSubmission.findUniqueOrThrow({
      where: { id: values.submissionId },
      include: { campaign: true, clipProject: true },
    });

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

export async function createDefaultSubmissionsForClipAction(clipId: string): Promise<FormState> {
  return runTx(async (tx) => {
    const clip = await tx.clipProject.findUniqueOrThrow({ where: { id: clipId }, include: { campaign: true } });
    const platforms = clip.campaign ? splitCsv(clip.campaign.targetPlatforms) : ["TikTok", "Instagram", "YouTube"];
    const existing = await tx.clipSubmission.findMany({ where: { clipProjectId: clip.id }, select: { platform: true } });
    const known = new Set(existing.map((e) => e.platform));
    let created = 0;
    for (const platform of platforms) {
      if (known.has(platform)) continue;
      await tx.clipSubmission.create({
        data: {
          clipProjectId: clip.id,
          campaignId: clip.campaignId,
          exportRevision: clip.exportRevision || clip.revision,
          platform,
          approvalStatus: clip.campaign?.submissionMode === "DRAFT_APPROVAL_FIRST" ? "DRAFT_SUBMITTED" : "READY_TO_POST",
        },
      });
      created++;
    }
    if (created) await activity(tx, "clipProject", clip.id, `Created ${created} platform submission rows for “${clip.title}”`);
    return "/clipping/submissions";
  });
}
