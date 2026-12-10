import { ServerBusy } from "./http";
import { setTimeout as delay } from "node:timers/promises";

export type Piece = { next: number; end: number; failures: number };
type Progress = (bytes: number) => void;
interface PoolOptions {
  pieces: Piece[];
  sampleMs: number;
  signal: AbortSignal;
  progress: Progress;
}

export class RangeUnavailable extends Error {}

export async function downloadPieces(
  { pieces, sampleMs, signal, progress }: PoolOptions,
  transfer: (piece: Piece, signal: AbortSignal, written: Progress) => Promise<void>,
) {
  const pending = [...pieces];
  const controller = new AbortController();
  const poolSignal = AbortSignal.any([signal, controller.signal]);
  const active = new Set<Promise<void>>();
  let wake: (() => void) | undefined;
  let capacity = 4;
  let failures = 0;
  let retryAt = 0;
  let bytes = 0;
  let windowStart = performance.now();
  let baseline = 0;
  let growing = true;
  let slowWindows = 0;

  function written(count: number) {
    bytes += count;
    progress(count);
  }

  function sample() {
    const now = performance.now();
    const rate = bytes / (now - windowStart);
    windowStart = now;
    bytes = 0;
    if (active.size !== capacity || !pending.length) return;
    if (growing) {
      if (baseline && rate < baseline * 1.1) {
        capacity /= 2;
        growing = false;
      } else if (rate > 0) {
        baseline = rate;
        if (capacity === 32) growing = false;
        else capacity *= 2;
      }
    } else if (rate < baseline * 0.8) {
      if (++slowWindows >= 2) {
        capacity = Math.max(1, capacity / 2);
        baseline = rate;
        slowWindows = 0;
      }
    } else {
      slowWindows = 0;
      baseline = (baseline + rate) / 2;
    }
    wake?.();
  }

  async function run(piece: Piece) {
    try {
      await transfer(piece, poolSignal, written);
    } catch (error) {
      poolSignal.throwIfAborted();
      if (error instanceof RangeUnavailable || ++piece.failures > 4) throw new RangeUnavailable();
      growing = false;
      baseline = 0;
      capacity = ++failures >= 4 ? 1 : Math.max(1, capacity / 2);
      const backoff = 100 * 2 ** (piece.failures - 1);
      const wait = error instanceof ServerBusy ? Math.max(backoff, error.retryMs) : backoff;
      retryAt = Math.max(retryAt, performance.now() + wait);
      if (piece.next <= piece.end) pending.unshift(piece);
    }
  }

  const timer = setInterval(sample, sampleMs);
  try {
    while (active.size || pending.length) {
      poolSignal.throwIfAborted();
      const wait = retryAt - performance.now();
      if (wait > 0) {
        await delay(wait, undefined, { signal: poolSignal });
        continue;
      }
      while (pending.length && active.size < capacity) {
        const task = run(pending.shift()!)
          .catch((error) => controller.abort(error))
          .finally(() => {
            active.delete(task);
            wake?.();
          });
        active.add(task);
      }
      await new Promise<void>((done) => {
        wake = done;
      });
    }
    poolSignal.throwIfAborted();
    return true;
  } catch (error) {
    signal.throwIfAborted();
    if (controller.signal.reason instanceof RangeUnavailable) return false;
    throw error;
  } finally {
    clearInterval(timer);
    controller.abort();
    await Promise.allSettled(active);
  }
}
