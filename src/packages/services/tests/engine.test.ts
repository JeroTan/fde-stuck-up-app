import { beforeEach, afterEach, expect, test } from "vitest";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createServices } from "../index";

let dataDir: string;
let services: ReturnType<typeof createServices>;
beforeEach(() => {
  dataDir = mkdtempSync(join(tmpdir(), "stuck-candidates-"));
  services = createServices({ dataDir, now: () => new Date(2026, 10, 30, 8) });
});
afterEach(() => {
  services?.close();
  rmSync(dataDir, { recursive: true, force: true });
});

const sample = {
  filePath: join(
    "docs",
    "reference",
    "Forward Deployed AI Engineer - Practical Exercise Sample Export - Untitled.csv",
  ),
};
async function collect(
  input: Parameters<typeof services.collectUpload>[0] = sample,
  answers?: Parameters<typeof services.collectUpload>[1],
) {
  const result = await services.collectUpload(input, answers);
  if (result.status !== "saved") throw new Error("Expected a saved upload");
  return result.upload;
}
test("weekly sample groups every stuck application and flags missing dates", async () => {
  const upload = await collect();
  expect(upload).toMatchObject({
    asOfDate: "2026-11-30",
    dateFormat: "MDY",
    rowsRead: 47,
    duplicatesDropped: 1,
    applications: 46,
    active: 42,
    stuck: 23,
    actionNeeded: 5,
  });
  const { groups } = services.getStuckResults(upload.id);
  expect(groups.map((g) => g.manager)).toEqual([
    "Dana Wu",
    "Mike Torres",
    "No hiring manager",
  ]);
  expect(
    groups.map((g) =>
      g.stuck.map((r) => [r.candidateName, r.daysOverdue, r.reason, r.note]),
    ),
  ).toEqual([
    [
      ["Pia Patel", 14, "Offer not answered", null],
      ["Kai Lopez", 13, "Idle", null],
      ["Ana Kim", 12, "Idle", null],
      ["Nia Brown", 11, "Idle", null],
      ["Dev Garcia", 10, "Offer not answered", null],
      ["Omar Patel", 9, "Not called", null],
      ["Sam Santos", 9, "Idle", null],
      ["Carla Garcia", 7, "Offer not answered", null],
      ["Tara Lee", 4, "Idle", null],
      ["Ana Patel", 2, "Idle", null],
      ["Ivan Santos", 2, "Not called", null],
      ["Lena Smith", 1, "Not called", null],
    ],
    [
      ["Kai Brown", 16, "Not booked", null],
      ["Rosa Lopez", 16, "Not called", null],
      ["Lena Lee", 12, "Not booked", null],
      ["Hana Lee", 11, "Idle", null],
      ["Rosa Lopez", 6, "Idle", "Also re-applied on 28 Nov 2026"],
      ["Tara Reyes", 1, "Offer not answered", "Also re-applied on 30 Nov 2026"],
    ],
    [
      ["Hana Nguyen", 8, "Idle", null],
      ["Hana Smith", 7, "Not called", null],
      ["Eli Garcia", 6, "Not called", null],
      ["Ben Kim", 5, "Idle", null],
      ["Lena Lee", 3, "Idle", null],
    ],
  ]);
  expect(
    groups.map((g) => g.actionNeeded.map((r) => [r.candidateName, ...r.flags])),
  ).toEqual([
    [
      ["Pia Lee", "Missing date"],
      ["Quinn Santos", "Missing date"],
    ],
    [
      ["Lena Lee", "Missing date"],
      ["Carla Nguyen", "Missing date"],
    ],
    [["Eli Kim", "Missing date"]],
  ]);
});
const header = "Candidate Name,Job Title,Status,Status Date";
function dates(...rows: string[]) {
  return { csvText: [header, ...rows].join("\n") };
}

