import { createHash } from "node:crypto";
import { buildClipContext, contextInputSchema, type ClipContext, type ContextInput } from "../../domain/clip-context";
import { canonicalReview, reviewInput, reviewKey, reviewSegments } from "../../domain/clip-review";
import type { ClipProject } from "../../generated/prisma/client";
import { CommandError } from "../commands";
import type { loadClipTranscript } from "./transcript";

type Transcript = Awaited<ReturnType<typeof loadClipTranscript>>;
export type ContextResult = {
  context?: ClipContext;
  transcriptVersion?: number;
  reviewSha256?: string;
  provider?: string;
  model?: string;
  assessment?: import("../../domain/clip-context").ContextAssessment;
  error?: string;
};

export function savedReviewInput(clip: ClipProject) {
  const overrides = clip.captionOverridesJson;
  return reviewInput(clip, reviewSegments(clip.segmentsJson, clip.startMs, clip.endMs),
    overrides && typeof overrides === "object" && !Array.isArray(overrides) ? overrides as Record<string, string> : {});
}

export function reviewSha256(transcript: Pick<Transcript, "identity">, input: ContextInput) {
  return createHash("sha256").update(JSON.stringify([transcript.identity, reviewKey(input)])).digest("hex");
}

export function reviewSnapshot(transcript: Transcript, input: unknown, durationMs: number) {
  const parsed = contextInputSchema.safeParse(input);
  if (!parsed.success) throw new CommandError("Check the cut timing and draft copy, then refresh transcript context.");
  const valid = canonicalReview(parsed.data);
  if (durationMs > 0 && valid.segments.some(s => s.outMs > durationMs)) {
    throw new CommandError("A cut exceeds the source duration.");
  }
  const context = buildClipContext(transcript.words, valid);
  const payload = JSON.stringify(context);
  if (payload.length > 50_000) {
    throw new CommandError("Too much transcript data for interactive review. Narrow the cut and inspect the audio manually.");
  }
  return { context, payload, reviewSha256: reviewSha256(transcript, valid) };
}

export function renderInputSha256(clip: ClipProject, source: { id: string; localFilePath: string; fileSha256: string }) {
  return createHash("sha256").update(JSON.stringify([
    source.id, source.localFilePath, source.fileSha256, clip.startMs, clip.endMs, clip.segmentsJson, clip.framingMode,
    clip.framingDataPath, clip.framingSha256, clip.manualFramingJson,
    clip.captionTemplate, clip.captionOverridesJson, clip.hookBannerText, clip.denoiseAudio, clip.targetLufs,
  ])).digest("hex");
}
