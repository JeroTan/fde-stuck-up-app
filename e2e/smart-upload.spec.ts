import { expect, test } from "@playwright/test";

test.beforeEach(async ({ request }) => {
  await request.delete("/api/smart-upload");
  await request.patch("/api/smart-upload", { data: { offerHidden: false } });
});

test("hide the startup offer and find the download in Settings after a reload", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  const offer = page.getByRole("dialog", { name: "Smart Upload" });
  await expect(offer).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await offer.getByLabel("Don't show this again").check();
  await expect(offer.getByLabel("Don't show this again")).toBeChecked();
  await offer.getByRole("button", { name: "Not now" }).click();
  await page.reload();
  await page.getByLabel(/Choose file/).waitFor();
  await expect(offer).toHaveCount(0);
  await page.goto("/settings");
  await page.getByRole("tab", { name: "Smart Upload" }).click();
  const settings = page.getByRole("tabpanel");
  await settings.getByRole("button", { name: "Download" }).click();
  await expect(settings.getByRole("progressbar")).toBeVisible();
  await settings.getByRole("button", { name: "Cancel download" }).click();
  await expect(settings.getByRole("button", { name: "Download" })).toBeVisible();
});

test("close the download, cancel in the corner, retry, turn it off and uninstall", async ({ page }) => {
  await page.goto("/");
  const offer = page.getByRole("dialog", { name: "Smart Upload" });
  await offer.getByRole("button", { name: "Download" }).click();
  await expect(offer.getByRole("progressbar")).toBeVisible();
  await offer.getByRole("button", { name: "Close" }).click();
  const corner = page.locator('[data-sonner-toaster][data-x-position="left"][data-y-position="bottom"]');
  await expect(corner.getByText("Downloading Smart Upload", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(page.getByText("The download stopped, so nothing was installed.")).toBeVisible();
  await page.getByRole("button", { name: "Retry" }).click();
  await expect(page.getByText("Smart Upload is ready. Your next upload will use it.")).toBeVisible({
    timeout: 15_000,
  });
  await expect(page.getByRole("button", { name: "Cancel", exact: true })).toHaveCount(0);
  await page.goto("/settings");
  await page.getByRole("tab", { name: "Smart Upload" }).click();
  const toggle = page.getByRole("switch", { name: "Use Smart Upload" });
  await expect(toggle).toBeChecked();
  await toggle.click();
  await expect(page.getByText("Smart Upload is off. Uploads use word matching only.")).toBeVisible();
  await page.getByRole("button", { name: "Uninstall" }).click();
  const confirm = page.getByRole("dialog", { name: "Uninstall Smart Upload?" });
  await confirm.getByRole("button", { name: "Keep it" }).click();
  await expect(toggle).not.toBeChecked();
  await page.getByRole("button", { name: "Uninstall" }).click();
  await confirm.getByRole("button", { name: "Uninstall" }).click();
  await expect(page.getByRole("tabpanel").getByRole("button", { name: "Download" })).toBeVisible();
});
