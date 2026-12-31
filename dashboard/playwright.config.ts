import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { defineConfig, devices } from "@playwright/test";

const baseURL = "http://127.0.0.1:4311";
const testDirectory = mkdtempSync(join(tmpdir(), "studio-browser-"));

export default defineConfig({
  testDir: "./tests/browser",
  workers: 1,
  timeout: 45000,
  use: { baseURL, trace: "retain-on-failure", ...devices["Desktop Chrome"] },
  webServer: {
    command: "npm run db:migrate && npm run db:seed && node --import ./tests/browser/google-fixture.mjs node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port 4311",
    env: {
      CONTENT_STUDIO_DB: join(testDirectory, "test.sqlite"),
      CONTENT_STUDIO_FEEDBACK_DIR: join(testDirectory, "feedback"),
      LOCALAPPDATA: testDirectory,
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
