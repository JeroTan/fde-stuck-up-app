import type {
  Application,
  EmailDraft,
  EmailTemplate,
  ManagerGroup,
  StuckReason,
  TemplateKey,
  Settings,
} from "../types";
import { extraDetails } from "../extra";
import { displayDate } from "./dates";

function subjectHeader(subject: string) {
  if (/^[\x20-\x7e]*$/.test(subject)) return subject;
  const words: string[] = [];
  let chunk = "";
  const encode = (s: string) =>
    "=?UTF-8?B?" + Buffer.from(s).toString("base64") + "?=";
  for (const character of subject) {
    if (Buffer.byteLength(chunk + character) > 42) {
      words.push(encode(chunk));
      chunk = "";
    }
    chunk += character;
  }
  return [...words, encode(chunk)].join("\r\n ");
}
function render(template: EmailTemplate, values: Record<string, string>) {
  const replace = (s: string) =>
    s.replace(/\{(\w+)\}/g, (original, key: string) =>
      Object.hasOwn(values, key) ? values[key] : original,
    );
  const subject = replace(template.subject).replace(/[\r\n]+/g, " ");
  const source = template.body.replace(/\r\n?/g, "\n");
  const body = replace(
    values.action_needed_list === ""
      ? source.replace(
          /^[ \t]*\{action_needed_list\}[ \t]*(?:\n(?:[ \t]*\n)?|$)/gm,
          "",
        )
      : source,
  );
  const eml = [
    "Subject: " + subjectHeader(subject),
    "MIME-Version: 1.0",
    "X-Unsent: 1",
    "Content-Type: text/plain; charset=utf-8",
    "Content-Transfer-Encoding: 8bit",
    "",
    body.replace(/\r\n?|\n/g, "\r\n"),
  ].join("\r\n");
  return { subject, body, eml };
}
export function managerDraft(
  g: ManagerGroup,
  asOfDate: string,
  template: EmailTemplate,
): EmailDraft {
  const line = (fields: (string | null)[], extra: Record<string,string>) => {
    const details = extraDetails(extra);
    return "- " + fields.filter(Boolean).join(" · ") + (details ? "\n  " + details : "");
  };
  const stuck = g.stuck.map((r) =>
    line([
      r.candidateName,
      r.jobTitle,
      r.status,
      r.daysStuck + " " + (r.daysStuck === 1 ? "day" : "days") + " stuck",
      r.reason,
      r.nextAction,
      r.note,
    ], r.extra),
  );
  const flags = g.actionNeeded.map((r) =>
    line([
      r.candidateName,
      r.jobTitle,
      ...r.flags,
      r.rawStatusDate.trim() ? r.rawStatusDate : null,
    ], r.extra),
  );
  const lead =
    "These need their status date checked before we can tell how long they've waited:";
  return {
    kind: "manager_summary",
    manager: g.manager,
    ...render(template, {
      manager_name: g.isNoHiringManager ? "there" : g.manager,
      as_of_date: displayDate(asOfDate),
      stuck_count: String(stuck.length),
      stuck_list: stuck.join("\n"),
      action_needed_list: flags.length ? [lead, ...flags].join("\n") : "",
    }),
  };
}

const byReason: Record<StuckReason, TemplateKey> = {
  "Not called": "candidate_not_called",
  "Not booked": "candidate_not_booked",
  "Offer not answered": "candidate_offer_not_answered",
  Idle: "candidate_idle",
};
export function candidateDraft(
  a: Application,
  reason: StuckReason | null,
  daysStuck: number | null,
  settings: Settings,
): EmailDraft {
  return {
    kind: "candidate",
    applicationId: a.applicationId,
    ...render(settings.templates[byReason[reason ?? "Idle"]], {
      candidate_first_name: a.candidateName.trim().split(/\s+/)[0],
      candidate_name: a.candidateName,
      job_title: a.jobTitle,
      days_stuck: daysStuck === null ? "" : String(daysStuck),
    }),
  };
}
