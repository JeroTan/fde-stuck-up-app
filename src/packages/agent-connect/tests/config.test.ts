import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, expect, test } from "vitest";
import { createAgentConnect } from "..";

let homeDir: string;
let agents: ReturnType<typeof createAgentConnect>;
beforeEach(() => {
  homeDir = mkdtempSync(join(process.cwd(), ".agent-test-"));
  agents = createAgentConnect({
    homeDir,
    env: { PATH: "", APPDATA: homeDir, XDG_CONFIG_HOME: homeDir },
  });
});
afterEach(() => rmSync(homeDir, { recursive: true }));
const user = { agent: "claude", scope: "user" };

test("previews without writing, merges a user entry, backs up and disconnects", () => {
  const path = join(homeDir, ".claude.json");
  const original = JSON.stringify({
    theme: "dark",
    mcpServers: { keep: { command: "keep" } },
  });
  writeFileSync(path, original);
  expect(agents.connect({ ...user, preview: true }).changed).toBe(true);
  expect(readFileSync(path, "utf8")).toBe(original);
  expect(existsSync(path + ".bak")).toBe(false);
  agents.connect(user);
  expect(readFileSync(path + ".bak", "utf8")).toBe(original);
  expect(agents.list().find((a) => a.agent === "claude")).toMatchObject({
    detected: true,
    connected: true,
  });
  expect(agents.connect(user).changed).toBe(false);
  agents.connect(user, true);
  expect(JSON.parse(readFileSync(path, "utf8"))).toEqual(JSON.parse(original));
});

test("invalid JSON and missing project directories stay untouched", () => {
  const path = join(homeDir, ".claude.json");
  writeFileSync(path, "{");
  expect(() => agents.connect(user)).toThrow("invalid JSON");
  expect(readFileSync(path, "utf8")).toBe("{");
  expect(existsSync(path + ".bak")).toBe(false);
  expect(() =>
    agents.connect({
      ...user,
      scope: "project",
      projectPath: join(homeDir, "absent"),
    }),
  ).toThrow("existing project folder");
});

test("previews a project without creating its config folder", () => {
  const project = { agent: "cursor", scope: "project", projectPath: homeDir };
  expect(agents.connect({ ...project, preview: true }).changed).toBe(true);
  expect(existsSync(join(homeDir, ".cursor"))).toBe(false);
  expect(agents.connect(project).path).toBe(
    join(homeDir, ".cursor", "mcp.json"),
  );
});

test("appends, replaces and removes only the named TOML table", () => {
  const input = { ...user, agent: "codex" };
  mkdirSync(join(homeDir, ".codex"));
  const path = join(homeDir, ".codex", "config.toml");
  const before = "# keep formatting\n[other]\na  =  42\n\n";
  const after = '\n# next server\n[mcp_servers.keep]\ncommand = "keep"\n';
  writeFileSync(path, before);
  agents.connect(input);
  const appended = readFileSync(path, "utf8");
  expect(appended).toBe(
    before +
      '[mcp_servers.stuck-candidates]\nurl = "http://127.0.0.1:4321/mcp"\n',
  );
  writeFileSync(
    path,
    before + '[mcp_servers.stuck-candidates]\ncommand = "old"\n' + after,
  );
  agents.connect(input);
  expect(readFileSync(path, "utf8")).toBe(appended + after);
  expect(agents.connect(input).changed).toBe(false);
  agents.connect(input, true);
  expect(readFileSync(path, "utf8")).toBe(before + after);
});

test("empty home offers manual setup and the desktop bridge stays copy-only", () => {
  expect(agents.list().every((a) => !a.detected)).toBe(true);
  const desktop = agents.list().find((a) => a.agent === "desktop")!;
  expect(JSON.parse(desktop.snippet).mcpServers["stuck-candidates"]).toEqual({
    command: "npx",
    args: ["mcp-remote", "http://127.0.0.1:4321/mcp"],
  });
  expect(() => agents.connect({ ...user, agent: "desktop" })).toThrow(
    "supported agent",
  );
});
