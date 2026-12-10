import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { WarningCircleIcon } from "@phosphor-icons/react";
import type { ManagerGroup, StuckResult } from "@/packages/core/types";
import { plural } from "@/lib/format";
import { severityColor, severityTint } from "@/lib/severity";
import { FlagLabel, OverdueValue } from "@/components/Severity";
import { RowContextMenu } from "@/components/ui/menu";
import { rowActions, type RowHandlers } from "./ResultsTable";
import { layoutBubbles, type Bubble } from "./bubbleLayout";

function status(row: StuckResult) {
  if (row.flags.length)
    return row.flags
      .map((flag) => (flag === "Unreadable date" ? flag + ': "' + row.rawStatusDate + '"' : flag))
      .join(", ");
  return row.reason ? plural(row.daysOverdue!, "day", "days") + " overdue" : "On track";
}

function openBubbleMenu(circle: SVGCircleElement) {
  circle.focus();
  const rect = circle.getBoundingClientRect();
  circle.dispatchEvent(
    new MouseEvent("contextmenu", {
      bubbles: true,
      cancelable: true,
      clientX: rect.x + rect.width / 2,
      clientY: rect.y + rect.height / 2,
    }),
  );
}

function BubbleChart({
  rows,
  summary,
  handlers,
}: {
  rows: StuckResult[];
  summary: string;
  handlers: RowHandlers;
}) {
  const chart = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [nodes, setNodes] = useState<Bubble[]>([]);
  const [hover, setHover] = useState<string | null>(null);
  const [focus, setFocus] = useState<string | null>(null);
  const active = nodes.find((n) => n.row.applicationId === (hover ?? focus));

  useLayoutEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setSize({ width, height });
    });
    observer.observe(chart.current!);
    return () => observer.disconnect();
  }, []);
  useLayoutEffect(() => {
    if (!size.width || !size.height) return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const start = () => layoutBubbles(rows, size.width, size.height, media.matches, setNodes);
    let stop = start();
    const restart = () => {
      stop();
      stop = start();
    };
    media.addEventListener("change", restart);
    return () => {
      stop();
      media.removeEventListener("change", restart);
    };
  }, [rows, size]);

  return (
    <div
      ref={chart}
      className="relative h-[420px] min-w-0 rounded-control border border-line min-[900px]:h-[520px]"
    >
      <svg
        role="group"
        aria-label={"Bubble chart of " + summary.replace(" · ", ", ")}
        className="block size-full"
        viewBox={size.width ? `0 0 ${size.width} ${size.height}` : undefined}
      >
        {nodes.map(({ row, severity, x, y, radius }) => {
          const flagged = row.flags.length > 0;
          const words = row.candidateName.trim().split(/\s+/);
          const initials = words[0][0] + (words.length > 1 ? words.at(-1)![0] : "");
          const label = status(row);
          const iconSize = Math.min(radius, 12);
          return (
            <g key={row.applicationId} transform={`translate(${x} ${y})`}>
              <RowContextMenu actions={rowActions(row, handlers)}>
                <circle
                  r={radius}
                  role="button"
                  tabIndex={0}
                  aria-haspopup="menu"
                  aria-label={[
                    row.candidateName,
                    row.jobTitle,
                    label === "On track" ? "on track" : label,
                  ].join(", ")}
                  aria-describedby={active?.row === row ? "bubble-tooltip" : undefined}
                  fill={severityTint(severity)}
                  stroke={severityColor(severity)}
                  strokeWidth={2}
                  strokeDasharray={flagged ? "4 3" : undefined}
                  onPointerEnter={() => setHover(row.applicationId)}
                  onPointerLeave={() => setHover(null)}
                  onFocus={() => setFocus(row.applicationId)}
                  onBlur={() => setFocus(null)}
                  onContextMenu={() => {
                    setFocus(null);
                    setHover(null);
                  }}
                  onClick={(event) => {
                    openBubbleMenu(event.currentTarget);
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Escape") {
                      setFocus(null);
                      setHover(null);
                    }
                    if (["Enter", " "].includes(event.key) || (event.shiftKey && event.key === "F10")) {
                      event.preventDefault();
                      openBubbleMenu(event.currentTarget);
                    }
                  }}
                />
              </RowContextMenu>
              {radius >= 18 && (
                <text
                  aria-hidden="true"
                  pointerEvents="none"
                  textAnchor="middle"
                  dominantBaseline="central"
                  y={flagged ? -4 : 0}
                  className="fill-ink text-label font-semibold"
                >
                  {initials}
                </text>
              )}
              {flagged && (
                <WarningCircleIcon
                  aria-hidden="true"
                  pointerEvents="none"
                  weight="bold"
                  className="text-ink"
                  x={-iconSize / 2}
                  y={radius >= 18 ? 4 : -iconSize / 2}
                  size={iconSize}
                />
              )}
            </g>
          );
        })}
      </svg>
      {active && (
        <div
          role="tooltip"
          id="bubble-tooltip"
          className="pointer-events-none absolute z-10 max-w-full rounded-control border border-line bg-canvas px-3 py-2 text-label break-words shadow-menu"
          style={{
            width: Math.min(264, size.width),
            left: Math.max(0, Math.min(size.width - 264, active.x - 132)),
            ...(active.y > size.height / 2
              ? { bottom: size.height - active.y + active.radius + 4 }
              : { top: active.y + active.radius + 4 }),
          }}
        >
          <p className="font-semibold">{active.row.candidateName}</p>
          <p>
            {active.row.jobTitle} · {active.row.manager}
          </p>
          {active.row.flags.length ? (
            active.row.flags.map((flag) => (
              <FlagLabel key={flag} flag={flag} raw={active.row.rawStatusDate} />
            ))
          ) : (
            <OverdueValue
              daysStuck={active.row.daysStuck ?? 0}
              daysOverdue={active.row.daysOverdue ?? 0}
              threshold={active.row.threshold}
              severity={active.severity}
              compact
            />
          )}
          {active.row.reason && (
            <p>
              {active.row.reason} · {active.row.nextAction}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export function BubblesView({ groups, handlers }: { groups: ManagerGroup[]; handlers: RowHandlers }) {
  const [manager, setManager] = useState(() => new URLSearchParams(location.search).get("manager") ?? "");
  const selected = groups.find((g) => g.manager === manager);
  const rows = useMemo(
    () =>
      groups
        .filter((g) => !manager || g.manager === manager)
        .flatMap((g) => [...g.actionNeeded, ...g.stuck, ...g.onTrack])
        .sort(
          (a, b) =>
            Number(!!b.flags.length) - Number(!!a.flags.length) ||
            Math.max(0, b.daysOverdue ?? 0) - Math.max(0, a.daysOverdue ?? 0) ||
            a.candidateName.localeCompare(b.candidateName, "en"),
        ),
    [groups, manager],
  );
  const summary =
    plural(rows.length, "active application", "active applications") +
    " · " +
    rows.filter((r) => r.reason).length +
    " stuck";
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-semibold tabular" role="status">
          {summary}
        </p>
        <div className="flex min-w-0 items-center gap-2">
          <label htmlFor="bubble-manager" className="text-label font-medium">
            Manager
          </label>
          <select
            id="bubble-manager"
            className="field"
            value={manager}
            onChange={(e) => {
              const value = e.target.value;
              const url = new URL(location.href);
              if (value) url.searchParams.set("manager", value);
              else url.searchParams.delete("manager");
              history.replaceState(null, "", url);
              setManager(value);
            }}
          >
            <option value="">All managers</option>
            {manager && !selected && <option>{manager}</option>}
            {groups.map((g) => (
              <option key={g.manager}>{g.manager}</option>
            ))}
          </select>
        </div>
      </div>
      {rows.length ? (
        <BubbleChart rows={rows} summary={summary} handlers={handlers} />
      ) : (
        <p>{manager ? `No active applications for ${manager}.` : "No active applications."}</p>
      )}
      <details>
        <summary className="min-h-11 py-2 font-medium">
          List of everyone in this chart ({rows.length})
        </summary>
        <ol className="list-decimal space-y-1 pl-6">
          {rows.map((r) => (
            <li key={r.applicationId}>
              {r.candidateName} · {r.jobTitle} · {status(r)}
            </li>
          ))}
        </ol>
      </details>
    </div>
  );
}
