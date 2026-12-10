import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { MatchReportDialog } from "./MatchReportDialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { useCallback, useEffect, useId, useRef, useState, type DragEvent } from "react";
import { UploadSimpleIcon as UploadSimple, XIcon as X } from "@phosphor-icons/react";
import type { ColumnMapping, DateFormat, Question, UploadSummary } from "@/packages/core/types";
import { AsOfDate } from "@/components/AsOfDate";
import { ColumnMappingForm } from "@/components/ColumnMappingForm";
import { api, ApiProblem } from "@/lib/api";
import { formatDate, plural } from "@/lib/format";
import { Button, buttonVariants } from "@/components/ui/button";
import { AlertDialog, AlertDialogContent, AlertDialogTitle, AlertDialogDescription, AlertDialogCancel } from "@/components/ui/alert-dialog";

type Phase =
  | { kind: "idle" }
  | { kind: "reading"; file: File }
  | { kind: "question"; file: File; questions: Question[]; answers: Answers }
  | { kind: "saved"; upload: UploadSummary }
  | { kind: "problem"; message: string };

interface Answers {
  dateFormat?: DateFormat;
  columnMapping?: ColumnMapping;
}

const ACCEPTED = [".csv", ".xlsx"];

function isAccepted(file: File) {
  const name = file.name.toLowerCase();
  return ACCEPTED.some((ext) => name.endsWith(ext));
}

export default function UploadPage() {
  const [phase, setPhase] = useState<Phase>({ kind: "idle" });
  const [reportUpload, setReportUpload] = useState<UploadSummary | null>(null);
  const [history, setHistory] = useState<UploadSummary[] | null>(null);
  const [historyProblem, setHistoryProblem] = useState<string | null>(null);

  const loadHistory = useCallback(async () => {
    try {
      setHistory(await api.listUploads());
      setHistoryProblem(null);
    } catch (e) {
      setHistoryProblem(e instanceof ApiProblem ? e.message : "We couldn't load your past uploads. Try again.");
    }
  }, []);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  const submit = useCallback(
    async (file: File, answers?: Answers) => {
      if (!isAccepted(file)) {
        setPhase({ kind: "problem", message: "This file type isn't supported. Choose a .csv or .xlsx file." });
        return;
      }
      setPhase({ kind: "reading", file });
      try {
        const result = await api.collectUpload(file, answers);
        if (result.status === "needs_input") {
          setPhase({ kind: "question", file, questions: result.questions, answers: answers ?? {} });
        } else {
          setPhase({ kind: "saved", upload: result.upload });
          void loadHistory();
          const report = await api.getMatchReport(result.upload.id).catch(() => null);
          const matched = report?.statuses.filter(s => s.method !== "default").length ?? 0;
          toast("Upload organized", {
            description: !report ? undefined : report.columns.length || report.statuses.length || report.otherColumns.length
              ? `We matched ${plural(report.columns.length, "column", "columns")} and ${plural(matched, "status word", "status words")}.`
              : "Every column matched your saved names.",
            action: {label: "See what changed", onClick: () => setReportUpload(result.upload)},
          });
        }
      } catch (e) {
        setPhase({
          kind: "problem",
          message: e instanceof ApiProblem ? e.message : "We couldn't read this file. Save it again as .csv or .xlsx and try again.",
        });
      }
    },
    [loadHistory],
  );

  return (
    <div className="space-y-10">
      <section aria-labelledby="upload-heading" className="space-y-4">
        <h2 id="upload-heading" className="sr-only">
          Upload an export
        </h2>
        {phase.kind === "question" ? (
          <QuestionStep phase={phase} onAnswer={(answers) => submit(phase.file, answers)} onCancel={() => setPhase({ kind: "idle" })} />
        ) : phase.kind === "saved" ? (
          <UploadSummaryPanel
            upload={phase.upload}
            onChanged={(u) => {
              setPhase({ kind: "saved", upload: u });
              void loadHistory();
            }}
            onAnother={() => setPhase({ kind: "idle" })}
          />
        ) : (
          <DropZone busy={phase.kind === "reading"} onFile={(f) => submit(f)} />
        )}
        <div role="status" aria-live="polite" className="min-h-6">
          {phase.kind === "reading" ? <p className="text-ink-muted">Reading your file…</p> : null}
          {phase.kind === "problem" ? <p className="font-medium text-ink">{phase.message}</p> : null}
        </div>
      </section>
      <Toaster />
      {reportUpload && <MatchReportDialog key={reportUpload.id} upload={reportUpload} close={() => setReportUpload(null)} />}
      <UploadHistory onReport={setReportUpload} history={history} problem={historyProblem} onRetry={loadHistory} onRemoved={loadHistory} />
    </div>
  );
}

