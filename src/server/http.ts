import type { APIRoute, APIContext } from "astro";
import { rejectNonLocal } from "./guard";
import { getServices, InputProblem } from "../packages/services";

export function endpoint(
  run: (
    context: APIContext,
    services: ReturnType<typeof getServices>,
  ) => unknown,
): APIRoute {
  return async (context) => {
    const denied = rejectNonLocal(context.request);
    if (denied) return denied;
    try {
      const result = await run(context, getServices());
      return Response.json(result, {
        status:
          result &&
          typeof result === "object" &&
          "status" in result &&
          result.status === "saved"
            ? 201
            : 200,
      });
    } catch (cause) {
      if (cause instanceof InputProblem)
        return Response.json(
          { code: cause.code, message: cause.message },
          { status: cause.code === "not_found" ? 404 : 400 },
        );
      return Response.json(
        {
          code: "unavailable",
          message: "We couldn't complete this request. Try again.",
        },
        { status: 500 },
      );
    }
  };
}
export function jsonObject(text: string): Record<string, unknown> {
  try {
    const value: unknown = JSON.parse(text);
    if (value !== null && typeof value === "object" && !Array.isArray(value))
      return value as Record<string, unknown>;
  } catch {}
  throw new InputProblem(
    "invalid_request",
    "We couldn't read this request. Send a JSON object.",
  );
}
