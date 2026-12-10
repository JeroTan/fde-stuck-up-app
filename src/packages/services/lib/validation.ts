import { defaults, fold, InputProblem, statusReader } from "../../core";
import type { CollectAnswers, EmailRequest, Settings } from "../../core/types";

export function object(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function hasText(v: unknown): v is string {
  return typeof v === "string" && !!v.trim();
}
function strings(v: unknown) {
  return Array.isArray(v) && v.every(hasText);
}
function mapping(v: unknown) {
  return (
    object(v) &&
    Object.entries(v).every(
      ([k, h]) =>
        Object.hasOwn(defaults.columnMapping, k) && typeof h === "string",
    )
  );
}
function problem(message: string): never {
  throw new InputProblem("invalid_settings", message);
}
export function validateSettings(s: Settings, previous: Settings) {
  if (Object.keys(s).some((k) => !Object.hasOwn(defaults, k)))
    problem("Choose a settings section to change.");
  if (!mapping(s.columnMapping))
    problem("Choose a file header for each mapped field.");
  if (
    !Array.isArray(s.managers) ||
    !s.managers.every((m) => object(m) && hasText(m.manager) && strings(m.jobs))
  )
    problem("Enter a hiring manager name and a list of job titles.");
  if (!strings(s.neverStuck)) problem("Enter a name for each final status.");
  if (
    !Array.isArray(s.stuckRules) ||
    !s.stuckRules.every((r) => object(r) && hasText(r.status))
  )
    problem("Enter a status for each stuck rule.");
  if (!object(s.defaultRule) || s.defaultRule.reason !== "Idle")
    problem("Choose Idle for the default rule.");
  for (const r of [...s.stuckRules, s.defaultRule]) {
    if (
      !Number.isInteger(r.thresholdDays) ||
      r.thresholdDays < 1 ||
      r.thresholdDays > 365
    )
      problem("Enter a number of days from 1 to 365.");
    if (
      !["Not called", "Not booked", "Offer not answered", "Idle"].includes(
        r.reason,
      ) ||
      !hasText(r.nextAction)
    )
      problem("Choose a stuck reason and enter a next action for each rule.");
  }
  if (
    new Set(s.stuckRules.map((r) => fold(r.status))).size !==
    s.stuckRules.length
  )
    problem("This status already has a rule. Keep one rule per status.");
  const existing = statusReader(previous);
  const owners = new Map<string, string>();
  function claim(word: string, owner: string) {
    const other = owners.get(fold(word));
    if (other) {
      const read = existing.get(fold(word));
      const existingOwner = read?.target === null ? "Never stuck" : read?.target;
      problem(`"${word.trim()}" is already used by ${existingOwner === owner ? owner : other}. Use each word once.`);
    }
    owners.set(fold(word), owner);
  }
  for (const r of s.stuckRules) claim(r.status, r.status);
  for (const word of s.neverStuck) claim(word, "Never stuck");
  for (const [owner, aliases] of [
    ...s.stuckRules.map(r => [r.status, r.alsoCalled] as const),
    ["Never stuck", s.neverStuckAlsoCalled] as const,
  ]) {
    if (aliases !== undefined && !strings(aliases)) problem("Enter a name for each status word.");
    for (const word of aliases ?? []) claim(word, owner);
  }
  if (
    !object(s.templates) ||
    !Object.keys(defaults.templates).every((k) => {
      const t = s.templates[k as keyof Settings["templates"]];
      return (
        object(t) && typeof t.subject === "string" && typeof t.body === "string"
      );
    })
  )
    problem("Provide a subject and body for each email template.");
}
export function checkAnswers(v: unknown): asserts v is CollectAnswers {
  if (
    !object(v) ||
    (v.dateFormat !== undefined &&
      v.dateFormat !== "DMY" &&
      v.dateFormat !== "MDY") ||
    (v.columnMapping !== undefined && !mapping(v.columnMapping)) ||
    (v.asOfDate !== undefined && typeof v.asOfDate !== "string")
  )
    throw new InputProblem(
      "invalid_answers",
      "Check the date format and column mapping, then try the upload again.",
    );
}
export function checkEmail(v: unknown): asserts v is EmailRequest {
  if (
    object(v) &&
    (v.template === undefined || (object(v.template) && typeof v.template.subject === "string" && typeof v.template.body === "string")) &&
    ((v.kind === "candidate" && hasText(v.applicationId)) ||
      (v.kind === "manager_summary" &&
        (v.manager === undefined || hasText(v.manager))))
  )
    return;
  throw new InputProblem(
    "invalid_request",
    "Choose a manager summary or an application for a candidate email.",
  );
}
