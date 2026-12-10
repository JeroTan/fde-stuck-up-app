import { expect, test } from "@playwright/test";
import { openApp, uploadSample } from "./helpers";

test("Bubbles ranks every active application and keeps the manager filter on reload", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await uploadSample(page);
  await openApp(page, "/results");
  await page.getByRole("tab", { name: "Bubbles", exact: true }).click();
  await expect(page.getByText("42 active applications · 23 stuck", { exact: true })).toBeVisible();
  const chart = page.getByRole("group", { name: "Bubble chart of 42 active applications, 23 stuck" });
  const bubbles = chart.locator('circle[role="button"][tabindex="0"]');
  await expect(bubbles).toHaveCount(42);
  await expect(bubbles.first()).toHaveAccessibleName(/Missing date$/);
  await expect(chart.locator("circle:not([stroke-dasharray])").first()).toHaveAccessibleName(
    /^Kai Brown, .+, 16 days overdue$/,
  );
  await page.getByLabel("Manager", { exact: true }).selectOption("Dana Wu");
  await openApp(page, page.url());
  await expect(page.getByText("19 active applications · 12 stuck", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Manager", { exact: true })).toHaveValue("Dana Wu");
});
