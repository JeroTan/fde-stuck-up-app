import { rmSync } from "node:fs";

export default function globalSetup() {
  rmSync("test-results/e2e-data", { recursive: true, force: true });
}
