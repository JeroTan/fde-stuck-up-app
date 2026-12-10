import type { SmartUploadPreferences, SmartUploadStatus } from "@/packages/smart-upload/types";
import type {
  CollectAnswers,
  CollectResult,
  UploadProcessing,
  EmailDraft,
  EmailRequest,
  MatchReport,
  ResultsFilter,
  ResultsView,
  Settings,
  SettingsSection,
  UploadSummary,
  UploadJob,
} from "@/packages/core/types";

export class ApiProblem extends Error {
  constructor(
    message: string,
    readonly code: string,
    readonly status: number,
  ) {
    super(message);
  }
}

const FALLBACK = "We couldn't reach the app. Check that it's still running, then try again.";

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, init);
  } catch {
    throw new ApiProblem(FALLBACK, "offline", 0);
  }
  if (res.status === 204) return undefined as T;
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    throw new ApiProblem(body?.message ?? FALLBACK, body?.code ?? "unknown", res.status);
  }
  return body as T;
}

const json = (method: string, data: unknown): RequestInit => ({
  method,
  headers: { "content-type": "application/json" },
  body: JSON.stringify(data),
});

let writesInFlight = 0;
let processingUpload = false;
export function setUploadWriting(active: boolean) {
  processingUpload = active;
}
export const tabIsWriting = () => writesInFlight > 0 || processingUpload;

async function write<T>(url: string, init: RequestInit) {
  writesInFlight++;
  try {
    const result = await request<T>(url, init);
    if (!(result && typeof result === "object" && "status" in result && result.status === "needs_input")) {
      const change = await api.lastChanged().catch(() => null);
      if (change) window.dispatchEvent(new CustomEvent("app-write", { detail: change.lastChangedAt }));
    }
    return result;
  } finally {
    writesInFlight--;
  }
}

function uploadForm(file: File, answers?: CollectAnswers) {
  const form = new FormData();
  form.append("file", file);
  if (answers) form.append("answers", JSON.stringify(answers));
  return form;
}

export const api = {
  smartUploadStatus: () => request<SmartUploadStatus>("/api/smart-upload"),
  installSmartUpload: () => write<SmartUploadStatus>("/api/smart-upload", { method: "POST" }),
  cancelSmartUpload: () => write<SmartUploadStatus>("/api/smart-upload/cancel", { method: "POST" }),
  uninstallSmartUpload: () => write<SmartUploadStatus>("/api/smart-upload", { method: "DELETE" }),
  setSmartUpload: (patch: Partial<SmartUploadPreferences>) => write<SmartUploadStatus>("/api/smart-upload", json("PATCH", patch)),
  collectUpload: (file: File, answers?: CollectAnswers) =>
    write<CollectResult>("/api/uploads", { method: "POST", body: uploadForm(file, answers) }),
  startUpload: (file: File) =>
    request<{ jobId: string }>("/api/upload-jobs", { method: "POST", body: uploadForm(file) }),
  uploadJob: (id: string) => request<UploadProcessing>(`/api/upload-jobs/${encodeURIComponent(id)}`, { cache: "no-store" }),
  resumeUpload: (id: string, answers: CollectAnswers) =>
    request<{ jobId: string }>(`/api/upload-jobs/${encodeURIComponent(id)}`, json("POST", answers)),
  listUploads: () => request<UploadSummary[]>("/api/uploads"),
  deleteUpload: (id: string) => write<void>(`/api/uploads/${encodeURIComponent(id)}`, { method: "DELETE" }),
  setAsOfDate: (id: string, asOfDate: string) =>
    write<UploadSummary>(`/api/uploads/${encodeURIComponent(id)}`, json("PATCH", { asOfDate })),
  getResults(id: string, filter: ResultsFilter = {}) {
    const q = new URLSearchParams();
    if (filter.manager) q.set("manager", filter.manager);
    if (filter.flag) q.set("flag", filter.flag);
    if (filter.includeOnTrack) q.set("includeOnTrack", "1");
    const qs = q.toString();
    return request<ResultsView>(`/api/uploads/${encodeURIComponent(id)}/results${qs ? `?${qs}` : ""}`);
  },
  getMatchReport: (id: string) => request<MatchReport | null>(`/api/uploads/${encodeURIComponent(id)}/match-report`),
  getUploadJobs: (id: string) => request<UploadJob[]>(`/api/uploads/${encodeURIComponent(id)}/jobs`),
  composeEmails: (id: string, req: EmailRequest) =>
    request<EmailDraft[]>(`/api/uploads/${encodeURIComponent(id)}/emails`, json("POST", req)),
  getSettings: () => request<Settings>("/api/settings"),
  saveSettings: (patch: Partial<Settings>) => write<Settings>("/api/settings", json("PATCH", patch)),
  resetSettings: (section: SettingsSection) => write<Settings>("/api/settings/reset", json("POST", { section })),
  lastChanged: () => request<{ lastChangedAt: string }>("/api/last-changed"),
};
