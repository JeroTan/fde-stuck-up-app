import { createHash } from "node:crypto";
import {
  createReadStream,
  createWriteStream,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  renameSync,
  rmSync,
  statSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { pipeline } from "node:stream/promises";
import { Readable, Transform } from "node:stream";
import type { BundleSource, SmartUploadStatus } from "../types";

export function modelInstall(dataDir: string, source: BundleSource) {
  const root = join(dataDir, "smart-upload");
  const modelDir = join(root, "model");
  const sizeBytes = source.files.reduce((total, file) => total + file.size, 0);
  if (existsSync(root)) {
    for (const name of readdirSync(root)) {
      if (name.startsWith(".partial-")) rmSync(join(root, name), { force: true, recursive: true });
    }
  }
  let installed = source.files.every(
    (file) => statSync(join(modelDir, file.path), { throwIfNoEntry: false })?.size === file.size,
  );
  let verified = false;
  let stopped = false;
  let receivedBytes = 0;
  let job: { abort: AbortController; done: Promise<void> } | undefined;
  function status(): Omit<SmartUploadStatus, "on" | "offerHidden"> {
    if (job)
      return {
        state: "downloading",
        receivedBytes,
        progress: Math.min(99, Math.floor((receivedBytes * 100) / sizeBytes)),
      };
    return installed ? { state: "installed", sizeBytes } : { state: "not_installed", stopped };
  }
  async function download(signal: AbortSignal) {
    mkdirSync(root, { recursive: true });
    const partial = mkdtempSync(join(root, ".partial-"));
    try {
      for (const file of source.files) {
        const path = join(partial, file.path);
        mkdirSync(dirname(path), { recursive: true });
        const body = await source.open(file.path, signal);
        const hash = createHash("sha256");
        let bytes = 0;
        const check = new Transform({
          transform(chunk, _, next) {
            bytes += chunk.length;
            receivedBytes += chunk.length;
            if (bytes > file.size) return next(new Error("Unexpected file size"));
            hash.update(chunk);
            next(null, chunk);
          },
        });
        await pipeline(
          Readable.fromWeb(body as import("node:stream/web").ReadableStream<Uint8Array>),
          check,
          createWriteStream(path),
          { signal },
        );
        if (bytes !== file.size || hash.digest("hex") !== file.sha256) throw new Error("Incomplete bundle");
      }
      signal.throwIfAborted();
      if (existsSync(modelDir)) rmSync(modelDir, { recursive: true });
      renameSync(partial, modelDir);
      installed = verified = true;
    } finally {
      rmSync(partial, { force: true, recursive: true });
    }
  }
  return {
    modelDir,
    status,
    async verify() {
      if (!installed) return false;
      if (verified) return true;
      try {
        for (const file of source.files) {
          const hash = createHash("sha256");
          for await (const chunk of createReadStream(join(modelDir, file.path))) hash.update(chunk);
          if (hash.digest("hex") !== file.sha256) throw new Error("Invalid bundle");
        }
        verified = true;
        return true;
      } catch {
        installed = false;
        return false;
      }
    },
    install() {
      if (installed || job) return;
      receivedBytes = 0;
      stopped = false;
      const abort = new AbortController();
      const done = download(abort.signal)
        .catch(() => {
          stopped = true;
        })
        .finally(() => {
          job = undefined;
        });
      job = { abort, done };
    },
    async cancel() {
      job?.abort.abort();
      await job?.done;
    },
    remove() {
      rmSync(modelDir, { force: true, recursive: true });
      installed = verified = stopped = false;
    },
  };
}
