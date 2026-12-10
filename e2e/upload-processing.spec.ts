import { expect, test } from "@playwright/test";
import ExcelJS from "exceljs";
import { openApp } from "./helpers";

const csv = Buffer.from("Candidate name,Job title,Status,Status date\nRen Lee,Plumber,Offer Sent,2026-01-01");

test("processing follows the Office Manager to Settings and opens the report there", async ({ page }) => {
  await openApp(page, "/");
  const workbook = new ExcelJS.Workbook();
  workbook.addWorksheet("Export").addRows(csv.toString().split("\n").map(line => line.split(",")));
  const bytes = Buffer.from(await workbook.xlsx.writeBuffer());
  const comment = Buffer.from("slow-processing-fixture");
  bytes.writeUInt16LE(comment.length, bytes.length - 2);
  await page.getByLabel(/Choose file/).setInputFiles({
    name: "slow-export.xlsx", mimeType: "application/octet-stream", buffer: Buffer.concat([bytes, comment]),
  });
  const dialog = page.getByRole("dialog", { name: "Processing slow-export.xlsx" });
  await expect(dialog.getByText("Reading your file…")).toBeVisible();
  await expect(dialog.getByRole("progressbar")).toBeVisible();
  await dialog.getByRole("button", { name: "Keep working" }).click();
  const notification = page.getByRole("button", { name: "Processing slow-export.xlsx · Reading your file…" });
  await notification.click();
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("link", { name: "Settings", exact: true }).click();
  await expect(notification).toBeVisible();
  await expect(page.getByText("Upload organized")).toBeVisible({ timeout: 10_000 });
  await page.getByRole("button", { name: "See what changed" }).click();
  await expect(page.getByRole("dialog", { name: "How we read slow-export.xlsx" })).toBeVisible();
});

test("a small upload goes straight to its summary without mounting a processing dialog", async ({ page }) => {
  await openApp(page, "/");
  const dialogTitles: string[] = [];
  await page.exposeFunction("recordDialog", (title: string) => dialogTitles.push(title));
  await page.evaluate(() => {
    new MutationObserver(() => {
      for (const dialog of document.querySelectorAll('[role="dialog"]')) {
        (window as unknown as {recordDialog: (title: string) => void}).recordDialog(dialog.textContent ?? "");
      }
    }).observe(document.body, { subtree: true, childList: true });
  });
  await page.getByLabel(/Choose file/).setInputFiles({ name: "quick-export.csv", mimeType: "text/csv", buffer: csv });
  await expect(page.getByRole("heading", { name: "quick-export.csv" })).toBeVisible();
  await expect(page.getByText("Upload organized")).toBeVisible();
  expect(dialogTitles.filter(s => s.includes("Processing quick-export.csv"))).toEqual([]);
});

test("Answer now opens the date question after navigation and saves the answer", async ({ page }) => {
  await openApp(page, "/");
  await page.getByLabel(/Choose file/).setInputFiles({
    name: "dates.csv", mimeType: "text/csv", buffer: Buffer.from(csv.toString().replace("2026-01-01", "11/12/2026")),
  });
  await expect(page.getByText("We need one answer to finish dates.csv.")).toBeVisible();
  await page.getByRole("link", { name: "Settings", exact: true }).click();
  await page.getByRole("button", { name: "Answer now" }).click();
  await page.getByRole("button", { name: /day first/ }).click();
  await expect(page.getByRole("heading", { name: "dates.csv" })).toBeVisible();
});

test("an unreadable drop offers a replacement file through Try again on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 760 });
  await openApp(page, "/");
  const transfer = await page.evaluateHandle(() => {
    const files = new DataTransfer();
    files.items.add(new File(["unreadable"], "broken.xlsx"));
    return files;
  });
  await page.locator("label").filter({ hasText: "Choose file" }).dispatchEvent("drop", { dataTransfer: transfer });
  await expect(page.getByText("We couldn't finish broken.xlsx. We couldn't read this file. Save it again as .csv or .xlsx and try again.")).toBeVisible();
  const picker = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Try again" }).click();
  await (await picker).setFiles({ name: "corrected.csv", mimeType: "text/csv", buffer: csv });
  await expect(page.getByRole("heading", { name: "corrected.csv" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
