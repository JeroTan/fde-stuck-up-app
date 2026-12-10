import ExcelJS from "exceljs";
import { InputProblem } from "./upload";

function text(value: ExcelJS.CellValue): string {
  if (value == null) return "";
  if (value instanceof Date) return value.toISOString();
  if (typeof value !== "object") return String(value);
  if ("richText" in value)
    return value.richText.map((run) => run.text).join("");
  if ("text" in value) return value.text;
  if ("result" in value) return text(value.result);
  if ("error" in value) return value.error;
  return "";
}
export async function readWorkbook(bytes: Uint8Array) {
  const workbook = new ExcelJS.Workbook();
  try {
    await workbook.xlsx.load(Uint8Array.from(bytes).buffer);
  } catch {
    throw new InputProblem(
      "unreadable_file",
      "We couldn't read this workbook. Export it again as XLSX or CSV.",
    );
  }
  const table: string[][] = [];
  workbook.worksheets[0]?.eachRow((row) => {
    const cells = Array.from({ length: row.cellCount }, (_, i) =>
      text(row.getCell(i + 1).value),
    );
    if (cells.some((v) => v.trim())) table.push(cells);
  });
  return table;
}
