import { readFile } from "node:fs/promises";
import { notFound } from "next/navigation";
import { Heading } from "@/components/ui";
import { ClipWorkbench, type WorkbenchWord } from "@/features/clipping/workbench";
import { assertContainedFile, getAllowedSourceRoots } from "@/server/clipping/paths";
import { db } from "@/server/db";
import { inspectClipContextAction } from "@/server/clipping/context-action";
import { parseSegments } from "@/domain/clipping";

export default async function ClipDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const clip = await db.clipProject.findUnique({
    where: { id },
    include: { source: true, campaign: true },
  });
  if (!clip) notFound();

  const transcript = await db.clippingTranscript.findUnique({
    where: { id: clip.transcriptVersionId },
  });

  let words: WorkbenchWord[] = [];
  if (transcript?.wordsJsonPath) {
    try {
      const raw = JSON.parse(await readFile(transcript.wordsJsonPath, "utf8")) as { words?: WorkbenchWord[] };
      words = (raw.words ?? []).filter(
        (w) => w.endMs >= clip.startMs - 500 && w.startMs <= clip.endMs + 500,
      );
    } catch {
      words = [];
    }
  }

  let detectedCenterX: number | null = null;
  if (clip.framingDataPath) {
    try {
      const framing = JSON.parse(await readFile(clip.framingDataPath, "utf8")) as {
        shots?: { centerXNorm?: number }[];
      };
      const firstCx = framing.shots?.[0]?.centerXNorm;
      if (typeof firstCx === "number" && Number.isFinite(firstCx)) detectedCenterX = firstCx;
    } catch {
      detectedCenterX = null;
    }
  }

  let watermarkExists = false;
  const wmPath = clip.campaign?.watermarkAssetPath?.trim() ?? "";
  if (wmPath) {
    try {
      const roots = await getAllowedSourceRoots();
      await assertContainedFile(wmPath, roots);
      watermarkExists = true;
    } catch {
      watermarkExists = false;
    }
  }

  const manualCropX =
    clip.manualFramingJson &&
    typeof clip.manualFramingJson === "object" &&
    "cropX" in clip.manualFramingJson &&
    typeof clip.manualFramingJson.cropX === "number"
      ? clip.manualFramingJson.cropX
      : 0.5;

  const captionOverrides =
    clip.captionOverridesJson && typeof clip.captionOverridesJson === "object" && !Array.isArray(clip.captionOverridesJson)
      ? (clip.captionOverridesJson as Record<string, string>)
      : {};

  const contextSegments = parseSegments(clip.segmentsJson, clip.startMs, clip.endMs);
  const initialContext = await inspectClipContextAction(clip.id, {
    segments: contextSegments.length > 1 ? contextSegments : [{ inMs: clip.startMs, outMs: clip.endMs }],
    title: clip.suggestedTitle || clip.title, hook: clip.hookBannerText, caption: clip.suggestedCaption, overrides: captionOverrides,
  });

  return (
    <>
      <Heading
        title={clip.title}
        parent={{ href: "/clipping/clips", label: "Review Queue" }}
        description={`${clip.source.title} · Revision ${clip.revision} · Status: ${clip.status}`}
      />
      <ClipWorkbench
        clip={{
          id: clip.id,
          sourceId: clip.sourceId,
          title: clip.title,
          startMs: clip.startMs,
          endMs: clip.endMs,
          segmentsJson: clip.segmentsJson,
          framingMode: clip.framingMode,
          detectedCenterX,
          manualCropX,
          captionTemplate: clip.captionTemplate,
          captionOverrides,
          hookBannerText: clip.hookBannerText,
          denoiseAudio: clip.denoiseAudio,
          targetLufs: clip.targetLufs,
          suggestedTitle: clip.suggestedTitle,
          suggestedCaption: clip.suggestedCaption,
          suggestedHashtags: clip.suggestedHashtags,
          disclosureText: clip.disclosureText,
          humanMeaningVerified: clip.humanMeaningVerified,
          previewVideoPath: clip.previewVideoPath,
          exportVideoPath: clip.exportVideoPath,
          exportRevision: clip.exportRevision,
          watermarkExists,
          status: clip.status,
          revision: clip.revision,
          campaign: clip.campaign
            ? {
                id: clip.campaign.id,
                name: clip.campaign.name,
                status: clip.campaign.status,
                expiresAt: clip.campaign.expiresAt?.toISOString() ?? null,
                briefConfirmedAt: clip.campaign.briefConfirmedAt?.toISOString() ?? null,
                minDurationMs: clip.campaign.minDurationMs,
                maxDurationMs: clip.campaign.maxDurationMs,
                allowJumpCuts: clip.campaign.allowJumpCuts,
                allowOverlays: clip.campaign.allowOverlays,
                allowBackgroundMusic: clip.campaign.allowBackgroundMusic,
                requiredHashtags: clip.campaign.requiredHashtags,
                requiredDisclosure: clip.campaign.requiredDisclosure,
                watermarkAssetPath: clip.campaign.watermarkAssetPath,
                submissionMode: clip.campaign.submissionMode,
              }
            : null,
        }}
        words={words}
        initialContext={initialContext}
      />
    </>
  );
}
