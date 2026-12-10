import { expect, test, type Page } from "@playwright/test";
import { fileURLToPath } from "node:url";

const SAMPLE = fileURLToPath(
  new URL("../docs/reference/Forward Deployed AI Engineer - Practical Exercise Sample Export - Untitled.csv", import.meta.url),
);

// Astro drops the ssr attribute once an island hydrates; input set before that is lost.
async function openApp(page: Page, path: string) {
  await page.goto(path);
  await page.locator("astro-island:not([ssr])").first().waitFor({ state: "attached" });
}

test("home page opens on Upload inside the app shell", async ({ page }) => {
  await openApp(page, "/");
  await expect(page).toHaveTitle("Upload · Stuck Candidates");
  await expect(page.getByRole("heading", { level: 1, name: "Upload" })).toBeVisible();
  const nav = page.getByRole("navigation", { name: "Main" });
  await expect(nav.getByRole("link", { name: "Upload" })).toHaveAttribute("aria-current", "page");
});

test("office manager uploads the export and copies Dana Wu's summary", async ({ page }) => {
  await openApp(page, "/");
  await page.getByLabel(/Choose file/).setInputFiles(SAMPLE);

  await expect(page.getByText("47 rows read")).toBeVisible();
  await expect(page.getByText("1 duplicate row removed")).toBeVisible();

  await page.getByRole("button", { name: "Change date" }).click();
  await page.getByLabel("As-of date").fill("2026-11-30");
  await page.getByRole("button", { name: "Save date" }).click();
  await expect(page.getByText("30 Nov 2026", { exact: true })).toBeVisible();

  await page.getByRole("link", { name: "See stuck candidates" }).click();
  await expect(page).toHaveURL(/\/results\?upload=/);

  const groups = page.getByRole("heading", { level: 2 });
  await expect(groups).toHaveText(["Dana Wu", "Mike Torres", "No hiring manager"]);
  await expect(page.getByText("12 stuck · 2 need action")).toBeVisible();

  const dana = page.locator("section", { has: page.getByRole("heading", { name: "Dana Wu" }) });
  await expect(dana.getByTestId("result-row").nth(2)).toContainText("Pia Patel");
  await expect(dana.getByTestId("result-row").nth(2)).toContainText("14 days overdue");

  await dana.getByRole("button", { name: "Draft summary" }).click();
  const dialog = page.getByRole("dialog", { name: "Summary for Dana Wu" });
  await expect(dialog.getByTestId("draft-subject")).toHaveText("Your stuck candidates, as of 30 Nov 2026");

  await dialog.getByRole("button", { name: "Copy body" }).click();
  await expect(dialog.getByRole("button", { name: "Copied" })).toBeVisible();
  const clipboard = await page.evaluate(() => navigator.clipboard.readText());
  await expect(dialog.getByTestId("draft-body")).toHaveText(clipboard);
  expect(clipboard).toContain(
    "- Pia Patel · Customer Service Rep · Offer Sent · 19 days stuck · Offer not answered · Follow up on the offer",
  );
});
