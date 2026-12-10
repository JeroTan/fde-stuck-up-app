import { createHash } from "node:crypto";
import { createServer, type ServerResponse } from "node:http";
import { setTimeout as delay } from "node:timers/promises";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  symlinkSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { createServices } from "../index";

let dataDir: string;
beforeEach(() => {
  dataDir = mkdtempSync(join(tmpdir(), "smart-upload-"));
});
const source = {
  files: [
    {
      path: "model.bin",
      size: 3,
      sha256: "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
    },
  ],
  async open() {
    return new Response("abc").body!;
  },
};
let closeServer: (() => Promise<void>) | undefined;
let services: ReturnType<typeof createServices>;
afterEach(async () => {
  await services?.close();
  await closeServer?.();
  closeServer = undefined;
  vi.doUnmock("@receptron/laya");
  vi.useRealTimers();
  rmSync(dataDir, { recursive: true, force: true });
});
it("installs a verified bundle, remembers preferences and removes the files on uninstall", async () => {
  services = createServices({ dataDir, smartUploadSource: source });
  expect(services.smartUploadStatus().state).toBe("not_installed");
  expect(services.installSmartUpload().state).toBe("downloading");
  await expect.poll(() => services.smartUploadStatus().state).toBe("installed");
  expect(services.smartUploadStatus()).toMatchObject({ sizeBytes: 3, on: true });
  services.setSmartUpload({ on: false, offerHidden: true });
  await services.close();
  services = createServices({ dataDir, smartUploadSource: source });
  expect(services.smartUploadStatus()).toMatchObject({ on: false, offerHidden: true });
  expect((await services.uninstallSmartUpload()).state).toBe("not_installed");
  expect(readdirSync(join(dataDir, "smart-upload"))).toEqual([]);
});

it("rejects a same-size file with a bad checksum and can retry", async () => {
  let content = "abd";
  services = createServices({
    dataDir,
    smartUploadSource: {
      ...source,
      async open() {
        return new Response(content).body!;
      },
    },
  });
  services.installSmartUpload();
  await expect
    .poll(() => services.smartUploadStatus())
    .toMatchObject({ state: "not_installed", stopped: true });
  expect(readdirSync(join(dataDir, "smart-upload"))).toEqual([]);
  content = "abc";
  services.installSmartUpload();
  await expect.poll(() => services.smartUploadStatus().state).toBe("installed");
});
it("cancels a download midway, removing its partial files before returning", async () => {
  services = createServices({
    dataDir,
    smartUploadSource: {
      ...source,
      async open() {
        return new ReadableStream({
          start(controller) {
            controller.enqueue(Buffer.from("a"));
          },
        });
      },
    },
  });
  services.installSmartUpload();
  await expect.poll(() => services.smartUploadStatus().receivedBytes).toBe(1);
  expect(await services.cancelSmartUpload()).toMatchObject({ state: "not_installed", stopped: true });
  expect(readdirSync(join(dataDir, "smart-upload"))).toEqual([]);
});
it("cleans up an interrupted install at startup", () => {
  mkdirSync(join(dataDir, "smart-upload", ".partial-interrupted"), { recursive: true });
  services = createServices({ dataDir, smartUploadSource: source });
  expect(services.smartUploadStatus().state).toBe("not_installed");
  expect(readdirSync(join(dataDir, "smart-upload"))).toEqual([]);
});

