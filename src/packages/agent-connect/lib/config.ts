import { parse } from "smol-toml";
import { isDeepStrictEqual } from "node:util";

const name = "stuck-candidates";
const url = "http://127.0.0.1:4321/mcp";
export const labels = {
  claude: "Claude Code",
  codex: "Codex",
  cursor: "Cursor",
  vscode: "VS Code",
  copilot: "GitHub Copilot CLI",
  desktop: "Claude Desktop",
};
export type Agent = keyof typeof labels;
function entry(agent: Agent) {
  if (agent === "desktop") return { command: "npx", args: ["mcp-remote", url] };
  return agent === "cursor" || agent === "codex"
    ? { url }
    : { type: "http", url };
}
function serverKey(agent: Agent) {
  return agent === "vscode" ? "servers" : "mcpServers";
}
export function snippet(agent: Agent) {
  return agent === "codex"
    ? `[mcp_servers.${name}]\nurl = "${url}"`
    : JSON.stringify({ [serverKey(agent)]: { [name]: entry(agent) } }, null, 2);
}
function object(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function editToml(source: string, remove: boolean) {
  let parsed;
  try {
    parsed = parse(source);
  } catch {
    throw new Error(
      "The existing config contains invalid TOML. Correct it and try again.",
    );
  }
  const servers = parsed.mcp_servers;
  if (servers !== undefined && !object(servers))
    throw new Error("The mcp_servers setting must be a table.");
  const current = servers?.[name];
  const connected =
    object(current) && isDeepStrictEqual({ ...current }, entry("codex"));
  if (remove ? current === undefined : connected)
    return { next: source, connected, preview: "" };
  const newline = source.includes("\r\n") ? "\r\n" : "\n";
  const block = snippet("codex").replaceAll("\n", newline) + newline;
  let next;
  if (current === undefined) {
    next = source + (source && !source.endsWith("\n") ? newline : "") + block;
  } else {
    const start =
      /^[ \t]*\[\s*(?:mcp_servers|"mcp_servers"|'mcp_servers')\s*\.\s*(?:stuck-candidates|"stuck-candidates"|'stuck-candidates')\s*\][^\S\r\n]*(?:#[^\r\n]*)?\r?$/m.exec(
        source,
      );
    if (!start)
      throw new Error(
        "Open the Codex config and move stuck-candidates into its own table before continuing.",
      );
    const after = source
      .slice(start.index + start[0].length)
      .replace(/^\n/, "");
    const boundary = /^[ \t]*\[/m.exec(after)?.index ?? after.length;
    const lines = after.slice(0, boundary).split(/(?<=\n)/);
    let end = lines.length;
    while (end > 0 && /^(?:\s*|[ \t]*#[^\n]*\n?)$/.test(lines[end - 1])) end--;
    const trailing = lines.slice(end).join("");
    next =
      source.slice(0, start.index) +
      (remove ? "" : block) +
      trailing +
      after.slice(boundary);
  }
  const expected = parsed;
  const entries = (expected.mcp_servers ??= Object.create(null));
  if (object(entries)) {
    if (remove) delete entries[name];
    else entries[name] = Object.assign(Object.create(null), { url });
  }
  const actual = parse(next);
  if (
    remove &&
    object(entries) &&
    !Object.keys(entries).length &&
    !actual.mcp_servers
  )
    delete expected.mcp_servers;
  if (!isDeepStrictEqual(actual, expected))
    throw new Error(
      "This Codex config needs a manual change. Use the copy setup instead.",
    );
  return { next, connected, preview: remove ? "" : block.trimEnd() };
}

export function editConfig(
  agent: Agent,
  source: string | undefined,
  remove: boolean,
) {
  if (agent === "codex") return editToml(source ?? "", remove);
  let config: unknown;
  try {
    config = source === undefined ? {} : JSON.parse(source);
  } catch {
    throw new Error(
      "The existing config contains invalid JSON. Correct it and try again.",
    );
  }
  const key = serverKey(agent);
  if (!object(config) || (key in config && !object(config[key])))
    throw new Error(
      `The existing config must contain a JSON object with a "${key}" object.`,
    );
  const servers = (config[key] ?? {}) as Record<string, unknown>;
  const connected = isDeepStrictEqual(servers[name], entry(agent));
  if (remove ? !Object.hasOwn(servers, name) : connected)
    return { next: source ?? "", connected, preview: "" };
  const hadServers = Object.hasOwn(config, key);
  config[key] = servers;
  if (remove) delete servers[name];
  else servers[name] = entry(agent);
  const next = JSON.stringify(config, null, 2) + "\n";
  let preview = "";
  if (!remove) {
    const lines = snippet(agent).split("\n");
    if (source === undefined) preview = next.trimEnd();
    else if (!hadServers) preview = lines.slice(1, -1).join("\n");
    else {
      const added = lines.slice(2, -2).join("\n");
      preview = next.includes(added + ",") ? added + "," : added;
    }
  }
  return { next, connected, preview };
}
