import {
  NO_HIRING_MANAGER,
  type Application,
  type Flag,
  type ManagerGroup,
  type ResultsFilter,
  type ResultsView,
  type Settings,
  type StuckResult,
  type UploadRecord,
} from "../types";
import { statusReader } from "./status";
import { fold } from "./upload";
import { displayDate } from "./dates";

function newestDates(applications: Application[]) {
  const dates = new Map<string, string>();
  for (const a of applications) {
    const key = jobKey(a);
    if (a.statusDate && a.statusDate > (dates.get(key) ?? ""))
      dates.set(key, a.statusDate);
  }
  return dates;
}
function jobKey(a: Application) {
  return JSON.stringify([a.candidateId, fold(a.jobTitle)]);
}

export function evaluate(
  a: Application,
  settings: Settings,
  asOfDate: string,
  newest?: string,
  reader = statusReader(settings),
): StuckResult {
  const read = reader.get(fold(a.status));
  const rule =
    settings.stuckRules.find((r) => r.status === read?.target) ??
    settings.defaultRule;
  const owners = settings.managers.filter((m) =>
    m.jobs.some((j) => fold(j) === fold(a.jobTitle)),
  );
  const manager =
    a.hiringManager ||
    (owners.length === 1 ? owners[0].manager : NO_HIRING_MANAGER);
  const flags: Flag[] = [];
  if (!a.rawStatusDate.trim()) flags.push("Missing date");
  else if (!a.statusDate) flags.push("Unreadable date");
  else if (a.statusDate > asOfDate) flags.push("Date in the future");
  const daysStuck =
    !flags.length && a.statusDate
      ? (Date.parse(asOfDate) - Date.parse(a.statusDate)) / 86400000
      : null;
  const threshold = rule.thresholdDays;
  const daysOverdue = daysStuck === null ? null : daysStuck - threshold;
  const stuck = daysOverdue !== null && daysOverdue > 0;
  const p = (daysStuck ?? 0) / threshold;
  const severity =
    daysStuck === null
      ? null
      : stuck
        ? 2 + Math.min(daysOverdue!, 14) / 14
        : p <= 0.8
          ? p / 0.8
          : 5 * p - 3;
  const note =
    stuck && newest && newest > a.statusDate!
      ? "Also re-applied on " + displayDate(newest)
      : null;
  const {
    applicationId,
    candidateName,
    email,
    jobTitle,
    status,
    rawStatusDate,
    statusDate,
    assessmentScore,
  } = a;
  return {
    extra: a.extra,
    applicationId,
    candidateName,
    email,
    jobTitle,
    status,
    rawStatusDate,
    statusDate,
    assessmentScore,
    ...(read?.target && read.target !== status ? {statusRead: read.target} : {}),
    manager,
    daysStuck,
    threshold,
    daysOverdue,
    reason: stuck ? rule.reason : null,
    nextAction: stuck ? rule.nextAction : null,
    flags,
    note,
    severity,
  };
}

export function results(
  record: UploadRecord,
  applications: Application[],
  settings: Settings,
  filter: ResultsFilter = {},
): ResultsView {
  const upload = {
    ...record,
    applications: applications.length,
    active: 0,
    stuck: 0,
    actionNeeded: 0,
  };
  const newest = newestDates(applications);
  const managers = new Map<string, ManagerGroup>();
  const reader = statusReader(settings);
  for (const a of applications) {
    const read = reader.get(fold(a.status));
    if (read?.target === null) continue;
    upload.active++;
    const r = evaluate(a, settings, record.asOfDate, newest.get(jobKey(a)), reader);
    if (r.reason) upload.stuck++;
    if (r.flags.length) upload.actionNeeded++;
    if (filter.manager && filter.manager !== r.manager) continue;
    let group = managers.get(r.manager);
    if (!group) {
      group = {
        manager: r.manager,
        isNoHiringManager: r.manager === NO_HIRING_MANAGER,
        activeCount: 0,
        stuck: [],
        actionNeeded: [],
        onTrack: [],
      };
      managers.set(r.manager, group);
    }
    group.activeCount++;
    if (filter.flag && !r.flags.includes(filter.flag)) continue;
    if (r.flags.length) group.actionNeeded.push(r);
    else if (r.reason) group.stuck.push(r);
    else if (filter.includeOnTrack) group.onTrack.push(r);
  }
  const groups = [...managers.values()].filter(
    (g) => g.stuck.length || g.actionNeeded.length || g.onTrack.length,
  );
  const rank = (a: StuckResult, b: StuckResult) =>
    b.daysOverdue! - a.daysOverdue! ||
    a.candidateName.localeCompare(b.candidateName, "en");
  for (const group of groups) {
    group.stuck.sort(rank);
    group.onTrack.sort(rank);
  }
  groups.sort(
    (a, b) =>
      Number(a.isNoHiringManager) - Number(b.isNoHiringManager) ||
      a.manager.localeCompare(b.manager, "en"),
  );
  return { upload, groups };
}
