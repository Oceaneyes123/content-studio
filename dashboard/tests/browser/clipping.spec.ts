import { expect, test, type Page } from "@playwright/test";
import { createHash } from "node:crypto";
import { mkdir, readFile, rename, truncate, writeFile } from "node:fs/promises";
import { basename, dirname, join } from "node:path";
import { DatabaseSync } from "node:sqlite";

const clipPath = (scenario: string) => `/clipping/clips/${scenario}-fixture-clip`;
const exportButton = (page: Page) => page.getByRole("button", { name: "Render Final 1080p MP4" });
const verified = (page: Page) => page.getByLabel("Verified clip preserves speaker meaning without misleading cuts");
const save = (page: Page) => page.getByRole("button", { name: "Save edits", exact: true }).click();
const panel = (page: Page) => page.getByRole("region", { name: "Clip context review" });
const refreshContext = (page: Page) => panel(page).getByRole("button", { name: "Refresh transcript context" }).click();

function fixturePath(...parts: string[]) {
  const root = process.env.CONTENT_STUDIO_BROWSER_FIXTURE_DIR;
  if (!root || !basename(root).startsWith("studio-browser-")) throw new Error("Use the isolated Playwright fixture directory.");
  return join(root, ...parts);
}

function withFixtureDb<T>(run: (db: DatabaseSync) => T) {
  const db = new DatabaseSync(fixturePath("test.sqlite"));
  try { db.exec("PRAGMA busy_timeout = 5000"); return run(db); }
  finally { db.close(); }
}

function renderJobs(scenario: string) {
  return withFixtureDb(db => db.prepare("SELECT payload, status FROM ClipJob WHERE type = 'RENDER_FINAL' AND entityId = ?")
    .all(`${scenario}-fixture-clip`).map(row => ({ payload: JSON.parse(String(row.payload)), status: row.status })));
}

async function reviewAndSave(page: Page) {
  await verified(page).check();
  await save(page);
  await expect(exportButton(page)).toBeEnabled();
}


test("Clipping Studio campaign creation, confirmation, and mobile navigation", async ({ page }) => {
  await page.goto("/clipping");
  await expect(page.getByRole("heading", { name: "Clipping Studio" })).toBeVisible();

  await page.getByRole("link", { name: "New campaign" }).first().click();
  await expect(page.getByRole("heading", { name: "New clipping campaign" })).toBeVisible();

  await page.getByLabel("Campaign name").fill("Pilot Creator Campaign");
  await page.getByLabel("Brand / creator").fill("Pilot Brand");
  await page.getByLabel("Effective RPM (USD / 1k views)").fill("2.50");
  await page.getByLabel("Required hashtags").fill("#pilot #clips");
  await page.getByLabel("I reviewed and confirm these campaign rules").check();
  await page.getByRole("button", { name: "Create campaign" }).click();

  await expect(page).toHaveURL(/\/clipping\/campaigns\/.+/);
  await expect(page.getByRole("heading", { name: "Pilot Creator Campaign" })).toBeVisible();

  await page.getByRole("link", { name: "Campaigns" }).first().click();
  await expect(page).toHaveURL(/\/clipping\/campaigns$/);
  await expect(page.getByRole("link", { name: "Pilot Creator Campaign", exact: true })).toBeVisible();
  await expect(page.getByText("$2.50/1k")).toBeVisible();

  await page.getByRole("link", { name: "Submissions & Earnings" }).click();
  await expect(page.getByText("Estimated Unsettled")).toBeVisible();
  await expect(page.getByText("Settled Net Payouts")).toBeVisible();

  // Check mobile viewport layout sanity
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/clipping");
  await expect(page.getByRole("heading", { name: "Clipping Studio" })).toBeVisible();
  const hasHorizontalOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 2,
  );
  expect(hasHorizontalOverflow).toBe(false);
});

