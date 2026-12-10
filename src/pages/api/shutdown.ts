import type { APIRoute } from "astro";
import { timingSafeEqual } from "node:crypto";
import { rejectNonLocal } from "@/server/guard";

export const prerender = false;

// Used by `npm stop`, stop.sh and stop.cmd. The token is created by scripts/start.mjs for
// this run only and saved in the data folder, so only someone on this computer can read it.
// In `npm run dev` there is no token, and this always refuses.
export const POST: APIRoute = ({ request }) => {
  const denied = rejectNonLocal(request);
  if (denied) return denied;
  const expected = process.env.STUCK_SHUTDOWN_TOKEN ?? "";
  const given = request.headers.get("x-stuck-shutdown") ?? "";
  const ok =
    expected.length > 0 &&
    given.length === expected.length &&
    timingSafeEqual(Buffer.from(given), Buffer.from(expected));
  if (!ok) return Response.json({ message: "This stop request isn't allowed." }, { status: 403 });
  // Answer first, then exit, so the stop command hears back.
  setTimeout(() => process.exit(0), 100);
  return Response.json({ message: "Stopping." }, { status: 202 });
};