async function rangeServer(
  send: (
    response: ServerResponse,
    bytes: Buffer,
    start: number,
    end: number,
    active: number,
  ) => Promise<void>,
  pieces = 20,
  supportsRanges: boolean | "reset-probe" | "wrong-range" = true,
) {
  const chunkBytes = 1024;
  const bytes = Buffer.alloc(pieces * chunkBytes + 97);
  for (let i = 0; i < bytes.length; i++) bytes[i] = (i * 7) % 251;
  let resolves = 0;
  let active = 0;
  const requests: { start: number; end: number; active: number; ranged: boolean; time: number }[] = [];
  const server = createServer(async (req, res) => {
    if (req.url === "/resolve") {
      resolves++;
      res.writeHead(302, { location: "/cdn" }).end();
      return;
    }
    const range = req.headers.range?.match(/^bytes=(\d+)-(\d+)$/);
    const start = supportsRanges && range ? Number(range[1]) : 0;
    const end = supportsRanges && range ? Number(range[2]) : bytes.length - 1;
    active++;
    requests.push({ start, end, active, ranged: !!range, time: performance.now() });
    res.on("close", () => active--);
    if (supportsRanges && range) {
      res.statusCode = 206;
      res.setHeader("content-range", `bytes ${start}-${end}/${bytes.length}`);
    }
    res.setHeader("content-length", end - start + 1);
    if (start === 0 && end === 0) {
      if (supportsRanges === "reset-probe") return res.destroy();
      if (supportsRanges === "wrong-range") res.setHeader("content-range", `bytes 1-1/${bytes.length}`);
      res.end(bytes.subarray(0, 1));
    } else {
      await send(res, bytes, start, end, active);
    }
  });
  await new Promise<void>((ready) => server.listen(0, "127.0.0.1", ready));
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("Expected TCP port");
  const file = {
    path: "model.bin",
    size: bytes.length,
    sha256: createHash("sha256").update(bytes).digest("hex"),
  };
  const remote = {
    files: [file],
    url: () => `http://127.0.0.1:${address.port}/resolve`,
    chunkBytes,
    sampleMs: 100,
  };
  services = createServices({ dataDir, smartUploadSource: remote });
  closeServer = async () => {
    const closed = new Promise<void>((done) => server.close(() => done()));
    server.closeAllConnections();
    await closed;
  };
  return {
    requests,
    connections: () =>
      new Promise<number>((done, reject) => {
        server.getConnections((error, count) => (error ? reject(error) : done(count)));
      }),
    resolves: () => resolves,
    active: () => active,
    async install() {
      services.installSmartUpload();
      await expect.poll(() => services.smartUploadStatus().state, { timeout: 8000 }).not.toBe("downloading");
      expect(services.smartUploadStatus().state).toBe("installed");
      expect(readFileSync(join(dataDir, "smart-upload/model/model.bin")).equals(bytes)).toBe(true);
    },
  };
}

it("assembles concurrent ranges after resolving the CDN once", async () => {
  const remote = await rangeServer(async (res, bytes, start, end) => {
    await delay(5);
    res.end(bytes.subarray(start, end + 1));
  });
  await remote.install();
  expect(remote.resolves()).toBe(1);
  await expect.poll(remote.connections, { timeout: 750 }).toBe(0);
  expect(remote.requests.every((request) => request.ranged)).toBe(true);
  expect(Math.max(...remote.requests.map((request) => request.active))).toBeGreaterThan(1);
});

it("consumes the single response when the CDN ignores Range", async () => {
  const remote = await rangeServer(
    async (res, bytes) => {
      res.end(bytes);
    },
    20,
    false,
  );
  await remote.install();
  expect(remote.requests).toHaveLength(1);
  expect(remote.requests[0].ranged).toBe(true);
});

it.each(["reset-probe", "wrong-range"] as const)("falls back to a plain stream on %s", async (mode) => {
  const remote = await rangeServer(
    async (res, bytes) => {
      res.end(bytes);
    },
    20,
    mode,
  );
  await remote.install();
  expect(remote.requests.map((request) => request.ranged)).toEqual([true, false]);
});

it("uses one plain CDN request for a small file", async () => {
  const remote = await rangeServer(async (res, bytes) => {
    res.end(bytes);
  }, 0);
  await remote.install();
  expect(remote.requests.map((request) => request.ranged)).toEqual([false]);
});

it("finishes from a plain stream if the CDN stops serving ranges after the probe", async () => {
  const remote = await rangeServer(async (res, bytes, start, end) => {
    if (start === 0 && end === 1023) {
      res.end(bytes.subarray(start, end + 1));
    } else {
      await delay(10);
      res.removeHeader("content-range");
      res.writeHead(200, { "content-length": bytes.length }).end(bytes);
    }
  });
  await remote.install();
  expect(remote.requests.at(-1)?.ranged).toBe(false);
});

it("resumes a piece at each written offset after two interrupted responses", async () => {
  const remote = await rangeServer(async (res, bytes, start, end) => {
    if (end === 1023 && start < 512) {
      res.write(bytes.subarray(start, start + 256));
      await delay(15);
      res.destroy();
    } else {
      res.end(bytes.subarray(start, end + 1));
    }
  });
  await remote.install();
  expect(remote.requests.filter((request) => request.end === 1023).map((request) => request.start)).toEqual([
    0, 256, 512,
  ]);
});

it.each([
  { line: "per-connection throttling", congested: false, settled: 32 },
  { line: "contention above four connections", congested: true, settled: 4 },
])("adapts to $line", async ({ congested, settled }) => {
  const remote = await rangeServer(
    async (res, bytes, start, end, active) => {
      await delay(congested && active > 4 ? 45 : 8);
      res.end(bytes.subarray(start, end + 1));
    },
    congested ? 500 : 1200,
  );
  await remote.install();
  const loads = remote.requests.map((request) => request.active);
  expect(Math.max(...loads)).toBe(congested ? 8 : 32);
  expect(Math.max(...loads.slice(-100))).toBe(settled);
});

