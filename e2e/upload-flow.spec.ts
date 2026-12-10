import { expect, test } from "@playwright/test";

test("home page opens on Upload inside the app shell", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle("Upload · Stuck Candidates");
  await expect(page.getByRole("heading", { level: 1, name: "Upload" })).toBeVisible();
  const nav = page.getByRole("navigation", { name: "Main" });
  await expect(nav.getByRole("link", { name: "Upload" })).toHaveAttribute("aria-current", "page");
});
