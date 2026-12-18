import type { NextRequest } from "next/server";
import { dbQuery } from "@/server/db/pool";
import { RateLimitError } from "@/server/errors/AppError";

export function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

/**
 * PostgreSQL-backed sliding-window rate limiter safe for multi-instance serverless deployments.
 */
export async function enforceRateLimit(options: {
  key: string;
  maxRequests: number;
  windowSeconds: number;
}): Promise<void> {
  if (!process.env.DATABASE_URL) return;

  const { key, maxRequests, windowSeconds } = options;

  // Single round-trip: prune expired events, count active window entries, and insert only if under the limit
  const { rows } = await dbQuery<{ recent_count: number; allowed: boolean }>(
    `
    WITH deleted AS (
      DELETE FROM rate_limit_events
      WHERE rate_key = $1
        AND created_at < NOW() - ($2 * INTERVAL '1 second')
    ),
    counted AS (
      SELECT COUNT(*)::int AS recent_count
      FROM rate_limit_events
      WHERE rate_key = $1
        AND created_at >= NOW() - ($2 * INTERVAL '1 second')
    ),
    inserted AS (
      INSERT INTO rate_limit_events (rate_key)
      SELECT $1
      FROM counted
      WHERE recent_count < $3
      RETURNING id
    )
    SELECT
      (SELECT recent_count FROM counted) AS recent_count,
      EXISTS (SELECT 1 FROM inserted) AS allowed;
    `,
    [key, windowSeconds, maxRequests],
  );

  if (!rows[0]?.allowed) {
    throw new RateLimitError("Too many requests. Please wait a moment and try again.");
  }
}
