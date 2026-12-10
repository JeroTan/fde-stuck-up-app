import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { useEffect, useMemo, useState } from "react";
import type { ManagerGroup, ResultsView, StuckResult, UploadSummary } from "@/packages/core/types";
import { AsOfDate } from "@/components/AsOfDate";
import { api } from "@/lib/api";
import { copyText } from "@/lib/clipboard";
import { formatDate } from "@/lib/format";
import { buttonVariants, Button } from "@/components/ui/button";
import { SeverityLegend } from "@/components/Severity";
import { EmailDraftDialog, type DraftTarget } from "./EmailDraftDialog";
import { ResultsTable, detailsText, groupAnchor, type RowHandlers } from "./ResultsTable";

import { Tabs, TabsContent } from "@/components/ui/tabs";
import { TabList } from "@/components/TabList";
import { ManagerCards } from "./ManagerCards";

import { ApplicationDetails } from "./ApplicationDetails";
import { BubblesView } from "./BubblesView";

import { filterResults } from "../filterResults";
import { useResultsAddress, updateAddress, clearFilters } from "../resultsAddress";
import { ResultsToolbar, filterChips } from "./ResultsToolbar";

type Load =
  { kind: "loading" } | { kind: "ready"; selected: string; includeOnTrack: boolean; view: ResultsView } | { kind: "problem"; message: string };

