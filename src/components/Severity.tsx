import { WarningCircle } from "@phosphor-icons/react";
import type { Flag } from "@/packages/core/types";
import { severityColor } from "@/lib/severity";
import { plural } from "@/lib/format";
import { cn } from "@/lib/cn";

const CAP_DAYS = 14;

/** The identity motif: a track with a notch at the rule's threshold and a fill that grows past it. */
export function ThresholdNotch({
  daysStuck,
  threshold,
  severity,
  className = "",
}: {
  daysStuck: number;
  threshold: number;
  severity: number;
  className?: string;
}) {
  const scale = threshold + CAP_DAYS;
  const fill = Math.min(1, Math.max(0, daysStuck / scale));
  const notch = threshold / scale;
  return (
    <span aria-hidden="true" className={cn("relative inline-block h-1.5 w-24 shrink-0 rounded-full bg-line", className)}>
      <span
        className="absolute inset-y-0 left-0 rounded-full"
        style={{ width: `${fill * 100}%`, background: severityColor(severity) }}
      />
      <span className="absolute -top-1 -bottom-1 w-0.5 rounded-full bg-ink" style={{ left: `calc(${notch * 100}% - 1px)` }} />
    </span>
  );
}

export function OverdueValue({
  daysStuck,
  daysOverdue,
  threshold,
  severity,
  compact = false,
}: {
  daysStuck: number;
  daysOverdue: number;
  threshold: number;
  severity: number;
  compact?: boolean;
}) {
  const text = daysOverdue > 0 ? `${plural(daysOverdue, "day", "days")} overdue` : "On track";
  return (
    <span className={`inline-flex items-center ${compact ? "gap-2" : "gap-3"}`}>
      <ThresholdNotch daysStuck={daysStuck} threshold={threshold} severity={severity} className={compact ? "w-14" : ""} />
      <span className="tabular whitespace-nowrap font-semibold">{text}</span>
    </span>
  );
}

export function FlagLabel({ flag, raw }: { flag: Flag; raw?: string }) {
  const text = flag === "Unreadable date" && raw ? `Unreadable date: "${raw}"` : flag;
  return (
    <span className="inline-flex items-center gap-1.5 rounded-control bg-sev-2-tint px-2 py-0.5 text-label font-medium text-ink">
      <WarningCircle aria-hidden="true" weight="bold" className="size-4 text-sev-2" />
      {text}
    </span>
  );
}

export function SeverityLegend() {
  return (
    <figure className="flex flex-wrap items-center gap-x-3 gap-y-1 text-label text-ink-muted">
      <figcaption className="sr-only">
        Color key: green is on track, orange means stuck (past the notch), deep red is 14 or more days overdue.
      </figcaption>
      <span aria-hidden="true">On track</span>
      <span aria-hidden="true" className="relative h-1.5 w-32 rounded-full" style={{
        background: "linear-gradient(in oklch to right, var(--color-sev-0), var(--color-sev-1) 40%, var(--color-sev-2) 50%, var(--color-sev-3))",
      }}>
        <span className="absolute -top-1 -bottom-1 left-[calc(50%-1px)] w-0.5 rounded-full bg-ink" />
      </span>
      <span aria-hidden="true" className="whitespace-nowrap">Stuck → Very overdue</span>
    </figure>
  );
}
