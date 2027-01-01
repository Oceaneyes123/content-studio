import { createHash } from "node:crypto";
import { constants } from "node:fs";
import { open } from "node:fs/promises";
import { CommandError } from "../commands";
import { assertContainedFile, PathBoundaryError } from "./paths";

const verified = new Map<string, string>();
const MAX_CACHED_IDENTITIES = 32;
const MAX_DEPENDENCY_BYTES = 64_000_000;

export async function openClippingFile(path: string, roots: string[]) {
  const real = await assertContainedFile(path, roots);
  const handle = await open(real, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0) | (constants.O_NONBLOCK ?? 0));
  try {
    const info = await handle.stat({ bigint: true });
    if (!info.isFile()) throw new PathBoundaryError("Media must be a regular file.");
    return { path: real, handle, info };
  } catch (error) {
    await handle.close();
    throw error;
  }
}

type OpenMedia = Awaited<ReturnType<typeof openClippingFile>>;
function fileIdentity(path: string, info: OpenMedia["info"]) {
  return [path, info.dev, info.ino, info.size, info.mtimeNs, info.ctimeNs].join(":");
}

/** Read the opened file, so range responses and verified bytes use the same descriptor. */
export async function openedFileSha256(file: OpenMedia, maxBytes?: number) {
  if (maxBytes !== undefined && file.info.size > BigInt(maxBytes)) {
    throw new PathBoundaryError("Render dependency is too large.");
  }
  const key = fileIdentity(file.path, file.info);
  const cached = verified.get(key);
  if (cached) return cached;

  const hash = createHash("sha256");
  const stream = file.handle.createReadStream({ start: 0, autoClose: false });
  let size = 0;
  for await (const chunk of stream) {
    size += chunk.length;
    if (BigInt(size) > file.info.size) throw new PathBoundaryError("Media changed while it was being verified.");
    hash.update(chunk);
  }
  if (BigInt(size) !== file.info.size ||
      fileIdentity(file.path, await file.handle.stat({ bigint: true })) !== key) {
    throw new PathBoundaryError("Media changed while it was being verified.");
  }
  const digest = hash.digest("hex");
  verified.set(key, digest);
  if (verified.size > MAX_CACHED_IDENTITIES) verified.delete(verified.keys().next().value!);
  return digest;
}

export async function pinRenderFile(path: string, roots: string[]) {
  try {
    const file = await openClippingFile(path, roots);
    try {
      return { path: file.path, sha256: await openedFileSha256(file, MAX_DEPENDENCY_BYTES) };
    } finally {
      await file.handle.close();
    }
  } catch (error) {
    if (error instanceof PathBoundaryError) throw error;
    throw new PathBoundaryError("A render dependency is unavailable. Restore it or regenerate the preview.");
  }
}

export async function readPinnedRenderJson(path: string, digest: string, roots: string[]) {
  const file = await openClippingFile(path, roots);
  try {
    if (file.info.size > BigInt(MAX_DEPENDENCY_BYTES)) throw new PathBoundaryError("Render dependency is too large.");
    const chunks: Buffer[] = [];
    let size = 0;
    for await (const chunk of file.handle.createReadStream({ start: 0, autoClose: false })) {
      size += chunk.length;
      if (BigInt(size) > file.info.size) throw new PathBoundaryError("Render dependency changed.");
      chunks.push(chunk);
    }
    const bytes = Buffer.concat(chunks, size);
    if (createHash("sha256").update(bytes).digest("hex") !== digest) throw new PathBoundaryError("Render dependency changed.");
    return JSON.parse(bytes.toString("utf8")) as unknown;
  } finally {
    await file.handle.close();
  }
}

export async function verifySourceVideo(
  source: { rightsAttested: boolean; localFilePath: string; fileSha256: string },
  roots: string[],
) {
  if (!source.rightsAttested) throw new CommandError("An authorized source is required for processing.");
  let file: OpenMedia | undefined;
  try {
    file = await openClippingFile(source.localFilePath, roots);
    if (await openedFileSha256(file) !== source.fileSha256) {
      throw new CommandError("Source video changed. Re-ingest the source and review a new clip.");
    }
  } catch (error) {
    if (error instanceof CommandError) throw error;
    throw new CommandError("Source video unavailable. Restore or re-ingest the authorized local source.");
  } finally {
    await file?.handle.close();
  }
}

export async function measureClippingFile(path: string, roots: string[], maxBytes?: number) {
  const file = await openClippingFile(path, roots);
  try {
    if (file.info.size === 0n) throw new PathBoundaryError("The artifact is empty.");
    return { path: file.path, sha256: await openedFileSha256(file, maxBytes), stamp: fileIdentity(file.path, file.info) };
  } finally { await file.handle.close(); }
}

export async function measuredFileIsCurrent(file: { path: string; stamp: string }, root: string) {
  try {
    const opened = await openClippingFile(file.path, [root]);
    try { return fileIdentity(opened.path, opened.info) === file.stamp; }
    finally { await opened.handle.close(); }
  } catch { return false; }
}