test("ambiguous dates ask once before saving a day-first upload", async () => {
  const input = dates("Ana,Plumber,Offer Sent,02/11/2026");
  expect(await services.collectUpload(input)).toEqual({
    status: "needs_input",
    questions: [{ kind: "date_format", example: "02/11/2026" }],
  });
  expect(services.listUploads()).toEqual([]);
  expect((await collect(input, { dateFormat: "DMY" })).dateFormat).toBe("DMY");
  expect(services.getStuckResults("latest").groups[0].stuck[0].statusDate).toBe(
    "2026-11-02",
  );
});
test("day-first evidence resolves the whole upload", async () => {
  const upload = await collect(
    dates(
      "Ana,Plumber,Offer Sent,30/11/2026",
      "Pia,Plumber,Offer Sent,03/11/2026",
    ),
  );
  expect(upload.dateFormat).toBe("DMY");
  expect(
    services.getStuckResults(upload.id).groups[0].stuck[0].statusDate,
  ).toBe("2026-11-03");
});
test("first Excel sheet accepts date cells and serial numbers", async () => {
  const { Workbook } = (await import("exceljs")).default;
  const workbook = new Workbook();
  const sheet = workbook.addWorksheet("Applications");
  sheet.addRow(header.split(","));
  sheet.addRow([
    "Ana",
    "Plumber",
    "Offer Sent",
    new Date("2026-11-01T00:00:00Z"),
  ]);
  sheet.addRow(["Pia", "Plumber", "Offer Sent", 46329]);
  workbook.addWorksheet("Ignore").addRow(["other sheet"]);
  const filePath = join(dataDir, "Applications.xlsx");
  await workbook.xlsx.writeFile(filePath);
  const upload = await collect({ filePath });
  expect(upload.applications).toBe(2);
  expect(
    services
      .getStuckResults(upload.id)
      .groups[0].stuck.map((r) => r.statusDate),
  ).toEqual(["2026-11-01", "2026-11-03"]);
});
test("unreadable and future status dates need action and stay unranked", async () => {
  await collect(
    dates(
      "Ana,Plumber,Offer Sent, sometime ",
      "Pia,Plumber,Offer Sent,2026-12-01",
    ),
  );
  const rows = services.getStuckResults("latest").groups[0].actionNeeded;
  expect(
    rows.map((r) => [r.flags, r.rawStatusDate, r.daysOverdue, r.severity]),
  ).toEqual([
    [["Unreadable date"], " sometime ", null, null],
    [["Date in the future"], "2026-12-01", null, null],
  ]);
});
test("a renamed required header asks for a column mapping and remembers the answer", async () => {
  const input = {
    csvText: "Roster ID,Job Title,Status\nPia,Plumber,Offer Sent",
  };
  expect(await services.collectUpload(input)).toEqual({
    status: "needs_input",
    questions: [
      {
        kind: "column_mapping",
        missing: ["candidateName"],
        unsure: ["candidateName"],
        headers: ["Roster ID", "Job Title", "Status"],
      },
    ],
  });
  await collect(input, { columnMapping: { candidateName: "Roster ID" } });
  expect((await collect(input)).applications).toBe(1);
});
test("assigning Electrician to Dana Wu moves five stuck applications in the existing upload", async () => {
  const upload = await collect();
  services.saveSettings({
    managers: [{ manager: "Dana Wu", jobs: ["Electrician"] }],
  });
  expect(
    services
      .getStuckResults(upload.id)
      .groups.map((g) => [g.manager, g.stuck.length]),
  ).toEqual([
    ["Dana Wu", 17],
    ["Mike Torres", 6],
  ]);
});
test("a job under two hiring managers stays under No hiring manager", async () => {
  await collect();
  services.saveSettings({
    managers: [
      { manager: "Dana Wu", jobs: ["Electrician"] },
      { manager: "Mike Torres", jobs: ["Electrician"] },
    ],
  });
  expect(
    services.getStuckResults("latest", { manager: "No hiring manager" })
      .groups[0].stuck,
  ).toHaveLength(5);
});
test("editing a threshold recalculates upload history and existing results", async () => {
  await collect(dates("Ana,Plumber,Assessment Completed,2026-11-26"));
  const settings = services.getSettings();
  services.saveSettings({
    stuckRules: settings.stuckRules.map((r) => ({ ...r, thresholdDays: 4 })),
  });
  expect(services.listUploads()[0].stuck).toBe(0);
  expect(services.getStuckResults("latest").groups).toEqual([]);
});
test("removing an upload removes it from history and results", async () => {
  const upload = await collect();
  expect(services.deleteUploads({ uploadId: upload.id })).toEqual({
    deleted: 1,
  });
  expect(services.listUploads()).toEqual([]);
  expect(() => services.getStuckResults(upload.id)).toThrow(
    expect.objectContaining({ code: "not_found" }),
  );
});
test("resetting templates restores the default subject and body", () => {
  const templates = services.getSettings().templates;
  services.saveSettings({
    templates: {
      ...templates,
      candidate_idle: { subject: "Checking in", body: "Hello" },
    },
  });
  expect(services.getSettings().templates.candidate_idle.subject).toBe(
    "Checking in",
  );
  expect(services.resetSettings("templates").templates.candidate_idle).toEqual({
    subject: "Your {job_title} application",
    body: "Hi {candidate_first_name},\n\nWe're still working on your application for the {job_title} role and wanted to keep you updated. We'll contact you about the next step.\n\nThanks",
  });
});
test("manager summaries render ranked applications, optional flags and a recipient-free draft", async () => {
  await collect();
  const drafts = services.composeEmails("latest", { kind: "manager_summary" });
  expect(drafts.map((d) => d.manager)).toEqual([
    "Dana Wu",
    "Mike Torres",
    "No hiring manager",
  ]);
  const dana = drafts[0];
  expect(dana.subject).toBe("Your stuck candidates, as of 30 Nov 2026");
  expect(dana.body).toContain(
    "- Pia Patel · Customer Service Rep · Offer Sent · 19 days stuck · Offer not answered · Follow up on the offer",
  );
  expect(dana.body).toContain(
    "These need their status date checked before we can tell how long they've waited:\n- Pia Lee · Customer Service Rep · Missing date",
  );
  expect(dana.eml).toMatch(
    /^Subject: Your stuck candidates, as of 30 Nov 2026\r\n/,
  );
  expect(dana.eml.split("\r\n\r\n")[0].split("\r\n")).toContain("X-Unsent: 1");
  expect(dana.eml).not.toMatch(/^To:/im);
  await collect(dates("Ana,Plumber,Offer Sent,2026-11-01"));
  const [withoutFlags] = services.composeEmails("latest", {
    kind: "manager_summary",
    manager: "No hiring manager",
  });
  expect(withoutFlags.body).toContain("Hi there,");
  expect(withoutFlags.body).not.toMatch(/These need their status date|\n\n\n/);
});
test("Assessment Completed becomes Not called after the second day", async () => {
  const upload = await collect(
    dates(
      "Ana,Plumber,Assessment Completed,2026-11-28",
      "Pia,Plumber, assessment COMPLETED ,2026-11-27",
    ),
  );
  const [group] = services.getStuckResults(upload.id, {
    includeOnTrack: true,
  }).groups;
  expect(group.onTrack[0]).toMatchObject({
    candidateName: "Ana",
    daysOverdue: 0,
    reason: null,
    severity: 2,
  });
  expect(group.stuck[0]).toMatchObject({
    candidateName: "Pia",
    daysOverdue: 1,
    reason: "Not called",
  });
});
test("last changed advances on upload and settings writes even with a fixed clock", async () => {
  const before = services.lastChangedAt();
  await collect();
  const collected = services.lastChangedAt();
  expect(collected > before).toBe(true);
  services.saveSettings({ managers: [] });
  expect(services.lastChangedAt() > collected).toBe(true);
});
test("changing the as-of date recalculates flags and rejects nonexistent dates", async () => {
  const upload = await collect(dates("Ana,Plumber,Offer Sent,2026-12-01"));
  expect(services.setAsOfDate(upload.id, "2026-12-10")).toMatchObject({
    stuck: 1,
    actionNeeded: 0,
    asOfDate: "2026-12-10",
  });
  expect(() => services.setAsOfDate(upload.id, "2026-02-30")).toThrow(
    expect.objectContaining({ code: "invalid_date" }),
  );
});
test("settings reject a zero-day threshold without changing saved rules", () => {
  const settings = services.getSettings();
  expect(() =>
    services.saveSettings({
      defaultRule: { ...settings.defaultRule, thresholdDays: 0 },
    }),
  ).toThrow(expect.objectContaining({ code: "invalid_settings" }));
  expect(services.getSettings().defaultRule.thresholdDays).toBe(7);
});
test("close header matches tolerate punctuation and spaces without guessing a renamed field", async () => {
  const upload = await collect({
    csvText:
      " candidate_name ,JobTitle, STATUS ,Status-Date\nPia,Plumber,Offer Sent,2026-11-01",
  });
  expect(upload).toMatchObject({ applications: 1, stuck: 1 });
});
test("mixed numeric date evidence asks before saving; an explicit answer wins", async () => {
  const input = dates(
    "Ana,Plumber,Offer Sent,27.11.2026",
    "Pia,Plumber,Offer Sent,11-24-2026",
  );
  expect(await services.collectUpload(input)).toMatchObject({
    status: "needs_input",
    questions: [{ kind: "date_format" }],
  });
  expect(await collect(input, { dateFormat: "MDY" })).toMatchObject({
    actionNeeded: 1,
    stuck: 1,
    dateFormat: "MDY",
  });
});
test("candidate email placeholders and non-ASCII subjects survive .eml export", async () => {
  await collect(dates("Ana Kim,Plumber,Assessment Completed,2026-11-20"));
  const templates = services.getSettings().templates;
  services.saveSettings({
    templates: {
      ...templates,
      candidate_not_called: {
        subject: "Olá {candidate_first_name}",
        body: "{candidate_name}, {job_title}, {days_stuck}, {unknown}",
      },
    },
  });
  const applicationId =
    services.getStuckResults("latest").groups[0].stuck[0].applicationId;
  const [draft] = services.composeEmails("latest", {
    kind: "candidate",
    applicationId,
  });
  expect(draft.body).toBe("Ana Kim, Plumber, 10, {unknown}");
  expect(draft.eml).toMatch(
    /^Subject: =\?UTF-8\?B\?T2zDoSBBbmE=\?=\r\nMIME-Version: 1.0\r\n/,
  );
});
test("candidate emails preserve the spacing in edited templates", async () => {
  await collect(dates("Ana,Plumber,Offer Sent,2026-11-01"));
  const templates = services.getSettings().templates;
  services.saveSettings({
    templates: {
      ...templates,
      candidate_offer_not_answered: {
        subject: "Offer",
        body: "Hi {candidate_first_name},\n\n\nThanks",
      },
    },
  });
  const applicationId =
    services.getStuckResults("latest").groups[0].stuck[0].applicationId;
  expect(
    services.composeEmails("latest", { kind: "candidate", applicationId })[0]
      .body,
  ).toBe("Hi Ana,\n\n\nThanks");
});
test("saved applications and settings survive reopening the database", async () => {
  const upload = await collect();
  services.saveSettings({
    managers: [{ manager: "Dana Wu", jobs: ["Electrician"] }],
  });
  services.close();
  services = createServices({ dataDir });
  expect(services.listUploads()[0].id).toBe(upload.id);
  expect(services.getStuckResults(upload.id).groups[0].stuck).toHaveLength(17);
  expect(services.deleteUploads({ all: true })).toEqual({ deleted: 1 });
});
test("calendar dates keep their written day, and impossible dates or times need action", async () => {
  await collect(
    dates(
      "Ana,Plumber,Offer Sent,2026-11-02T23:30:00-10:00",
      "Pia,Plumber,Offer Sent,2026-02-29",
      "Kim,Plumber,Offer Sent,2026-11-02T99:99:00",
    ),
  );
  const [group] = services.getStuckResults("latest").groups;
  expect(group.stuck.map((r) => r.daysStuck)).toEqual([28]);
  expect(group.actionNeeded.map((r) => r.flags)).toEqual([
    ["Unreadable date"],
    ["Unreadable date"],
  ]);
});

