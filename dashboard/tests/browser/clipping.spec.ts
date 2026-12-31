import { expect, test } from "@playwright/test";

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
  const panel = page.getByRole("region", { name: "Clip context review" });
  await expect(panel.getByText("I never", { exact: false }).first()).toBeVisible();
  await expect(panel.getByText("some people benefit", { exact: false })).toBeVisible();
  const exportButton = page.getByRole("button", {name: "Render Final 1080p MP4"});
  await expect(exportButton).toBeDisabled();
  await panel.getByRole("button", {name:"Analyze with configured AI"}).click();
  await expect(panel.getByText("The clip excludes a negation.")).toBeVisible();
  await expect(exportButton).toBeDisabled();
  await page.getByLabel("Suggested post title").fill("Updated title");
  await expect(panel.getByText("Clip or copy changed.", {exact:false})).toBeVisible();
  await expect(panel.getByText("The clip excludes a negation.")).toHaveCount(0);
  await panel.getByRole("button",{name:"Refresh transcript context"}).click();
  await expect(panel.getByText("I never",{exact:false}).first()).toBeVisible();
  await page.getByLabel("Verified clip preserves speaker meaning without misleading cuts").check();
  await expect(exportButton).toBeDisabled();
  await page.getByRole("button",{name:"Save edits",exact:true}).click();
  await expect(exportButton).toBeEnabled();
  await page.getByLabel("Suggested post title").fill("Another revision");
  await expect(page.getByLabel("Verified clip preserves speaker meaning without misleading cuts")).not.toBeChecked();
  await expect(exportButton).toBeDisabled();
});
