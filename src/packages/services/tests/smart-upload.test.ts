import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { existsSync, mkdirSync, mkdtempSync, symlinkSync, readdirSync, rmSync, writeFileSync } from "node:fs";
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
let services: ReturnType<typeof createServices>;
afterEach(async () => {
  await services?.close();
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