test("upload jobs keep the owners written in the sample after a fallback is assigned", async () => {
  const upload = await collect();
  services.saveSettings({
    managers: [{ manager: "Dana Wu", jobs: ["Electrician"] }],
  });
  const jobs = services.getUploadJobs("latest");
  expect(jobs).toEqual(services.getUploadJobs(upload.id));
  expect(jobs.map((job) => job.jobTitle)).toEqual([
    "Customer Service Rep",
    "Electrician",
    "HVAC Technician",
    "Office Assistant",
    "Plumber",
  ]);
  expect(jobs).toContainEqual({
    jobTitle: "Electrician",
    managersInRows: [],
    hasRowsWithoutManager: true,
  });
  expect(jobs).toContainEqual({
    jobTitle: "Plumber",
    managersInRows: ["Mike Torres"],
    hasRowsWithoutManager: false,
  });
});

test("a manager with only on-track applications appears when on-track rows are requested", async () => {
  const upload = await collect({ csvText: [
    "Candidate Name,Job Title,Status,Status Date,Hiring Manager",
    "Ana Kim,Plumber,Offer Sent,11/29/2026,Lee Reed",
    "Pia Lee,Plumber,Offer Sent,11/10/2026,Dana Wu",
  ].join("\n") });
  expect(services.getStuckResults(upload.id).groups.map((g) => g.manager)).toEqual(["Dana Wu"]);
  const { groups } = services.getStuckResults(upload.id, { includeOnTrack: true });
  expect(groups.map((g) => g.manager)).toEqual(["Dana Wu", "Lee Reed"]);
  expect(groups[1]).toMatchObject({ stuck: [], actionNeeded: [], onTrack: [{ candidateName: "Ana Kim" }] });
});

