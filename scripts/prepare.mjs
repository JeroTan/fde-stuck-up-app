// Runs before `npm start` and `npm run dev` so a fresh clone needs only one command.
// Node built-ins only: dependencies may not be installed yet when this runs.
import { spawnSync } from "node:child_process";
import { existsSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const [major, minor] = process.versions.node.split(".").map(Number);

if (major < 24 || (major === 24 && minor < 15)) {
  console.error(
    `\nStuck Candidates needs Node.js 24.15 or newer. You have ${process.versions.node}.\n` +
      "Install a newer Node.js from https://nodejs.org, then run the command again.\n",
  );
  process.exit(1);
}

const lock = join(root, "package-lock.json");
// npm writes this file on every install, so it tells us when node_modules was last synced.
const installed = join(root, "node_modules", ".package-lock.json");
const stale = !existsSync(installed) || statSync(installed).mtimeMs < statSync(lock).mtimeMs;

if (stale) {
  console.log("\nInstalling dependencies (first run only)...\n");
  // npm_execpath points at npm's own CLI, which avoids the npm/npm.cmd difference on Windows.
  const npm = process.env.npm_execpath;
  const result = npm
    ? spawnSync(process.execPath, [npm, "ci", "--no-audit", "--no-fund"], { cwd: root, stdio: "inherit" })
    : spawnSync("npm", ["ci", "--no-audit", "--no-fund"], { cwd: root, stdio: "inherit", shell: true });
  if (result.status !== 0) {
    console.error("\nInstalling dependencies failed. Check the messages above, then run the command again.\n");
    process.exit(result.status ?? 1);
  }
}
