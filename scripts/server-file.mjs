// Where a running `npm start` records how to stop it. Shared by start.mjs and stop.mjs.
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));

// Same folder the database uses (src/packages/storage), so tests with STUCK_DATA_DIR stay isolated.
export const dataDir = process.env.STUCK_DATA_DIR || join(root, "data");
export const serverFile = join(dataDir, "server.json");
// STUCK_PORT is only for tests, so they can run beside a real copy; everyone else gets 4321.
export const PORT = Number(process.env.STUCK_PORT) || 4321;
export const APP_URL = `http://127.0.0.1:${PORT}`;
