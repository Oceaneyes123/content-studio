import { requireSubmissionExport } from "@/server/clipping/submission-export";
import { notFound } from "next/navigation";
import { Heading } from "@/components/ui";
import { ClipWorkbench, type WorkbenchWord } from "@/features/clipping/workbench";
import { assertContainedFile, getAllowedSourceRoots, resolveClippingMediaRoot } from "@/server/clipping/paths";
import { db } from "@/server/db";
import { renderInputSha256, reviewSnapshot, savedReviewInput, type ContextResult } from "@/server/clipping/review";
import { loadClipTranscript } from "@/server/clipping/transcript";
import { clipRenderInput, renderArtifactIdentity, sourceIdentity } from "@/server/clipping/pipeline";
import { readPinnedRenderJson } from "@/server/clipping/media-file";
import { JobPoller } from "@/features/clipping/job-poller";
import { getContextModel } from "@/server/clipping/llm";
import { CommandError } from "@/server/commands";

export default async function ClipDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const clip = await db.clipProject.findUnique({
    where: { id },
    include: { source: true, campaign: true },
  });
  if (!clip) notFound();

  const [roots, latestJob, activeJobs] = await Promise.all([
    getAllowedSourceRoots(),
    db.clipJob.findFirst({ where: { entityType: "clip", entityId: clip.id }, orderBy: { updatedAt: "desc" } }),
    db.clipJob.count({ where: { entityType: "clip", entityId: clip.id, status: { in: ["QUEUED", "CLAIMED", "RUNNING"] } } }),
  ]);
  const identity = sourceIdentity(clip.source);
  const input = savedReviewInput(clip);
  let words: WorkbenchWord[] = [];
  let initialContext: ContextResult;
  try {
    const transcript = await loadClipTranscript(db, clip, roots);
    words = transcript.words.filter(
      w => w.endMs >= clip.startMs - 500 && w.startMs <= clip.endMs + 500,
    );
    const { context, reviewSha256 } = reviewSnapshot(transcript, input, clip.source.durationMs);
    initialContext = { context, reviewSha256, transcriptVersion: transcript.version, ...await getContextModel() };
  } catch (error) {
    initialContext = { error: error instanceof CommandError ? error.message : "Could not review this transcript or cut." };
  }

  let currentRenderIdentity: string | null = null;
  if (clip.source.rightsAttested && (clip.previewRenderIdentity || clip.exportRenderIdentity)) {
    try {
      const transcript = await db.clippingTranscript.findUniqueOrThrow({ where: { id: clip.transcriptVersionId } });
      currentRenderIdentity = renderArtifactIdentity(await clipRenderInput(clip, transcript, roots));
    } catch {
      // An unavailable dependency can only leave a historical artifact.
    }
  }

  let detectedCenterX: number | null = null;
  if (clip.source.rightsAttested && clip.framingDataPath && clip.framingSha256) {
    try {
      const framing = await readPinnedRenderJson(clip.framingDataPath, clip.framingSha256, roots) as {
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

  const previewCurrent = !!currentRenderIdentity && clip.previewRenderIdentity === currentRenderIdentity && clip.previewRevision === clip.revision;
  const exportCurrent = !!currentRenderIdentity && clip.exportRenderIdentity === currentRenderIdentity && clip.exportRevision === clip.revision;
  const submissionReady = exportCurrent && !!await requireSubmissionExport(db, clip, roots, await resolveClippingMediaRoot()).catch(() => undefined);
  const shownStatus = clip.status === "EXPORTED" && !exportCurrent ? "Previous export" :
    clip.status === "PREVIEW_READY" && !previewCurrent ? "Previous preview" : clip.status;

  return (
    <>
      <JobPoller active={activeJobs > 0} />
      {latestJob?.errorSanitized && ["FAILED", "CANCELLED"].includes(latestJob.status) && (
        <p className="form-error">{latestJob.errorSanitized}</p>
      )}
      <Heading
        title={clip.title}
        parent={{ href: "/clipping/clips", label: "Review Queue" }}
        description={`${clip.source.title} · Revision ${clip.revision} · Status: ${shownStatus}`}
      />
      {clip.source.rightsAttested && ((clip.exportVideoPath && !clip.exportSourceIdentity) ||
        (clip.previewVideoPath && !clip.previewSourceIdentity)) && (
        <p className="muted">Earlier renders without a verified source identity are retained on disk. Render a verified copy for playback or download.</p>
      )}
      <ClipWorkbench
        key={clip.id}
        clip={{
          id: clip.id,
          sourceId: clip.sourceId,
          sourceAuthorized: clip.source.rightsAttested,
          title: clip.title,
          startMs: clip.startMs,
          endMs: clip.endMs,
          segmentsJson: clip.segmentsJson,
          framingMode: clip.framingMode,
          detectedCenterX,
          manualCropX,
          captionTemplate: clip.captionTemplate,
          captionOverrides: input.overrides,
          hookBannerText: clip.hookBannerText,
          denoiseAudio: clip.denoiseAudio,
          targetLufs: clip.targetLufs,
          suggestedTitle: clip.suggestedTitle,
          suggestedCaption: clip.suggestedCaption,
          suggestedHashtags: clip.suggestedHashtags,
          disclosureText: clip.disclosureText,
          humanMeaningVerified: clip.humanMeaningVerified && !!initialContext.reviewSha256 &&
            initialContext.reviewSha256 === clip.meaningReviewSha256,
          previewRevision: clip.previewRevision,
          previewCurrent,
          previewAvailable: !!clip.previewVideoPath && clip.source.rightsAttested && clip.previewSourceIdentity === identity,
          exportAvailable: !!clip.exportVideoPath && clip.source.rightsAttested && clip.exportSourceIdentity === identity,
          exportRevision: clip.exportRevision,
          submissionReady,
          exportSha256: clip.exportSha256,
          watermarkExists,
          status: clip.status,
          revision: clip.revision,
          renderInputSha256: renderInputSha256(clip, clip.source),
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
