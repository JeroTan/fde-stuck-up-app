import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setImmediate } from "node:timers/promises";
import { afterEach, expect, it, vi } from "vitest";
import { createServices } from "../index";

let services: ReturnType<typeof createServices>;
let dataDir: string;
function open(options: Parameters<typeof createServices>[0] = {}) {
  dataDir = mkdtempSync(join(tmpdir(), "upload-job-"));
  services = createServices({ ...options, dataDir });
}
afterEach(async () => {
  vi.useRealTimers();
  await services.close();
  rmSync(dataDir, { recursive: true, force: true });
});
const file = {
  fileName: "weekly.csv",
  csvText: "Candidate name,Job title,Status,Status date\nRen Lee,Plumber,Offer Sent,2026-01-01",
};
async function follow(jobId: string) {
  const stages: string[] = [];
  for (;;) {
    const job = services.uploadJob(jobId);
    if (stages.at(-1) !== job.stage) stages.push(job.stage);
    if (["done", "needs_input", "failed"].includes(job.stage)) return { job, stages };
    await setImmediate();
  }
}

it("reports the steps that save a weekly export", async () => {
  open();
  const { jobId } = services.startUpload(file);
  const { stages, job } = await follow(jobId);
  expect(stages).toEqual(["reading", "matching", "statuses", "saving", "done"]);
  expect(job).toMatchObject({ fileName: file.fileName, result: { status: "saved", upload: { applications: 1 } } });
});

it("shows Smart Upload only during classification of an unfamiliar word", async () => {
  let stageAtCall: string | undefined;
  open({ classifier: {
    classifyColumns: async () => [],
    classifyStatuses: async () => {
      stageAtCall = services.uploadJob(jobId).stage;
      return [{ status: "Offer Sent", confidence: 0.95 }];
    },
  } });
  const { jobId } = services.startUpload({ ...file, csvText: file.csvText.replace("Offer Sent", "Proposal pending") });
  expect((await follow(jobId)).stages).toContain("smart");
  expect(stageAtCall).toBe("smart");
  expect((await follow(services.startUpload(file).jobId)).stages).not.toContain("smart");
});

it("skips Smart Upload for an unfamiliar word when it is unavailable", async () => {
  open();
  const { jobId } = services.startUpload({ ...file, csvText: file.csvText.replace("Offer Sent", "Proposal pending") });
  expect((await follow(jobId)).stages).toEqual(["reading", "matching", "statuses", "saving", "done"]);
});

it("keeps the date question and resumes the same file with the answer", async () => {
  open();
  const { jobId } = services.startUpload({ ...file, csvText: file.csvText.replace("2026-01-01", "11/12/2026") });
  expect((await follow(jobId)).job).toMatchObject({
    stage: "needs_input", result: { status: "needs_input", questions: [{ kind: "date_format", example: "11/12/2026" }] },
  });
  const resumed = services.resumeUpload(jobId, { dateFormat: "DMY" });
  expect((await follow(resumed.jobId)).job).toMatchObject({ stage: "done", result: { upload: { dateFormat: "DMY" } } });
  expect(() => services.resumeUpload(jobId, { dateFormat: "DMY" })).toThrow();
});

it("returns the same plain problem as collecting an unreadable workbook", async () => {
  open();
  const bad = { fileName: "broken.xlsx", bytes: new Uint8Array([42]) };
  await expect(services.collectUpload(bad)).rejects.toThrow("We couldn't read this file.");
  expect((await follow(services.startUpload(bad).jobId)).job).toMatchObject({
    stage: "failed", message: "We couldn't read this file. Save it again as .csv or .xlsx and try again.",
  });
});

it("refuses a second job until the first has finished", async () => {
  open();
  const { jobId } = services.startUpload(file);
  expect(() => services.startUpload(file)).toThrow("An upload is already processing.");
  await follow(jobId);
  expect((await follow(services.startUpload(file).jobId)).job.stage).toBe("done");
});

it("expires the finished job after five minutes", async () => {
  open();
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  const { jobId } = services.startUpload(file);
  await follow(jobId);
  vi.advanceTimersByTime(5 * 60_000);
  expect(() => services.uploadJob(jobId)).toThrow("This upload is unavailable.");
  expect(services.listUploads()).toHaveLength(1);
});
