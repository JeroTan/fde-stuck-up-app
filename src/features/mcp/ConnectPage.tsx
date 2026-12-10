import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { useState } from "react";
import type { AgentInfo } from "@/packages/agent-connect";
import { Button } from "@/components/ui/button";
import { copyText } from "@/lib/clipboard";

type Change = { preview: string; path: string; changed: boolean };

function SetupSnippet({ info }: { info: AgentInfo }) {
  const [feedback, setFeedback] = useState("");
  return (
    <section
      className="space-y-2 border-t border-line py-4"
      aria-label={info.label + " setup"}
    >
      <h3 className="font-semibold">{info.label}</h3>
      {info.agent === "desktop" && (
        <p>
          Claude Desktop can't reach this computer's address directly. Copy this
          bridge setup into its config file.
        </p>
      )}
      <pre className="whitespace-pre-wrap break-all rounded-control bg-surface p-3 text-label">
        {info.snippet}
      </pre>
      <Button
        className="min-h-11"
        onClick={async () =>
          setFeedback(
            (await copyText(info.snippet))
              ? "Copied"
              : "Select and copy the setup above.",
          )
        }
      >
        Copy
      </Button>
      <span className="ml-2 text-ink-muted" role="status">
        {feedback}
      </span>
    </section>
  );
}

export default function ConnectPage({ agents }: { agents: AgentInfo[] }) {
  const [items, setItems] = useState(agents);
  const [fresh, setFresh] = useState<string[]>([]);
  const [agent, setAgent] = useState("claude");
  const [folder, setFolder] = useState("");
  const [preview, setPreview] = useState<Change | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const detected = items.filter((a) => a.detected);
  async function change(
    name: string,
    scope: "user" | "project",
    opts: { preview?: boolean; remove?: boolean } = {},
  ) {
    setBusy(true);
    setNotice("");
    try {
      const response = await fetch("/api/agents/connect", {
        method: opts.remove ? "DELETE" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          agent: name,
          scope,
          projectPath: scope === "project" ? folder : undefined,
          preview: opts.preview,
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message);
      if (scope === "project") {
        setPreview(opts.preview && result.changed ? result : null);
        if (!opts.preview || !result.changed)
          setNotice(
            result.changed
              ? "Added to project."
              : "Already connected to this project.",
          );
      } else {
        setFresh((names) => opts.remove || !result.changed ? names.filter((a) => a !== name) : [...names, name]);
        setItems((list) =>
          list.map((a) =>
            a.agent === name ? { ...a, connected: !opts.remove } : a,
          ),
        );
      }
    } catch (e) {
      setNotice(
        e instanceof Error
          ? e.message
          : "Could not update the setup. Try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="mt-8 max-w-3xl">
      <section aria-labelledby="detected">
        <h2 id="detected" className="mb-3 text-section font-semibold">
          Detected agents
        </h2>
        {!detected.length && (
          <p>
            We didn't find a supported agent on this computer. Open Advanced to
            set one up by hand.
          </p>
        )}
        {detected.map((a) => (
          <div
            key={a.agent}
            className="flex flex-wrap items-center justify-between gap-3 border-t border-line py-4"
          >
            <div>
              <h3 className="font-semibold">{a.label}</h3>
              <p className="text-ink-muted" aria-live="polite">
                {a.connected
                  ? fresh.includes(a.agent) ? `Connected. Restart ${a.label} to use it.` : "Connected"
                  : "Found on this computer"}
              </p>
            </div>
            {a.agent === "desktop" ? (
              <a
                href="#desktop-setup"
                className="inline-flex min-h-11 items-center text-brand underline"
                onClick={() => {
                  const advanced =
                    document.querySelector<HTMLDetailsElement>("#advanced");
                  if (advanced) advanced.open = true;
                }}
              >
                Copy setup
              </a>
            ) : (
              <Button
                className="min-h-11"
                disabled={busy}
                onClick={() => change(a.agent, "user", { remove: a.connected })}
              >
                {a.connected ? "Disconnect" : "Connect"}
              </Button>
            )}
          </div>
        ))}
      </section>
      <div role="status" className="my-2 text-ink">
        {busy ? "Checking config…" : notice}
      </div>
      <details id="advanced" className="mt-6 border-t border-line">
        <summary className="min-h-11 py-3 font-semibold hover:text-brand">
          Advanced{" "}
          <span className="block text-body font-normal text-ink-muted">
            Connect a project, or set up by hand
          </span>
        </summary>
        <div className="my-4 space-y-4">
          <div>
            <Label htmlFor="project-agent" className="block font-medium">
              Agent
            </Label>
            <NativeSelect
              id="project-agent"
              className="block"
              disabled={busy}
              value={agent}
              onChange={(e) => {
                setAgent(e.target.value);
                setPreview(null);
                setNotice("");
              }}
            >
              {items
                .filter((a) => a.agent !== "desktop" && a.agent !== "copilot")
                .map((a) => (
                  <NativeSelectOption key={a.agent} value={a.agent}>
                    {a.label}
                  </NativeSelectOption>
                ))}
            </NativeSelect>
          </div>
          <Label className="block font-medium">
            Project folder path
            <Input
              className="block"
              disabled={busy}
              aria-describedby="folder-help"
              value={folder}
              onChange={(e) => {
                setFolder(e.target.value);
                setPreview(null);
                setNotice("");
              }}
            />
          </Label>
          <p id="folder-help" className="text-label text-ink-muted">
            Paste the full path, like C:\Users\you\projects\hiring
          </p>
          {preview ? (
            <div className="space-y-3">
              <p className="break-all font-medium">{preview.path}</p>
              <pre className="whitespace-pre-wrap break-all bg-surface p-3 text-label">
                {preview.preview}
              </pre>
              {agent === "codex" && <p className="text-label text-ink-muted">Codex reads this file only in projects you've marked as trusted in Codex.</p>}
              <Button
                className="min-h-11"
                disabled={busy}
                variant="primary"
                onClick={() => change(agent, "project")}
              >
                Add to project
              </Button>
              <Button
                className="ml-2 min-h-11"
                disabled={busy}
                onClick={() => setPreview(null)}
              >
                Cancel
              </Button>
            </div>
          ) : (
            <Button
              className="min-h-11"
              disabled={busy || !folder.trim()}
              onClick={() => change(agent, "project", { preview: true })}
            >
              Preview change
            </Button>
          )}
        </div>
        <h2 className="mb-3 mt-8 text-section font-semibold">Copy setup</h2>
        {items.map((info) => (
          <div key={info.agent} id={info.agent + "-setup"}>
            <SetupSnippet info={info} />
          </div>
        ))}
      </details>
    </div>
  );
}
