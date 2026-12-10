import { Table, TableHeader, TableHead, TableRow, TableCell, TableBody, TableCaption } from "@/components/ui/table";
import type { ManagerGroup, StuckResult } from "@/packages/core/types";
import { formatDate, plural } from "@/lib/format";
import { slug } from "@/lib/clipboard";
import { Button } from "@/components/ui/button";
import { RowContextMenu, RowMenuButton, type MenuAction } from "@/components/RowMenu";
import { FlagLabel, OverdueValue } from "@/components/Severity";

import { ArrowDownIcon, ArrowUpIcon, ArrowsDownUpIcon } from "@phosphor-icons/react";
import { columns, type FilteredGroup, type ResultsState, type SortColumn } from "../filterResults";
import { updateAddress } from "../resultsAddress";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { extraDetails } from "@/packages/core/extra";

export interface RowHandlers {
  openDetails: (r: StuckResult) => void;
  draftCandidate: (r: StuckResult) => void;
  copyDetails: (r: StuckResult) => void;
  showInList: (r: StuckResult) => void;
}

const CHECK_DATE = "Check the status date in your hiring system";

export function groupAnchor(manager: string) {
  return `group-${slug(manager)}`;
}

export function ResultsTable({
  groups, state, filtered,
  onDraftSummary,
  handlers,
}: {
  groups: FilteredGroup[];
  state: ResultsState;
  filtered: boolean;
  onDraftSummary: (g: ManagerGroup) => void;
  handlers: RowHandlers;
}) {
  const flat = state.grouped === false;
  const visibleColumns = (Object.keys(columns) as SortColumn[]).filter(key => flat || key !== "manager");
  const sortBy = (key: SortColumn) => {
    if (state.sort !== key) updateAddress({ sort: key, direction: "desc" });
    else if (state.direction === "desc") updateAddress({ sort: key, direction: "asc" });
    else updateAddress({ sort: undefined, direction: undefined });
  };
  const sortDescription = (key: SortColumn) => state.sort === key
    ? (state.direction === "desc" ? "sorted high to low" : "sorted low to high") : undefined;
  return (
    <div className="space-y-8">
      <div className="min-[900px]:hidden">
        <DropdownMenu>
          <DropdownMenuTrigger asChild><Button>Sort by {columns[state.sort ?? "daysOverdue"]}</Button></DropdownMenuTrigger>
          <DropdownMenuContent>{visibleColumns.map(key => <DropdownMenuItem key={key} onSelect={() => sortBy(key)}
            aria-label={`Sort by ${columns[key]}`} aria-description={sortDescription(key)}>
            {columns[key]} {state.sort === key && (state.direction === "asc" ? "↑" : "↓")}
          </DropdownMenuItem>)}</DropdownMenuContent>
        </DropdownMenu>
      </div>
      {groups.map((g) => (
        <section key={g.manager} id={groupAnchor(g.manager)} tabIndex={-1} aria-labelledby={flat ? undefined : `${groupAnchor(g.manager)}-h`} className="scroll-mt-6">
          {!flat && <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 id={`${groupAnchor(g.manager)}-h`} className="text-section font-semibold">
                {g.manager}
              </h2>
              <p className="text-label text-ink-muted tabular">
                {g.stuck.length}{filtered && ` of ${g.totalStuck}`} stuck
                {filtered ? ` · ${g.actionNeeded.length} of ${g.totalAction} need action` : g.actionNeeded.length > 0 ? ` · ${g.actionNeeded.length} need action` : ""}
              </p>
            </div>
            <Button onClick={() => onDraftSummary(g)}>Draft summary</Button>
          </div>}
          <Table className="w-full border-collapse text-left max-[899px]:block">
            <TableCaption className="sr-only">{flat ? "Applications" : `Applications for ${g.manager}`}</TableCaption>
            <TableHeader className="max-[899px]:hidden">
              <TableRow className="border-y border-line bg-surface text-label text-ink-muted">
                {visibleColumns.map(key => {
                  const active = state.sort === key;
                  const Icon = active ? (state.direction === "asc" ? ArrowUpIcon : ArrowDownIcon) : ArrowsDownUpIcon;
                  return <TableHead key={key} scope="col" className="px-3 font-medium" aria-sort={active
                    ? (state.direction === "asc" ? "ascending" : "descending") : undefined}>
                    <button className="inline-flex min-h-11 items-center gap-1 text-left" onClick={() => sortBy(key)}
                      aria-label={`Sort by ${columns[key]}`} aria-description={sortDescription(key)}>
                      {columns[key]}<Icon className="size-3 shrink-0" aria-hidden="true" />
                    </button>
                  </TableHead>;
                })}
                <TableHead scope="col" className="px-2 py-2.5">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className="max-[899px]:block max-[899px]:space-y-3">
              {g.rows.map(r => <Row key={r.applicationId} r={r} handlers={handlers} flat={flat} />)}
            </TableBody>
          </Table>
        </section>
      ))}
    </div>
  );
}