test("context review uses current cut, rejects stale findings, and preserves manual approval", async ({ page }) => {
  await page.goto("/clipping/clips/context-fixture-clip");
  const contextPanel = panel(page);
  await expect(contextPanel.locator("p").filter({ hasText: "Before: I never" })).toBeVisible();
  await expect(contextPanel.getByText("some people benefit", { exact: false }).first()).toBeVisible();
  await expect(contextPanel.locator("mark").filter({ hasText: "never" })).toBeVisible();
  const exportControl = exportButton(page);
  await expect(exportControl).toBeDisabled();
  const log = fixturePath("clipping", "ai-requests.jsonl");
  await writeFile(log, "");
  await contextPanel.getByText("Preview AI request · ollama / context-fixture").click();
  const shown = await contextPanel.getByLabel("Outbound context JSON").textContent();
  expect(await readFile(log, "utf8")).toBe("");
  await contextPanel.getByRole("button", {name:"Analyze with configured AI"}).click();
  await expect(contextPanel.getByText("The clip excludes a negation.")).toBeVisible();
  const requests = (await readFile(log, "utf8")).trim().split("\n").map(line => JSON.parse(line));
  expect(requests).toEqual([{ model: "context-fixture", context: shown }]);
  const finding = contextPanel.getByRole("button", { name: "Listen to finding 1" });
  await finding.focus();
  await finding.press("Enter");
  const video = page.locator("video").first();
  await expect.poll(() => video.evaluate(element => (element as HTMLVideoElement).paused)).toBe(false);
  await video.evaluate(element => (element as HTMLVideoElement).pause());
  await expect.poll(() => video.evaluate(element => (element as HTMLVideoElement).currentTime)).toBeLessThan(0.8);

  await expect(exportControl).toBeDisabled();
  await page.getByLabel("Suggested post title").fill("Updated title");
  await expect(contextPanel.getByText("Clip or copy changed.", {exact:false})).toBeVisible();
  await expect(contextPanel.getByText("The clip excludes a negation.")).toHaveCount(0);
  await contextPanel.getByRole("button",{name:"Refresh transcript context"}).click();
  await expect(contextPanel.locator("p").filter({ hasText: "Before: I never" })).toBeVisible();
  await page.getByLabel("Verified clip preserves speaker meaning without misleading cuts").check();
  await expect(exportControl).toBeDisabled();
  await page.getByRole("button",{name:"Save edits",exact:true}).click();
  await expect(exportControl).toBeEnabled();
  for (const label of ["Clip title", "Hashtags", "Disclosure", "Hook banner overlay", "Suggested caption", "Suggested post title"]) {
    const field = page.getByLabel(label);
    const original = await field.inputValue();
    await field.fill("Different meaning");
    await expect(verified(page)).not.toBeChecked();
    await expect(exportControl).toBeDisabled();
    await field.fill(original);
    await expect(verified(page)).toBeChecked();
    await expect(exportControl).toBeEnabled();
  }
  await page.getByLabel("Clip title").fill("  Context   fixture ");
  await expect(verified(page)).toBeChecked();
  await page.getByLabel("Clip title").fill("Context fixture");

  await page.getByLabel("Suggested post title").fill("Mock provider failure");
  await refreshContext(page);
  await expect(contextPanel.getByText("some people benefit").first()).toBeVisible();
  const analyze = contextPanel.getByRole("button", { name: "Analyze with configured AI" });
  if (!await analyze.isVisible()) await contextPanel.getByText("Preview AI request · ollama / context-fixture").click();
  await analyze.click();
  await expect(contextPanel.getByRole("alert")).toBeVisible();
  await expect(contextPanel.getByText("some people benefit").first()).toBeVisible();
  await page.getByLabel("Suggested post title").fill("Another revision");
  await expect(page.getByLabel("Verified clip preserves speaker meaning without misleading cuts")).not.toBeChecked();
  await expect(exportControl).toBeDisabled();
});

