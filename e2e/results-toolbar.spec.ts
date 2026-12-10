import { expect, test } from "@playwright/test";
import { openApp, uploadSample } from "./helpers";

test("filters and sorts the results and keeps the selection across views and refresh", async ({ page }) => {
  await uploadSample(page);
  await openApp(page, "/results");
  const search = page.getByRole("searchbox", { name: "Search results" });
  await search.fill("pia patel");
  await expect(page.getByTestId("result-row")).toHaveCount(1);
  await page.getByRole("button", { name: "Hiring manager", exact: true }).click();
  await page.getByRole("menuitemcheckbox", { name: "Dana Wu" }).click();
  await page.keyboard.press("Escape");
  await expect(page.locator("#group-dana-wu")).toContainText("1 of 12 stuck");
  await page.getByRole("button", { name: "Remove Manager: Dana Wu" }).click();
  await expect(search).toHaveValue("pia patel");
  await page.getByRole("button", { name: "Clear all" }).click();

  for (const [facet, value] of [
    ["Stuck reason", "Offer not answered"],
    ["Status", "Offer Sent"],
    ["Job title", "Customer Service Rep"],
  ]) {
    await page.getByRole("button", { name: facet, exact: true }).click();
    await page.getByRole("menuitemcheckbox", { name: value, exact: true }).click();
    await page.keyboard.press("Escape");
  }
  await page.getByRole("button", { name: "Days overdue", exact: true }).click();
  await page.getByLabel("From", { exact: true }).fill("14");
  await page.getByLabel("To", { exact: true }).fill("14");
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("result-row")).toHaveCount(1);
  await expect(page.getByTestId("result-row")).toContainText("Pia Patel");
  await page.getByRole("switch", { name: "Need action only" }).click();
  await expect(page.getByText("Nothing matches your search or filters.")).toBeVisible();
  await page.getByRole("button", { name: "Clear all" }).click();

  const dana = page.locator("#group-dana-wu");
  const sort = dana.getByRole("button", { name: "Sort by Days overdue", exact: true });
  await sort.click();
  const overdue = dana.getByTestId("result-row").filter({ hasText: /days? overdue/ });
  await expect(overdue.first()).toContainText("14 days overdue");
  await sort.click();
  await expect(overdue.last()).toContainText("14 days overdue");
  await sort.click();
  await expect(overdue.first()).toContainText("14 days overdue");

  await page.getByRole("switch", { name: "Group by manager" }).click();
  await expect(page.getByRole("columnheader", { name: "Sort by Hiring manager" })).toBeVisible();
  for (const header of await page
    .getByRole("columnheader")
    .filter({ has: page.getByRole("button") })
    .all()) {
    const button = header.getByRole("button");
    await button.click();
    await expect(header).toHaveAttribute("aria-sort", "descending");
    await expect(button).toHaveAccessibleDescription("sorted high to low");
    await button.click();
    await expect(header).toHaveAttribute("aria-sort", "ascending");
    await expect(button).toHaveAccessibleDescription("sorted low to high");
    await button.click();
    await expect(header).not.toHaveAttribute("aria-sort");
  }
  await page.getByRole("switch", { name: "Show on time too" }).click();
  await expect(page.getByText(/On time · \d+ days left/).first()).toBeVisible();
  await search.fill("pia patel");
  await page.getByRole("tab", { name: "Cards" }).click();
  await page.reload();
  await expect(search).toHaveValue("pia patel");
  await expect(page.getByRole("button", { name: "Dana Wu, 1 stuck of 1 active. Open list." })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole("tab", { name: "Table" })).toHaveAttribute("aria-selected", "true");
  for (const width of [320, 375, 768]) {
    await page.setViewportSize({ width, height: 800 });
    await expect(search).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});
