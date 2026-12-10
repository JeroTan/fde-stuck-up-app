import ExcelJS from "exceljs";
import { setTimeout } from "node:timers/promises";

const reader = Object.getPrototypeOf(new ExcelJS.Workbook().xlsx);
const load = reader.load;
reader.load = async function (bytes, options) {
  const marker = "slow-processing-fixture";
  if (Buffer.from(bytes).subarray(-marker.length).toString() === marker) await setTimeout(5500);
  return load.call(this, bytes, options);
};
