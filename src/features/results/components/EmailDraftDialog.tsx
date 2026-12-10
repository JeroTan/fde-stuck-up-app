import { useEffect, useState } from "react";
import { CopyIcon as Copy, DownloadSimpleIcon as DownloadSimple } from "@phosphor-icons/react";
import type { EmailDraft, EmailRequest } from "@/packages/core/types";
import { api, ApiProblem } from "@/lib/api";
import { copyText, downloadText, slug } from "@/lib/clipboard";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

export interface DraftTarget {
  uploadId: string;
  request: EmailRequest;
  /** Managers in display order, so "Next manager" can move through them. */
  managerOrder?: string[];
  title: string;
}

export function EmailDraftDialog({ target, onClose }: { target: DraftTarget | null; onClose: () => void }) {
  const [current, setCurrent] = useState<DraftTarget | null>(target);
  const [draft, setDraft] = useState<EmailDraft | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [copied, setCopied] = useState<"subject" | "body" | null>(null);
  const [announce, setAnnounce] = useState("");

  useEffect(() => setCurrent(target), [target]);

  useEffect(() => {
    if (!current) return;
    let live = true;
    setDraft(null);
    setProblem(null);
    api
      .composeEmails(current.uploadId, current.request)
      .then((drafts) => live && setDraft(drafts[0] ?? null))
      .catch((e) => live && setProblem(e instanceof ApiProblem ? e.message : "We couldn't draft this email. Try again."));
    return () => {
      live = false;
    };
  }, [current]);

  const copy = async (which: "subject" | "body") => {
    if (!draft) return;
    if (await copyText(which === "subject" ? draft.subject : draft.body)) {
      setCopied(which);
      setAnnounce(which === "subject" ? "Subject copied" : "Body copied");
      setTimeout(() => setCopied(null), 2000);
    }
  };

  const order = current?.managerOrder ?? [];
  const currentManager = current?.request.kind === "manager_summary" ? current.request.manager : undefined;
  const nextManager = currentManager ? order[order.indexOf(currentManager) + 1] : undefined;

  return (
    <Dialog open={current !== null} onOpenChange={(o) => !o && onClose()}>
      <DialogContent aria-describedby={undefined}>
        <DialogTitle className="mb-4 pr-12 text-section font-semibold">{current?.title ?? ""}</DialogTitle>
        <p className="sr-only" role="status" aria-live="polite">
          {announce}
        </p>
        {problem ? (
          <p>{problem}</p>
        ) : !draft ? (
          <p className="text-ink-muted">Drafting the email…</p>
        ) : (
          <div className="space-y-4">
            <div>
              <p id="draft-subject-label" className="text-label font-medium text-ink-muted">
                Subject
              </p>
              <p aria-labelledby="draft-subject-label" className="mt-1 rounded-control bg-surface px-3 py-2 break-words" data-testid="draft-subject">
                {draft.subject}
              </p>
            </div>
            <div>
              <p id="draft-body-label" className="text-label font-medium text-ink-muted">
                Body
              </p>
              <pre
                aria-labelledby="draft-body-label"
                tabIndex={0}
                data-testid="draft-body"
                className="mt-1 max-h-[45dvh] overflow-auto rounded-control bg-surface px-3 py-2 font-sans whitespace-pre-wrap break-words"
              >
                {draft.body}
              </pre>
            </div>
            <p className="text-label text-ink-muted">
              The email has no recipient yet. Add one in your mail app. To change the wording for every email, go to{" "}
              <a href="/templates" className="text-brand underline underline-offset-2">
                Email templates
              </a>
              .
            </p>
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => copy("subject")}>
                <Copy aria-hidden="true" />
                {copied === "subject" ? "Copied" : "Copy subject"}
              </Button>
              <Button onClick={() => copy("body")}>
                <Copy aria-hidden="true" />
                {copied === "body" ? "Copied" : "Copy body"}
              </Button>
              <Button variant="quiet" onClick={() => downloadText(`${slug(current?.title ?? "email")}.eml`, draft.eml)}>
                <DownloadSimple aria-hidden="true" />
                Download .eml
              </Button>
              {nextManager && current ? (
                <Button
                  variant="quiet"
                  onClick={() =>
                    setCurrent({ ...current, request: { kind: "manager_summary", manager: nextManager }, title: `Summary for ${nextManager}` })
                  }
                >
                  Next manager
                </Button>
              ) : null}
            </div>
          </div>
        )}
      </DialogContent>
      </Dialog>
  );
}
