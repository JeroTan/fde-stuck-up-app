import { expect, type Page } from "@playwright/test";
import { fileURLToPath } from "node:url";

export const SAMPLE = fileURLToPath(
  new URL(
    "../docs/reference/Forward Deployed AI Engineer - Practical Exercise Sample Export - Untitled.csv",
    import.meta.url,
  ),
);

// Astro drops the ssr attribute once an island hydrates; input set before that is lost.
export async function openApp(page: Page, path: string) {
  const status = await (await page.request.get("/api/smart-upload")).json();
  if (!status.offerHidden) await page.request.patch("/api/smart-upload", { data: { offerHidden: true } });
  await page.goto(path);
  await page.locator("astro-island:not([ssr])").first().waitFor({ state: "attached" });
  await page.locator("astro-island[ssr]").first().waitFor({ state: "detached" });
}

export async function uploadSample(page: Page) {
  await openApp(page, "/");
  await page.getByLabel(/Choose file/).setInputFiles(SAMPLE);

  await expect(page.getByText("47 rows read")).toBeVisible();
  await expect(page.getByText("1 duplicate row removed")).toBeVisible();

  await page.getByRole("button", { name: "Change date" }).click();
  await page.getByLabel("As-of date").fill("2026-11-30");
  await page.getByRole("button", { name: "Save date" }).click();
  const asOf = page.getByRole("paragraph").filter({ has: page.getByRole("button", { name: "Change date" }) });
  await expect(asOf.getByText("30 Nov 2026", { exact: true })).toBeVisible();
}
