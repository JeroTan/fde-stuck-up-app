import { endpoint } from "@/server/http";
import { InputProblem } from "@/packages/services";
import type { Flag } from "@/packages/core/types";
export const prerender = false;
export const GET = endpoint(({ params, url }, services) => {
  const flag = url.searchParams.get("flag") || undefined;
  if (
    flag &&
    !["Missing date", "Unreadable date", "Date in the future"].includes(flag)
  )
    throw new InputProblem(
      "unknown_flag",
      "We couldn't match this flag. Choose an action needed flag from the results.",
    );
  return services.getStuckResults(params.id!, {
    manager: url.searchParams.get("manager") || undefined,
    flag: flag as Flag | undefined,
    includeOnTrack: url.searchParams.get("includeOnTrack") === "1",
  });
});
