import { useSyncExternalStore } from "react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import type { SmartUploadStatus } from "@/packages/smart-upload/types";

let current: SmartUploadStatus | null = null;
let version = 0;
let timer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

function publish(next: SmartUploadStatus) {
  current = next;
  for (const listener of listeners) listener();
  clearTimeout(timer);
  if (next.state === "downloading" && listeners.size) timer = setTimeout(refresh, 500);
}
async function refresh() {
  const requested = version;
  try {
    const next = await api.smartUploadStatus();
    if (requested === version) publish(next);
  } catch (error) {
    if (requested !== version || !listeners.size) return;
    toast.error((error as Error).message, { id: "smart-upload-connection", position: "bottom-left" });
    timer = setTimeout(refresh, 3000);
  }
}
function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) void refresh();
  return () => {
    listeners.delete(listener);
    if (!listeners.size) clearTimeout(timer);
  };
}
export const useSmartUpload = () =>
  useSyncExternalStore(
    subscribe,
    () => current,
    () => null,
  );

let mutations = Promise.resolve();
export function change(operation: () => Promise<SmartUploadStatus>) {
  mutations = mutations.then(async () => {
    ++version;
    try {
      const next = await operation();
      ++version;
      publish(next);
    } catch (error) {
      toast.error((error as Error).message, { position: "bottom-left" });
      await refresh();
    }
  });
  return mutations;
}
export function size(bytes: number) {
  if (bytes >= 1e9) return (bytes / 1e9).toFixed(1) + " GB";
  if (bytes >= 1e6) return (bytes / 1e6).toFixed(1) + " MB";
  if (bytes >= 1000) return (bytes / 1000).toFixed(1) + " KB";
  return bytes + " B";
}