export default function ResultsPage() {
  const [uploads, setUploads] = useState<UploadSummary[] | null>(null);
  const { mode, upload, state } = useResultsAddress();
  const selected = uploads?.find(u => u.id === upload)?.id ?? uploads?.[0]?.id;
  const table = mode === "Table";
  const showOnTime = state.onTime ?? !table;
  const includeOnTrack = !table || showOnTime;
  const [load, setLoad] = useState<Load>({ kind: "loading" });
  const [draft, setDraft] = useState<DraftTarget | null>(null);
  const [details, setDetails] = useState<StuckResult | null>(null);
  const [announce, setAnnounce] = useState("");

  const [focusManager, setFocusManager] = useState<string | null>(null);
  const [listAttempt, retryList] = useState(0);
  const [revision, refresh] = useState(0);
  const currentUpload = uploads?.find((u) => u.id === selected);
  function changeView(value: string) {
    updateAddress({ view: value === "Table" ? undefined : value.toLowerCase() });
  }

  useEffect(() => {
    setLoad({ kind: "loading" });
    api
      .listUploads()
      .then(setUploads)
      .catch(() =>
        setLoad({
          kind: "problem",
          message: "We couldn't load these results. Try again.",
        }),
      );
  }, [listAttempt]);

  useEffect(() => {
    if (!selected) return;
    let live = true;
    setLoad({ kind: "loading" });
    api
      .getResults(selected, { includeOnTrack })
      .then((view) => {
        if (live) setLoad({ kind: "ready", selected, includeOnTrack, view });
      })
      .catch(() => live && setLoad({ kind: "problem", message: "We couldn't load these results. Try again." }));
    return () => {
      live = false;
    };
  }, [selected, includeOnTrack, revision]);

  useEffect(() => {
    if (mode !== "Table" || load.kind !== "ready" || !focusManager) return;
    const el = document.getElementById(groupAnchor(focusManager));
    if (el) {
      el.focus();
      setFocusManager(null);
    }
  }, [focusManager, mode, load]);

  const view = load.kind === "ready" && load.selected === selected && load.includeOnTrack === includeOnTrack ? load.view : null;
  const result = useMemo(() => filterResults(view?.groups ?? [], {
    ...state, onTime: showOnTime, grouped: !table || state.grouped,
    sort: table ? state.sort : undefined, direction: table ? state.direction : undefined,
  }), [view, state, table, showOnTime]);
  const chips = filterChips(state, table);
  const filtered = chips.length > 0;
  const noMatches = !!view && filtered && !result.count;
  const managerOrder = (mode === "Cards" ? result.groups.toSorted((a, b) => b.stuck.length - a.stuck.length) : result.groups)
    .map(g => g.manager);

  const handlers: RowHandlers = {
    openDetails: setDetails,
    draftCandidate: (r: StuckResult) =>
      selected &&
      setDraft({
        uploadId: selected,
        request: { kind: "candidate", applicationId: r.applicationId },
        title: `Email to ${r.candidateName}`,
      }),
    copyDetails: async (r: StuckResult) => {
      if (await copyText(detailsText(r))) setAnnounce(`Copied ${r.candidateName}'s details`);
    },
    showInList: (r: StuckResult) => {
      updateAddress({ view: undefined, grouped: undefined, ...(!r.reason && !r.flags.length ? { onTime: true } : {}) });
      setFocusManager(r.manager);
    },
  };

  const draftSummary = (g: ManagerGroup) =>
    selected &&
    setDraft({
      uploadId: selected,
      request: { kind: "manager_summary", manager: g.manager },
      managerOrder,
      title: `Summary for ${g.manager}`,
    });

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
        {announce} {view && `${result.count} ${result.count === 1 ? "application" : "applications"}`}
      </p>
      <div className="flex flex-wrap items-end justify-between gap-4">
        {uploads && uploads.length > 0 ? (
          <div className="flex min-w-0 max-w-full flex-auto basis-64 flex-col gap-1.5">
            <Label htmlFor="upload-picker" className="text-label font-medium">
              Upload
            </Label>
            <NativeSelect
              id="upload-picker"
              value={selected ?? ""}
              onChange={e => updateAddress({ upload: e.target.value })}
              className="max-w-full"
            >
              {uploads.map((u) => (
                <NativeSelectOption key={u.id} value={u.id}>
                  {u.fileName}, as of {formatDate(u.asOfDate)}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </div>
        ) : null}
        {currentUpload && <AsOfDate key={currentUpload.id} upload={currentUpload} onChanged={(updated) => {
          setUploads((list) => list?.map((u) => u.id === updated.id ? updated : u) ?? null);
          setAnnounce(`As of ${formatDate(updated.asOfDate)}.`);
          refresh((n) => n + 1);
        }} />}
        <SeverityLegend />
      </div>

      <Tabs value={mode} onValueChange={changeView}>
        <TabList labels={["Table", "Cards", "Bubbles"]} name="Results view" />
        {selected && <ResultsToolbar groups={view?.groups ?? []} state={state} table={table} chips={chips} noMatches={noMatches} />}
        <TabsContent key={mode} value={mode} className="pt-5">
          {load.kind === "problem" ? (
            <p className="flex flex-wrap items-center gap-3">
              {load.message}
              <Button onClick={() => selected ? refresh((n) => n + 1) : retryList((n) => n + 1)}>Try again</Button>
            </p>
          ) : !view ? (
            <p className="text-ink-muted">Working out who is stuck…</p>
          ) : noMatches ? (
            <div className="flex flex-wrap items-center gap-3">
              <p>Nothing matches your search or filters.</p>
              <Button onClick={clearFilters}>Clear all</Button>
            </div>
          ) : mode === "Bubbles" ? (
            <BubblesView groups={result.groups} handlers={handlers} />
          ) : !result.count ? (
            <p>
              Nobody is stuck as of {formatDate(view.upload.asOfDate)}. Every active application is within its time
              limit.
            </p>
          ) : mode === "Cards" ? (
            <ManagerCards announce={announce} view={{ ...view, groups: result.groups }} handlers={handlers} onDraftSummary={draftSummary} />
          ) : (
            <ResultsTable groups={result.groups} state={state} filtered={filtered} onDraftSummary={draftSummary} handlers={handlers} />
          )}
        </TabsContent>
      </Tabs>
      {details && <ApplicationDetails row={details} close={() => setDetails(null)} />}
      <EmailDraftDialog target={draft} onClose={() => setDraft(null)} />
    </div>
  );
}
