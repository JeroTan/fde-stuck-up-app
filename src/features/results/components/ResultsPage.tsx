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

type Load =
  { kind: "loading" } | { kind: "ready"; mode: string; view: ResultsView } | { kind: "problem"; message: string };

function readUploadParam() {
  return new URLSearchParams(window.location.search).get("upload");
}

export default function ResultsPage() {
  const [uploads, setUploads] = useState<UploadSummary[] | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [load, setLoad] = useState<Load>({ kind: "loading" });
  const [draft, setDraft] = useState<DraftTarget | null>(null);
  const [details, setDetails] = useState<StuckResult | null>(null);
  const [announce, setAnnounce] = useState("");

  const [mode, setMode] = useState("Table");
  const [focusManager, setFocusManager] = useState<string | null>(null);
  const [onTrackGroup, setOnTrackGroup] = useState<ManagerGroup | null>(null);
  const [listAttempt, retryList] = useState(0);
  const [revision, refresh] = useState(0);
  const currentUpload = uploads?.find((u) => u.id === selected);
  const manager = typeof window === "undefined" ? "" : new URLSearchParams(location.search).get("manager") ?? "";
  function changeView(value: string) {
    const url = new URL(window.location.href);
    if (value !== "Table") url.searchParams.set("view", value.toLowerCase());
    else url.searchParams.delete("view");
    window.history.replaceState(null, "", url);
    setOnTrackGroup(null);
    setMode(value);
  }

  useEffect(() => {
    const view = new URLSearchParams(location.search).get("view");
    setMode(view === "cards" ? "Cards" : view === "bubbles" ? "Bubbles" : "Table");
    setLoad({ kind: "loading" });
    api
      .listUploads()
      .then((list) => {
        setUploads(list);
        const wanted = readUploadParam();
        setSelected((previous) => list.find((u) => u.id === (previous ?? wanted))?.id ?? list[0]?.id ?? null);
      })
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
      .getResults(selected, {
        includeOnTrack: mode !== "Table",
        manager: mode === "Bubbles" ? undefined : manager || undefined,
      })
      .then((view) => {
        if (live) setLoad({ kind: "ready", mode, view });
      })
      .catch(() => live && setLoad({ kind: "problem", message: "We couldn't load these results. Try again." }));
    return () => {
      live = false;
    };
  }, [selected, mode, revision, manager]);

  useEffect(() => {
    if (mode !== "Table" || load.kind !== "ready" || load.mode !== mode || !focusManager) return;
    const el = document.getElementById(groupAnchor(focusManager));
    if (el) {
      el.focus();
      setFocusManager(null);
    }
  }, [focusManager, mode, load]);

  const managerOrder = useMemo(() => {
    if (load.kind !== "ready") return [];
    const groups =
      mode === "Cards" ? load.view.groups.toSorted((a, b) => b.stuck.length - a.stuck.length) : load.view.groups;
    return groups.map((g) => g.manager);
  }, [load, mode]);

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
      if (mode !== "Table") {
        changeView("Table");
        const group = load.kind === "ready" && load.view.groups.find((g) => g.manager === r.manager);
        if (group && !group.stuck.length && !group.actionNeeded.length) setOnTrackGroup(group);
      }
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
        {announce}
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
              onChange={(e) => {
                setOnTrackGroup(null);
                setSelected(e.target.value);
                const url = new URL(window.location.href);
                url.searchParams.set("upload", e.target.value);
                window.history.replaceState(null, "", url);
              }}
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
          setOnTrackGroup(null);
          refresh((n) => n + 1);
        }} />}
        <SeverityLegend />
      </div>

      <Tabs value={mode} onValueChange={changeView}>
        <TabList labels={["Table", "Cards", "Bubbles"]} name="Results view" />
        <TabsContent key={mode} value={mode} className="pt-5">
          {load.kind === "loading" || (load.kind === "ready" && load.mode !== mode) ? (
            <p className="text-ink-muted">Working out who is stuck…</p>
          ) : load.kind === "problem" ? (
            <p className="flex flex-wrap items-center gap-3">
              {load.message}
              <Button onClick={() => selected ? refresh((n) => n + 1) : retryList((n) => n + 1)}>Try again</Button>
            </p>
          ) : mode === "Bubbles" ? (
            <BubblesView groups={load.view.groups} handlers={handlers} />
          ) : manager && !load.view.groups.length && !onTrackGroup ? (
            <p className="flex flex-wrap items-center gap-3">
              No stuck candidates match this filter.
              <Button onClick={() => {
                const url = new URL(location.href);
                url.searchParams.delete("manager");
                window.history.replaceState(null, "", url);
                refresh((n) => n + 1);
              }}>Show all</Button>
            </p>
          ) : load.view.groups.length === 0 && !onTrackGroup ? (
            <p>
              Nobody is stuck as of {formatDate(load.view.upload.asOfDate)}. Every active application is within its time
              limit.
            </p>
          ) : mode === "Cards" ? (
            <ManagerCards announce={announce} view={load.view} handlers={handlers} onDraftSummary={draftSummary} />
          ) : (
            <ResultsTable groups={onTrackGroup ? [...load.view.groups, onTrackGroup] : load.view.groups} onDraftSummary={draftSummary} handlers={handlers} />
          )}
        </TabsContent>
      </Tabs>
      {details && <ApplicationDetails row={details} close={() => setDetails(null)} />}
      <EmailDraftDialog target={draft} onClose={() => setDraft(null)} />
    </div>
  );
}
