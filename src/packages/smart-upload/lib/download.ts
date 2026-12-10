import { open, type FileHandle } from "node:fs/promises";
import type { IncomingMessage } from "node:http";
import { discard, downloadClient } from "./http";
import { Readable } from "node:stream";
import { downloadPieces, RangeUnavailable, type Piece } from "./pieces";
import type { BundleSource, RemoteBundle } from "../types";

type Span = Pick<Piece, "next" | "end">;
type Progress = (bytes: number) => void;

async function consume(
  body: Readable,
  file: FileHandle,
  position: number,
  pieces: Span[],
  progress: Progress,
) {
  let index = 0;
  for await (const chunk of body) {
    let offset = 0;
    while (offset < chunk.length) {
      const piece = pieces[index];
      if (!piece) throw new Error("Unexpected file size");
      let count: number;
      if (position < piece.next) {
        // A plain-stream fallback passes bytes that earlier ranges have already committed.
        count = Math.min(chunk.length - offset, piece.next - position);
      } else {
        const length = Math.min(chunk.length - offset, piece.end + 1 - position);
        const result = await file.write(chunk, offset, length, position);
        count = result.bytesWritten;
        if (!count) throw new Error("Incomplete write");
        piece.next += count;
        progress(count);
      }
      position += count;
      offset += count;
      if (position === piece.end + 1) index++;
    }
  }
  if (position !== pieces[pieces.length - 1].end + 1) throw new Error("Incomplete download");
}

function matches(body: IncomingMessage, piece: Span, size: number) {
  return (
    body.statusCode === 206 && body.headers["content-range"] === `bytes ${piece.next}-${piece.end}/${size}`
  );
}

async function remoteFile(
  source: RemoteBundle,
  path: string,
  size: number,
  file: FileHandle,
  signal: AbortSignal,
  progress: Progress,
) {
  const chunkBytes = source.chunkBytes ?? 8 * 1024 * 1024;
  const large = size > chunkBytes;
  await using client = downloadClient();
  const remote = await client.openRemote(source.url(path), large, signal);
  let body = remote.body;
  let pieces: Piece[] = [{ next: 0, end: size - 1, failures: 0 }];
  if (large && matches(body, { next: 0, end: 0 }, size)) {
    await discard(body);
    pieces = [];
    for (let next = 0; next < size; next += chunkBytes) {
      pieces.push({ next, end: Math.min(size, next + chunkBytes) - 1, failures: 0 });
    }
    const complete = await downloadPieces(
      { pieces, sampleMs: source.sampleMs ?? 750, signal, progress },
      async (piece, poolSignal, written) => {
        const part = await client.request(remote.url, poolSignal, piece);
        if (!matches(part, piece, size)) {
          await discard(part);
          if (part.statusCode === 200 || part.statusCode === 206) throw new RangeUnavailable();
          throw new Error("Range request failed");
        }
        await consume(part, file, piece.next, [piece], written);
      },
    );
    if (complete) return;
    body = await client.requestPlain(remote.url, signal);
  } else if (large && body.statusCode !== 200) {
    await discard(body);
    body = await client.requestPlain(remote.url, signal);
  }
  if (body.statusCode !== 200) {
    await discard(body);
    throw new Error("Download unavailable");
  }
  await consume(body, file, 0, pieces, progress);
}

export async function downloadFile(
  source: BundleSource,
  entry: BundleSource["files"][number],
  path: string,
  signal: AbortSignal,
  progress: Progress,
) {
  const file = await open(path, "wx");
  try {
    await file.truncate(entry.size);
    if ("url" in source) {
      await remoteFile(source, entry.path, entry.size, file, signal, progress);
    } else {
      const stream = await source.open(entry.path, signal);
      const body = Readable.fromWeb(stream as import("node:stream/web").ReadableStream<Uint8Array>, {
        signal,
      });
      await consume(body, file, 0, [{ next: 0, end: entry.size - 1 }], progress);
    }
  } finally {
    await file.close();
  }
}
