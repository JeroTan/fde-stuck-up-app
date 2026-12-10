import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, expect, test } from "vitest";
import { createServices } from "../../services";
import { createMcpFetchHandler, rejectNonLocal } from "..";

const url = "http://127.0.0.1:4321/mcp";
const sample = readFileSync(
  new URL(
    "../../../../docs/reference/Forward Deployed AI Engineer - Practical Exercise Sample Export - Untitled.csv",
    import.meta.url,
  ),
  "utf8",
);
let dir: string;
let services: ReturnType<typeof createServices>;
let handler: ReturnType<typeof createMcpFetchHandler>;
let sequence = 0;
beforeEach(() => {
  dir = mkdtempSync(join(process.cwd(), ".mcp-test-"));
  services = createServices({ dataDir: dir });
  handler = createMcpFetchHandler({ services });
});
afterEach(async () => {
  await handler.close();
  services.close();
  rmSync(dir, { recursive: true });
});

async function rpc(method: string, params = {}) {
  const request = new Request(url, {
    method: "POST",
    headers: {
      host: "127.0.0.1:4321",
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
    },
    body: JSON.stringify({ jsonrpc: "2.0", id: ++sequence, method, params }),
  });
  const response = await handler.fetch(request);
  expect(response.status).toBe(200);
  const text = await response.text();
  const body = JSON.parse(
    response.headers.get("content-type")?.includes("text/event-stream")
      ? text.split("data: ")[1].trim()
      : text,
  );
  expect(body.error).toBeUndefined();
  return body.result;
}

const call = (name: string, args = {}) =>
  rpc("tools/call", { name: "stk_" + name, arguments: args });

test("an agent can collect, review, draft and remove the weekly upload", async () => {
  expect(
    await rpc("initialize", {
      protocolVersion: "2025-11-25",
      capabilities: {},
      clientInfo: { name: "test", version: "1" },
    }),
  ).toHaveProperty("serverInfo.name", "stuck-candidates");
  expect(
    (await rpc("tools/list")).tools.map((t: { name: string }) => t.name).sort(),
  ).toEqual([
    "stk_collect_hiring_data",
    "stk_compose_emails",
    "stk_delete_hiring_data",
    "stk_get_settings",
    "stk_get_stuck_candidates",
  ]);
  expect(
    (
      await call("collect_hiring_data", {
        csv_text: sample,
        answers: { as_of_date: "2026-11-30" },
      })
    ).structuredContent.status,
  ).toBe("saved");
  const results = await call("get_stuck_candidates", { manager: "Dana Wu" });
  expect(JSON.parse(results.content[0].text)).toEqual(
    results.structuredContent,
  );
  const [dana] = results.structuredContent.groups;
  expect(dana.manager).toBe("Dana Wu");
  expect(dana.stuck).toHaveLength(12);
  expect(dana.stuck[0].candidateName).toBe("Pia Patel");
  const emails = await call("compose_emails", {
    kind: "manager_summary",
    manager: "Dana Wu",
  });
  expect(emails.structuredContent.drafts[0].subject).toBe(
    "Your stuck candidates, as of 30 Nov 2026",
  );
  expect(
    (await call("get_settings")).structuredContent.stuckRules.length,
  ).toBeGreaterThan(0);
  expect(
    (await call("delete_hiring_data", { all: true })).structuredContent.deleted,
  ).toBe(1);
  expect(await call("get_stuck_candidates")).toMatchObject({
    isError: true,
    content: [
      { text: "This upload is unavailable. Choose an upload from history." },
    ],
  });
});

test("asks the date question and accepts the answer on retry", async () => {
  const csv_text =
    "Candidate Name,Job Title,Status,Status Date\nAna,Plumber,Offer Sent,02/11/2026";
  expect(
    (await call("collect_hiring_data", { csv_text })).structuredContent,
  ).toMatchObject({
    status: "needs_input",
    questions: [{ kind: "date_format", example: "02/11/2026" }],
    instruction: expect.stringContaining("Ask the user"),
  });
  expect(
    (
      await call("collect_hiring_data", {
        csv_text,
        answers: { date_format: "DMY" },
      })
    ).structuredContent.status,
  ).toBe("saved");
});

test("only accepts local host and local HTTP origins at the listening port", () => {
  for (const host of ["localhost:4321", "127.0.0.1:4321"]) {
    for (const origin of [
      undefined,
      "http://localhost:4321",
      "http://127.0.0.1:4321",
    ]) {
      expect(
        rejectNonLocal(
          new Request(url, { headers: origin ? { host, origin } : { host } }),
        ),
      ).toBeUndefined();
    }
  }
  for (const headers of [
    {},
    { host: "evil.example" },
    { host: "localhost" },
    { host: "localhost:1234" },
    ...[
      "http://evil.example",
      "http://localhost:1234",
      "null",
      "https://localhost:4321",
      "",
    ].map((origin) => ({ host: "localhost:4321", origin })),
  ]) {
    expect(
      rejectNonLocal(new Request(url, { headers: headers as HeadersInit }))
        ?.status,
    ).toBe(403);
  }
});

test("an agent can upload aliases and read the other columns", async () => {
  const collected = await call("collect_hiring_data", {
    csv_text: "Applicant,Role,Stage,Updated,Notes\nAna,Plumber,Offer Extended,2026-11-01,Called twice",
    answers: {as_of_date: "2026-11-30"},
  });
  expect(collected.structuredContent.status).toBe("saved");
  const results = await call("get_stuck_candidates");
  expect(results.structuredContent.groups[0].stuck[0]).toMatchObject({
    statusRead: "Offer Sent", extra: {Notes: "Called twice"},
  });
});