test.each([
  ["MDY", "11/30/2026 9:15"],
  ["DMY", "30/11/2026 09:15:00"],
])(
  "timed dates retain the calendar day and supply %s evidence",
  async (format, numeric) => {
    const input = dates(
      ...[
        numeric,
        "30 Nov 2026 10:00",
        '"Nov 30, 2026 4:05 PM"',
        "30-Nov-2026",
        "30 Nov 2026 25:61",
      ].map((date, i) => `Person ${i},Plumber,Offer Sent,${date}`),
    );
    const upload = await collect(input);
    expect(upload.dateFormat).toBe(format);
    const [group] = services.getStuckResults(upload.id, {
      includeOnTrack: true,
    }).groups;
    expect(group.onTrack.map((r) => r.statusDate)).toEqual(
      Array(4).fill("2026-11-30"),
    );
    expect(group.actionNeeded.map((r) => [r.rawStatusDate, r.flags])).toEqual([
      ["30 Nov 2026 25:61", ["Unreadable date"]],
    ]);
  },
);

test("duplicate rows match trimmed cells including the unmapped source", async () => {
  const upload = await collect({
    csvText: [
      header + ",Source",
      "Ana,Plumber,Offer Sent,2026-11-01,Referral",
      "Ana,Plumber,Offer Sent,2026-11-01,Website",
      "Ana,Plumber,Offer Sent,2026-11-01, Website ",
    ].join("\n"),
  });
  expect(upload).toMatchObject({
    rowsRead: 3,
    duplicatesDropped: 1,
    applications: 2,
  });
});

