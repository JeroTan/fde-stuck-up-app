import { Sheet, SheetTrigger, SheetContent, SheetTitle, SheetDescription, SheetClose } from "@/components/ui/sheet";
import { XIcon as X } from "@phosphor-icons/react";
import { useState } from "react";
import type { ManagerGroup, ResultsView, StuckResult } from "@/packages/core/types";
import { formatDate, plural } from "@/lib/format";
import { severityColor, severityTint } from "@/lib/severity";
import { Button } from "@/components/ui/button";
import { FlagLabel } from "@/components/Severity";
import { RowMenuButton, RowContextMenu } from "@/components/RowMenu";
import { rowActions, type RowHandlers } from "./ResultsTable";

function InitialsStack({ group }: { group: ManagerGroup }) {
  const rows = [...group.actionNeeded, ...group.stuck, ...group.onTrack];
  const visible = rows.length > 8 ? rows.slice(0, 7) : rows;
  // 40px circles overlapping 12px; the left padding centers each initial in the part left uncovered.
  const circle = "grid size-10 shrink-0 place-items-center rounded-full border-2 text-label font-semibold text-ink ring-2 ring-canvas not-first:-ml-3 not-first:pl-3 whitespace-nowrap";

  return (
    <span aria-hidden="true" className="isolate my-3 flex">
      {visible.map((row, i) => {
        const words = row.candidateName.trim().split(/\s+/);
        const flagged = row.flags.length > 0;
        const severity = flagged ? 2 : row.severity ?? 0;
        return (
          <span
            key={row.applicationId}
            className={circle + (flagged ? " border-dashed" : "")}
            style={{
              zIndex: visible.length - i,
              background: severityTint(severity),
              borderColor: severityColor(severity),
            }}
          >
            {words[0]?.[0]}{words.length > 1 && words.at(-1)?.[0]}
          </span>
        );
      })}
      {rows.length > visible.length && (
        <span className={circle + " border-edge bg-surface tracking-tight"}>+{rows.length - visible.length}</span>
      )}
    </span>
  );
}

function PanelRow({ row, handlers, max }: { row: StuckResult; handlers: RowHandlers; max: number }) {
  const actions = rowActions(row, handlers);
  return (
    <RowContextMenu actions={actions}>
      <li className="flex items-center gap-2 border-b border-line py-2">
        <button className="min-h-11 min-w-0 flex-1 text-left break-words" aria-haspopup="dialog" onClick={() => handlers.openDetails(row)}>
          {row.candidateName} · {row.jobTitle}
          {row.reason && " · " + plural(row.daysOverdue!, "day", "days") + " overdue"}
          {row.reason && (
            <span
              aria-hidden="true"
              className="mt-1 block h-1.5 rounded-full"
              style={{ width: (100 * row.daysOverdue!) / max + "%", background: severityColor(row.severity!) }}
            />
          )}
          {row.flags.map((flag) => (
            <span className="block" key={flag}>
              <FlagLabel flag={flag} raw={row.rawStatusDate} />
            </span>
          ))}
        </button>
        <RowMenuButton label={`More actions for ${row.candidateName}`} actions={actions} />
      </li>
    </RowContextMenu>
  );
}

export function ManagerCards({
  view,
  handlers,
  onDraftSummary,
  announce,
}: {
  announce: string;
  view: ResultsView;
  handlers: RowHandlers;
  onDraftSummary: (g: ManagerGroup) => void;
}) {
  const [manager, setManager] = useState<string | null>(null);
  return (
    <div className="grid gap-4 min-[900px]:grid-cols-2 min-[1100px]:grid-cols-3">
      {view.groups
        .toSorted((a, b) => b.stuck.length - a.stuck.length)
        .map((g) => {
          const counts = g.stuck.length + " stuck of " + g.activeCount + " active";
          const worst = g.stuck[0];
          const rows = (list: StuckResult[]) => (
            <ul>
              {list.map((row) => (
                <PanelRow key={row.applicationId} row={row} handlers={handlers} max={g.stuck[0]?.daysOverdue ?? 1} />
              ))}
            </ul>
          );
          return (
            <Sheet
              key={g.manager}
              open={manager === g.manager}
              onOpenChange={(open) => setManager(open ? g.manager : null)}
            >
              <div className="relative isolate mb-3 grid min-w-0">
                {g.stuck.length >= 6 && (
                  <div aria-hidden="true" className="absolute inset-x-4 inset-y-0 translate-y-3 rounded-card border border-line bg-canvas" />
                )}
                {g.stuck.length > 0 && (
                  <div aria-hidden="true" className="absolute inset-x-2 inset-y-0 translate-y-1.5 rounded-card border border-line bg-canvas" />
                )}
                <SheetTrigger
                  aria-label={g.manager + ", " + counts + ". Open list."}
                  className="relative flex min-w-0 flex-col items-start rounded-card border border-line bg-canvas p-5 text-left wrap-anywhere hover:-translate-y-0.5 hover:shadow-menu focus-visible:-translate-y-0.5 focus-visible:shadow-menu motion-safe:transition-[translate,box-shadow]"
                >
                  <span className="text-section font-semibold">{g.manager}</span>
                  <span className="text-ink-muted">{counts}</span>
                  <InitialsStack group={g} />
                  <span className="text-label text-ink-muted">
                    {worst ? `Most overdue: ${worst.candidateName}, ${plural(worst.daysOverdue!, "day", "days")}` : "Everyone is on track"}
                    {g.actionNeeded.length > 0 && <> <span className="whitespace-nowrap">· {g.actionNeeded.length} need action</span></>}
                  </span>
                </SheetTrigger>
              </div>
              <SheetContent showCloseButton={false} className="manager-sheet block w-full overflow-auto border-0 p-5 shadow-float sm:max-w-none min-[900px]:w-[480px]">
                <p className="sr-only" role="status">
                  {announce}
                </p>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <SheetTitle className="text-page font-semibold">{g.manager}</SheetTitle>
                    <SheetDescription className="text-body text-ink-muted">
                      {g.stuck.length} stuck · {g.actionNeeded.length} need action · as of{" "}
                      {formatDate(view.upload.asOfDate)}
                    </SheetDescription>
                  </div>
                  <SheetClose asChild>
                    <Button size="icon" variant="quiet" aria-label="Close list">
                      <X aria-hidden="true" />
                    </Button>
                  </SheetClose>
                </div>
                <Button className="my-5" variant="primary" onClick={() => onDraftSummary(g)}>
                  Draft summary
                </Button>
                <section>
                  <h3 className="text-section font-semibold">Need action</h3>
                  {g.actionNeeded.length ? rows(g.actionNeeded) : <p>None</p>}
                </section>
                <section className="my-6">
                  <h3 className="text-section font-semibold">Stuck, most overdue first</h3>
                  {g.stuck.length ? rows(g.stuck) : <p>None</p>}
                </section>
                <details>
                  <summary className="min-h-11 py-2 font-semibold">On track ({g.onTrack.length})</summary>
                  {rows(g.onTrack)}
                </details>
              </SheetContent>
            </Sheet>
          );
        })}
    </div>
  );
}