test("two tabs reject stale approval saves and exports without queuing the newer cut", async ({ page, context, request }) => {
  const other = await context.newPage();
  await page.goto(clipPath("stale"));
  await reviewAndSave(page);
  await other.goto(clipPath("stale"));
  await other.getByLabel("Start (ms)").fill("3000");
  await refreshContext(other);
  await reviewAndSave(other);

  await expect(exportButton(page)).toBeEnabled();
  await exportButton(page).click();
  await expect(page.getByRole("alert").filter({ hasText: "changed in another editor" })).toBeVisible();
  expect(renderJobs("stale")).toHaveLength(0);

  await page.getByLabel("Clip title").fill("Lost draft must be preserved");
  await save(page);
  await expect(page.getByRole("alert").filter({ hasText: "changed in another editor" })).toHaveCount(2);
  await expect(page.getByLabel("Clip title")).toHaveValue("Lost draft must be preserved");
  expect(renderJobs("stale")).toHaveLength(0);

  const sameRevision = await context.newPage();
  await sameRevision.goto(clipPath("stale"));
  await Promise.all([exportButton(other).click(), exportButton(sameRevision).click()]);
  for (const tab of [other, sameRevision]) {
    await expect(tab.getByRole("status").filter({ hasText: "export queued" })).toBeVisible();
  }
  expect(renderJobs("stale")).toEqual([{ status: "QUEUED", payload: expect.objectContaining({
    startMs: 3000, segmentsJson: [{ inMs: 3000, outMs: 8000 }],
    wordsSha256: expect.stringMatching(/^[a-f0-9]{64}$/),
    reviewSha256: expect.stringMatching(/^[a-f0-9]{64}$/),
  }) }]);

  const headers = { Authorization: "Bearer browser-fixture-worker-token" };
  const claim = (capabilities: string[]) => request.post("/api/clipping/worker/claim", {
    headers, data: { workerId: "fixture", capabilities },
  });
  const oldWorker = await claim(["ffmpeg", "reviewed-transcript-v1"]);
  expect(await oldWorker.json()).toEqual({ job: null });
  const currentWorker = await claim(["ffmpeg", "verified-clipping-v3"]);
  const { job, leaseId } = await currentWorker.json();
  expect(job.payload).toMatchObject({ startMs: 3000 });
  withFixtureDb(db => db.exec("UPDATE ClippingSource SET rightsAttested = false WHERE id = 'stale-fixture-source'"));
  try {
    const result = await request.post("/api/clipping/worker/complete", {
      headers, data: { jobId: job.id, leaseId, result: { outputPath: "/fixture-unpublished.mp4" } },
    });
    expect(result.ok()).toBe(true);
    expect(renderJobs("stale")[0].status).toBe("CANCELLED");
  } finally {
    withFixtureDb(db => db.exec("UPDATE ClippingSource SET rightsAttested = true WHERE id = 'stale-fixture-source'"));
  }
});

test("fails closed on historical unbound approval and on replacement of a reviewed transcript", async ({ page }) => {
  await page.goto(clipPath("legacy"));
  await expect(verified(page)).not.toBeChecked();
  await expect(exportButton(page)).toBeDisabled();
  await reviewAndSave(page);

  await page.goto(clipPath("replaced"));
  await reviewAndSave(page);
  const path = fixturePath("clipping", "replaced-words.json");
  const original = await readFile(path, "utf8");
  const log = fixturePath("clipping", "ai-requests.jsonl");
  await writeFile(log, "");
  try {
    await writeFile(path, original.replace("recommend", "oppose"));
    await exportButton(page).click();
    await expect(page.getByRole("alert").filter({ hasText: "pinned transcript was replaced" })).toBeVisible();
    await panel(page).getByText("Preview AI request · ollama / context-fixture").click();
    await panel(page).getByRole("button", { name: "Analyze with configured AI" }).click();
    await expect(panel(page).getByRole("alert")).toContainText("pinned transcript was replaced");
    expect(await readFile(log, "utf8")).toBe("");
    await page.reload();
    await expect(verified(page)).not.toBeChecked();
    await expect(exportButton(page)).toBeDisabled();
    await expect(page.getByRole("button", { name: "oppose", exact: true })).toHaveCount(0);
    expect(renderJobs("replaced")).toHaveLength(0);
  } finally { await writeFile(path, original); }
});

