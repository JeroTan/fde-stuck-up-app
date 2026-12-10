import Papa from "papaparse";
import {
  type Classifier,
  type CollectAnswers,
  type ColumnMapping,
  type Field,
  type Question,
} from "../types";
import { matchColumns, mergeMapping } from "../columnMapping";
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
  const parsed = Papa.parse<string[]>(text, { skipEmptyLines: true });
  if (parsed.errors.some((e) => e.type === "Quotes")) throw unreadableFile();
  const first = parsed.data.findIndex((row) => row.length > 1 || row[0]?.trim());
  if (first === -1) return [];
  return [
    parsed.data[first],
    ...parsed.data.slice(first + 1).filter((row) => row.some((cell) => cell.trim())),
  ];
}

function distinctHeaders(original: string[], width: number) {
  const reserved = new Set(original);
  const counts = new Map<string, number>();
  for (const header of original) counts.set(header, (counts.get(header) ?? 0) + 1);
  return Array.from({ length: width }, (_, index) => {
    const name = original[index]?.trim() ? original[index] : "";
    if (name && counts.get(name) === 1) return name;
    const base = name || `Column ${index + 1}`;
    let suffix = 1,
      label = base;
    while (reserved.has(label)) label = `${base} (${suffix++})`;
    reserved.add(label);
    return label;
  });
}

export async function prepareUpload(
  table: string[][],
  preset: ColumnMapping,
  answers: CollectAnswers,
  known: Set<string>,
  classifier?: Classifier,
) {
  const [original = [], ...rows] = table;
  const width = rows.reduce((max, row) => Math.max(max, row.length), original.length);
  const headers = distinctHeaders(original, width);
  if (!rows.length)
    throw new InputProblem(
      "no_rows",
      "We couldn't find any rows in this file. Check that it's the applicant export and try again.",
    );
  const saved = mergeMapping(preset, answers.columnMapping ?? {});
  const options = { saved, rows, known, original };
  let match = matchColumns(headers, options);
  if (classifier && match.other.length && !match.complete) {
    const predictions = await classifier.classifyColumns(match.other);
    const smart = new Map<string, Field | "other">();
    match.other.forEach(({ header }, i) => {
      const answer = predictions[i];
      if (answer?.confidence >= 0.7 && (answer.field === "other" || !match.mapping[answer.field]))
        smart.set(header, answer.field);
    });
    if (smart.size) match = matchColumns(headers, { ...options, smart, settled: match.matches });
  }
  const { mapping, unsure } = match;
  if (unsure.length)
    return {
      question: { kind: "column_mapping", headers, missing: unsure, unsure } satisfies Question,
    };
  const positions = new Map(
    Object.entries(mapping).map(([field, header]) => [field, headers.indexOf(header)]),
  );
  const raw = (row: string[], field: Field) => row[positions.get(field)!] ?? "";
  const dateFormat = chooseFormat(
    rows.map((r) => raw(r, "statusDate")),
    answers.dateFormat,
  );
  if (dateFormat && typeof dateFormat === "object") return { question: dateFormat };
  const other = match.other.map(({ header }) => [header, headers.indexOf(header)] as const);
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
        extra: Object.fromEntries(other.map(([header, i]) => [header, row[i] ?? ""])),
        candidateId: email ? "email:" + fold(email) : "name:" + fold(candidateName),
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
    match,
    mapping,
    dateFormat,
    rowsRead: rows.length,
    duplicatesDropped: rows.length - applications.length,
  };
}
