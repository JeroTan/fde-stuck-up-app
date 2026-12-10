import { useCallback, useEffect, useMemo, useState } from "react";
import type { ManagerGroup, ResultsView, StuckResult, UploadSummary } from "@/packages/core/types";
import { api, ApiProblem } from "@/lib/api";
import { copyText } from "@/lib/clipboard";
import { formatDate } from "@/lib/format";
import { buttonVariants, Button } from "@/components/ui/button";
import { SeverityLegend } from "@/components/Severity";
import { EmailDraftDialog, type DraftTarget } from "./EmailDraftDialog";
import { ResultsTable, detailsText, groupAnchor, type RowHandlers } from "./ResultsTable";

type Load = { kind: "loading" } | { kind: "ready"; view: ResultsView } | { kind: "problem"; message: string };

function readUploadParam() {
  return new URLSearchParams(window.location.search).get("upload");
}

export default function ResultsPage() {
  const [uploads, setUploads] = useState<UploadSummary[] | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [load, setLoad] = useState<Load>({ kind: "loading" });
  const [draft, setDraft] = useState<DraftTarget | null>(null);
  const [announce, setAnnounce] = useState("");

  useEffect(() => {
    api
      .listUploads()
      .then((list) => {
        setUploads(list);
        const wanted = readUploadParam();
        setSelected(list.find((u) => u.id === wanted)?.id ?? list[0]?.id ?? null);
      })
      .catch((e) => setLoad({ kind: "problem", message: e instanceof ApiProblem ? e.message : "We couldn't load these results. Try again." }));
  }, []);

  const fetchResults = useCallback(async (id: string) => {
    setLoad({ kind: "loading" });
    try {
      setLoad({ kind: "ready", view: await api.getResults(id) });
    } catch (e) {
      setLoad({ kind: "problem", message: e instanceof ApiProblem ? e.message : "We couldn't load these results. Try again." });
    }
  }, []);

  useEffect(() => {
    if (selected) void fetchResults(selected);
  }, [selected, fetchResults]);

  const managerOrder = useMemo(() => (load.kind === "ready" ? load.view.groups.map((g) => g.manager) : []), [load]);

  const handlers: RowHandlers = {
    draftCandidate: (r: StuckResult) =>
      selected && setDraft({ uploadId: selected, request: { kind: "candidate", applicationId: r.applicationId }, title: `Email to ${r.candidateName}` }),
    copyDetails: async (r: StuckResult) => {
      if (await copyText(detailsText(r))) setAnnounce(`Copied ${r.candidateName}'s details`);
    },
    showInList: (r: StuckResult) => {
      const el = document.getElementById(groupAnchor(r.manager));
      el?.scrollIntoView({ behavior: "smooth", block: "start" });
      el?.focus({ preventScroll: true });
    },
  };

  const draftSummary = (g: ManagerGroup) =>
    selected && setDraft({ uploadId: selected, request: { kind: "manager_summary", manager: g.manager }, managerOrder, title: `Summary for ${g.manager}` });

  if (uploads !== null && uploads.length === 0) {
    return (
      <div className="space-y-4">
        <p>Upload an export to see who is stuck.</p>
        <a href="/" className={buttonVariants({ variant: "primary" })}>
          Go to Upload
        </a>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <p className="sr-only" role="status" aria-live="polite">
        {announce}
      </p>
      <div className="flex flex-wrap items-end justify-between gap-4">
        {uploads && uploads.length > 0 ? (
          <div className="flex min-w-0 flex-col gap-1.5">
            <label htmlFor="upload-picker" className="text-label font-medium">
              Upload
            </label>
            <select
              id="upload-picker"
              value={selected ?? ""}
              onChange={(e) => {
                setSelected(e.target.value);
                const url = new URL(window.location.href);
                url.searchParams.set("upload", e.target.value);
                window.history.replaceState(null, "", url);
              }}
              className="min-h-11 max-w-full rounded-control border border-edge bg-canvas px-3"
            >
              {uploads.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.fileName}, as of {formatDate(u.asOfDate)}
                </option>
              ))}
            </select>
          </div>
        ) : null}
        <SeverityLegend />
      </div>

      {load.kind === "loading" ? (
        <p className="text-ink-muted">Working out who is stuck…</p>
      ) : load.kind === "problem" ? (
        <p className="flex flex-wrap items-center gap-3">
          {load.message}
          <Button onClick={() => selected && fetchResults(selected)}>Try again</Button>
        </p>
      ) : load.view.groups.length === 0 ? (
        <p>
          Nobody is stuck as of {formatDate(load.view.upload.asOfDate)}. Every active application is within its time limit.
        </p>
      ) : (
        <ResultsTable groups={load.view.groups} onDraftSummary={draftSummary} handlers={handlers} />
      )}

      <EmailDraftDialog target={draft} onClose={() => setDraft(null)} />
    </div>
  );
}
