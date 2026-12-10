import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { APP_URL, PORT, dataDir, serverFile } from "./server-file.mjs";

const portCheck = spawnSync(process.execPath, [fileURLToPath(new URL("./check-port.mjs", import.meta.url))], {
  stdio: "inherit",
});
if (portCheck.status !== 0) process.exit(portCheck.status ?? 1);

const entry = new URL("../dist/server/entry.mjs", import.meta.url);
if (!existsSync(entry)) {
  console.error("\nThe app hasn't been built yet. Run npm start (it builds first) or npm run build.\n");
  process.exit(1);
}

const token = randomBytes(24).toString("hex");
process.env.HOST = "127.0.0.1";
process.env.PORT = String(PORT);
process.env.STUCK_SHUTDOWN_TOKEN = token;

// Signals skip "exit" handlers unless we exit ourselves, and the stop file must always go.
process.on("exit", () => rmSync(serverFile, { force: true }));
for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) process.on(signal, () => process.exit(0));

await import(pathToFileURL(fileURLToPath(entry)).href);

mkdirSync(dataDir, { recursive: true });
writeFileSync(serverFile, JSON.stringify({ pid: process.pid, url: APP_URL, token, startedAt: new Date().toISOString() }), {
  mode: 0o600,
});
console.log(
  `\nStuck Candidates is running at ${APP_URL}\n` +
    "To stop it: press Ctrl+C here, or run ./stop.sh (stop.cmd on Windows, or npm stop) from another terminal.\n",
);