test("page, local review and export enforce the same transcript boundary", async ({ page }) => {
  const path = fixturePath("clipping", "guards-words.json");
  const original = await readFile(path);
  const rights = (enabled: boolean) => withFixtureDb(db => db.prepare(
    "UPDATE ClippingSource SET rightsAttested = ? WHERE id = 'guards-fixture-source'",
  ).run(Number(enabled)));
  const association = (source: string) => withFixtureDb(db => db.prepare(
    "UPDATE ClippingTranscript SET sourceId = ? WHERE id = 'guards-fixture-transcript'",
  ).run(source));
  // Use an unoccupied version number when changing the association to the other fixture.
  withFixtureDb(db => db.exec("UPDATE ClippingTranscript SET version = 2 WHERE id = 'guards-fixture-transcript'"));
  const cases = [
    { change: async () => { rights(false); }, restore: async () => { rights(true); }, message: "authorized source" },
    { change: async () => { association("context-fixture-source"); }, restore: async () => { association("guards-fixture-source"); }, message: "original transcript version is unavailable" },
    { change: () => rename(path, path + ".hidden"), restore: () => rename(path + ".hidden", path), message: "transcript could not be read" },
    { change: () => truncate(path, 40_000_001), restore: () => writeFile(path, original), message: "Transcript is too large" },
  ];

  await page.goto(clipPath("guards"));
  await reviewAndSave(page);
  const video = fixturePath("clipping", "fictional.mp4");
  await rename(video, video + ".hidden");
  try {
    await exportButton(page).click();
    await expect(page.getByRole("alert").filter({ hasText: "Source video unavailable" })).toBeVisible();
    expect(renderJobs("guards")).toHaveLength(0);
  } finally { await rename(video + ".hidden", video); }
  for (const { change, restore, message } of cases) {
    await page.reload();
    await expect(exportButton(page)).toBeEnabled();
    await change();
    try {
      await exportButton(page).click();
      await expect(page.getByRole("alert").filter({ hasText: message })).toBeVisible();
      expect(renderJobs("guards")).toHaveLength(0);
      await refreshContext(page);
      await expect(panel(page).getByRole("alert")).toContainText(message);
      await page.reload();
      await expect(panel(page).getByRole("alert")).toContainText(message);
      await expect(page.getByRole("button", { name: "recommend", exact: true })).toHaveCount(0);
      await expect(verified(page)).not.toBeChecked();
      await expect(exportButton(page)).toBeDisabled();
    } finally { await restore(); }
  }
});

