import { Dialog } from "radix-ui";
import { XIcon as X } from "@phosphor-icons/react";
import { useState } from "react";
import type { ManagerGroup, ResultsView, StuckResult } from "@/packages/core/types";
import { formatDate, plural } from "@/lib/format";
import { severityColor, severityTint } from "@/lib/severity";
import { Button } from "@/components/ui/button";
import { FlagLabel } from "@/components/Severity";
import { RowMenuButton, RowContextMenu } from "@/components/ui/menu";
import { rowActions, type RowHandlers } from "./ResultsTable";

function Ring({ group }: { group: ManagerGroup }) {
  const rows = [...group.stuck, ...group.actionNeeded, ...group.onTrack];
  const dots: (StuckResult | null)[] = rows.length > 24 ? [...rows.slice(0, 23), null] : rows;
  return (
    <span
      aria-hidden="true"
      className="relative mx-auto mt-4 grid aspect-square w-full max-w-64 place-content-center text-center"
    >
      <span className="text-page font-semibold tabular">{group.stuck.length}</span>
      <span className="text-label">stuck</span>
      {dots.map((r, i) => {
        const outerCount = dots.length > 19 ? 16 : dots.length;
        const inner = i >= outerCount;
        const position = inner ? (i - outerCount) / (dots.length - outerCount) : i / outerCount;
        const angle = position * Math.PI * 2 - Math.PI / 2;
        const radius = inner ? 30 : 50;
        const severity = r?.severity ?? 2;
        const name = r
          ? [
              r.candidateName,
              r.flags.join(", ") || (r.reason ? plural(r.daysOverdue!, "day", "days") + " overdue" : "On track"),
            ].join(", ")
          : rows.length - 23 + " more applications";
        const words = r?.candidateName.trim().split(/\s+/) ?? [];
        return (
          <span
            key={r?.applicationId ?? "more"}
            role="img"
            aria-label={name}
            title={name}
            className={
              "absolute grid size-7 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 text-label font-semibold text-ink " +
              (r?.flags.length ? "outline outline-offset-1 outline-sev-2" : "")
            }
            style={{
              left: `calc(${50 + radius * Math.cos(angle)}% - ${14 * Math.cos(angle)}px)`,
              top: `calc(${50 + radius * Math.sin(angle)}% - ${14 * Math.sin(angle)}px)`,
              background: r ? severityTint(severity) : "var(--color-surface)",
              borderColor: r ? severityColor(severity) : "var(--color-edge)",
            }}
          >
            {r ? (words[0]?.[0] ?? "") + (words.length > 1 ? words.at(-1)?.[0] : "") : "+" + (rows.length - 23)}
          </span>
        );
      })}
    </span>
  );
}

function PanelRow({ row, handlers, max }: { row: StuckResult; handlers: RowHandlers; max: number }) {
  const actions = rowActions(row, handlers);
  return (
    <RowContextMenu actions={actions}>
      <li className="flex items-center gap-2 border-b border-line py-2">
        <div className="min-w-0 flex-1 break-words">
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
            <div key={flag}>
              <FlagLabel flag={flag} raw={row.rawStatusDate} />
            </div>
          ))}
        </div>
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
          const rows = (list: StuckResult[]) => (
            <ul>
              {list.map((row) => (
                <PanelRow key={row.applicationId} row={row} handlers={handlers} max={g.stuck[0]?.daysOverdue ?? 1} />
              ))}
            </ul>
          );
          return (
            <Dialog.Root
              key={g.manager}
              open={manager === g.manager}
              onOpenChange={(open) => setManager(open ? g.manager : null)}
            >
              <Dialog.Trigger
                aria-label={g.manager + ", " + counts + ". Open list."}
                className="min-w-0 rounded-card border border-line bg-canvas p-5 text-left hover:shadow-menu"
              >
                <span className="block break-words text-section font-semibold">{g.manager}</span>
                <span className="text-ink-muted">{counts}</span>
                <Ring group={g} />
              </Dialog.Trigger>
              <Dialog.Portal>
                <Dialog.Overlay className="fixed inset-0 z-40 bg-ink/30" />
                <Dialog.Content className="manager-sheet fixed inset-y-0 right-0 z-50 w-full overflow-auto bg-canvas p-5 shadow-float min-[900px]:w-[480px]">
                  <p className="sr-only" role="status">
                    {announce}
                  </p>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <Dialog.Title className="text-page font-semibold">{g.manager}</Dialog.Title>
                      <Dialog.Description className="text-ink-muted">
                        {g.stuck.length} stuck · {g.actionNeeded.length} need action · as of{" "}
                        {formatDate(view.upload.asOfDate)}
                      </Dialog.Description>
                    </div>
                    <Dialog.Close asChild>
                      <Button size="icon" variant="quiet" aria-label="Close list">
                        <X aria-hidden="true" />
                      </Button>
                    </Dialog.Close>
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
                </Dialog.Content>
              </Dialog.Portal>
            </Dialog.Root>
          );
        })}
    </div>
  );
}
