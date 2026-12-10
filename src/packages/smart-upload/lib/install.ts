import { createHash } from "node:crypto";
import {
  createReadStream,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  renameSync,
  rmSync,
  statSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { downloadFile } from "./download";
import type { BundleSource, SmartUploadStatus } from "../types";

async function checksum(path: string, signal?: AbortSignal) {
  const hash = createHash("sha256");
  for await (const chunk of createReadStream(path, { signal })) hash.update(chunk);
  return hash.digest("hex");
}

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
        await downloadFile(source, file, path, signal, (bytes) => {
          receivedBytes += bytes;
        });
        if (statSync(path).size !== file.size || (await checksum(path, signal)) !== file.sha256)
          throw new Error("Incomplete bundle");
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
          if ((await checksum(join(modelDir, file.path))) !== file.sha256) throw new Error("Invalid bundle");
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