test("only authorized, adopted media can stream and older outputs are explicitly historical", async ({ page, request, context }) => {
  const clipId = "artifacts-fixture-clip";
  const sourceUrl = "/api/clipping/media/source/artifacts-fixture-source";
  const roots = fixturePath("clipping");
  const localVideo = fixturePath("clipping", "fictional.mp4");
  const video = await readFile(localVideo);
  const headers = { Authorization: "Bearer browser-fixture-worker-token" };
  const range = (url: string) => request.get(url, { headers: { Range: "bytes=0-15" } });
  async function finish(type: string, name: string, bytes = video) {
    const { job, leaseId } = await (await request.post("/api/clipping/worker/claim", {
      headers, data: { workerId: "fixture", capabilities: ["verified-clipping-v3"] },
    })).json();
    expect(job.type).toBe(type);
    const outputPath = join(roots, "clips", clipId, "attempts", job.id, leaseId, name);
    await mkdir(dirname(outputPath), { recursive: true });
    await writeFile(outputPath, bytes);
    const complete = await request.post("/api/clipping/worker/complete", {
      headers, data: { jobId: job.id, leaseId, result: { outputPath, sha256: createHash("sha256").update(bytes).digest("hex"), durationMs: 6000 } },
    });
    expect(await complete.json()).toMatchObject({ adopted: true });
    return { revision: job.payload.revision, outputPath };
  }

  withFixtureDb(db => {
    db.exec(`INSERT INTO ClippingCampaign (id,name,brand,status,briefConfirmedAt,minDurationMs,updatedAt)
      VALUES ('artifacts-fixture-campaign','Fixture','Fixture','ACTIVE',CURRENT_TIMESTAMP,5000,CURRENT_TIMESTAMP)`);
    db.exec("UPDATE ClipProject SET campaignId='artifacts-fixture-campaign' WHERE id='artifacts-fixture-clip'");
  });
  await page.goto(clipPath("artifacts"));
  await reviewAndSave(page);
  await page.getByLabel("Framing mode").selectOption("STATIC_MANUAL");
  await page.getByRole("button", { name: "Save & render 540p preview" }).click();
  await expect(page.getByRole("status").filter({ hasText: "queued preview render" })).toBeVisible();
  const preview = await finish("RENDER_PREVIEW", "preview.mp4");
  await page.reload();
  await expect(exportButton(page)).toBeEnabled();
  await exportButton(page).click();
  await expect(page.getByRole("status").filter({ hasText: "export queued" })).toBeVisible();
  const final = await finish("RENDER_FINAL", "export.mp4");
  await page.reload();
  await expect(page.getByText("1080×1920 Export Ready")).toBeVisible();

  const previewUrl = `/api/clipping/media/preview/${clipId}?r=${preview.revision}`;
  const exportUrl = `/api/clipping/media/export/${clipId}?r=${final.revision}`;
  for (const url of [sourceUrl, previewUrl, exportUrl]) {
    const response = await range(url);
    expect(response.status()).toBe(206);
    expect(response.headers()["cache-control"]).toBe("private, no-store");
    expect(await response.body()).toEqual(video.subarray(0, 16));
  }
  expect((await range(`/api/clipping/media/export/${clipId}?r=999`)).status()).toBe(404);
  const rights = (value: number) => withFixtureDb(db => db.prepare(
    "UPDATE ClippingSource SET rightsAttested = ? WHERE id = 'artifacts-fixture-source'",
  ).run(value));
  rights(0);
  try {
    for (const url of [sourceUrl, previewUrl, exportUrl]) expect((await range(url)).status()).toBe(403);
  } finally { rights(1); }

  await writeFile(final.outputPath, Buffer.from("replacement artifact"));
  try {
    expect((await range(exportUrl)).status()).toBe(409);
    await page.reload();
    await expect(page.getByRole("button", { name: "Send to Submissions Desk" })).toHaveCount(0);
  }
  finally { await writeFile(final.outputPath, video); }

  // A preview for the exact same inputs must leave the verified final usable.
  await page.getByRole("button", { name: "Save & render 540p preview" }).click();
  await expect(page.getByRole("status").filter({ hasText: "queued preview render" })).toBeVisible();
  expect((await finish("RENDER_PREVIEW", "preview.mp4")).revision).toBe(final.revision);
  await page.reload();
  await expect(page.getByText("1080×1920 Export Ready")).toBeVisible();
  await page.getByRole("button", { name: "Send to Submissions Desk" }).click();
  await expect(page).toHaveURL(/clipping\/submissions/);
  const row = page.locator("details").filter({ hasText: "TikTok · Ready to post" });
  await row.locator("summary").click();
  await expect(row.getByRole("button", { name: "Copy caption pack" })).toBeVisible();
  const postingUrl = (await row.getByRole("link", { name: "Download 1080p MP4" }).getAttribute("href"))!;
  expect((await range(postingUrl)).status()).toBe(206);
  // The old posting URL must become ineligible when the campaign changes without changing clip revision.
  withFixtureDb(db => db.exec("UPDATE ClippingCampaign SET status='EXPIRED' WHERE id='artifacts-fixture-campaign'"));
  try { expect((await range(postingUrl)).status()).toBe(409); }
  finally { withFixtureDb(db => db.exec("UPDATE ClippingCampaign SET status='ACTIVE' WHERE id='artifacts-fixture-campaign'")); }
  expect((await range(postingUrl)).status()).toBe(206);

  // A crafted manual form value cannot create a slot for an unexported, revoked source.
  withFixtureDb(db => db.exec("UPDATE ClippingSource SET rightsAttested=0 WHERE id='poll-fixture-source'"));
  try {
    await page.getByLabel("Clip", { exact: true }).evaluate((element: HTMLSelectElement) => {
      element.add(new Option("Revoked fixture", `poll-fixture-clip:1:${"0".repeat(64)}`, true, true));
    });
    await page.getByRole("button", { name: "Add submission" }).click();
    await expect(page.getByText("Render a current authorized export before using the Submissions Desk.")).toBeVisible();
    expect(withFixtureDb(db => db.prepare("SELECT count(*) AS total FROM ClipSubmission WHERE clipProjectId='poll-fixture-clip'").get()?.total)).toBe(0);
  } finally {
    withFixtureDb(db => db.exec("UPDATE ClippingSource SET rightsAttested=1 WHERE id='poll-fixture-source'"));
  }

  // Keep the manual creation form open while a newer same-revision export is adopted.
  const staleChoice = `${clipId}:${final.revision}:${createHash("sha256").update(video).digest("hex")}`;
  await page.getByLabel("Clip", { exact: true }).selectOption(staleChoice);
  const other = await context.newPage();
  await other.goto(clipPath("artifacts"));
  await exportButton(other).click();
  await expect(other.getByRole("status").filter({ hasText: "export queued" })).toBeVisible();
  expect((await finish("RENDER_FINAL", "export.mp4", Buffer.concat([video, Buffer.from("new export")]))).revision).toBe(final.revision);
  expect(await page.getByLabel("Clip", { exact: true }).inputValue()).toBe(staleChoice);
  await page.getByRole("button", { name: "Add submission" }).click();
  await expect(page.getByText("This clip changed in another editor.", { exact: false })).toBeVisible();
  expect(withFixtureDb(db => db.prepare("SELECT count(*) AS total FROM ClipSubmission WHERE clipProjectId=?").get(clipId)?.total)).toBe(3);
  await other.close();

  await page.goto(clipPath("artifacts"));
  await page.getByLabel("Disclosure").fill("#unapproved-draft");
  await save(page);
  await expect(page.getByText(`Previous preview · Revision ${preview.revision}`)).toBeVisible();
  await expect(page.getByText(`Previous export · Revision ${final.revision}`)).toBeVisible();
  await expect(page.getByRole("button", { name: "Send to Submissions Desk" })).toHaveCount(0);
  await page.goto("/clipping/submissions");
  await expect(page.getByText(/Historical tracking · Revision/)).toHaveCount(3);
  await expect(page.getByRole("button", { name: "Copy caption pack" })).toHaveCount(0);
  expect((await range(postingUrl)).status()).toBe(409);
});

