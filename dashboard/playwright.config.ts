import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { defineConfig, devices } from "@playwright/test";

const baseURL = "http://127.0.0.1:4311";

export default defineConfig({
  testDir: "./tests/browser",
  workers: 1,
  timeout: 45000,
  use: { baseURL, trace: "retain-on-failure", ...devices["Desktop Chrome"] },
  webServer: {
    command: "npm run db:migrate && npm run db:seed && npm run start -- --port 4311",
    env: { CONTENT_STUDIO_DB: join(mkdtempSync(join(tmpdir(), "studio-browser-")), "test.sqlite") },
    url: baseURL,
    reuseExistingServer: false,
    timeout: 90000,
  },
});
