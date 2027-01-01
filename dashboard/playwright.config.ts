import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { defineConfig, devices } from "@playwright/test";

const baseURL = "http://127.0.0.1:4311";
const testDirectory = process.env.CONTENT_STUDIO_BROWSER_FIXTURE_DIR ??= mkdtempSync(join(tmpdir(), "studio-browser-"));

export default defineConfig({
  testDir: "./tests/browser",
  workers: 1,
  timeout: 45000,
  use: { baseURL, trace: "retain-on-failure", ...devices["Desktop Chrome"], launchOptions: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE } : {} },
  webServer: {
    command: "node --import tsx prisma/prepare.ts && node node_modules/prisma/build/index.js migrate deploy && node --import tsx prisma/seed.ts && node --import tsx tests/browser/clipping-fixture.ts && node --import ./tests/browser/google-fixture.mjs node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port 4311",
    env: {
      CONTENT_STUDIO_DB: join(testDirectory, "test.sqlite"),
      CONTENT_STUDIO_FEEDBACK_DIR: join(testDirectory, "feedback"),
      LOCALAPPDATA: testDirectory,
      CLIPPING_MEDIA_ROOT: join(testDirectory, "clipping"),
      CLIPPING_WORKER_TOKEN: "browser-fixture-worker-token",
      CLIPPING_LLM_PROVIDER: "ollama",
      OLLAMA_BASE_URL: "http://127.0.0.1:11435",
      CLIPPING_LLM_MODEL: "context-fixture",
      YOUTUBE_OAUTH_CLIENT_ID: "fixture.apps.googleusercontent.com",
      YOUTUBE_OAUTH_CLIENT_SECRET: "fixture-client",
      YOUTUBE_OAUTH_REDIRECT_URI: baseURL + "/analytics/callback",
      YOUTUBE_CHANNEL_ID: "UC" + "A".repeat(22),
    },
    url: baseURL,
    reuseExistingServer: false,
    timeout: 90000,
  },
});
