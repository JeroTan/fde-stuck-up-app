import type { APIRoute } from "astro";
import { createAgentConnect } from "@/packages/agent-connect";
import { rejectNonLocal } from "@/packages/mcp";

export const prerender = false;
export const GET: APIRoute = ({ request }) =>
  rejectNonLocal(request) ?? Response.json(createAgentConnect().list());