test("uploads distinguish unreadable files from files without application rows", async () => {
  const { Workbook } = (await import("exceljs")).default;
  const filePath = join(dataDir, "empty.xlsx");
  await new Workbook().xlsx.writeFile(filePath);
  const unreadable = {
    code: "unreadable_file",
    message:
      "We couldn't read this file. Save it again as .csv or .xlsx and try again.",
  };
  for (const input of [
    { filePath },
    { fileName: "broken.xlsx", bytes: new Uint8Array([1, 2, 3]) },
    { csvText: header + '\n"unfinished' },
  ]) {
    await expect(services.collectUpload(input)).rejects.toMatchObject(
      unreadable,
    );
  }
  for (const csvText of ["", header]) {
    await expect(services.collectUpload({ csvText })).rejects.toMatchObject({
      code: "no_rows",
      message:
        "We couldn't find any rows in this file. Check that it's the applicant export and try again.",
    });
  }
});

test("composing a preview renders its override without changing saved templates", async () => {
  const upload = await collect();
  const group = services.getStuckResults(upload.id).groups[0];
  const requests = [
    { kind: "manager_summary" as const, manager: group.manager },
    { kind: "candidate" as const, applicationId: group.stuck[0].applicationId },
  ];
  for (const request of requests) {
    const saved = services.composeEmails(upload.id, request);
    const placeholder = request.kind === "candidate" ? "{candidate_name}" : "{manager_name}";
    const name = request.kind === "candidate" ? group.stuck[0].candidateName : group.manager;
    const template = { subject: "Preview " + placeholder, body: "Hello " + placeholder };
    expect(services.composeEmails(upload.id, { ...request, template })[0]).toMatchObject({
      subject: "Preview " + name, body: "Hello " + name,
    });
    expect(services.composeEmails(upload.id, request)).toEqual(saved);
  }
});

