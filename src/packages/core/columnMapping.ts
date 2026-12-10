import { REQUIRED_FIELDS, type ColumnMapping, type ColumnMatch, type Field } from "./types";
import { defaults } from "./lib/defaults";
import { readDate } from "./lib/dates";

const aliases: Record<Field, string[]> = {
  candidateName: ["Applicant Name", "Name", "Full Name", "Candidate", "Applicant"],
  hiringManager: ["Hiring Mgr", "Manager"],
  status: ["Stage", "Current Status"],
  statusDate: ["Last Updated", "Status Updated", "Updated", "Date"],
  jobTitle: ["Role", "Position", "Job", "Title"],
  email: ["E-mail", "Email Address", "Candidate Email"],
  assessmentScore: ["Score"],
};
const fields = Object.keys(aliases) as Field[];
const words = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .replace(/statuses\b/g, "status")
    .replace(/(?<!s|u)s\b/g, "")
    .split(/\s+/);
const compact = (s: string) => words(s).join("");

function edits(a: string, b: string) {
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 0; i < a.length; i++) {
    const next = [i + 1];
    for (let j = 0; j < b.length; j++)
      next.push(Math.min(next[j] + 1, prev[j + 1] + 1, prev[j] + Number(a[i] !== b[j])));
    prev = next;
  }
  return prev[b.length];
}
function near(header: string, alias: string) {
  const actual = words(header),
    expected = words(alias);
  return (
    actual.length === expected.length &&
    expected.every((word, i) => {
      const limit = word.length > 7 ? 2 : word.length >= 4 ? 1 : 0;
      return Math.abs(word.length - actual[i].length) <= limit && edits(actual[i], word) <= limit;
    })
  );
}
function cellClue(samples: string[], known: Set<string>): Field | undefined {
  if (!samples.length) return;
  const mostly = (fn: (v: string) => boolean) => samples.filter(fn).length / samples.length >= 0.75;
  if (mostly((s) => s.includes("@"))) return "email";
  if (mostly((s) => !!(readDate(s, "MDY") || readDate(s, "DMY")))) return "statusDate";
  if (mostly((s) => /^\d+(?:\.\d+)?$/.test(s) && +s <= 100)) return "assessmentScore";
  const distinct = new Set(samples.map((s) => s.toLowerCase())).size;
  if (distinct < samples.length && mostly((s) => known.has(s.toLowerCase()))) return "status";
  if (mostly((s) => /^\p{Lu}[\p{L}'’-]+(?:\s+\p{Lu}[\p{L}'’-]+){1,3}$/u.test(s))) {
    if (distinct / samples.length >= 0.8) return "candidateName";
    if (distinct / samples.length <= 0.5) return "hiringManager";
  }
}

type Method = ColumnMatch["method"];
// Predictions are considered only on a second pass with all clear matches reserved.
const priority = ["smart", "saved", "normalizedSaved", "alias", "fuzzy", "cells"] as const;
type Pass = (typeof priority)[number];

function headerPass(
  header: string,
  source: string,
  field: Field,
  saved?: string,
): Pass | undefined {
  if (saved && (saved === header || saved === source)) return "saved";
  const normalized = compact(source);
  if (saved && compact(saved) === normalized) return "normalizedSaved";
  const names = [defaults.columnMapping[field]!, ...aliases[field]];
  if (names.some((name) => compact(name) === normalized)) return "alias";
  if ([...names, saved].some((name) => name && near(source, name))) return "fuzzy";
}

export function mergeMapping(saved: ColumnMapping, incoming: ColumnMapping) {
  const reassigned = new Set(Object.values(incoming).map(compact));
  return {
    ...Object.fromEntries(
      Object.entries(saved).filter(([, header]) => !reassigned.has(compact(header))),
    ),
    ...incoming,
  };
}

interface MatchOptions {
  saved?: ColumnMapping;
  rows?: string[][];
  known?: Set<string>;
  original?: string[];
  smart?: Map<string, Field | "other">;
  settled?: ColumnMatch[];
}

export function matchColumns(
  headers: string[],
  {
    saved = {},
    rows = [],
    known = new Set(),
    original = headers,
    smart = new Map(),
    settled = [],
  }: MatchOptions = {},
) {
  const sampleRows = rows.slice(0, 100);
  const columns = headers.map((header, i) => ({
    header,
    samples: sampleRows.map((row) => row[i]?.trim()).filter(Boolean),
  }));
  const edges = columns.flatMap(({ header, samples }, i) => {
    const clue = cellClue(samples, known);
    const prediction = smart.get(header);
    return fields.flatMap((field) => {
      if (prediction && prediction !== field) return [];
      const pass = prediction
        ? "smart"
        : (headerPass(header, original[i] ?? "", field, saved[field]) ??
          (field === clue ? "cells" : undefined));
      if (!pass) return [];
      const method: Method = pass === "normalizedSaved" ? "alias" : pass;
      return [{ field, header, method, pass, confirmed: clue === field }];
    });
  });

  const matches = [...settled];
  const occupied = new Set(settled.map((m) => m.header)),
    claimed = new Set(settled.map((m) => m.field));
  for (const pass of priority) {
    for (const confirmed of [true, false]) {
      const candidates = edges.filter(
        (e) =>
          e.pass === pass &&
          e.confirmed === confirmed &&
          !occupied.has(e.header) &&
          !claimed.has(e.field),
      );
      const repeatedHeaders = new Set<string>(),
        repeatedFields = new Set<Field>();
      for (const { field, header } of candidates) {
        if (occupied.has(header)) repeatedHeaders.add(header);
        if (claimed.has(field)) repeatedFields.add(field);
        occupied.add(header);
        claimed.add(field);
      }
      // Reserve both sides of a tie so a weaker pass cannot guess its winner.
      for (const { field, header, method } of candidates)
        if (!repeatedHeaders.has(header) && !repeatedFields.has(field))
          matches.push({ field, header, method });
    }
  }
  const mapping: ColumnMapping = Object.fromEntries(matches.map((m) => [m.field, m.header]));
  const other = columns.filter((c) => !matches.some((m) => m.header === c.header));
  return {
    mapping,
    matches,
    other,
    unsure: REQUIRED_FIELDS.filter((f) => !mapping[f]),
    complete: matches.length === fields.length,
  };
}
