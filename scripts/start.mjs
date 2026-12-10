import { existsSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { spawnSync } from "node:child_process";

const portCheck = spawnSync(process.execPath, [fileURLToPath(new URL("./check-port.mjs", import.meta.url))], {
  stdio: "inherit",
});
if (portCheck.status !== 0) process.exit(portCheck.status ?? 1);

const entry = new URL("../dist/server/entry.mjs", import.meta.url);
if (!existsSync(entry)) {
  console.error("\nThe app hasn't been built yet. Run npm start (it builds first) or npm run build.\n");
  process.exit(1);
}

process.env.HOST = "127.0.0.1";
process.env.PORT = "4321";
await import(pathToFileURL(fileURLToPath(entry)).href);
