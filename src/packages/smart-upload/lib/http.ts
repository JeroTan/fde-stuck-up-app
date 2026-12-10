import * as http from "node:http";
import type { Socket } from "node:net";
import * as https from "node:https";
import { setTimeout as delay } from "node:timers/promises";

type Piece = { next: number; end: number };

export async function discard(body: http.IncomingMessage) {
  if (body.closed) return;
  const closed = new Promise<void>((done) => body.once("close", done));
  body.destroy();
  await closed;
}

export class ServerBusy extends Error {
  constructor(readonly retryMs: number) {
    super("Download server busy");
  }
}

export function downloadClient() {
  const agent = new http.Agent({ keepAlive: true, maxSockets: 32 });
  const secureAgent = new https.Agent({ keepAlive: true, maxSockets: 32 });
  const sockets = new Map<Socket, Promise<void>>();

  function get(url: URL, signal: AbortSignal, piece?: Piece): Promise<http.IncomingMessage> {
    const headers = piece ? { Range: `bytes=${piece.next}-${piece.end}` } : {};
    const client = url.protocol === "https:" ? https : http;
    return new Promise((resolve, reject) => {
      const req = client.get(
        url,
        { signal, headers, agent: client === https ? secureAgent : agent },
        resolve,
      );
      req.once("socket", (socket: Socket) => {
        if (!sockets.has(socket)) {
          sockets.set(
            socket,
            new Promise<void>((done) =>
              socket.once("close", () => {
                sockets.delete(socket);
                done();
              }),
            ),
          );
        }
      });
      req.on("error", reject);
      req.setTimeout(30_000, () => req.destroy(new Error("Download stalled")));
    });
  }

  async function request(url: URL, signal: AbortSignal, piece?: Piece) {
    const body = await get(url, signal, piece);
    if (body.statusCode === 429 || body.statusCode === 503) {
      const header = body.headers["retry-after"] ?? "";
      const ms = /^\d+$/.test(header) ? Number(header) * 1000 : Date.parse(header) - Date.now();
      await discard(body);
      throw new ServerBusy(Number.isFinite(ms) ? Math.max(0, ms) : 0);
    }
    return body;
  }

  async function requestPlain(url: URL, signal: AbortSignal) {
    for (let attempt = 0; ; attempt++) {
      try {
        return await request(url, signal);
      } catch (error) {
        signal.throwIfAborted();
        if (attempt >= 2) throw error;
        await delay(
          Math.max(100 * 2 ** attempt, error instanceof ServerBusy ? error.retryMs : 0),
          undefined,
          {
            signal,
          },
        );
      }
    }
  }

  async function openRemote(address: string, large: boolean, signal: AbortSignal) {
    const probe = { next: 0, end: 0 };
    let url = new URL(address);
    // Resolve without a Range header so the CDN signature can cover the entire file.
    let body = await requestPlain(url, signal);
    async function probeOrStream() {
      if (!large) return requestPlain(url, signal);
      try {
        return await request(url, signal, probe);
      } catch (error) {
        signal.throwIfAborted();
        if (error instanceof ServerBusy) await delay(Math.max(100, error.retryMs), undefined, { signal });
        return requestPlain(url, signal);
      }
    }
    let redirects = 0;
    while ([301, 302, 303, 307, 308].includes(body.statusCode ?? 0) && body.headers.location) {
      const next = new URL(body.headers.location, url);
      await discard(body);
      if (++redirects > 5) throw new Error("Too many redirects");
      url = next;
      body = await probeOrStream();
    }
    if (large && !redirects) {
      await discard(body);
      body = await probeOrStream();
    }
    return { url, body };
  }

  return {
    request,
    requestPlain,
    openRemote,
    async [Symbol.asyncDispose]() {
      agent.destroy();
      secureAgent.destroy();
      await Promise.all(sockets.values());
    },
  };
}
