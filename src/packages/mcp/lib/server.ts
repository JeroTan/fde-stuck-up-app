import { createMcpHandler, McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import type { getServices } from "../../services";

type Services = ReturnType<typeof getServices>;
const id = z.string().min(1);
const field = z.enum([
  "candidateName",
  "email",
  "jobTitle",
  "hiringManager",
  "status",
  "statusDate",
  "assessmentScore",
]);
const answers = z.strictObject({
  date_format: z.enum(["DMY", "MDY"]).optional(),
  column_mapping: z.partialRecord(field, z.string()).optional(),
  as_of_date: z.string().optional(),
});

async function respond(run: () => object | Promise<object>) {
  try {
    const value = await run();
    const structuredContent = { ...value } as Record<string, unknown>;
    return {
      structuredContent,
      content: [{ type: "text" as const, text: JSON.stringify(value) }],
    };
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "The request could not be completed.";
    return {
      isError: true,
      content: [{ type: "text" as const, text: message }],
    };
  }
}

export function createMcpFetchHandler({ services }: { services: Services }) {
  return createMcpHandler(
    () => {
      const server = new McpServer({
        name: "stuck-candidates",
        version: "1.0.0",
      });
      server.registerTool(
        "stk_collect_hiring_data",
        {
          description:
            "Upload a hiring export from pasted CSV or a local CSV or XLSX path. Supply exactly one source.",
          inputSchema: z
            .strictObject({
              csv_text: z.string().optional(),
              file_path: id.optional(),
              file_name: id.optional(),
              answers: answers.optional(),
            })
            .refine(
              (v) => (v.csv_text !== undefined) !== (v.file_path !== undefined),
              "Provide exactly one of csv_text or file_path.",
            ),
        },
        (v) =>
          respond(async () => {
            const input =
              v.file_path !== undefined
                ? { filePath: v.file_path }
                : { csvText: v.csv_text!, fileName: v.file_name };
            const result = await services.collectUpload(input, {
              dateFormat: v.answers?.date_format,
              columnMapping: v.answers?.column_mapping,
              asOfDate: v.answers?.as_of_date,
            });
            return result.status === "needs_input"
              ? {
                  ...result,
                  instruction:
                    "Ask the user to resolve these questions, then retry the same source with the answers field filled in.",
                }
              : result;
          }),
      );
      server.registerTool(
        "stk_delete_hiring_data",
        {
          description:
            "Remove one upload by ID, or set all to true to remove every upload.",
          inputSchema: z
            .strictObject({
              upload_id: id.optional(),
              all: z.literal(true).optional(),
            })
            .refine(
              (v) => (v.upload_id !== undefined) !== (v.all === true),
              "Choose one upload_id or all: true.",
            ),
        },
        (v) =>
          respond(() =>
            services.deleteUploads(
              v.upload_id ? { uploadId: v.upload_id } : { all: true },
            ),
          ),
      );
      server.registerTool(
        "stk_get_stuck_candidates",
        {
          description:
            "List stuck applications by hiring manager, most overdue first. Omit upload_id for the newest upload.",
          inputSchema: z.strictObject({
            upload_id: id.optional(),
            manager: id.optional(),
            flag: z
              .enum(["Missing date", "Unreadable date", "Date in the future"])
              .optional(),
          }),
        },
        (v) =>
          respond(() =>
            services.getStuckResults(v.upload_id ?? "latest", {
              manager: v.manager,
              flag: v.flag,
            }),
          ),
      );
      server.registerTool(
        "stk_compose_emails",
        {
          description:
            "Draft manager summaries, optionally for one manager, or draft a candidate email by application_id. Defaults to the newest upload.",
          inputSchema: z
            .strictObject({
              upload_id: id.optional(),
              kind: z.enum(["manager_summary", "candidate"]),
              manager: id.optional(),
              application_id: id.optional(),
            })
            .refine(
              (v) =>
                v.kind === "candidate"
                  ? !!v.application_id && !v.manager
                  : !v.application_id,
              "Supply application_id for candidate emails and manager only for summaries.",
            ),
        },
        (v) =>
          respond(() => ({
            drafts: services.composeEmails(
              v.upload_id ?? "latest",
              v.kind === "candidate"
                ? { kind: v.kind, applicationId: v.application_id! }
                : { kind: v.kind, manager: v.manager },
            ),
          })),
      );
      server.registerTool(
        "stk_get_settings",
        {
          description:
            "Read current hiring managers, stuck rules, column mapping and email templates.",
          inputSchema: z.strictObject({}),
        },
        () => respond(() => services.getSettings()),
      );
      return server;
    },
    { responseMode: "json" },
  );
}
