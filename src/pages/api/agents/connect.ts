import type { APIRoute } from "astro";
import { createAgentConnect } from "@/packages/agent-connect";
import { rejectNonLocal } from "@/packages/mcp";

export const prerender = false;
export const POST: APIRoute = async ({ request }) => {
  const denied = rejectNonLocal(request);
  if (denied) return denied;
  try {
    const change = createAgentConnect().connect(
      await request.json(),
      request.method === "DELETE",
    );
    return Response.json(change);
  } catch (e) {
    const message =
      e instanceof SyntaxError
        ? "Send the setup request as JSON."
        : e instanceof Error
          ? e.message
          : "The config could not be updated.";
    return Response.json({ message }, { status: 400 });
  }
};
export const DELETE = POST;
