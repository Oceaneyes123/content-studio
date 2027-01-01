import { createHash } from "node:crypto";
import { join, relative, sep } from "node:path";
import { evaluateClipCompliance } from "../../domain/clipping";
import type { ClipProject, ClippingCampaign, ClippingSource, ClippingTranscript, ClipJobType } from "../../generated/prisma/client";
import { CommandError } from "../commands";
import { pinRenderFile } from "./media-file";
import { renderInputSha256, savedReviewInput } from "./review";
import { sha256Pattern } from "./transcript";

export const verifiedWorkerCapability = "verified-clipping-v3";

export function sourceIdentity(source: Pick<ClippingSource, "id" | "fileSha256">) {
  return createHash("sha256").update(JSON.stringify([source.id, source.fileSha256])).digest("hex");
}

export function sourceInput(source: ClippingSource) {
  if (!source.rightsAttested) throw new CommandError("Rights attestation is required before processing.");
  if (!sha256Pattern.test(source.fileSha256)) throw new CommandError("Re-ingest this source to verify its video before processing.");
  return { sourceId: source.id, sourceSha256: source.fileSha256, sourceVideoPath: source.localFilePath };
}

export function transcriptInput(source: ClippingSource, transcript: ClippingTranscript) {
  if (transcript.sourceId !== source.id || transcript.sourceFileSha256 !== source.fileSha256 ||
      !transcript.wordsSha256 || !sha256Pattern.test(transcript.wordsSha256)) {
    throw new CommandError("Run the verified transcript pipeline for this source before processing.");
  }
  return { transcriptVersionId: transcript.id, wordsJsonPath: transcript.wordsJsonPath, wordsSha256: transcript.wordsSha256 };
}

export function recommendationInput(source: ClippingSource, transcript: ClippingTranscript, campaign: ClippingCampaign | null) {
  return {
    ...sourceInput(source), ...transcriptInput(source, transcript),
    audioWavPath: source.audioWavPath, audioSha256: transcript.audioSha256,
    campaignId: campaign?.id ?? null,
    campaignRules: campaign ? {
      name: campaign.name, brand: campaign.brand, niche: campaign.niche,
      minDurationMs: campaign.minDurationMs, maxDurationMs: campaign.maxDurationMs,
      allowJumpCuts: campaign.allowJumpCuts, editingRestrictions: campaign.editingRestrictions,
    } : null,
  };
}

type ClipWithSource = ClipProject & { source: ClippingSource; campaign: ClippingCampaign | null };
export function clipInput(clip: ClipWithSource, transcript: ClippingTranscript) {
  return {
    ...sourceInput(clip.source), ...transcriptInput(clip.source, transcript),
    revision: clip.revision, renderInputSha256: renderInputSha256(clip, clip.source),
    campaignId: clip.campaignId, startMs: clip.startMs, endMs: clip.endMs,
  };
}

export async function clipRenderInput(clip: ClipWithSource, transcript: ClippingTranscript, roots: string[]) {
  const watermarkPath = clip.campaign?.watermarkAssetPath.trim() || "";
  const watermark = watermarkPath ? await pinRenderFile(watermarkPath, roots) : null;
  const framing = clip.framingMode !== "STATIC_MANUAL" && clip.framingSha256 && clip.framingDataPath ? await pinRenderFile(clip.framingDataPath, roots) : null;
  if (framing && framing.sha256 !== clip.framingSha256) throw new CommandError("Framing data changed. Save and regenerate the preview.");
  return {
    ...clipInput(clip, transcript), framingMode: clip.framingMode, manualFramingJson: clip.manualFramingJson,
    framingDataPath: framing?.path ?? "", framingSha256: framing?.sha256 ?? "",
    watermarkAssetPath: watermark?.path ?? "", watermarkSha256: watermark?.sha256 ?? "",
    segmentsJson: savedReviewInput(clip).segments, captionTemplate: clip.captionTemplate,
    captionOverridesJson: clip.captionOverridesJson, hookBannerText: clip.hookBannerText,
    denoiseAudio: clip.denoiseAudio, targetLufs: clip.targetLufs,
  };
}

export function renderArtifactIdentity(input: Record<string, unknown>) {
  return createHash("sha256").update(JSON.stringify([
    input.renderInputSha256, input.transcriptVersionId, input.wordsSha256, input.campaignId,
    input.framingDataPath, input.framingSha256, input.watermarkAssetPath, input.watermarkSha256,
  ])).digest("hex");
}

export function currentCompliance(clip: ClipWithSource, meaningVerified: boolean, watermarkExists: boolean, now: Date) {
  return evaluateClipCompliance({
    ...clip, segments: savedReviewInput(clip).segments, humanMeaningVerified: meaningVerified, watermarkExists, now,
  });
}

export function clipArtifactName(type: ClipJobType) {
  if (type === "ANALYZE_SCENES_FACES") return "framing.json";
  if (type === "RENDER_PREVIEW") return "preview.mp4";
  if (type === "RENDER_FINAL") return "export.mp4";
  return null;
}

export function clipAttemptPath(root: string, clipId: string, jobId: string, leaseId: string, name: string) {
  return join(root, "clips", clipId, "attempts", jobId, leaseId, name);
}

export function isClipArtifactPath(root: string, clipId: string, path: string, filename: string) {
  const parts = relative(root, path).split(sep);
  return parts.length === 6 && parts[0] === "clips" && parts[1] === clipId &&
    parts[2] === "attempts" && parts[5] === filename;
}
