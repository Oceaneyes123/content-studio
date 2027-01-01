"use server";

import { z } from "zod";
import { CONTEXT_SYSTEM_PROMPT, parseContextAssessment } from "../../domain/clip-context";
import { CommandError } from "../commands";
import { db } from "../db";
import { callJsonLlmWithMeta, getContextModel, LlmConfigError, resolveLlmConfig } from "./llm";
import { getAllowedSourceRoots } from "./paths";
import { reviewSnapshot, type ContextResult } from "./review";
import { verifySourceVideo } from "./media-file";
import { loadClipTranscript } from "./transcript";

export async function inspectClipContextAction(
  clipId: string,
  input: unknown,
  analysis?: { reviewSha256: string; provider: string; model: string },
): Promise<ContextResult> {
  try {
    const clip = await db.clipProject.findUnique({
      where: { id: z.string().min(1).max(100).parse(clipId) },
      include: { source: true },
    });
    if (!clip) return { error: "The clip no longer exists." };
    const roots = await getAllowedSourceRoots();
    const transcript = await loadClipTranscript(db, clip, roots);
    const { context, reviewSha256, payload } = reviewSnapshot(transcript, input, clip.source.durationMs);
    const result = { context, reviewSha256, transcriptVersion: transcript.version, ...await getContextModel() };
    if (analysis === undefined) return result;
    if (analysis?.reviewSha256 !== reviewSha256 || analysis.provider !== result.provider || analysis.model !== result.model) {
      return { error: "The transcript, draft, or AI configuration changed. Refresh context and check the outbound excerpts before analyzing." };
    }
    if (!context.sections.some(s => s.included)) {
      return { ...result, error: "Insufficient transcript data for AI review. Inspect the audio manually." };
    }
    await verifySourceVideo(clip.source, roots);
    const current = await db.clippingSource.findUnique({ where: { id: clip.sourceId } });
    if (!current?.rightsAttested || current.fileSha256 !== clip.source.fileSha256 ||
        current.localFilePath !== clip.source.localFilePath) {
      return { error: "Source authorization or identity changed. Reload this clip before analyzing." };
    }
    try {
      const config = await resolveLlmConfig();
      if (analysis.provider !== config.provider || analysis.model !== config.model) {
        return { error: "The AI configuration changed. Refresh context before analyzing." };
      }
      const response = await callJsonLlmWithMeta(CONTEXT_SYSTEM_PROMPT, payload, config);
      return { ...result, assessment: parseContextAssessment(response.text, context) };
    } catch (error) {
      return { ...result, error: error instanceof LlmConfigError ? error.message : "AI assessment unavailable or unverified. Review source context manually." };
    }
  } catch (error) {
    return { error: error instanceof CommandError ? error.message : "Could not review this transcript or cut. Check timing and source transcript availability." };
  }
}
