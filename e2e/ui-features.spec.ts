import { expect, test } from "@playwright/test";
import { openApp, uploadSample } from "./helpers";

test("manager cards rank the sample and restore focus after reviewing Dana", async ({ page }) => {
  await uploadSample(page);
  await openApp(page, "/results");
  await page.getByRole("tab", { name: "Table" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(page).toHaveURL(/view=cards/);
  await openApp(page, page.url());
  const card = page.getByRole("button", { name: /Open list\.$/ }).first();
  await expect(card).toHaveAccessibleName("Dana Wu, 12 stuck of 19 active. Open list.");
  await expect(card).toContainText("Most overdue: Pia Patel, 14 days");
  await card.click();
  const panel = page.getByRole("dialog", { name: "Dana Wu" });
  await expect(
    panel.locator("section").filter({ hasText: "Stuck, most overdue first" }).getByRole("listitem").first(),
  ).toContainText("Pia Patel · Customer Service Rep · 14 days overdue");
  await page.keyboard.press("Escape");
  await expect(card).toBeFocused();
});

test("assigning Electrician moves five stuck applications to Dana", async ({ page }) => {
  await uploadSample(page);
  await openApp(page, "/settings");
  const dana = page.getByRole("region", { name: "Dana Wu", exact: true });
  await dana.getByLabel("Job title").fill("Electrician");
  await dana.getByRole("button", { name: "Add job", exact: true }).click();
  await expect(page.getByRole("status")).toHaveText("Saved. Results now use this for every upload.");
  try {
    await openApp(page, "/results");
    await expect(page.locator("#group-dana-wu")).toContainText("17 stuck");
    await expect(page.getByRole("heading", { name: "No hiring manager", exact: true })).toHaveCount(0);
  } finally {
    await openApp(page, "/settings");
    await page.getByRole("button", { name: "Remove Electrician from Dana Wu" }).click();
    await expect(page.getByRole("status")).toHaveText("Saved. Results now use this for every upload.");
  }
});

test("saving and resetting a manager template updates the email draft", async ({ page }) => {
  await uploadSample(page);
  await openApp(page, "/templates");
  await page.getByLabel("Subject", { exact: true }).fill("Check in with {manager_name}");
  await page.getByRole("button", { name: "Save template" }).click();
  await expect(page.getByText("Check in with Dana Wu", { exact: true })).toBeVisible();
  await openApp(page, "/results");
  await page.getByRole("button", { name: "Draft summary" }).first().click();
  await expect(page.getByTestId("draft-subject")).toHaveText("Check in with Dana Wu");
  await openApp(page, "/templates");
  await page.getByRole("button", { name: "Reset to default" }).click();
  await page.getByRole("button", { name: "Reset template" }).click();
  await expect(page.getByText("Your stuck candidates, as of 30 Nov 2026", { exact: true })).toBeVisible();
});

test("correcting a past upload date refreshes Dana's results", async ({ page }) => {
  await uploadSample(page);
  const link = await page.getByRole("link", { name: "See stuck candidates" }).getAttribute("href");
  const id = new URL(link!, page.url()).searchParams.get("upload");
  await page.request.patch(`/api/uploads/${id}`, { data: { asOfDate: "2026-11-01" } });
  await openApp(page, link!);
  await page.getByRole("button", { name: "Change date" }).click();
  const date = page.getByLabel("As-of date");
  await expect(date).toHaveValue("2026-11-01");
  await date.fill("2026-11-30");
  await page.getByRole("button", { name: "Save date" }).click();
  await expect(page.locator("#group-dana-wu")).toContainText("12 stuck");
  await expect(page.getByRole("status")).toContainText("30 Nov 2026");
});

test("preview renders the edited manager subject before saving", async ({ page }) => {
  await uploadSample(page);
  await openApp(page, "/templates");
  const subject = page.getByLabel("Subject", { exact: true });
  const saved = await subject.inputValue();
  await subject.fill("Follow up with {manager_name}");
  await expect(page.getByText("Follow up with Dana Wu", { exact: true })).toBeVisible();
  await expect(page.getByText("Not saved yet")).toBeVisible();
  await page.reload();
  await expect(subject).toHaveValue(saved);
  await expect(page.getByText("Not saved yet")).toHaveCount(0);
});

test("Clear all clears an unmatched manager in Table and Cards", async ({ page }) => {
  await uploadSample(page);
  for (const view of ["table", "cards"]) {
    await openApp(page, `/results?manager=Nobody&view=${view}`);
    await expect(page.getByText("Nothing matches your search or filters.")).toBeVisible();
    await page.getByRole("button", { name: "Clear all" }).click();
    await expect(page).not.toHaveURL(/manager=/);
    await expect(page.getByText("Dana Wu", { exact: true }).first()).toBeVisible();
  }
});