it("backs off on 429 and finishes outstanding pieces over one connection", async () => {
  let rejected = 0;
  const remote = await rangeServer(async (res, bytes, start, end) => {
    await delay(8);
    if (rejected < 4) {
      rejected++;
      res.removeHeader("content-range");
      res.writeHead(429, { "content-length": 0, "retry-after": "1" }).end();
    } else {
      res.end(bytes.subarray(start, end + 1));
    }
  });
  await remote.install();
  expect(remote.requests[5].time - remote.requests[4].time).toBeGreaterThanOrEqual(990);
  expect(remote.requests.slice(5).every((request) => request.active === 1)).toBe(true);
});

it("cancels open CDN transfers and removes the preallocated file", async () => {
  const remote = await rangeServer(async (res, bytes, start) => {
    res.write(bytes.subarray(start, start + 128));
  });
  services.installSmartUpload();
  await expect.poll(() => services.smartUploadStatus().receivedBytes).toBe(4 * 128);
  expect(await services.cancelSmartUpload()).toMatchObject({ state: "not_installed", stopped: true });
  await expect.poll(remote.active).toBe(0);
  expect(readdirSync(join(dataDir, "smart-upload"))).toEqual([]);
});

it("discards an assembled file with a bad digest", async () => {
  await rangeServer(async (res, bytes, start, end) => {
    res.end(Buffer.alloc(end - start + 1, bytes[start]));
  });
  services.installSmartUpload();
  await expect
    .poll(() => services.smartUploadStatus())
    .toMatchObject({ state: "not_installed", stopped: true });
  expect(readdirSync(join(dataDir, "smart-upload"))).toEqual([]);
});

const applicantEmail = { header: "Reach them at", samples: ["jane@example.org", "bruno@example.com"] };
const installedModel = resolve(
  process.env.STUCK_SMART_UPLOAD_MODEL_DIR ??
    join(process.env.STUCK_DATA_DIR ?? "data", "smart-upload/model"),
);

it("reads applicant columns and hiring steps offline, with the installed checkpoint when available", async () => {
  if (existsSync(installedModel)) {
    mkdirSync(join(dataDir, "smart-upload"));
    symlinkSync(installedModel, join(dataDir, "smart-upload/model"), "junction");
    services = createServices({ dataDir });
  } else {
    vi.doMock("@receptron/laya", () => ({
      Laya: {
        load: async () => ({
          async systemOne(state: { status?: string }) {
            return {
              answers: { match: { choice: state.status ? "Offer Sent" : "email", answer_confidence: 0.91 } },
            };
          },
          async close() {},
        }),
      },
    }));
    services = createServices({ dataDir, smartUploadSource: source });
    services.installSmartUpload();
    await expect.poll(() => services.smartUploadStatus().state).toBe("installed");
  }
  const [column] = await services.classifier.classifyColumns([applicantEmail]);
  expect(column.field).toBe("email");
  expect(column.confidence).toBeGreaterThanOrEqual(0.7);
  const [word] = await services.classifier.classifyStatuses(["Job offer sent to applicant"]);
  expect(word.status).toBe("Offer Sent");
  expect(word.confidence).toBeGreaterThanOrEqual(0.7);
}, 60_000);

