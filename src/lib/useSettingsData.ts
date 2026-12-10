import { useEffect, useState } from "react";
import type { ResultsView, Settings, UploadJob } from "@/packages/core/types";
import { api, ApiProblem } from "./api";

export function useSettingsData(includeJobs = false) {
  const [data, setData] = useState<{ settings: Settings; results: ResultsView | null; jobs: UploadJob[] } | null>(null);
  const [problem, setProblem] = useState("");
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    let live = true;
    setProblem("");
    Promise.all([
      api.getSettings(),
      api.getResults("latest", { includeOnTrack: true }).catch((e) => {
        if (e instanceof ApiProblem && e.code === "not_found") return null;
        throw e;
      }),
    ])
      .then(async ([settings, results]) => {
        const jobs = includeJobs && results ? await api.getUploadJobs(results.upload.id) : [];
        if (live) setData({ settings, results, jobs });
      })
      .catch((e) => live && setProblem(e.message));
    return () => {
      live = false;
    };
  }, [revision, includeJobs]);
  return { data, problem, reload: () => setRevision((n) => n + 1), setData };
}