test("same-path source replacement blocks playback, export, and outbound AI", async ({ page, request }) => {
  await page.goto(clipPath("replaced"));
  if (!await verified(page).isChecked()) await reviewAndSave(page);
  await expect(exportButton(page)).toBeEnabled();
  const path = fixturePath("clipping", "fictional.mp4");
  const original = await readFile(path);
  const log = fixturePath("clipping", "ai-requests.jsonl");
  await writeFile(log, "");
  await writeFile(path, Buffer.alloc(original.length, 0));
  try {
    expect((await request.get("/api/clipping/media/source/replaced-fixture-source", {
      headers: { Range: "bytes=0-15" },
    })).status()).toBe(409);
    await exportButton(page).click();
    await expect(page.getByRole("alert").filter({ hasText: "Source video changed" })).toBeVisible();
    expect(renderJobs("replaced")).toHaveLength(0);
    await panel(page).getByText("Preview AI request · ollama / context-fixture").click();
    await panel(page).getByRole("button", { name: "Analyze with configured AI" }).click();
    await expect(panel(page).getByRole("alert")).toContainText("Source video changed");
    expect(await readFile(log, "utf8")).toBe("");
  } finally { await writeFile(path, original); }
});

test("a queued preview poll preserves the first tab's draft when another tab saves", async ({ page, context }) => {
  await page.goto(clipPath("poll"));
  await page.getByLabel("Framing mode").selectOption("STATIC_MANUAL");
  await page.getByRole("button", { name: "Save & render 540p preview" }).click();
  await expect(page.getByRole("status").filter({ hasText: "queued preview render" })).toBeVisible();
  await page.getByLabel("Suggested caption").fill("Unsaved caption in the first editor");
  const other = await context.newPage();
  await other.goto(clipPath("poll"));
  await other.getByLabel("Suggested caption").fill("Saved caption from the second editor");
  await other.getByRole("button", { name: "Save & render 540p preview" }).click();
  await expect(other.getByRole("status").filter({ hasText: "queued preview render" })).toBeVisible();
  await expect(page.getByText(/Your draft still uses revision/)).toBeVisible({ timeout: 10_000 });
  await expect(page.getByLabel("Suggested caption")).toHaveValue("Unsaved caption in the first editor");
  await save(page);
  await expect(page.getByText("This clip changed in another editor.", { exact: false })).toBeVisible();
  await expect(page.getByLabel("Suggested caption")).toHaveValue("Unsaved caption in the first editor");
  page.once("dialog", dialog => dialog.accept());
  await page.getByRole("button", { name: "Load latest revision" }).click();
  await expect(page.getByLabel("Suggested caption")).toHaveValue("Saved caption from the second editor");
  withFixtureDb(db => db.exec("UPDATE ClipJob SET status='CANCELLED', activeKey=NULL WHERE entityId='poll-fixture-clip'"));
});

