import { useEffect, useState } from "react";
import { Dialog, DialogClose, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { FIELD_LABELS } from "@/components/ColumnMappingForm";
import type { MatchReport, UploadSummary } from "@/packages/core/types";
import { api } from "@/lib/api";

export function MatchReportDialog({ upload, close }: { upload: UploadSummary; close: () => void }) {
  const [report, setReport] = useState<MatchReport | null>();
  const [error, setError] = useState("");
  useEffect(() => {
    let live = true;
    api
      .getMatchReport(upload.id)
      .then((value) => {
        if (live) setReport(value);
      })
      .catch((e) => {
        if (live) setError(e.message);
      });
    return () => {
      live = false;
    };
  }, [upload.id]);
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <DialogContent
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          document.getElementById(`report-${upload.id}`)?.focus();
        }}
        aria-describedby={undefined}
        showCloseButton={false}
        className="space-y-5 break-words"
      >
        <DialogTitle>How we read {upload.fileName}</DialogTitle>
        {error ? (
          <p role="alert">{error}</p>
        ) : report === undefined ? (
          <p role="status">Loading…</p>
        ) : report === null ? (
          <p>This upload was saved before match reports were available.</p>
        ) : (
          <>
            <section>
              <h3 className="font-semibold">Columns</h3>
              {report.columns.length ? (
                <ul>
                  {report.columns.map((m) => (
                    <li key={m.field}>
                      {m.header} → {FIELD_LABELS[m.field]}{" "}
                      {m.method === "smart" && <small>Smart Upload</small>}
                    </li>
                  ))}
                </ul>
              ) : (
                <p>Every column matched your saved names.</p>
              )}
            </section>
            {report.statuses.length > 0 && (
              <section>
                <h3 className="font-semibold">Status words</h3>
                <ul>
                  {report.statuses.map((m) => (
                    <li key={m.word}>
                      {m.word} → {m.target} {m.method === "smart" && <small>Smart Upload</small>}
                    </li>
                  ))}
                </ul>
              </section>
            )}
            <section>
              <h3 className="font-semibold">Other columns</h3>
              {report.otherColumnCount ? (
                <p>
                  Kept {report.otherColumnCount} other{" "}
                  {report.otherColumnCount === 1 ? "column" : "columns"} with each application:{" "}
                  {report.otherColumns.join(", ")}. You can see them in each application's details.
                </p>
              ) : (
                <p>Your file had no other columns.</p>
              )}
            </section>
          </>
        )}
        <div className="flex flex-wrap gap-x-5">
          <a className="py-2 text-brand underline" href="/settings?tab=columns">
            Change column matches
          </a>
          <a className="py-2 text-brand underline" href="/settings?tab=rules">
            Change status words
          </a>
        </div>
        <DialogClose asChild>
          <Button>Close</Button>
        </DialogClose>
      </DialogContent>
    </Dialog>
  );
}
