import { useEffect, useState } from "react";
import { api, tabIsWriting } from "@/lib/api";

export default function AgentBanner() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    let seen: string | undefined;
    let active = true;
    let polling = false;
    function ownWrite(event: Event) {
      seen = (event as CustomEvent<string>).detail;
    }
    async function check() {
      if (document.visibilityState !== "visible" || tabIsWriting() || polling)
        return;
      polling = true;
      const baseline = seen;
      try {
        const change = await api.lastChanged();
        if (
          active &&
          !tabIsWriting() &&
          baseline === seen &&
          seen !== change.lastChangedAt
        ) {
          if (seen !== undefined) setVisible(true);
          seen = change.lastChangedAt;
        }
      } catch {
        // Retry on the next visible poll if the local server was interrupted.
      } finally {
        polling = false;
      }
    }
    void check();
    const timer = window.setInterval(check, 5000);
    document.addEventListener("visibilitychange", check);
    window.addEventListener("app-write", ownWrite);
    return () => {
      active = false;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("app-write", ownWrite);
    };
  }, []);
  return (
    <div className="sticky top-0 z-30 h-0">
      <div aria-live="polite" aria-atomic="true" className="sr-only">
        {visible && "Your agent added a new upload."}
      </div>
      {visible && (
        <div className="flex items-center justify-between gap-2 border-b border-line bg-surface pl-4 text-ink">
          <p>
            Your agent added a new upload.{" "}
            <a href="/results?upload=latest" className="text-accent underline">
              View it
            </a>
          </p>
          <button
            aria-label="Dismiss"
            className="min-h-11 min-w-11 hover:bg-sidebar"
            onClick={() => setVisible(false)}
          >
            ✕
          </button>
        </div>
      )}
    </div>
  );
}
