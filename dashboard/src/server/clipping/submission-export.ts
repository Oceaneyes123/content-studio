import { realpath } from "node:fs/promises";
import type { ClipProject, ClippingCampaign, ClippingSource, Prisma } from "../../generated/prisma/client";
import { CommandError } from "../commands";
import { measureClippingFile } from "./media-file";
import { clipRenderInput, currentCompliance, isClipArtifactPath, renderArtifactIdentity, sourceIdentity } from "./pipeline";
import { reviewSha256, savedReviewInput } from "./review";
import { sha256Pattern, transcriptIdentity } from "./transcript";

type Clip = ClipProject & { source: ClippingSource; campaign: ClippingCampaign | null };
type TranscriptDb = Pick<Prisma.TransactionClient, "clippingTranscript">;

export async function requireSubmissionExport(db: TranscriptDb, clip: Clip, roots: string[], mediaRoot: string) {
  if (clip.status === "ARCHIVED" || !clip.source.rightsAttested || clip.exportRevision !== clip.revision ||
      clip.exportSourceIdentity !== sourceIdentity(clip.source) || !clip.exportRenderIdentity ||
      !sha256Pattern.test(clip.exportSha256)) {
    throw new CommandError("Render a current authorized export before using the Submissions Desk.");
  }
  const transcript = await db.clippingTranscript.findUnique({ where: { id: clip.transcriptVersionId } });
  if (!transcript?.wordsSha256) throw new CommandError("The reviewed transcript is unavailable.");
  const render = await clipRenderInput(clip, transcript, roots);
  const approval = reviewSha256({
    identity: transcriptIdentity(clip.source, transcript.id, transcript.wordsSha256),
  }, savedReviewInput(clip));
  if (renderArtifactIdentity(render) !== clip.exportRenderIdentity ||
      !currentCompliance(clip, clip.humanMeaningVerified && clip.meaningReviewSha256 === approval,
        !!render.watermarkSha256, new Date()).passed) {
    throw new CommandError("The review, render dependencies, or campaign requirements changed. Review and render again.");
  }
  const root = await realpath(mediaRoot).catch(() => null);
  const artifact = root ? await measureClippingFile(clip.exportVideoPath, [root]).catch(() => null) : null;
  if (!root || artifact?.sha256 !== clip.exportSha256 || !isClipArtifactPath(root, clip.id, artifact.path, "export.mp4")) {
    throw new CommandError("The verified export is missing or changed. Render the current clip again.");
  }
  return { exportRevision: clip.exportRevision, exportArtifactSha256: artifact.sha256 };
}

export function matchesSubmissionExport(
  row: { exportRevision: number; exportArtifactSha256: string | null },
  current?: Awaited<ReturnType<typeof requireSubmissionExport>>,
) {
  return !!current && row.exportRevision === current.exportRevision && row.exportArtifactSha256 === current.exportArtifactSha256;
}
