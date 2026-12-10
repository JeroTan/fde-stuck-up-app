import type { DateFormat, Question } from "../types";

const months = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const numeric = /^(\d{1,2})([/.-])(\d{1,2})\2(\d{4})$/;
function calendarPart(raw: string) {
  const value = raw.trim();
  const time = /\s+(\d{1,2}):[0-5]\d(?::[0-5]\d)?(?:\s*(am|pm))?$/i.exec(value);
  if (!time) return value;
  const hour = Number(time[1]);
  if (time[2] ? hour < 1 || hour > 12 : hour > 23) return value;
  return value.slice(0, time.index);
}

export function calendarDate(year: string, month: number, day: number) {
  const iso = [
    year,
    String(month).padStart(2, "0"),
    String(day).padStart(2, "0"),
  ].join("-");
  const timestamp = Date.parse(iso + "T00:00:00Z");
  return Number.isFinite(timestamp) &&
    new Date(timestamp).toISOString().slice(0, 10) === iso
    ? iso
    : null;
}

export function chooseFormat(
  values: string[],
  answer?: DateFormat,
): DateFormat | null | Question {
  if (answer) return answer;
  let first = "",
    ambiguous = "",
    dayFirst = false,
    monthFirst = false;
  for (const raw of values) {
    const parts = numeric.exec(calendarPart(raw));
    if (!parts) continue;
    const [a, b] = [Number(parts[1]), Number(parts[3])];
    if (!(calendarDate(parts[4], a, b) || calendarDate(parts[4], b, a)))
      continue;
    first ||= raw;
    if (a > 12) dayFirst = true;
    else if (b > 12) monthFirst = true;
    else ambiguous ||= raw;
  }
  if (!first) return null;
  if (dayFirst !== monthFirst) return dayFirst ? "DMY" : "MDY";
  return { kind: "date_format", example: ambiguous || first };
}

export function readDate(raw: string, format: DateFormat | null) {
  const iso =
    /^(\d{4})-(\d{2})-(\d{2})(?:[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})?)?$/i.exec(
      raw.trim(),
    );
  if (iso)
    return Number.isFinite(Date.parse(raw.trim().replace(" ", "T")))
      ? calendarDate(iso[1], +iso[2], +iso[3])
      : null;
  const value = calendarPart(raw);
  const plainIso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (plainIso) return calendarDate(plainIso[1], +plainIso[2], +plainIso[3]);
  const dayFirst = /^(\d{1,2})[ -]([a-z]+)[ -](\d{4})$/i.exec(value);
  const monthFirst = /^([a-z]+) (\d{1,2}),? (\d{4})$/i.exec(value);
  const named = dayFirst ?? monthFirst;
  if (named) {
    const word = named[dayFirst ? 2 : 1].toLowerCase();
    const month =
      months.findIndex((m) =>
        [m.toLowerCase(), m.slice(0, 3).toLowerCase()].includes(word),
      ) + 1;
    return calendarDate(named[3], month, +named[dayFirst ? 1 : 2]);
  }
  if (/^\d+$/.test(value) && +value >= 20000 && +value <= 80000)
    return new Date(Date.UTC(1899, 11, 30) + Number(value) * 86400000)
      .toISOString()
      .slice(0, 10);
  const parts = numeric.exec(value);
  if (!parts || !format) return null;
  return calendarDate(
    parts[4],
    +parts[format === "MDY" ? 1 : 3],
    +parts[format === "MDY" ? 3 : 1],
  );
}

export function displayDate(iso: string) {
  const [year, month, day] = iso.split("-");
  return [Number(day), months[Number(month) - 1].slice(0, 3), year].join(" ");
}