test("queueing again after watermark replacement supersedes the obsolete final", async ({ page, request }) => {
  const watermark = fixturePath("clipping", "fixture-watermark.png");
  await writeFile(watermark, "original watermark");
  withFixtureDb(db => {
    db.prepare(`INSERT INTO ClippingCampaign (id,name,brand,status,briefConfirmedAt,minDurationMs,watermarkAssetPath,updatedAt)
      VALUES ('watermark-fixture-campaign','Fixture','Fixture','ACTIVE',CURRENT_TIMESTAMP,5000,?,CURRENT_TIMESTAMP)`).run(watermark);
    db.exec("UPDATE ClipProject SET campaignId='watermark-fixture-campaign' WHERE id='watermark-fixture-clip'");
  });
  await page.goto(clipPath("watermark"));
  await reviewAndSave(page);
  await exportButton(page).click();
  await expect.poll(() => renderJobs("watermark").length).toBe(1);
  const headers = { Authorization: "Bearer browser-fixture-worker-token" };
  const claim = () => request.post("/api/clipping/worker/claim", {
    headers, data: { workerId: "fixture", capabilities: ["verified-clipping-v3"] },
  });
  const initial = await (await claim()).json();
  expect(initial.job.entityId).toBe("watermark-fixture-clip");
  await writeFile(watermark, "replacement watermark");
  await exportButton(page).click();
  await expect.poll(() => renderJobs("watermark").map(job => job.status).sort()).toEqual(["CANCELLED", "QUEUED"]);
  const replacement = await (await claim()).json();
  expect(replacement.job.id).not.toBe(initial.job.id);
  expect(replacement.job.payload.watermarkSha256).toBe(createHash("sha256").update("replacement watermark").digest("hex"));
  const obsolete = await request.post("/api/clipping/worker/complete", {
    headers, data: { jobId: initial.job.id, leaseId: initial.leaseId, result: {} },
  });
  expect(await obsolete.json()).toMatchObject({ adopted: false });
});
