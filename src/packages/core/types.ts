// Shared domain contract. Names follow GLOSSARY.md; behavior is in docs/SPEC.md.
// Browser code may import these types (type-only); runtime code lives behind
// the services entry point.

export const NO_HIRING_MANAGER = "No hiring manager";

export type Flag = "Missing date" | "Unreadable date" | "Date in the future";

export type StuckReason = "Not called" | "Not booked" | "Offer not answered" | "Idle";

/** How slash dates in one Upload are read: day first or month first. */
export type DateFormat = "DMY" | "MDY";

export type Field =
  | "candidateName"
  | "email"
  | "jobTitle"
  | "hiringManager"
  | "status"
  | "statusDate"
  | "assessmentScore";

export const REQUIRED_FIELDS: Field[] = ["candidateName", "jobTitle", "status"];

/** Field → the export header that holds it. */
export type ColumnMapping = Partial<Record<Field, string>>;

export interface ColumnMatch {
  field: Field;
  header: string;
  method: "saved" | "alias" | "fuzzy" | "cells" | "smart";
}

export interface Classifier {
  classifyColumns(columns: {header: string; samples: string[]}[]): Promise<{field: Field | "other"; confidence: number}[]>;
  classifyStatuses(words: string[]): Promise<{status: string; confidence: number}[]>;
}

export interface MatchReport {
  columns: ColumnMatch[];
  statuses: StatusMatch[];
  otherColumns: string[];
  otherColumnCount: number;
}

export interface StatusMatch {
  word: string;
  target: string;
  method: "saved" | "alias" | "smart" | "default";
}

export interface StuckRule {
  alsoCalled?: string[];
  /** Matched against the export's status, ignoring case and surrounding spaces. */
  status: string;
  thresholdDays: number;
  reason: StuckReason;
  nextAction: string;
}

export interface DefaultRule {
  thresholdDays: number;
  reason: "Idle";
  nextAction: string;
}

export interface UploadJob {
  jobTitle: string;
  managersInRows: string[];
  hasRowsWithoutManager: boolean;
}

export interface ManagerJobs {
  manager: string;
  jobs: string[];
}

export type TemplateKey =
  | "manager_summary"
  | "candidate_not_called"
  | "candidate_not_booked"
  | "candidate_offer_not_answered"
  | "candidate_idle";

export interface EmailTemplate {
  subject: string;
  body: string;
}

export interface Settings {
  columnMapping: ColumnMapping;
  managers: ManagerJobs[];
  stuckRules: StuckRule[];
  defaultRule: DefaultRule;
  /** Final statuses, never stuck. */
  neverStuck: string[];
  neverStuckAlsoCalled?: string[];
  templates: Record<TemplateKey, EmailTemplate>;
}

export type SettingsSection = "columnMapping" | "managers" | "stuckRules" | "templates";

export interface UploadSummary {
  id: string;
  fileName: string;
  /** ISO timestamp. */
  uploadedAt: string;
  /** ISO date (YYYY-MM-DD). */
  asOfDate: string;
  dateFormat: DateFormat | null;
  rowsRead: number;
  duplicatesDropped: number;
  applications: number;
  /** Applications not in a final status. */
  active: number;
  /** Calculated with the current settings. */
  stuck: number;
  actionNeeded: number;
}

export type Question =
  | { kind: "date_format"; example: string }
  | { kind: "column_mapping"; missing: Field[]; unsure: Field[]; headers: string[] };

export interface CollectAnswers {
  dateFormat?: DateFormat;
  columnMapping?: ColumnMapping;
  /** ISO date; defaults to the day of the Upload. */
  asOfDate?: string;
}

export type CollectResult =
  | { status: "saved"; upload: UploadSummary }
  | { status: "needs_input"; questions: Question[] };

export interface StuckResult {
  extra: Record<string, string>;
  statusRead?: string;
  applicationId: string;
  candidateName: string;
  email: string;
  jobTitle: string;
  status: string;
  /** Resolved Hiring Manager, or NO_HIRING_MANAGER. */
  manager: string;
  /** Null when flagged. */
  daysStuck: number | null;
  threshold: number;
  /** Days stuck minus threshold. Negative while on track; null when flagged. */
  daysOverdue: number | null;
  /** Null while on track or flagged. */
  reason: StuckReason | null;
  nextAction: string | null;
  flags: Flag[];
  rawStatusDate: string;
  /** ISO date or null. */
  statusDate: string | null;
  assessmentScore: number | null;
  /** For example "Also re-applied on 28 Nov 2026". */
  note: string | null;
  /**
   * Position on the severity gradient, 0 to 3:
   * 0 green (0 days) → 1 amber (80% of threshold) → 2 orange (at threshold) → 3 deep red (14+ days overdue).
   * Null when flagged.
   */
  severity: number | null;
}

export interface ManagerGroup {
  manager: string;
  isNoHiringManager: boolean;
  /** Most overdue first, then candidate name A–Z. */
  stuck: StuckResult[];
  actionNeeded: StuckResult[];
  /** Only filled when requested. Least time left first. */
  onTrack: StuckResult[];
  /** Applications not in a final status. */
  activeCount: number;
}

export interface ResultsFilter {
  manager?: string;
  flag?: Flag;
  includeOnTrack?: boolean;
}

export interface ResultsView {
  upload: UploadSummary;
  /** Manager A–Z, NO_HIRING_MANAGER last. Groups contain at least one row matching the filter. */
  groups: ManagerGroup[];
}

export type EmailRequest = { template?: EmailTemplate } & (
  | { kind: "manager_summary"; manager?: string }
  | { kind: "candidate"; applicationId: string }
);

export interface EmailDraft {
  kind: "manager_summary" | "candidate";
  manager?: string;
  applicationId?: string;
  subject: string;
  body: string;
  /** RFC 5322 text with Subject and body, no recipient. */
  eml: string;
}

export type UploadRecord = Omit<
  UploadSummary,
  "applications" | "active" | "stuck" | "actionNeeded"
>;

export interface Application {
  extra: Record<string, string>;
  applicationId: string;
  candidateId: string;
  candidateName: string;
  email: string;
  rowNumber: number;
  jobTitle: string;
  hiringManager: string;
  status: string;
  rawStatusDate: string;
  statusDate: string | null;
  assessmentScore: number | null;
}

export type UploadInput =
  | { fileName: string; bytes: Uint8Array }
  | { csvText: string; fileName?: string }
  | { filePath: string };

export type ProcessingStage = "reading" | "matching" | "statuses" | "smart" | "saving";
export type UploadProcessing = { fileName: string } & (
  | { stage: ProcessingStage }
  | { stage: "done"; result: Extract<CollectResult, { status: "saved" }> }
  | { stage: "needs_input"; result: Extract<CollectResult, { status: "needs_input" }> }
  | { stage: "failed"; message: string }
);
