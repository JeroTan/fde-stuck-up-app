import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { openApp, SAMPLE } from "./helpers";

test("the open Results page offers the new upload after an agent write", async ({
  page,
  request,
}) => {
  await Promise.all([
    page.waitForResponse(
      (r) => new URL(r.url()).pathname === "/api/last-changed",
    ),
    openApp(page, "/results"),
  ]);
  const res = await request.post("/api/uploads", {
    multipart: {
      file: {
        name: "agent-upload.csv",
        mimeType: "text/csv",
        buffer: readFileSync(SAMPLE),
      },
      answers: JSON.stringify({ asOfDate: "2026-11-30" }),
    },
  });
  expect(res.status()).toBe(201);
  const { upload } = await res.json();
  await expect(
    page.getByText("Your agent added a new upload.", { exact: true }).first(),
  ).toHaveText("Your agent added a new upload.", { timeout: 10_000 });
  const view = page.getByRole("link", { name: "View it", exact: true });
  await expect(view).toBeVisible({ timeout: 10_000 });
  await view.click();
  await expect(page.getByLabel("Upload", { exact: true })).toHaveValue(
    upload.id,
  );
});
