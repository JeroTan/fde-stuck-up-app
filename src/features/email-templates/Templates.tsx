import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useEffect, useRef, useState } from "react";
import type { EmailDraft, EmailRequest, EmailTemplate, Settings, TemplateKey } from "@/packages/core/types";
import { api } from "@/lib/api";
import { useSettingsData } from "@/lib/useSettingsData";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";

const names: Record<TemplateKey, string> = {
  manager_summary: "Manager summary",
  candidate_not_called: "Not called",
  candidate_not_booked: "Not booked",
  candidate_offer_not_answered: "Offer not answered",
  candidate_idle: "Idle",
};
const managerTokens = ["manager_name", "as_of_date", "stuck_count", "stuck_list", "action_needed_list"];
const candidateTokens = ["candidate_first_name", "candidate_name", "job_title", "days_stuck"];

export default function Templates({ initialTemplates }: { initialTemplates: Settings["templates"] }) {
  const { data, problem, reload, setData } = useSettingsData();
  const [key, setKey] = useState<TemplateKey>("manager_summary");
  const [edits, setEdits] = useState<EmailTemplate | null>(null);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [reset, setReset] = useState(false);
  const [preview, setPreview] = useState<EmailDraft | string>("Drafting the email…");
  const [retry, setRetry] = useState(0);
  const [previewFailed, setPreviewFailed] = useState(false);
  const active = useRef<"body" | "subject">("body");
  const subject = useRef<HTMLInputElement>(null),
    body = useRef<HTMLTextAreaElement>(null);
  const tokens = key === "manager_summary" ? managerTokens : candidateTokens;
  const saved = data?.settings.templates[key];
  const template = edits ?? saved;
  const dirty = edits && (edits.subject !== saved?.subject || edits.body !== saved?.body);
  useEffect(() => {
    if (!data) return;
    let live = true;
    setPreviewFailed(false);
    const groups = data.results?.groups;
    const candidate = groups?.flatMap((g) => g.stuck).find((r) => r.reason === names[key]);
    const request: EmailRequest | null =
      key === "manager_summary" && groups?.[0]
        ? { kind: "manager_summary", manager: groups[0].manager }
        : candidate
          ? { kind: "candidate", applicationId: candidate.applicationId }
          : null;
    const uploadId = data.results?.upload.id;
    if (!request || !uploadId) {
      setPreview(
        !data.results
          ? "Upload an export to preview this email with real names."
          : key === "manager_summary"
            ? "No manager has a summary in the latest upload."
            : `No stuck application with the reason "${names[key]}" exists in the latest upload.`,
      );
      return;
    }
    if (!edits) setPreview("Drafting the email…");
    const timer = window.setTimeout(() => {
      api
        .composeEmails(uploadId, { ...request, template: edits ?? undefined })
        .then((d) => live && setPreview(d[0] ?? "No draft is available."))
        .catch((e) => {
          if (live) {
            setPreview(e.message);
            setPreviewFailed(true);
          }
        });
    }, edits ? 300 : 0);
    return () => {
      window.clearTimeout(timer);
      live = false;
    };
  }, [data, key, retry, edits]);
  if (problem)
    return (
      <p role="alert">
        {problem} <Button onClick={reload}>Try again</Button>
      </p>
    );
  if (!data || !template) return <p role="status">Loading email templates…</p>;
  const insert = (token: string) => {
    const field = active.current;
    const el = field === "subject" ? subject.current : body.current;
    if (!el) return;
    const start = el.selectionStart ?? 0,
      end = el.selectionEnd ?? start;
    const text = "{" + token + "}";
    setEdits({ ...template, [field]: template[field].slice(0, start) + text + template[field].slice(end) });
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + text.length, start + text.length);
    });
    setStatus("");
  };
  async function save(value: EmailTemplate) {
    if (!data) return;
    const unknown = Array.from((value.subject + "\n" + value.body).matchAll(/\{([^{}]*)\}/g)).find(
      (m) => !tokens.includes(m[1]),
    );
    if (unknown) {
      setStatus(`We don't recognize ${unknown[0]}. Check the spelling or pick a placeholder below.`);
      return;
    }
    setBusy(true);
    setStatus("");
    try {
      const current = await api.getSettings();
      const settings = await api.saveSettings({ templates: { ...current.templates, [key]: value } });
      setData({ ...data, settings });
      setStatus("Template saved");
      setEdits(null);
      setReset(false);
    } catch (e) {
      setStatus((e as Error).message);
      setReset(false);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="grid items-start gap-6 min-[900px]:grid-cols-[12rem_minmax(0,1fr)]">
      <nav aria-label="Templates" className="flex flex-wrap gap-1 min-[900px]:flex-col">
        {(Object.keys(names) as TemplateKey[]).map((k) => (
          <div key={k} className="contents">
            {k === "candidate_not_called" && (
              <h2 className="mt-3 w-full text-label font-semibold text-ink-muted">Candidate emails</h2>
            )}
            <Button
              disabled={busy}
              variant="quiet"
              className="justify-start text-left min-[900px]:w-full aria-[current=true]:bg-surface aria-[current=true]:text-brand"
              aria-current={key === k}
              onClick={() => {
                setKey(k);
                setEdits(null);
                setStatus("");
                active.current = "body";
              }}
            >
              {names[k]}
            </Button>
          </div>
        ))}
      </nav>
      <section className="min-w-0 space-y-4">
        <h2 className="text-section font-semibold">{names[key]}</h2>
        <fieldset disabled={busy} className="space-y-4">
          <Label className="block">
            Subject
            <Input
              ref={subject}
              className="mt-1 block"
              value={template.subject}
              onFocus={() => (active.current = "subject")}
              onChange={(e) => {
                setEdits({ ...template, subject: e.target.value });
                setStatus("");
              }}
            />
          </Label>
          <div>
            <Label htmlFor="template-body">Body</Label>
            <Textarea
              id="template-body"
              ref={body}
              rows={9}
              className="mt-1 block"
              value={template.body}
              onFocus={() => (active.current = "body")}
              onChange={(e) => {
                setEdits({ ...template, body: e.target.value });
                setStatus("");
              }}
            />
          </div>
          <p role="status">{status}</p>
          <div className="flex flex-wrap gap-2">
            {tokens.map((t) => (
              <Button key={t} onClick={() => insert(t)}>
                {"{" + t + "}"}
              </Button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" onClick={() => save(template)}>
              Save template
            </Button>
            <Button onClick={() => setReset(true)}>Reset to default</Button>
          </div>
        </fieldset>
        <section className="space-y-3 border-t border-line pt-5" aria-live="polite">
          <div className="flex flex-wrap items-baseline gap-x-3">
            <h3 className="text-section font-semibold">Preview</h3>
            {dirty && <span className="text-label text-ink-muted">Not saved yet</span>}
          </div>
          {typeof preview === "string" ? (
            <p>
              {preview} {previewFailed && <Button onClick={() => setRetry((n) => n + 1)}>Try again</Button>}
            </p>
          ) : (
            <div className="space-y-3 rounded-card bg-surface p-4 break-words">
              <p className="font-semibold">{preview.subject}</p>
              <p className="whitespace-pre-wrap">{preview.body}</p>
            </div>
          )}
        </section>
      </section>
      <Dialog
        open={reset}
        onOpenChange={setReset}
      >
        <DialogContent>
          <DialogTitle className="mb-4 pr-12 text-section font-semibold">Reset this template?</DialogTitle>
          <DialogDescription className="mb-4 text-body text-ink-muted">Your changes will be replaced with the original wording.</DialogDescription>
          <div className="flex flex-wrap gap-2">
            <Button disabled={busy} variant="primary" onClick={() => save(initialTemplates[key])}>
              Reset template
            </Button>
            <Button disabled={busy} onClick={() => setReset(false)}>
              Keep my changes
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
