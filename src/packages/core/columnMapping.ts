import type { ColumnMapping, Field } from "./types";
import { defaults } from "./lib/defaults";

const aliases: Partial<Record<Field, string[]>> = {
  candidateName: ["Applicant Name", "Name"],
  hiringManager: ["Hiring Mgr", "Manager"],
  status: ["Stage", "Current Status"],
  statusDate: ["Last Updated", "Status Updated"],
  jobTitle: ["Role", "Position"],
  assessmentScore: ["Score"],
};

function compact(value: string) {
  return value
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .replace(/statuses\b/g, "status")
    .replace(/(?<!s|u)s\b/g, "")
    .replace(/\s+/g, "");
}

export function suggestColumns(headers: string[], saved: ColumnMapping = {}): ColumnMapping {
  const values: ColumnMapping = {};
  const available = new Set(headers);
  const fields = Object.keys(defaults.columnMapping) as Field[];
  function assign(field: Field, candidates: (string | undefined)[], normalize: (s: string) => string) {
    for (const candidate of candidates) {
      if (!candidate) continue;
      const header = [...available].find((h) => normalize(h) === normalize(candidate));
      if (header) {
        values[field] = header;
        available.delete(header);
        return;
      }
    }
  }
  for (const field of fields) assign(field, [saved[field]], (s) => s.trim().toLowerCase());
  for (const field of fields) {
    if (!values[field]) assign(field, [defaults.columnMapping[field]], (s) => s.trim().toLowerCase());
  }
  for (const field of fields) {
    if (!values[field])
      assign(field, [saved[field], defaults.columnMapping[field], ...(aliases[field] ?? [])], compact);
  }
  return values;
}
