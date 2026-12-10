import type {
  CollectAnswers,
  CollectResult,
  EmailDraft,
  EmailRequest,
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

export const api = {
  collectUpload(file: File, answers?: CollectAnswers) {
    const form = new FormData();
    form.append("file", file);
    if (answers) form.append("answers", JSON.stringify(answers));
    return request<CollectResult>("/api/uploads", { method: "POST", body: form });
  },
  listUploads: () => request<UploadSummary[]>("/api/uploads"),
  deleteUpload: (id: string) => request<void>(`/api/uploads/${encodeURIComponent(id)}`, { method: "DELETE" }),
  setAsOfDate: (id: string, asOfDate: string) =>
    request<UploadSummary>(`/api/uploads/${encodeURIComponent(id)}`, json("PATCH", { asOfDate })),
  getResults(id: string, filter: ResultsFilter = {}) {
    const q = new URLSearchParams();
    if (filter.manager) q.set("manager", filter.manager);
    if (filter.flag) q.set("flag", filter.flag);
    if (filter.includeOnTrack) q.set("includeOnTrack", "1");
    const qs = q.toString();
    return request<ResultsView>(`/api/uploads/${encodeURIComponent(id)}/results${qs ? `?${qs}` : ""}`);
  },
  getUploadJobs: (id: string) => request<UploadJob[]>(`/api/uploads/${encodeURIComponent(id)}/jobs`),
  composeEmails: (id: string, req: EmailRequest) =>
    request<EmailDraft[]>(`/api/uploads/${encodeURIComponent(id)}/emails`, json("POST", req)),
  getSettings: () => request<Settings>("/api/settings"),
  saveSettings: (patch: Partial<Settings>) => request<Settings>("/api/settings", json("PATCH", patch)),
  resetSettings: (section: SettingsSection) => request<Settings>("/api/settings/reset", json("POST", { section })),
  lastChanged: () => request<{ lastChangedAt: string }>("/api/last-changed"),
};