test("aliases, fuzzy spelling and cells resolve an upload and become saved headers", async () => {
  const input = {
    csvText: "Full_names,Positio,Stage,Column 7\nPia,Plumber,Offer Sent,pia@example.com",
  };
  await collect(input);
  expect(services.getSettings().columnMapping).toMatchObject({
    candidateName: "Full_names",
    jobTitle: "Positio",
    status: "Stage",
    email: "Column 7",
  });
  expect(services.getStuckResults("latest").groups[0].actionNeeded[0].email).toBe(
    "pia@example.com",
  );
});

test("Status aliases use live Stuck rules and preserve the Status as written", async () => {
  await collect(
    dates(
      "Ana,Plumber,Offer Extended,2026-11-24",
      "Pia,Plumber,Withdrawn,2026-10-31",
      "Ren,Plumber,Screening,2026-11-01",
    ),
  );
  const rows = () => services.getStuckResults("latest", { includeOnTrack: true }).groups[0];
  expect(rows().stuck.map((r) => r.candidateName)).toEqual(["Ren", "Ana"]);
  expect(rows().stuck[1]).toMatchObject({
    status: "Offer Extended",
    statusRead: "Offer Sent",
    daysOverdue: 1,
  });
  expect(rows().stuck[0].nextAction).toBe("Update the candidate's status");
  const { stuckRules } = services.getSettings();
  expect(stuckRules.find((r) => r.status === "Offer Sent")?.alsoCalled).toContain("Offer Extended");
  services.saveSettings({
    stuckRules: stuckRules
      .filter((r) => r.status !== "Offer Sent")
      .map((r) => (r.status === "Interview Scheduled" ? { ...r, alsoCalled: ["Screening"] } : r)),
  });
  expect(rows().stuck[0]).toMatchObject({
    statusRead: "Interview Scheduled",
    nextAction: "Record the interview outcome",
  });
  expect(rows().onTrack[0].statusRead).toBeUndefined();
});

test("an Alias can belong to only one rule", () => {
  const rules = services.getSettings().stuckRules.map((r) => ({ ...r, alsoCalled: ["Screening"] }));
  expect(() => services.saveSettings({ stuckRules: rules })).toThrow(
    '"Screening" is already used by Assessment Completed. Use each word once.',
  );
});

test("Extra details survive reopening and reach only the Manager summary", async () => {
  const upload = await collect({
    csvText: "Name,Job,Stage,Date,Notes,Source\nRen,Plumber,Offer,2026-11-01,Called twice,LinkedIn",
  });
  services.close();
  services = createServices({ dataDir });
  const row = services.getStuckResults(upload.id).groups[0].stuck[0];
  expect(row.extra).toEqual({ Notes: "Called twice", Source: "LinkedIn" });
  expect(services.composeEmails(upload.id, { kind: "manager_summary" })[0].body).toContain(
    "\n  Notes: Called twice · Source: LinkedIn",
  );
  const candidate = services.composeEmails(upload.id, {
    kind: "candidate",
    applicationId: row.applicationId,
  })[0];
  expect(candidate.eml).not.toMatch(/Called twice|LinkedIn/);
});

