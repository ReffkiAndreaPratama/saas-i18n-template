import { createHash } from "node:crypto";
import { getDb } from "./db";

export type RateLimitResult = {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
};

function digest(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

export function requestIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

export function checkRateLimit(
  key: string,
  maxAttempts: number,
  windowMs: number,
): RateLimitResult {
  if (maxAttempts < 1 || windowMs < 1) throw new Error("Invalid rate-limit configuration");

  const currentTime = Date.now();
  const resetAtForNewWindow = currentTime + windowMs;
  const storedKey = digest(key);
  const row = getDb()
    .prepare(
      `INSERT INTO rate_limits (key, count, reset_at)
       VALUES (?, 1, ?)
       ON CONFLICT(key) DO UPDATE SET
         count = CASE
           WHEN rate_limits.reset_at <= ? THEN 1
           ELSE rate_limits.count + 1
         END,
         reset_at = CASE
           WHEN rate_limits.reset_at <= ? THEN excluded.reset_at
           ELSE rate_limits.reset_at
         END
       RETURNING count, reset_at`,
    )
    .get(storedKey, resetAtForNewWindow, currentTime, currentTime) as {
      count: number;
      reset_at: number;
    };

  const count = Number(row.count);
  const resetAt = Number(row.reset_at);
  return {
    allowed: count <= maxAttempts,
    remaining: Math.max(0, maxAttempts - count),
    retryAfterSeconds: Math.max(1, Math.ceil((resetAt - currentTime) / 1000)),
  };
}

export function clearRateLimit(key: string): void {
  getDb().prepare("DELETE FROM rate_limits WHERE key = ?").run(digest(key));
}

export function deleteExpiredRateLimits(): void {
  getDb().prepare("DELETE FROM rate_limits WHERE reset_at <= ?").run(Date.now());
}
