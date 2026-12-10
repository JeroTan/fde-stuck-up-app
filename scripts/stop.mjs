// Stops a Stuck Candidates started with npm start, start.sh or start.cmd.
// It asks the app to shut itself down; it never kills a process by number unless you pass --force.
import { existsSync, readFileSync, rmSync } from "node:fs";
import net from "node:net";
import { execFileSync } from "node:child_process";
import { APP_URL, PORT, serverFile } from "./server-file.mjs";

const force = process.argv.includes("--force");

function portOpen() {
  return new Promise((resolve) => {
    const socket = net.connect({ host: "127.0.0.1", port: PORT });
    socket.once("connect", () => (socket.destroy(), resolve(true)));
    socket.once("error", () => resolve(false));
  });
}

async function waitForPortToClose() {
  for (let i = 0; i < 50; i++) {
    if (!(await portOpen())) return true;
    await new Promise((r) => setTimeout(r, 200));
  }
  return false;
}

// The app answers this route with JSON; anything else on the port is not ours to stop.
async function isStuckCandidates() {
  try {
    const res = await fetch(`${APP_URL}/api/last-changed`, { signal: AbortSignal.timeout(3000) });
    return res.ok && (res.headers.get("content-type") ?? "").includes("application/json");
  } catch {
    return false;
  }
}

// Only the process listening on the port, never browsers or other clients connected to it.
function listenerPid() {
  try {
    if (process.platform === "win32") {
      const out = execFileSync("netstat", ["-ano", "-p", "tcp"], { encoding: "utf8" });
      const line = out.split(/\r?\n/).find((l) => l.includes(`127.0.0.1:${PORT} `) && /LISTENING\s+\d+\s*$/.test(l));
      return line ? Number(line.trim().split(/\s+/).at(-1)) : null;
    }
    const out = execFileSync("lsof", ["-nP", `-tiTCP:${PORT}`, "-sTCP:LISTEN"], { encoding: "utf8" }).trim();
    return out ? Number(out.split(/\s+/)[0]) : null;
  } catch {
    return null;
  }
}

if (!existsSync(serverFile)) {
  if (!(await portOpen())) {
    console.log("Stuck Candidates isn't running.");
    process.exit(0);
  }
  if (!(await isStuckCandidates())) {
    console.log(`Something else is using port ${PORT}, so there is nothing for this command to stop.`);
    process.exit(1);
  }
  const pid = listenerPid();
  if (force && pid) {
    process.kill(pid);
    const stopped = await waitForPortToClose();
    console.log(stopped ? `Stuck Candidates (process ${pid}) stopped.` : `Asked process ${pid} to stop, but port ${PORT} is still in use.`);
    process.exit(stopped ? 0 : 1);
  }
  console.log(
    "Stuck Candidates is running, but it was started with npm run dev or before the stop command existed,\n" +
      "so it can't be asked to stop. Press Ctrl+C in the terminal where it's running" +
      (pid ? `, or run this command again with --force to end it (process ${pid}).` : "."),
  );
  process.exit(1);
}

let info;
try {
  info = JSON.parse(readFileSync(serverFile, "utf8"));
} catch {
  rmSync(serverFile, { force: true });
  console.log("Removed an unreadable leftover file. Run the stop command again if the app is still open.");
  process.exit(1);
}

let response;
try {
  response = await fetch(`${info.url ?? APP_URL}/api/shutdown`, {
    method: "POST",
    headers: { "x-stuck-shutdown": info.token },
    signal: AbortSignal.timeout(5000),
  });
} catch (error) {
  if (error?.name === "TimeoutError") {
    if (force && info.pid) {
      try {
        process.kill(info.pid);
        rmSync(serverFile, { force: true });
        console.log(`Stuck Candidates wasn't responding, so its process (${info.pid}) was ended.`);
        process.exit(0);
      } catch {
        /* Fall through to the message below. */
      }
    }
    console.log(
      `Stuck Candidates (process ${info.pid}) isn't responding.\n` +
        "Run the stop command again with --force to end it, or close the terminal window it's running in.",
    );
    process.exit(1);
  }
  // Nothing answered, so the app already stopped without cleaning up (for example after a crash).
  rmSync(serverFile, { force: true });
  console.log("Stuck Candidates isn't running. Removed a leftover file from an earlier run.");
  process.exit(0);
}

if (response.status !== 202) {
  console.log(
    `The app on port ${PORT} refused the stop request. It may be a different copy of Stuck Candidates.\n` +
      "Stop it with Ctrl+C in the terminal where it's running.",
  );
  process.exit(1);
}

if (await waitForPortToClose()) {
  rmSync(serverFile, { force: true });
  console.log("Stuck Candidates stopped.");
} else {
  console.log(`The app said it was stopping, but port ${PORT} is still in use. Try again in a moment.`);
  process.exit(1);
}