function DropZone({ busy, onFile }: { busy: boolean; onFile: (f: File) => void }) {
  const inputId = useId();
  const [over, setOver] = useState(false);
  const onDrop = (e: DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setOver(false);
    const file = e.dataTransfer.files[0];
    if (file) onFile(file);
  };
  return (
    <Label
      htmlFor={inputId}
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={onDrop}
      aria-busy={busy}
      className={`flex min-h-50 flex-col items-center justify-center gap-3 rounded-card border-2 border-dashed px-6 py-10 text-center transition-colors duration-150 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand ${
        over ? "border-brand bg-surface" : "border-edge bg-canvas hover:bg-surface"
      }`}
    >
      <UploadSimple aria-hidden="true" className="size-8 text-ink-muted" />
      <span className="text-section font-semibold">{over ? "Drop to upload" : "Drop this week's export here"}</span>
      <span className="text-ink-muted">CSV or Excel (.xlsx)</span>
      <span className={buttonVariants({ variant: "secondary" })}>Choose file</span>
      <Input
        id={inputId}
        type="file"
        accept={ACCEPTED.join(",")}
        disabled={busy}
        className="sr-only"
        onChange={(e) => {
          const file = e.currentTarget.files?.[0];
          e.currentTarget.value = "";
          if (file) onFile(file);
        }}
      />
    </Label>
  );
}

function QuestionStep({
  phase,
  onAnswer,
  onCancel,
}: {
  phase: Extract<Phase, { kind: "question" }>;
  onAnswer: (a: Answers) => void;
  onCancel: () => void;
}) {
  const mapping = phase.questions.find((q) => q.kind === "column_mapping");
  const date = phase.questions.find((q) => q.kind === "date_format");
  if (mapping && mapping.kind === "column_mapping") {
    return <ColumnMappingForm initial={phase.answers.columnMapping} headers={mapping.headers} missing={mapping.unsure} onSave={(m) => onAnswer({ ...phase.answers, columnMapping: { ...phase.answers.columnMapping, ...m } })} onCancel={onCancel} />;
  }
  if (date && date.kind === "date_format") {
    return <DateFormatQuestion example={date.example} onPick={(f) => onAnswer({ ...phase.answers, dateFormat: f })} onCancel={onCancel} />;
  }
  return null;
}

function DateFormatQuestion({ example, onPick, onCancel }: { example: string; onPick: (f: DateFormat) => void; onCancel: () => void }) {
  const [a, b, y] = example.split(/[/.\-]/).map((p) => Number(p));
  const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const monthFirst = `${b} ${months[(a ?? 1) - 1] ?? ""} ${y} (month first)`;
  const dayFirst = `${a} ${months[(b ?? 1) - 1] ?? ""} ${y} (day first)`;
  return (
    <fieldset className="max-w-2xl space-y-4 rounded-card border border-line p-5">
      <legend className="sr-only">Which date format does this file use?</legend>
      <h2 className="text-section font-semibold">Which date format does this file use?</h2>
      <p className="text-ink-muted">Your file has dates like {example}. We need to know how to read them.</p>
      <div className="flex flex-wrap gap-3">
        <Button variant="secondary" onClick={() => onPick("MDY")}>
          {monthFirst}
        </Button>
        <Button variant="secondary" onClick={() => onPick("DMY")}>
          {dayFirst}
        </Button>
      </div>
      <p className="text-label text-ink-muted">We'll use this for every date in this file.</p>
      <Button variant="quiet" onClick={onCancel}>
        Cancel
      </Button>
    </fieldset>
  );
}

