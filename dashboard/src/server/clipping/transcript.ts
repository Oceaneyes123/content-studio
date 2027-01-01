import { createHash } from "node:crypto";
import { constants } from "node:fs";
import { open } from "node:fs/promises";
import { transcriptSchema } from "../../domain/clip-context";
import { CommandError } from "../commands";
import type { Prisma } from "../../generated/prisma/client";
import { assertContainedFile } from "./paths";

const MAX_TRANSCRIPT_BYTES = 40_000_000;
export const sha256Pattern = /^[a-f0-9]{64}$/;

export function transcriptIdentity(source: { id: string; fileSha256: string }, transcriptId: string, wordsSha256: string) {
  return `${source.id}:${source.fileSha256}:${transcriptId}:${wordsSha256}`;
}

export async function loadClipTranscript(
  db: Pick<Prisma.TransactionClient, "clippingTranscript">,
  clip: { sourceId: string; transcriptVersionId: string; source: { rightsAttested: boolean; fileSha256: string } },
  roots: string[],
) {
  if (!clip.source.rightsAttested) throw new CommandError("An authorized source is required for transcript review and export.");
  const transcript = await db.clippingTranscript.findUnique({ where: { id: clip.transcriptVersionId } });
  if (!transcript || transcript.sourceId !== clip.sourceId) {
    throw new CommandError("The clip's original transcript version is unavailable.");
  }

  if (!sha256Pattern.test(clip.source.fileSha256) ||
      transcript.sourceFileSha256 !== clip.source.fileSha256 || !transcript.wordsSha256) {
    throw new CommandError("The clip's transcript has no verified source video identity. Re-run the source pipeline and review a new clip.");
  }

  try {
    const path = await assertContainedFile(transcript.wordsJsonPath, roots);
    const flags = constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0) | (constants.O_NONBLOCK ?? 0);
    const file = await open(path, flags);
    try {
      const info = await file.stat();
      if (!info.isFile()) throw new CommandError("The transcript must be a regular file.");
      if (info.size > MAX_TRANSCRIPT_BYTES) throw new CommandError("Transcript is too large for interactive review.");
      // The read is bounded even if a legacy file grows after stat.
      const bytes = Buffer.alloc(info.size + 1);
      let length = 0;
      while (length < bytes.length) {
        const { bytesRead } = await file.read(bytes, length, bytes.length - length, length);
        if (!bytesRead) break;
        length += bytesRead;
      }
      if (length !== info.size) throw new CommandError("The transcript changed during review. Reload and try again.");
      const raw = bytes.subarray(0, length);
      const wordsSha256 = createHash("sha256").update(raw).digest("hex");
      if (transcript.wordsSha256 && transcript.wordsSha256 !== wordsSha256) {
        throw new CommandError("The pinned transcript was replaced. Restore the original transcript before reviewing or exporting.");
      }
      const payload = transcriptSchema.parse(JSON.parse(raw.toString("utf8")));
      if ((payload.audioSha256 && payload.audioSha256 !== transcript.audioSha256) ||
          (payload.asrModel && payload.asrModel !== transcript.asrModel)) {
        throw new CommandError("The transcript does not match the clip's pinned version.");
      }
      return { path, wordsSha256, version: transcript.version, identity: transcriptIdentity({ id: clip.sourceId, fileSha256: clip.source.fileSha256 }, transcript.id, wordsSha256), words: payload.words };
    } finally {
      await file.close();
    }
  } catch (error) {
    if (error instanceof CommandError) throw error;
    throw new CommandError("The clip's transcript could not be read. Check the original transcript file and allowed media roots.");
  }
}