test("history keeps how each upload was read, even after another upload", async () => {
  const input = {
    csvText:
      "Applicant,Positio,Stage,Contact info,Notes\nAna,Plumber,Offer Extended,ana@example.com,Internal",
  };
  const first = await collect(input);
  const second = await collect(input);
  expect(services.getMatchReport(first.id)).toMatchObject({
    columns: expect.arrayContaining([
      { field: "candidateName", header: "Applicant", method: "alias" },
      { field: "jobTitle", header: "Positio", method: "fuzzy" },
      { field: "email", header: "Contact info", method: "cells" },
    ]),
    statuses: [{ word: "Offer Extended", target: "Offer Sent", method: "alias" }],
    otherColumns: ["Notes"],
  });
  expect(services.getMatchReport(second.id)?.columns).toEqual([]);
});

test.each([
  ["Role,Stage\nPlumber,Applied"],
  ["Name,Applicant,Role,Stage\nAna,Ren,Plumber,Applied"],
])("asks only for the missing or tied Candidate name", async (csvText) => {
  expect(await services.collectUpload({ csvText })).toMatchObject({
    status: "needs_input",
    questions: [{ kind: "column_mapping", unsure: ["candidateName"] }],
  });
});

test("a saved custom mapping takes precedence over another field's built-in Alias", async () => {
  services.saveSettings({ columnMapping: { candidateName: "Manager" } });
  await collect({ csvText: "Manager,Role,Stage\nAna,Plumber,Applied" });
  expect(services.getStuckResults("latest").groups[0].actionNeeded[0]).toMatchObject({
    candidateName: "Ana",
    manager: "No hiring manager",
  });
});

test("the classifier sees only unsettled columns and Status words and requires 0.7 confidence", async () => {
  services.close();
  let confidence = 0.69;
  services = createServices({
    dataDir,
    classifier: {
      async classifyColumns(columns) {
        expect(columns.map((c) => c.header)).toEqual(["Roster ID"]);
        return [{ field: "candidateName", confidence }];
      },
      async classifyStatuses(words) {
        expect(words).toEqual(["Phone Screen", "Sourced", "On Hold", "Paused"]);
        return [
          { status: "Interview Scheduled", confidence },
          { status: "final", confidence: 1 },
          { status: "Rejected", confidence: 1 },
          { status: "Offer Sent", confidence: 0.69 },
        ];
      },
    },
  });
  const input = {
    csvText:
      "Roster ID,Role,Stage,Updated\nPia,Plumber,Phone Screen,2026-11-01\nAna,Plumber,Sourced,2026-11-01\nRen,Plumber,On Hold,2026-11-01\nSam,Plumber,Paused,2026-11-01\nDee,Plumber,Offer,2026-11-01",
  };
  expect(await services.collectUpload(input)).toMatchObject({
    status: "needs_input",
    questions: [{ unsure: ["candidateName"] }],
  });
  confidence = 0.7;
  const upload = await collect(input, { asOfDate: "2026-11-30" });
  expect(upload.active).toBe(5);
  const rows = services.getStuckResults(upload.id).groups[0].stuck;
  expect(rows.find((r) => r.status === "Phone Screen")?.statusRead).toBe("Interview Scheduled");
  for (const status of ["Sourced", "On Hold", "Paused"])
    expect(rows.find((r) => r.status === status)?.nextAction).toBe("Update the candidate's status");
  expect(services.getMatchReport(upload.id)).toMatchObject({
    columns: expect.arrayContaining([
      { header: "Roster ID", field: "candidateName", method: "smart" },
    ]),
    statuses: expect.arrayContaining([
      { word: "Phone Screen", target: "Interview Scheduled", method: "smart" },
    ]),
  });
});

