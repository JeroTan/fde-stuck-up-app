import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { defineConfig, devices } from "@playwright/test";

// e2e runs its own dev server on a separate port with a throwaway data folder,
// so it never touches the real app on 4321 or its data.
const PORT = 4399;
export const E2E_DATA_DIR = "test-results/e2e-data";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  reporter: "list",
  globalSetup: "./e2e/global-setup.ts",
  use: { baseURL: `http://127.0.0.1:${PORT}`, trace: "retain-on-failure" },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"], permissions: ["clipboard-read", "clipboard-write"] },
    },
  ],
  webServer: {
    // --ignore-lock keeps Astro in the foreground when an agent runs the tests.
    command: `npx astro dev --ignore-lock --port ${PORT}`,
    url: `http://127.0.0.1:${PORT}`,
    reuseExistingServer: false,
    timeout: 60_000,
    env: {
      STUCK_DATA_DIR: E2E_DATA_DIR,
      NODE_OPTIONS: [process.env.NODE_OPTIONS, "--import=" + pathToFileURL(resolve("e2e/fake-smart-upload.mjs")).href, "--import=" + pathToFileURL(resolve("e2e/slow-workbook.mjs")).href].filter(Boolean).join(" "),
    },
  },
});
