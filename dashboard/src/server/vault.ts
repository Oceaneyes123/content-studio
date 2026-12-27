import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import { join } from "node:path";

export class VaultError extends Error {
  constructor(message = "Could not access local protected credentials.") {
    super(message);
    this.name = "VaultError";
  }
}

export async function statIfPresent(path: string) {
  try {
    return await stat(path);
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "ENOENT") return null;
    throw error;
  }
}

export function dpapiTransform(operation: "Protect" | "Unprotect", input: string): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    const shell = join(process.env.SystemRoot ?? "C:\\Windows", "System32", "WindowsPowerShell", "v1.0", "powershell.exe");
    const script = [
      "$ErrorActionPreference = 'Stop'",
      "Add-Type -AssemblyName System.Security",
      "$bytes = [Convert]::FromBase64String([Console]::In.ReadToEnd())",
      `$result = [System.Security.Cryptography.ProtectedData]::${operation}($bytes, $null, 'CurrentUser')`,
      "[Console]::Write([Convert]::ToBase64String($result))",
    ].join("; ");
    const child = execFile(
      shell,
      ["-NoProfile", "-NonInteractive", "-Command", script],
      { windowsHide: true, timeout: 10000 },
      (error, stdout) => {
        if (error || !stdout) reject(new VaultError());
        else resolve(stdout);
      },
    );
    child.stdin?.on("error", () => reject(new VaultError()));
    child.stdin?.end(input);
  });
}

export function dbVaultNamespace(databasePath: string) {
  return createHash("sha256").update(databasePath.toLowerCase()).digest("hex");
}

const safeKeyPattern = /^[a-z0-9][a-z0-9_-]{0,63}$/;

export function createScopedVault(area: "YouTube" | "Clipping", databasePath: string) {
  const namespace = dbVaultNamespace(databasePath);

  function rootDir(bucket: string) {
    if (process.platform !== "win32" || !process.env.LOCALAPPDATA) throw new VaultError();
    return join(process.env.LOCALAPPDATA, "ContentStudio", area, namespace, bucket);
  }

  function filePath(bucket: string, key: string) {
    if (!safeKeyPattern.test(key)) throw new VaultError("Invalid credential key.");
    return join(rootDir(bucket), key);
  }

  return {
    rootDir,
    async put(bucket: string, key: string, value: string, overwrite = false) {
      const target = filePath(bucket, key);
      const ciphertext = await dpapiTransform("Protect", Buffer.from(value, "utf8").toString("base64"));
      await mkdir(rootDir(bucket), { recursive: true });
      await writeFile(target, ciphertext, { flag: overwrite ? "w" : "wx" });
    },
    async get(bucket: string, key: string): Promise<string | null> {
      const target = filePath(bucket, key);
      if (!(await statIfPresent(target))) return null;
      const ciphertext = await readFile(target, "utf8");
      const plainB64 = await dpapiTransform("Unprotect", ciphertext);
      return Buffer.from(plainB64, "base64").toString("utf8");
    },
    async has(bucket: string, key: string): Promise<boolean> {
      return Boolean(await statIfPresent(filePath(bucket, key)));
    },
    async remove(bucket: string, key: string) {
      await rm(filePath(bucket, key), { force: true });
    },
  };
}

export const CLIPPING_SECRET_KEYS = [
  "gemini-api-key",
  "openai-api-key",
  "anthropic-api-key",
  "worker-token",
] as const;

export type ClippingSecretKey = (typeof CLIPPING_SECRET_KEYS)[number];

export function clippingSecretVault(databasePath: string) {
  const scoped = createScopedVault("Clipping", databasePath);
  return {
    setSecret: (key: ClippingSecretKey, value: string) => scoped.put("secrets", key, value, true),
    getSecret: (key: ClippingSecretKey) => scoped.get("secrets", key),
    hasSecret: (key: ClippingSecretKey) => scoped.has("secrets", key),
    removeSecret: (key: ClippingSecretKey) => scoped.remove("secrets", key),
  };
}