test("cells distinguish repeated managers and unique candidates while clear headers keep their meaning", async () => {
  const input = {
    csvText: [
      "Roster,Owner id,Role,Column 4,,Points given,Email",
      "Ana Yu,Sam Lee,Plumber,Applied,2026-11-01,89,Kai Kim",
      "Bea Ho,Sam Lee,Plumber,Applied,2026-11-02,90,Leo Ray",
      "Ren Wu,Sam Lee,Plumber,Offer Sent,2026-11-03,87,Pia Dao",
    ].join("\n"),
  };
  const upload = await collect(input);
  const [group] = services.getStuckResults(upload.id).groups;
  expect(group.manager).toBe("Sam Lee");
  expect(group.stuck.find((r) => r.candidateName === "Ana Yu")).toMatchObject({
    email: "Kai Kim",
    status: "Applied",
    assessmentScore: 89,
    statusDate: "2026-11-01",
  });
});

test("an explicit column answer can reclaim a header used in a saved mapping", async () => {
  services.saveSettings({
    columnMapping: { email: "Roster ID", status: "Stage", jobTitle: "Role" },
  });
  const input = { csvText: "Roster ID,Role,Stage\nPia,Plumber,Applied" };
  const upload = await collect(input, { columnMapping: { candidateName: "Roster ID" } });
  expect(services.getStuckResults(upload.id).groups[0].actionNeeded[0]).toMatchObject({
    candidateName: "Pia",
    email: "",
  });
  expect((await collect(input)).applications).toBe(1);
});

test("the classifier can settle two tied headers without changing a clear header", async () => {
  services.close();
  services = createServices({
    dataDir,
    classifier: {
      async classifyColumns(columns) {
        expect(columns.map((c) => c.header)).toEqual(["Applicant", "Name"]);
        return [
          { field: "candidateName", confidence: 0.7 },
          { field: "hiringManager", confidence: 0.9 },
        ];
      },
      async classifyStatuses() {
        return [];
      },
    },
  });
  await collect({ csvText: "Applicant,Name,Role,Stage\nPia,Ren,Plumber,Applied" });
  expect(services.getStuckResults("latest").groups[0].actionNeeded[0]).toMatchObject({
    candidateName: "Pia",
    manager: "Ren",
  });
});

test("a confident classifier answer breaks a tie when the other prediction is unsure", async () => {
  services.close();
  services = createServices({
    dataDir,
    classifier: {
      async classifyColumns() {
        return [
          { field: "candidateName", confidence: 0.7 },
          { field: "other", confidence: 0.2 },
        ];
      },
      async classifyStatuses() {
        return [];
      },
    },
  });
  await collect({ csvText: "Applicant,Name,Role,Stage\nPia,Ren,Plumber,Applied" });
  expect(services.getStuckResults("latest").groups[0].actionNeeded[0].candidateName).toBe("Pia");
});

test("identically named columns can be disambiguated and remembered", async () => {
  const input = { csvText: "Applicant,Applicant,Role,Stage\nPia,Ren,Plumber,Applied" };
  const result = await services.collectUpload(input);
  expect(result).toMatchObject({
    status: "needs_input",
    questions: [{ unsure: ["candidateName"] }],
  });
  if (result.status !== "needs_input" || result.questions[0].kind !== "column_mapping")
    throw new Error("Expected mapping choices");
  const second = result.questions[0].headers[1];
  await collect(input, { columnMapping: { candidateName: second } });
  await collect(input);
  expect(services.getStuckResults("latest").groups[0].actionNeeded[0].candidateName).toBe("Ren");
});

test("a duplicate Alias names the existing owner even when the edited rule comes first", async () => {
  await collect(dates("Ren,Plumber,Offer,2026-11-01"));
  const rules = services.getSettings().stuckRules;
  expect(() =>
    services.saveSettings({
      stuckRules: rules.map((r, i) => (i === 0 ? { ...r, alsoCalled: ["Offer"] } : r)),
    }),
  ).toThrow('"Offer" is already used by Offer Sent. Use each word once.');
});

test("a blank CSV header row keeps its data and asks only for the unresolved Job title", async () => {
  const input = {csvText: ",,\nRen Lee,Plumber,Applied\nPia Kim,Welder,Applied"};
  const result = await services.collectUpload(input);
  expect(result).toMatchObject({status: "needs_input", questions: [{unsure: ["jobTitle"]}]});
  const upload = await collect(input, {columnMapping: {jobTitle: "Column 2"}});
  expect(upload.rowsRead).toBe(2);
});
