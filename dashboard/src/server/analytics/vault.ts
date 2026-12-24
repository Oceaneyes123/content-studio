import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, readdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { z } from "zod";
import { AnalyticsError, channelIdentity } from "./google";

export const pendingLifetime = 10 * 60_000;
const pendingSchema = z.object({
  channel: channelIdentity,
  refreshToken: z.string().min(1),
  priorRef: z.uuid().nullable(),
  expiresAt: z.number(),
});
export type PendingConnection = z.infer<typeof pendingSchema>;

export interface AnalyticsVault {
  store(ref: string, refreshToken: string): Promise<void>;
  read(ref: string): Promise<string | null>;
  remove(ref: string): Promise<void>;
  stage(ref: string, pending: PendingConnection): Promise<void>;
  pending(ref: string): Promise<PendingConnection | null>;
  discard(ref: string): Promise<void>;
  clearExpiredPending(): Promise<void>;
}

async function statIfPresent(path: string) {
  try {
    return await stat(path);
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "ENOENT") return null;
    throw error;
  }
}

function protectData(operation: "Protect" | "Unprotect", input: string) {
  return new Promise<string>((resolve, reject) => {
    const shell = join(process.env.SystemRoot ?? "C:\\Windows", "System32", "WindowsPowerShell", "v1.0", "powershell.exe");
    const script = [
      "$ErrorActionPreference = 'Stop'",
      "Add-Type -AssemblyName System.Security",
      "$bytes = [Convert]::FromBase64String([Console]::In.ReadToEnd())",
      `$result = [System.Security.Cryptography.ProtectedData]::${operation}($bytes, $null, 'CurrentUser')`,
      "[Console]::Write([Convert]::ToBase64String($result))",
    ].join("; ");
    const child = execFile(shell, ["-NoProfile", "-NonInteractive", "-Command", script],
      { windowsHide: true, timeout: 10000 }, (error, stdout) => {
        if (error || !stdout) reject(new AnalyticsError("credentials"));
        else resolve(stdout);
      });
    child.stdin?.on("error", () => reject(new AnalyticsError("credentials")));
    child.stdin?.end(input);
  });
}

export function windowsVault(databasePath: string): AnalyticsVault {
  const namespace = createHash("sha256").update(databasePath.toLowerCase()).digest("hex");
  function folder(kind: "active" | "pending") {
    if (process.platform !== "win32" || !process.env.LOCALAPPDATA) throw new AnalyticsError("credentials");
    return join(process.env.LOCALAPPDATA, "ContentStudio", "YouTube", namespace, kind);
  }
  function file(kind: "active" | "pending", ref: string) {
    if (!z.uuid().safeParse(ref).success) throw new AnalyticsError("credentials");
    return join(folder(kind), ref);
  }
  async function write(kind: "active" | "pending", ref: string, contents: string) {
    const path = file(kind, ref);
    const ciphertext = await protectData("Protect", Buffer.from(contents).toString("base64"));
    await mkdir(folder(kind), { recursive: true });
    await writeFile(path, ciphertext, { flag: "wx" });
  }
  async function read(kind: "active" | "pending", ref: string) {
    try {
      const ciphertext = await readFile(file(kind, ref), "utf8");
      return Buffer.from(await protectData("Unprotect", ciphertext), "base64").toString("utf8");
    } catch {
      throw new AnalyticsError(kind === "active" ? "credentials" : "state");
    }
  }
  return {
    store: (ref, refreshToken) => write("active", ref, refreshToken),
    async read(ref) {
      if (!(await statIfPresent(file("active", ref)))) return null;
      return read("active", ref);
    },
    remove: (ref) => rm(file("active", ref), { force: true }),
    stage: (ref, pending) => write("pending", ref, JSON.stringify(pending)),
    async pending(ref) {
      const path = file("pending", ref);
      const entry = await statIfPresent(path);
      if (!entry) return null;
      const pending = pendingSchema.parse(JSON.parse(await read("pending", ref)));
      if (pending.expiresAt > Date.now()) return pending;
      await rm(path, { force: true });
      return null;
    },
    discard: (ref) => rm(file("pending", ref), { force: true }),
    async clearExpiredPending() {
      const directory = folder("pending");
      if (!(await statIfPresent(directory))) return;
      for (const ref of await readdir(directory)) {
        if (!z.uuid().safeParse(ref).success) continue;
        const path = file("pending", ref);
        const entry = await statIfPresent(path);
        if (entry && entry.mtimeMs <= Date.now() - pendingLifetime) await rm(path, { force: true });
      }
    },
  };
}
