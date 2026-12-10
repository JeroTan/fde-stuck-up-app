import { useSyncExternalStore } from "react";
import { api, ApiProblem, setUploadWriting } from "@/lib/api";
import type { CollectAnswers, ProcessingStage, UploadProcessing } from "@/packages/core/types";

const key = "stuck.processingUpload";
type Tracking = {
  jobId?: string;
  started: number;
  minimized: boolean;
  progressStep: Exclude<ProcessingStage, "smart">;
  job: UploadProcessing;
};

const listeners = new Set<() => void>();
let current: Tracking | null = null;
if (typeof window !== "undefined") {
  try {
    current = JSON.parse(sessionStorage.getItem(key) ?? "null");
    if (current) setUploadWriting(isRunning(current.job));
  } catch {
    current = null;
  }
}

function publish(next: Tracking | null) {
  current = next;
  setUploadWriting(!!next && isRunning(next.job));
  try {
    if (next?.jobId && next.job.stage !== "done") {
      sessionStorage.setItem(key, JSON.stringify(next));
    } else {
      sessionStorage.removeItem(key);
    }
  } catch {
    // The current page can still follow the job if session storage is full.
  }
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function useProcessing() {
  return useSyncExternalStore(subscribe, () => current, () => null);
}

export function isRunning(job: UploadProcessing): job is Extract<UploadProcessing, { stage: ProcessingStage }> {
  return job.stage !== "done" && job.stage !== "failed" && job.stage !== "needs_input";
}

export function minimize(minimized: boolean) {
  if (current) publish({ ...current, minimized });
}

export function clearProcessing() {
  publish(null);
}

async function begin(fileName: string, start: () => Promise<{ jobId: string }>) {
  if (current && isRunning(current.job)) return;
  publish({ started: Date.now(), minimized: false, progressStep: "reading", job: { fileName, stage: "reading" } });
  try {
    const { jobId } = await start();
    if (current) publish({ ...current, jobId });
  } catch (error) {
    if (current) publish({ ...current, job: { fileName, stage: "failed", message: problem(error) } });
  }
}

function problem(error: unknown) {
  return error instanceof ApiProblem ? error.message : "We couldn't read this file. Save it again as .csv or .xlsx and try again.";
}

export function startFile(file: File) {
  return begin(file.name, () => api.startUpload(file));
}

export function answerQuestion(answers: CollectAnswers) {
  const id = current?.jobId;
  if (id && current?.job.stage === "needs_input") {
    return begin(current.job.fileName, () => api.resumeUpload(id, answers));
  }
}

export async function pollProcessing(id: string) {
  let job: UploadProcessing;
  try {
    job = await api.uploadJob(id);
  } catch (error) {
    if (!current || !(error instanceof ApiProblem) || error.status !== 404) return true;
    job = { stage: "failed", message: error.message, fileName: current.job.fileName };
  }
  if (current?.jobId !== id) return false;
  if (job.stage !== current.job.stage) {
    const progressStep = isRunning(job) && job.stage !== "smart" ? job.stage : current.progressStep;
    publish({ ...current, job, progressStep });
  }
  if (job.stage === "done") window.dispatchEvent(new Event("app-write"));
  return isRunning(job);
}
