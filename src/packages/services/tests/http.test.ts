import { expect, test, vi } from "vitest";
import { mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import type { APIContext } from "astro";
import { GET } from "../../../pages/api/uploads";
import * as services from "../index";

test.each([
  ["foreign host", "evil.example", undefined, 403],
  ["foreign origin", "localhost:4321", "http://evil.example", 403],
  ["same origin", "localhost:4321", "http://localhost:4321", 200],
  ["no origin", "127.0.0.1:4321", undefined, 200],
] as const)("upload history with %s", async (_, host, origin, status) => {
  const dataDir = mkdtempSync(join(tmpdir(), "stuck-history-"));
  const db = services.createServices({ dataDir });
  const getServices = vi.spyOn(services, "getServices").mockReturnValue(db);
  try {
    const request = new Request("http://localhost:4321/api/uploads", {
      headers: origin ? { host, origin } : { host },
    });
    const response = await GET({ request } as APIContext);
    expect(response.status).toBe(status);
    expect(await response.json()).toEqual(
      status === 200
        ? []
        : {
            message: "Open this app from its local address on this computer.",
          },
    );
  } finally {
    getServices.mockRestore();
    db.close();
    rmSync(dataDir, { recursive: true, force: true });
  }
});
