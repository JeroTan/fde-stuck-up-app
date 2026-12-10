import type { ManagerGroup, StuckResult } from "@/packages/core/types";
import { formatDate, plural } from "@/lib/format";
import { slug } from "@/lib/clipboard";
import { Button } from "@/components/ui/button";
import { RowContextMenu, RowMenuButton, type MenuAction } from "@/components/ui/menu";
import { FlagLabel, OverdueValue } from "@/components/Severity";

export interface RowHandlers {
  draftCandidate: (r: StuckResult) => void;
  copyDetails: (r: StuckResult) => void;
  showInList: (r: StuckResult) => void;
}

const CHECK_DATE = "Check the status date in your hiring system";

export function groupAnchor(manager: string) {
  return `group-${slug(manager)}`;
}

export function ResultsTable({
  groups,
  onDraftSummary,
  handlers,
}: {
  groups: ManagerGroup[];
  onDraftSummary: (g: ManagerGroup) => void;
  handlers: RowHandlers;
}) {
  return (
    <div className="space-y-8">
      {groups.map((g) => (
        <section key={g.manager} id={groupAnchor(g.manager)} tabIndex={-1} aria-labelledby={`${groupAnchor(g.manager)}-h`} className="scroll-mt-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 id={`${groupAnchor(g.manager)}-h`} className="text-section font-semibold">
                {g.manager}
              </h2>
              <p className="text-label text-ink-muted tabular">
                {g.stuck.length} stuck
                {g.actionNeeded.length > 0 ? ` · ${g.actionNeeded.length} need action` : ""}
              </p>
            </div>
            <Button onClick={() => onDraftSummary(g)}>Draft summary</Button>
          </div>
          <div className="relative min-[900px]:overflow-x-auto">
          <table className="w-full border-collapse text-left max-[899px]:block">
            <caption className="sr-only">Stuck applications for {g.manager}, most overdue first</caption>
            <thead className="max-[899px]:sr-only">
              <tr className="border-y border-line bg-surface text-label text-ink-muted">
                <th scope="col" className="px-3 py-2.5 font-medium min-[900px]:pl-4">Candidate</th>
                <th scope="col" className="px-3 py-2.5 font-medium">Days overdue</th>
                <th scope="col" className="px-3 py-2.5 font-medium">Stuck reason</th>
                <th scope="col" className="px-3 py-2.5 font-medium">Next action</th>
                <th scope="col" className="px-3 py-2.5 font-medium">Status</th>
                <th scope="col" className="px-3 py-2.5 font-medium">Days stuck</th>
                <th scope="col" className="px-3 py-2.5 font-medium">Job title</th>
                <th scope="col" className="px-3 py-2.5 font-medium">Score</th>
                <th scope="col" className="px-3 py-2.5 font-medium">Note</th>
                <th scope="col" className="px-2 py-2.5">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="max-[899px]:block max-[899px]:space-y-3">
              {g.actionNeeded.map((r) => (
                <Row key={r.applicationId} r={r} handlers={handlers} />
              ))}
              {g.stuck.map((r) => (
                <Row key={r.applicationId} r={r} handlers={handlers} />
              ))}
            </tbody>
          </table>
          </div>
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

function Row({ r, handlers }: { r: StuckResult; handlers: RowHandlers }) {
  const actions = rowActions(r, handlers);
  const flagged = r.flags.length > 0;
  return (
    <RowContextMenu actions={actions}>
      <tr
        data-testid="result-row"
        className="border-b border-line hover:bg-surface/60 max-[899px]:relative max-[899px]:block max-[899px]:rounded-card max-[899px]:border max-[899px]:p-4 max-[899px]:pr-14"
      >
        <th scope="row" className={`${cell} font-semibold min-[900px]:pl-4 min-[900px]:whitespace-nowrap max-[899px]:text-section`}>
          {r.candidateName}
        </th>
        <td className={cell}>
          {flagged ? (
            <span className="flex flex-wrap gap-1">
              {r.flags.map((f) => (
                <FlagLabel key={f} flag={f} raw={r.rawStatusDate} />
              ))}
            </span>
          ) : (
            <OverdueValue daysStuck={r.daysStuck ?? 0} daysOverdue={r.daysOverdue ?? 0} threshold={r.threshold} severity={r.severity ?? 0} compact />
          )}
        </td>
        <td className={cell}>
          <span className={mobileLabel}>Stuck reason</span>
          {flagged ? "Need action" : r.reason}
        </td>
        <td className={cell}>
          <span className={mobileLabel}>Next action</span>
          {flagged ? CHECK_DATE : r.nextAction}
        </td>
        <td className={cell}>
          <span className={mobileLabel}>Status</span>
          {r.status}
        </td>
        <td className={`${cell} tabular whitespace-nowrap ${r.daysStuck === null ? emptyOnPhone : ""}`}>
          <span className={mobileLabel}>Days stuck</span>
          {r.daysStuck === null ? "" : plural(r.daysStuck, "day", "days")}
        </td>
        <td className={cell}>
          <span className={mobileLabel}>Job title</span>
          {r.jobTitle}
        </td>
        <td className={`${cell} tabular ${r.assessmentScore === null ? emptyOnPhone : ""}`}>
          <span className={mobileLabel}>Score</span>
          {r.assessmentScore ?? ""}
        </td>
        <td className={`${cell} text-ink-muted ${r.note ? "" : emptyOnPhone}`}>{r.note}</td>
        <td className="px-2 py-2 align-middle max-[899px]:absolute max-[899px]:right-2 max-[899px]:top-2 max-[899px]:block">
          <RowMenuButton label={`More actions for ${r.candidateName}`} actions={actions} />
        </td>
      </tr>
    </RowContextMenu>
  );
}

export function detailsText(r: StuckResult) {
  const since = r.statusDate ? ` since ${formatDate(r.statusDate)}` : "";
  const overdue = r.daysOverdue !== null && r.daysOverdue > 0 ? ` · ${plural(r.daysOverdue, "day", "days")} overdue` : "";
  return [r.candidateName, r.email, r.jobTitle].filter(Boolean).join(" · ") + ` · ${r.status}${since}${overdue}`;
}
