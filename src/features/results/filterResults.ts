import type { ManagerGroup, StuckResult } from "@/packages/core/types";

export const columns = {
  candidateName: "Candidate",
  daysOverdue: "Days overdue",
  reason: "Stuck reason",
  nextAction: "Next action",
  status: "Status",
  daysStuck: "Days stuck",
  jobTitle: "Job title",
  manager: "Hiring manager",
  assessmentScore: "Score",
  note: "Note",
} as const;
export type SortColumn = keyof typeof columns;
export const facets = {
  manager: "Hiring manager",
  reason: "Stuck reason",
  status: "Status",
  job: "Job title",
} as const;
export type Facet = keyof typeof facets;
export interface ResultsState extends Partial<Record<Facet, string[]>> {
  q?: string;
  from?: number;
  to?: number;
  needAction?: boolean;
  onTime?: boolean;
  grouped?: boolean;
  sort?: SortColumn;
  direction?: "asc" | "desc";
}

export interface FilteredGroup extends ManagerGroup {
  rows: StuckResult[];
  totalStuck: number;
  totalAction: number;
}

function compareRows(a: StuckResult, b: StuckResult, state: ResultsState) {
  const priority = Number(Boolean(b.flags.length)) - Number(Boolean(a.flags.length));
  if (priority) return priority;
  const column = state.sort ?? "daysOverdue";
  const av = a[column];
  const bv = b[column];
  if (av === null && bv !== null) return 1;
  if (bv === null && av !== null) return -1;
  const order =
    typeof av === "number" && typeof bv === "number"
      ? av - bv
      : String(av ?? "").localeCompare(String(bv ?? ""), "en");
  return order * (state.direction === "asc" ? 1 : -1) || a.candidateName.localeCompare(b.candidateName, "en");
}

function selected(values: string[] | undefined, value: string | null) {
  return !values?.length || (value !== null && values.includes(value));
}

export function filterResults(groups: ManagerGroup[], state: ResultsState) {
  const query = state.q?.trim().toLowerCase();
  function matches(r: StuckResult) {
    if (
      !selected(state.status, r.status) ||
      !selected(state.reason, r.reason) ||
      !selected(state.job, r.jobTitle)
    )
      return false;
    if (state.from !== undefined && (r.daysOverdue === null || r.daysOverdue < state.from)) return false;
    if (state.to !== undefined && (r.daysOverdue === null || r.daysOverdue > state.to)) return false;
    return (
      !query ||
      [r.candidateName, r.email, r.jobTitle, r.manager, r.status, r.statusRead].some((value) =>
        value?.toLowerCase().includes(query),
      )
    );
  }
  const filtered: FilteredGroup[] = [];
  let count = 0;
  for (const group of groups) {
    if (!selected(state.manager, group.manager)) continue;
    const actionNeeded = group.actionNeeded.filter(matches);
    const stuck = state.needAction ? [] : group.stuck.filter(matches);
    const onTrack = state.onTime && !state.needAction ? group.onTrack.filter(matches) : [];
    const rows = [...actionNeeded, ...stuck, ...onTrack];
    if (!rows.length) continue;
    count += rows.length;
    filtered.push({
      ...group,
      actionNeeded,
      stuck,
      onTrack,
      activeCount: rows.length,
      rows: state.grouped === false ? rows : rows.sort((a, b) => compareRows(a, b, state)),
      totalStuck: group.stuck.length,
      totalAction: group.actionNeeded.length,
    });
  }
  if (state.grouped === false && count) {
    const flat = {
      manager: "",
      isNoHiringManager: false,
      activeCount: count,
      stuck: filtered.flatMap((g) => g.stuck),
      actionNeeded: filtered.flatMap((g) => g.actionNeeded),
      onTrack: filtered.flatMap((g) => g.onTrack),
      totalStuck: groups.reduce((n, g) => n + g.stuck.length, 0),
      totalAction: groups.reduce((n, g) => n + g.actionNeeded.length, 0),
      rows: filtered.flatMap((g) => g.rows).sort((a, b) => compareRows(a, b, state)),
    };
    return { groups: [flat], count };
  }
  return { groups: filtered, count };
}