const cell = "px-3 py-3 align-middle max-[899px]:block max-[899px]:px-0 max-[899px]:py-0.5";
const emptyOnPhone = "max-[899px]:hidden";
const mobileLabel = "min-[900px]:sr-only text-label text-ink-muted mr-2";

export function rowActions(r: StuckResult, handlers: RowHandlers): MenuAction[] {
  return [
    { label: "Draft email to candidate", onSelect: () => handlers.draftCandidate(r),
      disabledReason: !r.flags.length && !r.reason ? "Not stuck yet" : undefined },
    { label: "Copy candidate details", onSelect: () => handlers.copyDetails(r) },
    { label: "Show in manager's list", onSelect: () => handlers.showInList(r) },
  ];
}

function Row({ r, handlers, flat }: { r: StuckResult; handlers: RowHandlers; flat: boolean }) {
  const actions = rowActions(r, handlers);
  const flagged = r.flags.length > 0;
  return (
    <RowContextMenu actions={actions}>
      <TableRow
        onClick={e => {
          if (e.currentTarget.contains(e.target as Node) && !(e.target as Element).closest("button, [role=menuitem]")) {
            e.currentTarget.querySelector("button")?.focus();
            handlers.openDetails(r);
          }
        }}
        data-testid="result-row"
        className="border-b border-line hover:bg-surface/60 max-[899px]:relative max-[899px]:block max-[899px]:rounded-card max-[899px]:border max-[899px]:p-4 max-[899px]:pr-14"
      >
        <TableHead scope="row" className={`${cell} font-semibold min-[900px]:pl-4 min-[900px]:whitespace-nowrap max-[899px]:text-section`}>
          <button className="text-left hover:underline" aria-haspopup="dialog" onClick={() => handlers.openDetails(r)}>{r.candidateName}</button>
        </TableHead>
        <TableCell className={cell}>
          {flagged ? (
            <span className="flex flex-wrap gap-1">
              {r.flags.map((f) => (
                <FlagLabel key={f} flag={f} raw={r.rawStatusDate} />
              ))}
            </span>
          ) : !r.reason ? (
            <>On time · {r.threshold - (r.daysStuck ?? 0)} days left</>
          ) : (
            <OverdueValue daysStuck={r.daysStuck ?? 0} daysOverdue={r.daysOverdue ?? 0} threshold={r.threshold} severity={r.severity ?? 0} compact />
          )}
        </TableCell>
        <TableCell className={cell}>
          {(flagged || r.reason) && <span className={mobileLabel}>Stuck reason</span>}
          {flagged ? "Need action" : r.reason}
        </TableCell>
        <TableCell className={cell}>
          {(flagged || r.reason) && <span className={mobileLabel}>Next action</span>}
          {flagged ? CHECK_DATE : r.nextAction}
        </TableCell>
        <TableCell className={cell}>
          <span className={mobileLabel}>Status</span>
          {r.status}
        </TableCell>
        <TableCell className={`${cell} tabular whitespace-nowrap ${r.daysStuck === null ? emptyOnPhone : ""}`}>
          <span className={mobileLabel}>Days stuck</span>
          {r.daysStuck === null ? "" : plural(r.daysStuck, "day", "days")}
        </TableCell>
        <TableCell className={cell}>
          <span className={mobileLabel}>Job title</span>
          {r.jobTitle}
        </TableCell>
        {flat && <TableCell className={cell}><span className={mobileLabel}>Hiring manager</span>{r.manager}</TableCell>}
        <TableCell className={`${cell} tabular ${r.assessmentScore === null ? emptyOnPhone : ""}`}>
          <span className={mobileLabel}>Score</span>
          {r.assessmentScore ?? ""}
        </TableCell>
        <TableCell className={`${cell} text-ink-muted ${r.note ? "" : emptyOnPhone}`}>{r.note}</TableCell>
        <TableCell className="px-2 py-2 align-middle max-[899px]:absolute max-[899px]:right-2 max-[899px]:top-2 max-[899px]:block">
          <RowMenuButton label={`More actions for ${r.candidateName}`} actions={actions} />
        </TableCell>
      </TableRow>
    </RowContextMenu>
  );
}

export function detailsText(r: StuckResult) {
  const since = r.statusDate ? ` since ${formatDate(r.statusDate)}` : "";
  const overdue = r.daysOverdue !== null && r.daysOverdue > 0 ? ` · ${plural(r.daysOverdue, "day", "days")} overdue` : "";
  const extra = extraDetails(r.extra);
  return [r.candidateName, r.email, r.jobTitle].filter(Boolean).join(" · ") + ` · ${r.status}${since}${overdue}` + (extra ? "\n" + extra : "");
}
