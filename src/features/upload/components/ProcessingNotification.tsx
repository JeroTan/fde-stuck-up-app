import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { api } from "@/lib/api";
import { plural } from "@/lib/format";
import type { ProcessingStage, UploadSummary } from "@/packages/core/types";
import { isRunning, minimize, pollProcessing, startFile, useProcessing } from "../processing";
import { MatchReportDialog } from "./MatchReportDialog";

const steps = {
  reading: "Reading your file…",
  matching: "Matching columns…",
  statuses: "Reading status words…",
  smart: "Smart Upload is reading unfamiliar columns…",
  saving: "Saving…",
} satisfies Record<ProcessingStage, string>;
const progress = { reading: 25, matching: 50, statuses: 75, saving: 100 };

export default function ProcessingNotification() {
  const tracking = useProcessing();
  const job = tracking?.job;
  const jobId = tracking?.jobId;
  const started = tracking?.started;
  const minimized = tracking?.minimized;
  const [visibleSince, setVisibleSince] = useState<number>();
  const [report, setReport] = useState<UploadSummary | null>(null);
  const progressToast = useRef<string | number>(undefined);
  const retry = useRef<HTMLInputElement>(null);
  const running = job && isRunning(job);
  const step = running ? steps[job.stage] : undefined;

  useEffect(() => {
    if (!running || started === undefined) return;
    let stopped = false;
    let timer: number;
    const showAt = started + 1000;
    // A synchronous workbook operation can hold the next poll past the dialog deadline.
    const fallback = window.setTimeout(() => setVisibleSince(started), Math.max(0, showAt + 300 - Date.now()));
    async function poll(id: string, since: number) {
      const requestedAt = Date.now();
      const more = await pollProcessing(id);
      if (stopped || !more) return;
      if (requestedAt >= showAt) setVisibleSince(since);
      const delay = requestedAt < showAt ? Math.max(0, Math.min(150, showAt - Date.now())) : 150;
      timer = window.setTimeout(() => void poll(id, since), delay);
    }
    if (jobId) void poll(jobId, started);
    return () => {
      stopped = true;
      window.clearTimeout(timer);
      window.clearTimeout(fallback);
    };
  }, [jobId, running, started]);

  useEffect(() => {
    if (step && minimized && job) {
      progressToast.current = toast(<button className="min-h-11 w-full cursor-pointer break-words text-left after:absolute after:inset-0" onClick={() => minimize(false)}>
        Processing {job.fileName} · {step}
      </button>, { id: progressToast.current, duration: Infinity, dismissible: false });
    } else if (progressToast.current !== undefined) {
      toast.dismiss(progressToast.current);
      progressToast.current = undefined;
    }
  }, [job, minimized, step]);

  useEffect(() => {
    let cancelled = false;
    let outcome: string | number | undefined;
    if (job?.stage === "done") {
      const { upload } = job.result;
      void api.getMatchReport(upload.id).catch(() => null).then(matches => {
        if (cancelled) return;
        const matched = matches?.statuses.filter(s => s.method !== "default").length ?? 0;
        outcome = toast("Upload organized", {
          duration: 10_000,
          description: !matches ? undefined : matches.columns.length || matches.statuses.length || matches.otherColumns.length
            ? `We matched ${plural(matches.columns.length, "column", "columns")} and ${plural(matched, "status word", "status words")}.`
            : "Every column matched your saved names.",
          action: { label: "See what changed", onClick: () => setReport(upload) },
        });
      });
    } else if (job?.stage === "needs_input") {
      outcome = toast(`We need one answer to finish ${job.fileName}.`, {
        duration: Infinity,
        action: { label: "Answer now", onClick: () => {
          if (location.pathname !== "/") location.assign("/#upload-question");
          else document.getElementById("upload-question")?.focus();
        } },
      });
    } else if (job?.stage === "failed") {
      outcome = toast(`We couldn't finish ${job.fileName}. ${job.message}`, {
        duration: Infinity,
        action: { label: "Try again", onClick: (event) => {
          event.preventDefault();
          retry.current?.click();
        } },
      });
    }
    return () => {
      cancelled = true;
      if (outcome !== undefined) toast.dismiss(outcome);
    };
  }, [job]);

  return (
    <>
      <input hidden type="file" accept=".csv,.xlsx" ref={retry} onChange={event => {
        const file = event.currentTarget.files?.[0];
        event.currentTarget.value = "";
        if (file) void startFile(file);
      }} />
      {tracking && job && step && <Dialog open={visibleSince === started && !minimized} onOpenChange={open => minimize(!open)}>
        <DialogContent className="space-y-4">
          <DialogTitle className="break-all pr-12">Processing {job.fileName}</DialogTitle>
          <DialogDescription aria-live="polite">{step}</DialogDescription>
          <Progress aria-label={step} aria-valuetext={step} value={progress[tracking.progressStep]} className="[&_[data-slot=progress-indicator]]:motion-reduce:transition-none" />
          <DialogFooter><Button onClick={() => minimize(true)}>Keep working</Button></DialogFooter>
        </DialogContent>
      </Dialog>}
      {report && <MatchReportDialog upload={report} close={() => setReport(null)} />}
    </>
  );
}
