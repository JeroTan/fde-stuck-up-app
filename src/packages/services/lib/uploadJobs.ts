import { randomUUID } from "node:crypto";
import { basename } from "node:path";
import { setImmediate } from "node:timers/promises";
import { InputProblem } from "../../core";
import type { CollectAnswers, CollectResult, ProcessingStage, UploadInput, UploadProcessing } from "../../core/types";

export function uploadFileName(input: UploadInput) {
  return basename("filePath" in input ? input.filePath : input.fileName ?? "upload.csv");
}

type RunUpload = (input: UploadInput, answers: CollectAnswers, step: (stage: ProcessingStage) => Promise<void>) => Promise<CollectResult>;

export function createUploadJobs(run: RunUpload) {
  type Entry = {
    state: UploadProcessing;
    continuation?: { input: UploadInput; answers: CollectAnswers };
    expiry?: NodeJS.Timeout;
  };
  const jobs = new Map<string, Entry>();
  let active: Promise<void> | undefined;

  function forget(id: string) {
    clearTimeout(jobs.get(id)?.expiry);
    jobs.delete(id);
  }

  function startUpload(input: UploadInput, answers: CollectAnswers = {}) {
    if (active) throw new InputProblem("upload_busy", "An upload is already processing.");
    const jobId = randomUUID();
    const fileName = uploadFileName(input);
    const entry: Entry = { state: { fileName, stage: "reading" } };
    jobs.set(jobId, entry);

    async function processFile() {
      try {
        const result = await run(input, answers, async stage => {
          entry.state = { fileName, stage };
          await setImmediate();
        });
        if (result.status === "saved") {
          entry.state = { fileName, stage: "done", result };
        } else {
          entry.continuation = { input, answers };
          entry.state = { fileName, stage: "needs_input", result };
        }
      } catch (error) {
        const message = error instanceof InputProblem ? error.message : "We couldn't complete this request. Try again.";
        entry.state = { fileName, stage: "failed", message };
      } finally {
        entry.expiry = setTimeout(() => forget(jobId), 5 * 60_000).unref();
        active = undefined;
      }
    }
    active = processFile();
    return { jobId };
  }

  function uploadJob(id: string) {
    const job = jobs.get(id);
    if (!job) throw new InputProblem("not_found", "This upload is unavailable. Choose an upload from history.");
    return job.state;
  }

  function resumeUpload(id: string, answers: CollectAnswers) {
    const previous = jobs.get(id)?.continuation;
    if (!previous) throw new InputProblem("not_found", "This upload is unavailable. Choose a CSV or XLSX file.");
    const next = startUpload(previous.input, { ...previous.answers, ...answers });
    forget(id);
    return next;
  }

  function close(closeDatabase: () => void): void | Promise<void> {
    if (active) return active.then(() => close(closeDatabase));
    for (const id of jobs.keys()) forget(id);
    closeDatabase();
  }
  return { startUpload, uploadJob, resumeUpload, close };
}
