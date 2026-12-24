import { expect, test } from "@playwright/test";

test("connects YouTube, imports history, browses reports and disconnects", async ({ page }, info) => {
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
