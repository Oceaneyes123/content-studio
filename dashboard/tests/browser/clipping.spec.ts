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