function UploadSummaryPanel({
  upload,
  onChanged,
  onAnother,
}: {
  upload: UploadSummary;
  onChanged: (u: UploadSummary) => void;
  onAnother: () => void;
}) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => headingRef.current?.focus(), []);
  return (
    <div className="max-w-2xl space-y-5 rounded-card border border-line p-5">
      <h2 ref={headingRef} tabIndex={-1} className="text-section font-semibold break-words">
        {upload.fileName}
      </h2>
      <ul className="space-y-1 tabular">
        <li>{plural(upload.rowsRead, "row", "rows")} read</li>
        <li>{plural(upload.applications, "application", "applications")}</li>
        <li>{plural(upload.duplicatesDropped, "duplicate row", "duplicate rows")} removed</li>
        <li>
          {upload.actionNeeded} need action{upload.actionNeeded > 0 ? " (missing or unreadable dates)" : ""}
        </li>
      </ul>
      <AsOfDate upload={upload} onChanged={onChanged} showHelp />
      <div className="flex flex-wrap gap-3">
        <a href={`/results?upload=${encodeURIComponent(upload.id)}`} className={buttonVariants({ variant: "primary" })}>
          See stuck candidates
        </a>
        <Button variant="quiet" onClick={onAnother}>
          Upload another file
        </Button>
      </div>
    </div>
  );
}

function UploadHistory({
  history,
  problem,
  onRetry,
  onRemoved,
  onReport,
}: {
  history: UploadSummary[] | null;
  problem: string | null;
  onRetry: () => void;
  onRemoved: () => void;
  onReport: (u: UploadSummary) => void;
}) {
  const [confirm, setConfirm] = useState<UploadSummary | null>(null);
  const [removeProblem, setRemoveProblem] = useState<string | null>(null);
  return (
    <section aria-labelledby="history-heading" className="space-y-3">
      <h2 id="history-heading" className="text-section font-semibold">
        Past uploads
      </h2>
      {problem ? (
        <p className="flex flex-wrap items-center gap-3">
          {problem}
          <Button variant="secondary" onClick={onRetry}>
            Try again
          </Button>
        </p>
      ) : history === null ? (
        <p className="text-ink-muted">Loading your past uploads…</p>
      ) : history.length === 0 ? (
        <p className="text-ink-muted">No uploads yet. Your first export will show up here.</p>
      ) : (
        <ul className="divide-y divide-line border-y border-line">
          {history.map((u) => (
            <li key={u.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3">
              <span className="min-w-0 flex-1 basis-60 break-words font-medium">{u.fileName}</span>
              <span className="text-label text-ink-muted tabular">
                uploaded {formatDate(u.uploadedAt)} · as of {formatDate(u.asOfDate)} · {u.stuck} stuck
              </span>
              <span className="flex flex-wrap gap-1">
                <Button id={`report-${u.id}`} variant="quiet" onClick={() => onReport(u)}>How this file was read</Button>
                <a href={`/results?upload=${encodeURIComponent(u.id)}`} className={buttonVariants({ variant: "quiet" })} aria-label={`Open ${u.fileName}`}>
                  Open
                </a>
                <Button variant="quiet" onClick={() => setConfirm(u)} aria-label={`Remove ${u.fileName}`}>
                  Remove
                </Button>
              </span>
            </li>
          ))}
        </ul>
      )}
      <AlertDialog
        open={confirm !== null}
        onOpenChange={(o) => !o && setConfirm(null)}
      >
        <AlertDialogContent>
          <AlertDialogTitle className="mb-4 pr-12 text-section font-semibold">Remove this upload?</AlertDialogTitle>
          <AlertDialogCancel variant="quiet" size="icon" aria-label="Close" className="absolute top-3 right-3"><X aria-hidden="true" /></AlertDialogCancel>
          <AlertDialogDescription className="mb-4 text-body text-ink-muted">Its applications will be deleted from this computer.</AlertDialogDescription>
          {removeProblem ? <p className="mb-3 text-sev-3">{removeProblem}</p> : null}
          <div className="flex flex-wrap gap-3">
            <Button
              variant="primary"
              onClick={async () => {
                if (!confirm) return;
                try {
                  await api.deleteUpload(confirm.id);
                  setConfirm(null);
                  setRemoveProblem(null);
                  onRemoved();
                } catch (e) {
                  setRemoveProblem(e instanceof ApiProblem ? e.message : "We couldn't remove this upload. Try again.");
                }
              }}
            >
              Remove upload
            </Button>
            <AlertDialogCancel variant="secondary">Keep it</AlertDialogCancel>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
