import type { Fetchable } from "astro";
import { DefaultFetchHandler } from "astro/app/fetch/default-handler";
import { rejectNonLocal } from "./server/guard";

const app = new DefaultFetchHandler();

export default {
  fetch(request) {
    if (new URL(request.url).pathname.startsWith("/api/")) {
      const denied = rejectNonLocal(request);
      if (denied) return denied;
    }
    return app.fetch(request);
  },
} satisfies Fetchable;