it("uses 70% answer confidence, current rules, and never a final choice", async () => {
  const inputs: unknown[] = [];
  const answers = [
    { choice: "candidate_name", answer_confidence: 0.7 },
    { choice: "job_title", answer_confidence: 0.69 },
    { choice: "Hired", answer_confidence: 0.99 },
    { choice: "References requested", answer_confidence: 0.85 },
  ];
  vi.doMock("@receptron/laya", () => ({
    Laya: {
      load: async () => ({
        async systemOne(state: unknown, questions: unknown) {
          inputs.push({ state, questions });
          return { answers: { match: { ...answers.shift(), confidence: 0.12 } } };
        },
        async close() {},
      }),
    },
  }));
  services = createServices({ dataDir, smartUploadSource: source });
  services.installSmartUpload();
  await expect.poll(() => services.smartUploadStatus().state).toBe("installed");
  const columns = [
    { header: "A", samples: ["", "1", "2", "3", "4", "5"] },
    { header: "B", samples: [] },
  ];
  expect(await services.classifier.classifyColumns(columns)).toEqual([
    { field: "candidateName", confidence: 0.7 },
    { field: "other", confidence: 0.69 },
  ]);
  expect(inputs[0]).toMatchObject({ state: { column_header: "A", sample_values: ["1", "2", "3", "4"] } });
  const rule = {
    ...services.getSettings().stuckRules[0],
    status: "References requested",
    nextAction: "Contact the references",
  };
  services.saveSettings({ stuckRules: [rule] });
  expect(await services.classifier.classifyStatuses(["Sourced", "Checking references"])).toEqual([
    { status: "other", confidence: 0.99 },
    { status: rule.status, confidence: 0.85 },
  ]);
  expect(inputs[2]).toEqual({
    state: { status: "Sourced" },
    questions: {
      match: {
        type: "choice",
        instructions: "Which hiring step does this applicant status mean?",
        criteria: {
          "References requested": "References requested: Contact the references",
          other: "none of these",
        },
      },
    },
  });
});
it("keeps matching available offline and releases the checkpoint after five idle minutes", async () => {
  const close = vi.fn();
  const load = vi.fn(async () => ({
    async systemOne() {
      return { answers: { match: { choice: "email", answer_confidence: 0.99 } } };
    },
    close,
  }));
  vi.doMock("@receptron/laya", () => ({ Laya: { load } }));
  const checksum = vi.fn(() => source.files[0].sha256);
  const countedSource = {
    ...source,
    files: [
      {
        ...source.files[0],
        get sha256() {
          return checksum();
        },
      },
    ],
  };
  services = createServices({ dataDir, smartUploadSource: countedSource });
  const classify = () => services.classifier.classifyColumns([applicantEmail]);
  expect((await classify())[0].field).toBe("other");
  services.installSmartUpload();
  await expect.poll(() => services.smartUploadStatus().state).toBe("installed");
  services.setSmartUpload({ on: false });
  expect((await classify())[0].field).toBe("other");
  expect(
    await services.collectUpload({
      csvText: "Candidate Name,Job Title,Status\nDana Wu,Engineer,New candidate",
    }),
  ).toMatchObject({ status: "saved" });
  expect(await services.collectUpload({ csvText: "Job Title,Status\nEngineer,New candidate" })).toMatchObject(
    { status: "needs_input" },
  );
  expect(load).not.toHaveBeenCalled();
  services.setSmartUpload({ on: true });
  vi.useFakeTimers();
  expect((await classify())[0].field).toBe("email");
  await vi.advanceTimersByTimeAsync(299_999);
  expect(close).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(1);
  expect(close).toHaveBeenCalledTimes(1);
  await classify();
  expect(load).toHaveBeenCalledTimes(2);
  expect(checksum).toHaveBeenCalledTimes(1);
  expect(load).toHaveBeenCalledWith({ modelDir: join(dataDir, "smart-upload/model") });
});

it("refuses a previously installed checkpoint whose contents changed before loading", async () => {
  const load = vi.fn();
  vi.doMock("@receptron/laya", () => ({ Laya: { load } }));
  services = createServices({ dataDir, smartUploadSource: source });
  services.installSmartUpload();
  await expect.poll(() => services.smartUploadStatus().state).toBe("installed");
  await services.close();
  services = createServices({ dataDir, smartUploadSource: source });
  writeFileSync(join(dataDir, "smart-upload/model/model.bin"), "abd");
  expect(await services.classifier.classifyColumns([applicantEmail])).toEqual([
    { field: "other", confidence: 0 },
  ]);
  expect(load).not.toHaveBeenCalled();
  expect(services.smartUploadStatus().state).toBe("not_installed");
});

it("saves an unclear job title column at 0.7 and remembers it for the next upload", async () => {
  vi.doMock("@receptron/laya", () => ({
    Laya: {
      load: async () => ({
        async systemOne() {
          return { answers: { match: { choice: "job_title", answer_confidence: 0.7 } } };
        },
        async close() {},
      }),
    },
  }));
  services = createServices({ dataDir, smartUploadSource: source });
  const input = { csvText: "Candidate Name,Status,Column 3\nDana Wu,New candidate,Electrician" };
  expect(await services.collectUpload(input)).toMatchObject({
    status: "needs_input",
    questions: [{ unsure: ["jobTitle"] }],
  });
  services.installSmartUpload();
  await expect.poll(() => services.smartUploadStatus().state).toBe("installed");
  const result = await services.collectUpload(input);
  if (result.status !== "saved") throw new Error("Expected Smart Upload to settle Column 3");
  expect(services.getMatchReport(result.upload.id)?.columns).toContainEqual({
    field: "jobTitle",
    header: "Column 3",
    method: "smart",
  });
  expect(services.getSettings().columnMapping.jobTitle).toBe("Column 3");
  services.setSmartUpload({ on: false });
  expect(await services.collectUpload(input)).toMatchObject({ status: "saved" });
});
