import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
import { api, tabIsWriting } from "@/lib/api";

const messages = {
  added: "Your agent added a new upload.",
  removed: "Your agent removed an upload.",
  settings: "Your agent changed your settings.",
};

export default function AgentBanner() {
  const [notice, setNotice] = useState<keyof typeof messages | null>(null);
  useEffect(() => {
    let seen: string | undefined;
    let previous: { count: number; newest?: string } | undefined;
    let active = true;
    let polling = false;
    let version = 0;
    function ownWrite() {
      version++;
      previous = undefined;
      seen = undefined;
      void check();
    }
    async function check() {
      if (document.visibilityState !== "visible" || polling || (tabIsWriting() && previous)) return;
      polling = true;
      const start = version;
      try {
        const { lastChangedAt } = await api.lastChanged();
        if (seen === lastChangedAt || start !== version) return;
        const uploads = await api.listUploads();
        if (!active || start !== version || (tabIsWriting() && previous)) return;
        const next = { count: uploads.length, newest: uploads[0]?.id };
        if (previous) {
          if (next.count < previous.count) setNotice("removed");
          else if (next.count > previous.count || next.newest !== previous.newest) setNotice("added");
          else setNotice("settings");
        }
        previous = next;
        seen = lastChangedAt;
      } catch {
        // A failed read leaves the previous snapshot available for the next poll.
      } finally {
        polling = false;
        if (active && start !== version) void check();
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
        {notice && messages[notice]}
      </div>
      {notice && (
        <div className="flex items-center justify-between gap-2 border-b border-line bg-surface pl-4 text-ink">
          <p>
            {messages[notice]}{" "}
            {notice === "added" && (
              <a
                href="/results?upload=latest"
                className="inline-flex min-h-11 items-center text-brand underline"
              >
                View it
              </a>
            )}
          </p>
          <Button variant="quiet" size="icon"
            aria-label="Dismiss"
            className="min-h-11 min-w-11 hover:bg-sidebar"
            onClick={() => setNotice(null)}
          >
            ✕
          </Button>
        </div>
      )}
    </div>
  );
}
