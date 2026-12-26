import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { defineConfig } from "@playwright/test";
const folder = mkdtempSync(join(tmpdir(), "scene-browser-"));
export default defineConfig({ testDir: ".", testMatch: "*.spec.ts", workers: 1, timeout: 45000,
  use: { baseURL: "http://127.0.0.1:4312", browserName: "chromium", launchOptions: { executablePath: process.env.SCENE_CHROMIUM_PATH || undefined } },
  webServer: { command: "node --import tsx prisma/prepare.ts && npx prisma migrate deploy && node --import tsx tests/scene-browser/seed.ts && npx next dev --hostname 127.0.0.1 --port 4312", cwd: resolve(__dirname, "../.."), env: { CONTENT_STUDIO_DB: join(folder, "synthetic.sqlite") }, url: "http://127.0.0.1:4312", reuseExistingServer: false, timeout: 90000 },
});
