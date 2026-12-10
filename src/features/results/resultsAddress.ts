import { useMemo, useSyncExternalStore } from "react";
import { columns, facets, type Facet, type ResultsState, type SortColumn } from "./filterResults";

function subscribe(listener: () => void) {
  window.addEventListener("popstate", listener);
  window.addEventListener("results-address", listener);
  return () => {
    window.removeEventListener("popstate", listener);
    window.removeEventListener("results-address", listener);
  };
}

export function updateAddress(changes: ResultsState & { upload?: string; view?: string }) {
  const url = new URL(location.href);
  for (const [key, value] of Object.entries(changes)) {
    url.searchParams.delete(key);
    if (value === undefined || value === "") continue;
    for (const item of Array.isArray(value) ? value : [value]) url.searchParams.append(key, String(item));
  }
  if (url.href === location.href) return;
  history.pushState(history.state, "", url);
  window.dispatchEvent(new Event("results-address"));
}

function readAddress(search: string) {
  const params = new URLSearchParams(search);
  const view = params.get("view");
  const mode = view === "cards" ? "Cards" : view === "bubbles" ? "Bubbles" : "Table";
  const state: ResultsState = {
    q: params.get("q") ?? "",
    grouped: params.get("grouped") !== "false",
    needAction: params.get("needAction") === "true",
  };
  if (params.has("onTime")) state.onTime = params.get("onTime") === "true";
  for (const key of Object.keys(facets) as Facet[]) state[key] = [...new Set(params.getAll(key).filter(Boolean))];
  for (const key of ["from", "to"] as const) {
    const raw = params.get(key);
    if (raw && Number.isSafeInteger(Number(raw))) state[key] = Number(raw);
  }
  const sort = params.get("sort");
  if (sort && Object.hasOwn(columns, sort)) {
    state.sort = sort as SortColumn;
    state.direction = params.get("direction") === "asc" ? "asc" : "desc";
  }
  return { mode, upload: params.get("upload"), state };
}

export function useResultsAddress() {
  const search = useSyncExternalStore(
    subscribe,
    () => location.search,
    () => "",
  );
  return useMemo(() => readAddress(search), [search]);
}

export const clearFilters = () =>
  updateAddress({
    q: undefined,
    manager: [],
    status: [],
    job: [],
    reason: [],
    from: undefined,
    to: undefined,
    needAction: undefined,
    onTime: undefined,
  });
