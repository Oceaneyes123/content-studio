import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { extname } from "node:path";
import { Readable } from "node:stream";
import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/server/db";
import { assertContainedFile, getAllowedSourceRoots, resolveClippingMediaRoot } from "@/server/clipping/paths";

const MIME_BY_EXT: Record<string, string> = {
  ".mp4": "video/mp4",
  ".m4v": "video/mp4",
  ".mov": "video/quicktime",
  ".webm": "video/webm",
  ".mkv": "video/x-matroska",
  ".wav": "audio/wav",
};

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ kind: string; id: string }> },
) {
  const { kind, id } = await context.params;
  if (!id || id.length > 100) {
    return NextResponse.json({ error: "Invalid media ID." }, { status: 400 });
  }

  let rawPath = "";
  let allowedRoots: string[] = [];

  if (kind === "source") {
    const source = await db.clippingSource.findUnique({ where: { id }, select: { localFilePath: true } });
    if (!source?.localFilePath) return NextResponse.json({ error: "Source not found." }, { status: 404 });
    rawPath = source.localFilePath;
    allowedRoots = await getAllowedSourceRoots();
  } else if (kind === "preview") {
    const clip = await db.clipProject.findUnique({ where: { id }, select: { previewVideoPath: true } });
    if (!clip?.previewVideoPath) return NextResponse.json({ error: "Preview not rendered yet." }, { status: 404 });
    rawPath = clip.previewVideoPath;
    allowedRoots = [await resolveClippingMediaRoot()];
  } else if (kind === "export") {
    const clip = await db.clipProject.findUnique({ where: { id }, select: { exportVideoPath: true } });
    if (!clip?.exportVideoPath) return NextResponse.json({ error: "Final export not rendered yet." }, { status: 404 });
    rawPath = clip.exportVideoPath;
    allowedRoots = [await resolveClippingMediaRoot()];
  } else {
    return NextResponse.json({ error: "Unsupported media kind." }, { status: 400 });
  }

  let safePath: string;
  try {
    safePath = await assertContainedFile(rawPath, allowedRoots);
  } catch {
    return NextResponse.json({ error: "Media file unavailable or outside allowed directories." }, { status: 403 });
  }

  const fileStat = await stat(safePath);
  const fileSize = fileStat.size;
  const contentType = MIME_BY_EXT[extname(safePath).toLowerCase()] ?? "application/octet-stream";
  const rangeHeader = request.headers.get("range");

  if (!rangeHeader) {
    const nodeStream = createReadStream(safePath);
    const cleanup = () => {
      if (!nodeStream.destroyed) nodeStream.destroy();
    };
    request.signal.addEventListener("abort", cleanup, { once: true });
    nodeStream.once("close", () => request.signal.removeEventListener("abort", cleanup));
    return new NextResponse(Readable.toWeb(nodeStream) as ReadableStream, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Length": String(fileSize),
        "Accept-Ranges": "bytes",
        "Cache-Control": "private, max-age=60",
      },
    });
  }

  const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader.trim());
  if (!match) {
    return new NextResponse(null, {
      status: 416,
      headers: { "Content-Range": `bytes */${fileSize}` },
    });
  }

  const start = match[1] ? Number.parseInt(match[1], 10) : 0;
  const end = match[2] ? Math.min(Number.parseInt(match[2], 10), fileSize - 1) : fileSize - 1;

  if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || start >= fileSize || end < start) {
    return new NextResponse(null, {
      status: 416,
      headers: { "Content-Range": `bytes */${fileSize}` },
    });
  }

  const chunkSize = end - start + 1;
  const nodeStream = createReadStream(safePath, { start, end });
  const cleanup = () => {
    if (!nodeStream.destroyed) nodeStream.destroy();
  };
  request.signal.addEventListener("abort", cleanup, { once: true });
  nodeStream.once("close", () => request.signal.removeEventListener("abort", cleanup));
  return new NextResponse(Readable.toWeb(nodeStream) as ReadableStream, {
    status: 206,
    headers: {
      "Content-Type": contentType,
      "Content-Range": `bytes ${start}-${end}/${fileSize}`,
      "Content-Length": String(chunkSize),
      "Accept-Ranges": "bytes",
      "Cache-Control": "private, max-age=60",
    },
  });
}
