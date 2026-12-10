import type { APIRoute } from "astro";
import { createMcpFetchHandler, rejectNonLocal } from "@/packages/mcp";
import { getServices } from "@/packages/services";

export const prerender = false;
let handler: ReturnType<typeof createMcpFetchHandler>;
export const ALL: APIRoute = ({ request }) => {
  const denied = rejectNonLocal(request);
  if (denied) return denied;
  handler ??= createMcpFetchHandler({ services: getServices() });
  return handler.fetch(request);
};
