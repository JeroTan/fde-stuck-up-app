import { useCallback, useEffect, useId, useRef, useState, type DragEvent } from "react";
import { UploadSimple } from "@phosphor-icons/react";
import type { ColumnMapping, DateFormat, Question, UploadSummary } from "@/packages/core/types";
import { ColumnMappingForm } from "@/components/ColumnMappingForm";
import { api, ApiProblem } from "@/lib/api";
import { formatDate, plural } from "@/lib/format";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";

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
      <UploadHistory history={history} problem={historyProblem} onRetry={loadHistory} onRemoved={loadHistory} />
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
    <label
      htmlFor={inputId}
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={onDrop}
      aria-busy={busy}
      className={`flex min-h-50 flex-col items-center justify-center gap-3 rounded-card border-2 border-dashed px-6 py-10 text-center transition-colors duration-150 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent ${
        over ? "border-accent bg-surface" : "border-edge bg-canvas hover:bg-surface"
      }`}
    >
      <UploadSimple aria-hidden="true" className="size-8 text-ink-muted" />
      <span className="text-section font-semibold">{over ? "Drop to upload" : "Drop this week's export here"}</span>
      <span className="text-ink-muted">CSV or Excel (.xlsx)</span>
      <span className={buttonVariants({ variant: "secondary" })}>Choose file</span>
      <input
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
    </label>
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
    return <ColumnMappingForm headers={mapping.headers} missing={mapping.missing} onSave={(m) => onAnswer({ ...phase.answers, columnMapping: m })} onCancel={onCancel} />;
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
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(upload.asOfDate);
  const [problem, setProblem] = useState<string | null>(null);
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
      <div className="space-y-2">
        {editing ? (
          <form
            className="flex flex-wrap items-end gap-3"
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                onChanged(await api.setAsOfDate(upload.id, value));
                setEditing(false);
                setProblem(null);
              } catch (err) {
                setProblem(err instanceof ApiProblem ? err.message : "We couldn't save that date. Try again.");
              }
            }}
          >
            <div className="flex flex-col gap-1.5">
              <label htmlFor="as-of" className="text-label font-medium">
                As-of date
              </label>
              <input
                id="as-of"
                type="date"
                required
                value={value}
                onChange={(e) => setValue(e.target.value)}
                className="min-h-11 rounded-control border border-edge px-3"
              />
            </div>
            <Button type="submit" variant="secondary">
              Save date
            </Button>
            <Button variant="quiet" onClick={() => setEditing(false)}>
              Cancel
            </Button>
          </form>
        ) : (
          <p className="flex flex-wrap items-center gap-3">
            <span>
              As of <span className="font-semibold">{formatDate(upload.asOfDate)}</span>
            </span>
            <Button variant="quiet" onClick={() => setEditing(true)}>
              Change date
            </Button>
          </p>
        )}
        <p className="text-label text-ink-muted">Days stuck are counted up to this date.</p>
        {problem ? <p className="text-label text-sev-3">{problem}</p> : null}
      </div>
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
}: {
  history: UploadSummary[] | null;
  problem: string | null;
  onRetry: () => void;
  onRemoved: () => void;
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
              <span className="flex gap-1">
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
      <Dialog
        open={confirm !== null}
        onOpenChange={(o) => !o && setConfirm(null)}
        title="Remove this upload?"
        description="Its applications will be deleted from this computer."
      >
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
          <Button variant="secondary" onClick={() => setConfirm(null)}>
            Keep it
          </Button>
        </div>
      </Dialog>
    </section>
  );
}
