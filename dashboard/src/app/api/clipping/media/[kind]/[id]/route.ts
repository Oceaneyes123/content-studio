import { realpath } from "node:fs/promises";
import { extname } from "node:path";
import { Readable } from "node:stream";
import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/server/db";
import { openClippingFile, openedFileSha256 } from "@/server/clipping/media-file";
import { getAllowedSourceRoots, resolveClippingMediaRoot } from "@/server/clipping/paths";
import { isClipArtifactPath, sourceIdentity } from "@/server/clipping/pipeline";
import { sha256Pattern } from "@/server/clipping/transcript";
import { requireSubmissionExport } from "@/server/clipping/submission-export";

const MIME_BY_EXT: Record<string, string> = {
  ".mp4": "video/mp4", ".m4v": "video/mp4", ".mov": "video/quicktime",
  ".webm": "video/webm", ".mkv": "video/x-matroska", ".wav": "audio/wav",
};
const cacheControl = "private, no-store";
const sourceFields = { id: true, localFilePath: true, fileSha256: true, rightsAttested: true } as const;

function error(message: string, status: number) {
  return NextResponse.json({ error: message }, { status, headers: { "Cache-Control": cacheControl } });
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ kind: string; id: string }> },
) {
  const { kind, id } = await context.params;
  if (!id || id.length > 100) return error("Invalid media ID.", 400);
  if (kind !== "source" && kind !== "preview" && kind !== "export") return error("Unsupported media kind.", 400);

  const clip = kind === "source" ? null : await db.clipProject.findUnique({
    where: { id }, include: { source: { select: sourceFields } },
  });
  const source = clip?.source ?? (kind === "source"
    ? await db.clippingSource.findUnique({ where: { id }, select: sourceFields }) : null);
  if (!source) return error("Media not found.", 404);
  if (!source.rightsAttested) return error("Source rights are required to access this media.", 403);
  if (!sha256Pattern.test(source.fileSha256)) return error("Re-ingest the source to verify its media.", 409);

  const isPreview = kind === "preview";
  const revision = isPreview ? clip?.previewRevision : clip?.exportRevision;
  const authorizedIdentity = isPreview ? clip?.previewSourceIdentity : clip?.exportSourceIdentity;
  const rawPath = clip ? (isPreview ? clip.previewVideoPath : clip.exportVideoPath) : source.localFilePath;
  const digest = clip ? (isPreview ? clip.previewSha256 : clip.exportSha256) : source.fileSha256;
  const postingSha = request.nextUrl.searchParams.get("postingSha");
  if (postingSha !== null && (kind !== "export" || clip?.revision !== revision || digest !== postingSha)) {
    return error("This posting export is no longer current.", 409);
  }
  if (!rawPath) return error("Media has not been rendered or ingested.", 404);
  if (clip && (authorizedIdentity !== sourceIdentity(source) || !revision ||
      request.nextUrl.searchParams.get("r") !== String(revision))) {
    return error("This verified media revision is unavailable.", 404);
  }
  if (!digest || !sha256Pattern.test(digest)) return error("Media identity is unavailable.", 403);

  let file: Awaited<ReturnType<typeof openClippingFile>> | undefined;
  try {
    const root = clip ? await realpath(await resolveClippingMediaRoot()) : null;
    file = await openClippingFile(rawPath, root ? [root] : await getAllowedSourceRoots());
    if (root && clip && !isClipArtifactPath(root, clip.id, file.path, isPreview ? "preview.mp4" : "export.mp4")) {
      return error("Media does not belong to this clip.", 403);
    }
    if (await openedFileSha256(file) !== digest) return error("Media changed. Restore or re-ingest the verified source.", 409);
    const current = await db.clippingSource.findUnique({ where: { id: source.id }, select: sourceFields });
    if (!current?.rightsAttested || current.fileSha256 !== source.fileSha256 || current.localFilePath !== source.localFilePath) {
      return error("Source authorization or identity changed.", 403);
    }
    if (clip) {
      const currentClip = await db.clipProject.findUnique({ where: { id: clip.id }, include: { source: true, campaign: true } });
      if (currentClip?.sourceId !== source.id ||
          (isPreview ? currentClip.previewVideoPath : currentClip.exportVideoPath) !== rawPath ||
          (postingSha !== null && (currentClip.revision !== revision || currentClip.exportSha256 !== postingSha))) {
        return error("This verified media revision is unavailable.", 404);
      }
      if (postingSha !== null) {
        // A previously displayed posting link must not outlive review or campaign eligibility.
        const eligible = await requireSubmissionExport(db, currentClip, await getAllowedSourceRoots(), root!)
          .catch(() => undefined);
        if (!eligible || eligible.exportArtifactSha256 !== postingSha || eligible.exportRevision !== revision) {
          return error("This posting export is no longer current or eligible.", 409);
        }
      }
    }

    const size = Number(file.info.size);
    const headers = new Headers({
      "Content-Type": MIME_BY_EXT[extname(file.path).toLowerCase()] ?? "application/octet-stream",
      "Accept-Ranges": "bytes", "Cache-Control": cacheControl,
    });
    let start = 0;
    let end = size - 1;
    const range = request.headers.get("range");
    if (range) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
      if (match?.[1]) {
        start = Number(match[1]);
        if (match[2]) end = Math.min(Number(match[2]), end);
      } else if (match?.[2] && Number(match[2]) > 0) {
        start = Math.max(0, size - Number(match[2]));
      } else {
        start = size;
      }
      if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start >= size || start > end) {
        headers.set("Content-Range", `bytes */${size}`);
        return new NextResponse(null, { status: 416, headers });
      }
      headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
    }
    headers.set("Content-Length", String(end - start + 1));
    if (size === 0) return new NextResponse(null, { headers });
    const stream = file.handle.createReadStream({ start, end });
    file = undefined; // The range stream owns this descriptor.
    const cleanup = () => stream.destroy();
    request.signal.addEventListener("abort", cleanup, { once: true });
    stream.once("close", () => request.signal.removeEventListener("abort", cleanup));
    if (request.signal.aborted) cleanup();
    return new NextResponse(Readable.toWeb(stream) as ReadableStream, { status: range ? 206 : 200, headers });
  } catch {
    return error("Media file unavailable or outside allowed directories.", 403);
  } finally {
    await file?.handle.close();
  }
}
