import { expect, test } from "@playwright/test";
import { openApp, uploadSample } from "./helpers";

test("home page opens on Upload inside the app shell", async ({ page }) => {
  await openApp(page, "/");
  await expect(page).toHaveTitle("Upload · Stuck Candidates");
  await expect(page.getByRole("heading", { level: 1, name: "Upload" })).toBeVisible();
  const nav = page.getByRole("navigation", { name: "Main" });
  await expect(nav.getByRole("link", { name: "Upload" })).toHaveAttribute("aria-current", "page");
});

test("office manager uploads the export and copies Dana Wu's summary", async ({ page }) => {
  await uploadSample(page);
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

test("office manager reviews the column matches and opens the application's other columns", async ({
  page,
}) => {
  await openApp(page, "/");
  await page.getByLabel(/Choose file/).setInputFiles({
    name: "alias-export.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(
      "Applicant,Role,Stage,Updated,Notes\nRen Lee,Plumber,Offer Extended,2020-01-01,Called twice",
    ),
  });
  await expect(page.locator('[data-sonner-toaster][data-x-position="right"][data-y-position="bottom"]').getByText("Upload organized")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Match your columns" })).toHaveCount(0);
  await page.getByRole("button", { name: "See what changed" }).click();
  const report = page.getByRole("dialog", { name: "How we read alias-export.csv" });
  await expect(report.getByText("Applicant → Candidate name")).toBeVisible();
  await expect(report.getByText("Offer Extended → Offer Sent")).toBeVisible();
  await report.getByRole("button", { name: "Close", exact: true }).click();
  const historyRow = page.getByRole("listitem").filter({hasText: "alias-export.csv"});
  await historyRow.getByRole("button", {name: "How this file was read"}).click();
  await expect(report.getByText("Offer Extended → Offer Sent")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("link", { name: "See stuck candidates" }).click();
  await page.getByRole("button", { name: "Ren Lee", exact: true }).click();
  const details = page.getByRole("dialog", { name: "Ren Lee" });
  await expect(details.getByText("Other columns from your file")).toBeVisible();
  await expect(details.getByText("Notes: Called twice")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(details).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Ren Lee", exact: true })).toBeFocused();
  await page.getByRole("button", { name: "More actions for Ren Lee" }).click();
  await page.getByRole("menuitem", { name: "Copy candidate details" }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(
    "\nNotes: Called twice",
  );

  await page.getByRole("tab", { name: "Cards" }).click();
  await page.getByRole("button", { name: /Open list\.$/ }).click();
  await page.getByRole("button", { name: /Ren Lee · Plumber/ }).click();
  await expect(details.getByText("Notes: Called twice")).toBeVisible();
  await details.getByRole("button", { name: "Close details" }).click();
  await page.getByRole("button", { name: "Close list" }).click();
  await page.getByRole("tab", { name: "Bubbles" }).click();
  await page.getByRole("button", { name: /Ren Lee, Plumber/ }).press("Enter");
  await expect(details.getByText("Notes: Called twice")).toBeVisible();
});
