import Papa from "papaparse";
import {
  REQUIRED_FIELDS,
  type CollectAnswers,
  type ColumnMapping,
  type Field,
  type Question,
} from "../types";
import { defaults } from "./defaults";
import { chooseFormat, readDate } from "./dates";

export class InputProblem extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}
export function unreadableFile() {
  return new InputProblem(
    "unreadable_file",
    "We couldn't read this file. Save it again as .csv or .xlsx and try again.",
  );
}
export const fold = (value: string) => value.trim().toLowerCase();
export function readCsv(text: string) {
  const parsed = Papa.parse<string[]>(text, { skipEmptyLines: "greedy" });
  if (parsed.errors.some((e) => e.type === "Quotes")) throw unreadableFile();
  return parsed.data;
}

function headerIndex(headers: string[], target?: string) {
  if (!target?.trim()) return -1;
  const exact = headers.findIndex((h) => fold(h) === fold(target));
  if (exact >= 0) return exact;
  const compact = (s: string) => fold(s).replace(/[\s_-]+/g, "");
  const matches = headers.flatMap((h, i) =>
    compact(h) === compact(target) ? [i] : [],
  );
  return matches.length === 1 ? matches[0] : -1;
}

export function prepareUpload(
  table: string[][],
  preset: ColumnMapping,
  answers: CollectAnswers,
) {
  const [headers = [], ...rows] = table;
  if (!rows.length)
    throw new InputProblem(
      "no_rows",
      "We couldn't find any rows in this file. Check that it's the applicant export and try again.",
    );
  const mapping = { ...preset, ...answers.columnMapping };
  const fields = Object.keys(defaults.columnMapping) as Field[];
  const positions = new Map(
    fields.map((field) => [field, headerIndex(headers, mapping[field])]),
  );
  const missing = REQUIRED_FIELDS.filter((f) => positions.get(f)! < 0);
  if (missing.length)
    return {
      question: { kind: "column_mapping", headers, missing } satisfies Question,
    };
  const raw = (row: string[], field: Field) => row[positions.get(field)!] ?? "";
  const dateFormat = chooseFormat(
    rows.map((r) => raw(r, "statusDate")),
    answers.dateFormat,
  );
  if (dateFormat && typeof dateFormat === "object")
    return { question: dateFormat };
  const seen = new Set<string>();
  const applications = rows.flatMap((row, index) => {
    const key = JSON.stringify(row.map((cell) => cell.trim()));
    if (seen.has(key)) return [];
    seen.add(key);
    const value = (f: Field) => raw(row, f).trim();
    const email = value("email"),
      candidateName = value("candidateName");
    const score = value("assessmentScore");
    return [
      {
        candidateId: email
          ? "email:" + fold(email)
          : "name:" + fold(candidateName),
        candidateName,
        email,
        rowNumber: index + 2,
        jobTitle: value("jobTitle"),
        hiringManager: value("hiringManager"),
        status: value("status"),
        rawStatusDate: raw(row, "statusDate"),
        statusDate: readDate(raw(row, "statusDate"), dateFormat),
        assessmentScore: score && Number.isFinite(+score) ? +score : null,
      },
    ];
  });
  return {
    applications,
    mapping,
    dateFormat,
    rowsRead: rows.length,
    duplicatesDropped: rows.length - applications.length,
  };
}
