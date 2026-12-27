import { realpath, stat } from "node:fs/promises";
import { isAbsolute, join, relative, resolve } from "node:path";
import { db } from "../db";

export class PathBoundaryError extends Error {
  constructor(message = "Path is outside allowed Clipping Studio media roots.") {
    super(message);
    this.name = "PathBoundaryError";
  }
}

export async function resolveClippingMediaRoot(): Promise<string> {
  const envRoot = process.env.CLIPPING_MEDIA_ROOT?.trim();
  if (envRoot) {
    if (!isAbsolute(envRoot)) throw new PathBoundaryError("CLIPPING_MEDIA_ROOT must be an absolute path.");
    return resolve(envRoot);
  }
  const settings = await db.settings.findUnique({ where: { id: "workspace" } });
  if (settings?.clippingMediaRoot?.trim()) {
    return resolve(settings.clippingMediaRoot.trim());
  }
  if (settings?.workspacePath?.trim()) {
    return resolve(join(settings.workspacePath.trim(), "clipping"));
  }
  // Repo-root gitignored fallback when no external workspace path is configured yet.
  return resolve(join(process.cwd(), "..", "clipping-data"));
}

export async function getAllowedSourceRoots(): Promise<string[]> {
  const roots = [await resolveClippingMediaRoot()];
  const extra = process.env.CLIPPING_ALLOWED_SOURCE_DIRS?.split(";").map((item) => item.trim()).filter(Boolean) ?? [];
  for (const dir of extra) {
    if (isAbsolute(dir)) roots.push(resolve(dir));
  }
  const settings = await db.settings.findUnique({ where: { id: "workspace" } });
  if (settings?.workspacePath?.trim()) {
    roots.push(resolve(settings.workspacePath.trim()));
  }
  return [...new Set(roots)];
}

export function isPathWithin(root: string, candidate: string): boolean {
  const normalizedRoot = process.platform === "win32" ? resolve(root).toLowerCase() : resolve(root);
  const normalizedCandidate = process.platform === "win32" ? resolve(candidate).toLowerCase() : resolve(candidate);
  const rel = relative(normalizedRoot, normalizedCandidate);
  return rel === "" || (!rel.startsWith("..") && !isAbsolute(rel));
}

export async function assertContainedFile(filePath: string, allowedRoots: string[]): Promise<string> {
  if (!filePath || !isAbsolute(filePath) || /[\u0000-\u001f]/u.test(filePath)) {
    throw new PathBoundaryError("Enter an absolute path to a local media file.");
  }
  let realFile: string;
  try {
    realFile = await realpath(filePath);
  } catch {
    throw new PathBoundaryError("File does not exist or cannot be accessed.");
  }
  const info = await stat(realFile);
  if (!info.isFile()) {
    throw new PathBoundaryError("Path must point to a regular file.");
  }
  for (const root of allowedRoots) {
    let realRoot = resolve(root);
    try {
      realRoot = await realpath(root);
    } catch {
      // Root directory might not exist yet; still check lexical resolution.
    }
    if (isPathWithin(realRoot, realFile)) {
      return realFile;
    }
  }
  throw new PathBoundaryError(
    `File must reside inside an allowed Clipping Studio directory (${allowedRoots.join(" or ")}).`,
  );
}

export function safeJoinUnder(root: string, ...segments: string[]): string {
  const target = resolve(root, ...segments);
  if (!isPathWithin(root, target)) {
    throw new PathBoundaryError("Attempted path traversal outside media root.");
  }
  return target;
}
