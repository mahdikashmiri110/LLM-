// Minimal fixed-window rate limiter, kept in this server process's memory.
//
// Limitation (on purpose, for v1): each server instance counts separately and
// counts reset on restart. On a serverless host with many instances, a
// determined client could exceed the limit; a shared store (Redis, or a
// Postgres table) would be needed for a hard global limit.

type Window = { start: number; count: number };
const windows = new Map<string, Window>();
let lastSweep = Date.now();

export type RateLimitResult = { allowed: boolean; remaining: number; retryAfterSeconds: number };

/**
 * Counts one request for `key` (e.g. "recommend:user:42") and says whether it
 * is within `limit` requests per `windowMs`.
 */
export function rateLimit(key: string, limit: number, windowMs: number): RateLimitResult {
  const now = Date.now();
  sweep(now, windowMs);

  const w = windows.get(key);
  if (!w || now - w.start >= windowMs) {
    windows.set(key, { start: now, count: 1 });
    return { allowed: true, remaining: limit - 1, retryAfterSeconds: 0 };
  }
  w.count++;
  const retryAfterSeconds = Math.ceil((w.start + windowMs - now) / 1000);
  return { allowed: w.count <= limit, remaining: Math.max(0, limit - w.count), retryAfterSeconds };
}

// Drop expired windows now and then so the map can't grow without bound.
function sweep(now: number, windowMs: number) {
  if (now - lastSweep < 60_000) return;
  lastSweep = now;
  for (const [key, w] of windows) if (now - w.start >= windowMs) windows.delete(key);
}
