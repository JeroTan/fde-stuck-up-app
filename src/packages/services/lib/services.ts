import { checkAnswers, checkEmail, validateSettings } from "./validation";
import { readFile } from "node:fs/promises";
import { createUploadJobs, uploadFileName } from "./uploadJobs";
import { extname } from "node:path";
import { randomUUID } from "node:crypto";
import {
  predictStatuses, rememberStatuses, statusReader,
  candidateDraft,
  evaluate,
  fold,
  managerDraft,
  defaults,
  InputProblem,
  prepareUpload,
  readCsv,
  readWorkbook,
  readDate,
  results,
} from "../../core";
import type {
  Classifier,
  CollectAnswers,
  CollectResult,
  EmailRequest,
  ProcessingStage,
  ResultsFilter,
  Settings,
  SettingsSection,
  UploadJob,
  UploadInput,
  UploadRecord,
} from "../../core/types";
import { mergeMapping } from "../../core/columnMapping";
import { openDatabase } from "../../storage";

function checkDate(value: string) {
  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
    readDate(value, null) !== value
  )
    throw new InputProblem(
      "invalid_date",
      "Enter the as-of date as YYYY-MM-DD.",
    );
}
function localDate(now: Date) {
  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");
}
export function createServices(
  options: { dataDir?: string; classifier?: Classifier; classifierEnabled?: () => boolean; now?: () => Date } = {},
  db = openDatabase(options.dataDir),
) {
  const clock = options.now ?? (() => new Date());
  function record(id: string) {
    const found = id === "latest" ? db.list()[0] : db.find(id);
    if (!found)
      throw new InputProblem(
        "not_found",
        "This upload is unavailable. Choose an upload from history.",
      );
    return found;
  }
  function getStuckResults(id: string, filter?: ResultsFilter) {
    const upload = record(id);
    return results(
      upload,
      db.applications(upload.id),
      db.getSettings(),
      filter,
    );
  }
  async function runUpload(
    input: UploadInput,
    answers: CollectAnswers = {},
    step?: (stage: ProcessingStage) => Promise<void>,
  ): Promise<CollectResult> {
    checkAnswers(answers);
    const fileName = uploadFileName(input);
    await step?.("reading");
    const extension = extname(fileName).toLowerCase();
    if (extension !== ".csv" && extension !== ".xlsx")
      throw new InputProblem(
        "unsupported_file",
        "This file type isn't supported. Choose a .csv or .xlsx file.",
      );
    let bytes: Uint8Array;
    try {
      bytes =
        "filePath" in input
          ? await readFile(input.filePath)
          : "bytes" in input
            ? input.bytes
            : new TextEncoder().encode(input.csvText);
    } catch {
      throw new InputProblem(
        "unreadable_file",
        "We couldn't open the file. Check its path and try again.",
      );
    }
    const table =
      extension === ".xlsx"
        ? await readWorkbook(bytes)
        : readCsv(new TextDecoder().decode(bytes));
    const now = clock();
    const asOfDate = answers.asOfDate ?? localDate(now);
    checkDate(asOfDate);
    await step?.("matching");
    const settings = db.getSettings();
    const classifier = options.classifier;
    async function classify<T>(operation: () => Promise<T[]>, resume: ProcessingStage): Promise<T[]> {
      if (options.classifierEnabled?.() === false) return [];
      await step?.("smart");
      try {
        return await operation();
      } finally {
        await step?.(resume);
      }
    }
    const observed: Classifier | undefined = classifier && step ? {
      classifyColumns: columns => classify(() => classifier.classifyColumns(columns), "matching"),
      classifyStatuses: words => classify(() => classifier.classifyStatuses(words), "statuses"),
    } : classifier;
    const prepared = await prepareUpload(
      table,
      settings.columnMapping,
      answers,
      new Set(statusReader(settings).keys()),
      observed,
    );
    if (prepared.question)
      return { status: "needs_input", questions: [prepared.question] };
    const { dateFormat, rowsRead, duplicatesDropped, applications } = prepared;
    await step?.("statuses");
    const words = [...new Map(applications.filter(a => a.status).map(a => [fold(a.status), a.status])).values()];
    const predictions = await predictStatuses(words, settings, observed);
    const upload: UploadRecord = {
      id: randomUUID(),
      fileName,
      uploadedAt: now.toISOString(),
      asOfDate,
      dateFormat,
      rowsRead,
      duplicatesDropped,
    };
    await step?.("saving");
    return db.write(now, () => {
      const current = db.getSettings();
      const statuses = rememberStatuses(words, current, predictions);
      const matchReport = {
        columns: prepared.match.matches.filter(m => m.method !== "saved"),
        statuses,
        otherColumns: prepared.match.other.map(c => c.header),
        otherColumnCount: prepared.match.other.length,
      };
      db.insert(upload, applications, matchReport);
      db.saveSettings({ ...current, columnMapping: mergeMapping(current.columnMapping, prepared.mapping) });
      return {
        status: "saved" as const,
        upload: getStuckResults(upload.id).upload,
      };
    });
  }
  const jobs = createUploadJobs(runUpload);
  function saveSettings(patch: Partial<Settings>) {
    return db.write(clock(), () => {
      const previous = db.getSettings();
      const next = { ...previous, ...patch };
      validateSettings(next, previous);
      db.saveSettings(next);
      return next;
    });
  }
  return {
    saveSettings,
    collectUpload: (input: UploadInput, answers?: CollectAnswers) => runUpload(input, answers),
    startUpload: jobs.startUpload,
    uploadJob: jobs.uploadJob,
    resumeUpload: jobs.resumeUpload,
    getStuckResults,
    getMatchReport: (id: string) => db.matchReport(record(id).id),
    getUploadJobs(id: string): UploadJob[] {
      const jobs = new Map<string, UploadJob>();
      for (const row of db.applications(record(id).id)) {
        const key = fold(row.jobTitle);
        const job: UploadJob = jobs.get(key) ?? {
          jobTitle: row.jobTitle,
          managersInRows: [],
          hasRowsWithoutManager: false,
        };
        if (!row.hiringManager) job.hasRowsWithoutManager = true;
        else if (!job.managersInRows.includes(row.hiringManager))
          job.managersInRows.push(row.hiringManager);
        jobs.set(key, job);
      }
      for (const job of jobs.values())
        job.managersInRows.sort((a, b) => a.localeCompare(b, "en"));
      return [...jobs.values()].sort((a, b) =>
        a.jobTitle.localeCompare(b.jobTitle, "en"),
      );
    },
    getSettings: db.getSettings,
    lastChangedAt: db.lastChangedAt,
    close: () => jobs.close(db.close),
    composeEmails(id: string, request: EmailRequest) {
      checkEmail(request);
      const upload = record(id),
        settings = db.getSettings(),
        applications = db.applications(upload.id);
      if (request.kind === "candidate") {
        const app = applications.find(
          (a) => a.applicationId === request.applicationId,
        );
        if (!app)
          throw new InputProblem(
            "not_found",
            "This application is unavailable. Choose one from the upload.",
          );
        const row = evaluate(app, settings, upload.asOfDate);
        const final = statusReader(settings).get(fold(app.status))?.target === null;
        if (request.template) {
          // This settings snapshot belongs to this render; candidateDraft selects the reason's template.
          for (const key of Object.keys(settings.templates) as (keyof typeof settings.templates)[]) {
            if (key !== "manager_summary") settings.templates[key] = request.template;
          }
        }
        return [
          candidateDraft(
            app,
            final ? null : row.reason,
            row.daysStuck,
            settings,
          ),
        ];
      }
      const { groups } = results(upload, applications, settings, {
        manager: request.manager,
      });
      if (request.manager && !groups.length)
        throw new InputProblem(
          "not_found",
          "This hiring manager has no summary. Choose a group from the results.",
        );
      return groups.map((g) =>
        managerDraft(g, upload.asOfDate, request.template ?? settings.templates.manager_summary),
      );
    },
    setAsOfDate(id: string, date: string) {
      checkDate(date);
      return db.write(clock(), () => {
        const upload = record(id);
        db.setAsOfDate(upload.id, date);
        return getStuckResults(upload.id).upload;
      });
    },
    resetSettings(section: SettingsSection) {
      if (
        !["columnMapping", "managers", "stuckRules", "templates"].includes(
          section,
        )
      )
        throw new InputProblem(
          "unknown_section",
          "Choose a settings section to reset.",
        );
      const patch =
        section === "stuckRules"
          ? {
              stuckRules: defaults.stuckRules,
              neverStuck: defaults.neverStuck,
              neverStuckAlsoCalled: [],
              defaultRule: defaults.defaultRule,
            }
          : { [section]: defaults[section] };
      return saveSettings(structuredClone(patch));
    },
    deleteUploads(target: { uploadId: string } | { all: true }) {
      return db.write(clock(), () => ({
        deleted: db.remove(
          "uploadId" in target ? record(target.uploadId).id : undefined,
        ),
      }));
    },
    listUploads: () => db.list().map((u) => getStuckResults(u.id).upload),
  };
}
