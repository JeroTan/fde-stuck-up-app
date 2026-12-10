import { createHash } from "node:crypto";
import { setTimeout } from "node:timers/promises";

const chunk = Buffer.alloc(1024);
globalThis.__stuckTestBundle = {
  files: [
    { path: "fixture", size: 8192, sha256: createHash("sha256").update(Buffer.alloc(8192)).digest("hex") },
  ],
  async open(_, signal) {
    let chunks = 0;
    return new ReadableStream({
      async pull(controller) {
        await setTimeout(250, undefined, { signal });
        controller.enqueue(chunk);
        if (++chunks === 8) controller.close();
      },
    });
  },
};
