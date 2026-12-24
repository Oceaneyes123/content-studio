import { expect, test } from "@playwright/test";

test("connects YouTube, imports history, browses reports and disconnects", async ({ page }, info) => {
  test.setTimeout(75_000);
  test.skip(process.platform !== "win32", "Analytics uses the Windows credential store.");
  await page.goto("/");
  await page.getByRole("link", { name: "Analytics", exact: true }).click();
  await expect(page.getByText("YouTube is disconnected")).toBeVisible();
  await page.route("https://yt3.ggpht.com/**", (route) => route.fulfill({
    contentType: "image/svg+xml",
    body: '<svg xmlns="http://www.w3.org/2000/svg" width="44" height="44"><rect width="44" height="44" fill="#715da3"/></svg>',
  }));

  let grant = "cancel";
  await page.route("https://accounts.google.com/o/oauth2/v2/auth?**", async (route) => {
    const request = new URL(route.request().url());
    expect(request.searchParams.get("access_type")).toBe("offline");
    expect(request.searchParams.get("scope")?.split(" ")).toHaveLength(2);
    expect(request.searchParams.get("code_challenge_method")).toBe("S256");
    const callback = new URL(request.searchParams.get("redirect_uri")!);
    callback.searchParams.set("state", grant === "bad-state" ? "a".repeat(43) : request.searchParams.get("state")!);
    callback.searchParams.set(grant === "cancel" ? "error" : "code", grant === "cancel" ? "access_denied" : grant);
    await route.fulfill({ status: 303, headers: { location: callback.toString() } });
  });
  async function connect(mode: string) {
    grant = mode;
    await page.getByRole("button", { name: "Connect YouTube", exact: true }).click();
  }
  await connect("bad-state");
  await expect(page.getByRole("alert").filter({ hasText: "could not be verified" })).toBeVisible();
  await connect("cancel");
  await expect(page.getByRole("status")).toContainText("Authorization cancelled");
  await connect("wrong");
  await expect(page.getByRole("alert").filter({ hasText: "different YouTube channel" })).toBeVisible();
  await connect("scope");
  await expect(page.getByRole("alert").filter({ hasText: "both read-only permissions" })).toBeVisible();
  await connect("confirm");
  await expect(page.getByRole("heading", { name: "Confirm YouTube channel" })).toBeVisible();
  await expect(page.getByText("UC" + "A".repeat(22))).toBeVisible();
  await expect.poll(() => page.locator(".analytics-identity img").evaluate((node: HTMLImageElement) => node.naturalWidth)).toBe(44);
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(page.getByText("YouTube is disconnected")).toBeVisible();
  await connect("confirm");
  await page.getByRole("button", { name: "Confirm Unwritten Stories" }).click();
  await expect(page.getByText("No daily report saved")).toBeVisible();

  await page.getByRole("button", { name: "Refresh", exact: true }).click();
  await expect(page.getByText("YouTube import complete.")).toBeVisible({ timeout: 25000 });
  await page.getByText("Daily metrics table", { exact: true }).click();
  await expect(page.getByRole("cell", { name: "87", exact: true })).toBeVisible();
  await expect(page.getByRole("cell", { name: "Unavailable", exact: true })).toHaveCount(27);
  await page.reload();
  await expect(page.getByText("29.3", { exact: true })).toBeVisible();
  await page.screenshot({ path: info.outputPath("analytics-desktop.png"), fullPage: true });

  await page.getByLabel("Reporting period").selectOption("custom");
  await expect(page.getByLabel("Start (Pacific)", { exact: true })).toBeVisible();
  await page.getByLabel("Reporting period").selectOption("7");
  await page.getByLabel("Content", { exact: true }).selectOption("VIDEO_ON_DEMAND");
  await page.getByRole("button", { name: "Apply", exact: true }).click();
  await page.getByRole("link", { name: "Episodes", exact: true }).click();
  await expect(page.getByRole("link", { name: "Room 404", exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Subscribers gained", exact: true }).click();
  await expect(page.getByRole("columnheader", { name: /Subscribers gained/ })).toHaveAttribute("aria-sort", "ascending");
  await page.getByRole("link", { name: "Discovery", exact: true }).click();
  await expect(page.getByRole("rowheader", { name: "Browse features" })).toBeVisible();
  await page.getByRole("link", { name: "Reports", exact: true }).click();
  await page.getByRole("navigation", { name: "Report frequency" }).getByRole("link", { name: "Daily", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Daily report", exact: true })).toBeVisible();
  await expect(page.getByRole("region", { name: "Report channel performance" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Report period", exact: true })).toHaveAttribute(
    "href", /^\/analytics\?view=overview&days=custom&start=\d{4}-\d{2}-\d{2}&end=\d{4}-\d{2}-\d{2}$/,
  );
  await page.getByRole("button", { name: "Regenerate report", exact: true }).click();
  await expect(page.getByText("The report was regenerated and saved.")).toBeVisible({ timeout: 25000 });
  await page.reload();
  await expect(page.getByRole("region", { name: "Report channel performance" })).toBeVisible();
  await page.screenshot({ path: info.outputPath("analytics-reports-desktop.png"), fullPage: true });
  await page.getByRole("navigation", { name: "Report frequency" }).getByRole("link", { name: "Weekly", exact: true }).click();
  await expect(page.getByText("Waiting for complete YouTube coverage.")).toBeVisible();
  await expect(page.getByText(/Pending dates/)).toBeVisible();

  async function linkProduction(title: string, videoId: string, sequence: string) {
    await page.goto("/productions/new");
    await page.getByLabel("Production title", { exact: true }).fill(title);
    await page.getByLabel("Channel", { exact: true }).selectOption("unwritten-stories");
    await page.getByLabel("Content format", { exact: true }).selectOption("long");
    await page.getByRole("button", { name: "Create production", exact: true }).click();
    await expect(page.getByRole("heading", { name: title, exact: true })).toBeVisible();
    await page.getByRole("link", { name: "Publishing", exact: true }).click();
    await page.getByLabel("YouTube video ID", { exact: true }).fill(videoId);
    await page.getByLabel("Story name", { exact: true }).fill("Night shift");
    await page.getByLabel("Episode number", { exact: true }).fill(sequence);
    await page.getByRole("button", { name: "Save episode link", exact: true }).click();
  }
  await linkProduction("First shift", "episode0001", "1");
  await expect(page.getByText("YouTube episode linked.")).toBeVisible();
  await linkProduction("Second shift", "episode0001", "2");
  await expect(page.getByText(/This video is already linked/)).toBeVisible();
  await page.getByLabel("YouTube video ID", { exact: true }).fill("episode0002");
  await page.getByLabel("Episode number", { exact: true }).fill("1");
  await page.getByRole("button", { name: "Save episode link", exact: true }).click();
  await expect(page.getByText(/already has an episode with that sequence/)).toBeVisible();
  await page.getByLabel("Episode number", { exact: true }).fill("2");
  await page.getByRole("button", { name: "Save episode link", exact: true }).click();
  await expect(page.getByText("YouTube episode linked.")).toBeVisible();
  await page.getByRole("link", { name: "Performance", exact: true }).click();
  await page.getByRole("button", { name: "Load story comparisons", exact: true }).click();
  const comparison = page.getByRole("region", { name: "Story episode comparison" });
  await expect(comparison.getByRole("link", { name: "1. First shift" })).toBeVisible();
  await expect(comparison.getByRole("link", { name: "2. Second shift" })).toBeVisible();
  await expect(comparison.getByText("87 views · 0.8 hours", { exact: false })).toHaveCount(4);
  await page.getByRole("button", { name: "Load retention", exact: true }).click();
  await expect(page.getByText("No retention curve returned")).toBeVisible();
  await expect(page.getByText("No review prompt available")).toBeVisible();
  await expect(page.getByRole("article", { name: "Review the opening" })).toHaveCount(0);
  await comparison.getByRole("link", { name: "1. First shift" }).click();
  await page.getByRole("button", { name: "Load retention", exact: true }).click();
  await expect(page.getByRole("link", { name: "≈ 0:30", exact: true })).toHaveAttribute("href", /v=episode0001&t=30s$/);
  const openingReview = page.getByRole("article", { name: "Review the opening" });
  const midpointReview = page.getByRole("article", { name: "Review the midpoint" });
  for (const prompt of [openingReview, midpointReview]) {
    await expect(prompt.getByRole("link", { name: "Room 404", exact: true })).toHaveAttribute("href", "/analytics/episodes/episode0001");
    await expect(prompt.getByText(/2024-12-31 to \d{4}-\d{2}-\d{2} \(Pacific\)/)).toBeVisible();
    const source = prompt.getByRole("link", { name: "View source samples", exact: true });
    await expect(source).toHaveAttribute("href", /\/analytics\/episodes\/episode0001#retention-samples-2024-12-31-\d{4}-\d{2}-\d{2}$/);
  }
  await expect(openingReview.getByText("72% watch ratio at approximately 0:30")).toBeVisible();
  await expect(midpointReview.getByText("55% watch ratio at approximately 1:00")).toBeVisible();
  await expect(openingReview.getByRole("link", { name: "Open playback at 0:30" })).toHaveAttribute("href", /v=episode0001&t=30s$/);
  await expect(midpointReview.getByRole("link", { name: "Open playback at 1:00" })).toHaveAttribute("href", /v=episode0001&t=60s$/);
  await openingReview.getByRole("link", { name: "View source samples", exact: true }).click();
  await expect(page).toHaveURL(/\/analytics\/episodes\/episode0001#retention-samples-/);
  await page.getByText("Retention samples", { exact: true }).click();
  await expect(page.getByRole("row").filter({ hasText: "Nearest 30s" })).toContainText("72%");
  await page.goBack();
  await expect(page.getByRole("heading", { name: "First shift", exact: true })).toBeVisible();
  await page.screenshot({ path: info.outputPath("analytics-performance-desktop.png"), fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await page.screenshot({ path: info.outputPath("analytics-performance-mobile.png"), fullPage: true });
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.getByRole("link", { name: "Publishing", exact: true }).click();
  await page.getByRole("button", { name: "Unlink video", exact: true }).click();
  await expect(page.getByText(/No YouTube video linked/)).toBeVisible();
  await expect(page.getByRole("link", { name: "Performance", exact: true })).toHaveCount(0);
  await expect(page.getByLabel("Story name", { exact: true })).toHaveValue("Night shift");
  await page.goto("/analytics/episodes/episode0003");
  await expect(page.getByText(/No linked production/)).toBeVisible();
  await expect(page.getByText(/under 30 seconds/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Load retention", exact: true })).toHaveCount(0);
  await expect(page.getByRole("article", { name: "Review the opening" })).toHaveCount(0);
  await page.goto("/analytics?view=reports&reportType=WEEKLY");

  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await page.screenshot({ path: info.outputPath("analytics-reports-mobile.png"), fullPage: true });
  await page.getByRole("button", { name: "Open menu" }).click();
  await page.getByRole("dialog", { name: "Navigation" }).getByRole("link", { name: "Analytics", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Daily views" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await page.screenshot({ path: info.outputPath("analytics-mobile.png"), fullPage: true });
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Disconnect", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("cached data deleted");
  await expect(page.getByRole("heading", { name: "Daily views" })).toHaveCount(0);
  await page.goto("/channels/unwritten-stories");
  await expect(page.getByRole("heading", { name: "Unwritten Stories", exact: true })).toBeVisible();
});
