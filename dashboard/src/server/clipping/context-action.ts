"use server";

import { readFile, stat } from "node:fs/promises";
import { z } from "zod";
import { buildClipContext, contextInputSchema, CONTEXT_SYSTEM_PROMPT, parseContextAssessment, transcriptSchema, type ClipContext, type ContextAssessment } from "../../domain/clip-context";
import { db } from "../db";
import { callJsonLlmWithMeta, LlmConfigError } from "./llm";
import { assertContainedFile, getAllowedSourceRoots } from "./paths";

type ContextResult = { context?: ClipContext; assessment?: ContextAssessment; model?: string; error?: string };
export async function inspectClipContextAction(clipId: string, input: unknown, analyze = false): Promise<ContextResult> {
  try {
    const valid = contextInputSchema.parse(input);
    const clip = await db.clipProject.findUnique({ where: { id: z.string().min(1).max(100).parse(clipId) }, include: { source: true } });
    if (!clip || !clip.source.rightsAttested) return { error: "An authorized source is required for transcript review." };
    if (clip.source.durationMs > 0 && valid.segments.some(s => s.outMs > clip.source.durationMs)) {
      return { error: "A cut exceeds the source duration." };
    }
    const transcript = await db.clippingTranscript.findUnique({ where: { id: clip.transcriptVersionId } });
    if (!transcript || transcript.sourceId !== clip.sourceId) return { error: "The clip's original transcript version is unavailable." };
    const path = await assertContainedFile(transcript.wordsJsonPath, await getAllowedSourceRoots());
    if ((await stat(path)).size > 40_000_000) return { error: "Transcript is too large for interactive review." };
    const words = transcriptSchema.parse(JSON.parse(await readFile(path, "utf8"))).words;
    const context = buildClipContext(words, valid);
    const payload = JSON.stringify(context);
    if (payload.length > 50_000) return { error: "Too much transcript data for interactive review. Narrow the cut and inspect the audio manually." };
    if (!analyze) return { context };
    if (!context.sections.some(s => s.included)) return { context, error: "Insufficient transcript data for AI review. Inspect the audio manually." };
    try {
      const response = await callJsonLlmWithMeta(CONTEXT_SYSTEM_PROMPT, payload);
      return { context, assessment: parseContextAssessment(response.text, context), model: `${response.provider} / ${response.model}` };
    } catch (error) {
      return { context, error: error instanceof LlmConfigError ? error.message : "AI assessment unavailable or unverified. Review source context manually." };
    }
  } catch {
    return { error: "Could not review this transcript or cut. Check timing and source transcript availability." };
  }
}
