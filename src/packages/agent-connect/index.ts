import {
  accessSync,
  chmodSync,
  constants,
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { homedir } from "node:os";
import { delimiter, dirname, isAbsolute, join } from "node:path";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { editConfig, labels, snippet, type Agent } from "./lib/config";

const input = z.strictObject({
  agent: z.enum(["claude", "codex", "cursor", "vscode", "copilot"]),
  scope: z.enum(["project", "user"]),
  projectPath: z.string().optional(),
  preview: z.boolean().optional(),
});
function read(path: string) {
  try {
    return readFileSync(path, "utf8");
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return undefined;
    throw e;
  }
}

function replace(path: string, text: string, newMode?: number) {
  const existing = statSync(path, { throwIfNoEntry: false });
  const temp = path + "." + randomUUID();
  try {
    writeFileSync(temp, text, { mode: existing ? 0o600 : newMode, flag: "wx" });
    if (existing) chmodSync(temp, existing.mode & 0o7777);
    renameSync(temp, path);
  } finally {
    rmSync(temp, { force: true });
  }
}

export function createAgentConnect({
  homeDir = homedir(),
  env = process.env,
} = {}) {
  const userData =
    process.platform === "darwin"
      ? join(homeDir, "Library", "Application Support")
      : process.platform === "win32"
        ? (env.APPDATA ?? join(homeDir, "AppData", "Roaming"))
        : (env.XDG_CONFIG_HOME ?? join(homeDir, ".config"));
  function target(agent: Exclude<Agent, "desktop">, project?: string) {
    const base = project ?? homeDir;
    switch (agent) {
      case "claude":
        return join(base, project ? ".mcp.json" : ".claude.json");
      case "codex":
        return join(base, ".codex", "config.toml");
      case "cursor":
        return join(base, ".cursor", "mcp.json");
      case "vscode":
        return project
          ? join(project, ".vscode", "mcp.json")
          : join(userData, "Code", "User", "mcp.json");
      case "copilot":
        return join(homeDir, ".copilot", "mcp-config.json");
    }
  }
  function hasClaude() {
    return (env.PATH ?? "")
      .split(delimiter)
      .filter(Boolean)
      .some((dir) =>
        (process.platform === "win32" ? [".exe", ".cmd", ".bat"] : [""]).some(
          (ext) => {
            const path = join(dir, "claude" + ext);
            try {
              accessSync(path, constants.X_OK);
              return statSync(path).isFile();
            } catch {
              return false;
            }
          },
        ),
      );
  }
  function list() {
    const found = {
      claude: existsSync(target("claude")) || hasClaude(),
      codex: existsSync(join(homeDir, ".codex")),
      cursor: existsSync(join(homeDir, ".cursor")),
      vscode: existsSync(join(userData, "Code")),
      copilot: existsSync(join(homeDir, ".copilot")),
      desktop: existsSync(join(userData, "Claude")),
    };
    return (Object.keys(labels) as Agent[]).map((agent) => {
      let connected = false;
      if (agent !== "desktop" && found[agent]) {
        try {
          connected = editConfig(agent, read(target(agent)), false).connected;
        } catch {
          /* Connect reports config errors when requested. */
        }
      }
      return {
        agent,
        label: labels[agent],
        detected: found[agent],
        connected,
        snippet: snippet(agent),
      };
    });
  }
  function connect(body: unknown, remove = false) {
    const parsed = input.safeParse(body);
    if (!parsed.success)
      throw new Error("Choose a supported agent and connection scope.");
    const { agent, scope, projectPath, preview } = parsed.data;
    if (agent === "copilot" && scope === "project")
      throw new Error(
        "GitHub Copilot CLI supports user setup only. Use Connect under Detected agents.",
      );
    if (
      scope === "project" &&
      (!projectPath ||
        !isAbsolute(projectPath) ||
        !statSync(projectPath, { throwIfNoEntry: false })?.isDirectory())
    )
      throw new Error("Paste the full path to an existing project folder.");
    const path = target(agent, scope === "project" ? projectPath : undefined);
    const original = read(path);
    const { next, preview: lines } = editConfig(agent, original, remove);
    const changed = next !== (original ?? "");
    if (changed && !preview) {
      mkdirSync(dirname(path), { recursive: true });
      const newMode = scope === "user" ? 0o600 : undefined;
      if (original !== undefined)
        replace(
          path + ".bak",
          original,
          newMode ?? statSync(path).mode & 0o777,
        );
      replace(path, next, newMode);
    }
    return { preview: lines, path, changed };
  }
  return { list, connect };
}
export type AgentInfo = ReturnType<
  ReturnType<typeof createAgentConnect>["list"]
>[number];
