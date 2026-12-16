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

  // Prune expired events for this key and count active window entries
  const { rows } = await dbQuery<{ recent_count: string }>(
    `
    WITH deleted AS (
      DELETE FROM rate_limit_events
      WHERE rate_key = $1
        AND created_at < NOW() - ($2 * INTERVAL '1 second')
    ),
    counted AS (
      SELECT COUNT(*)::text AS recent_count
      FROM rate_limit_events
      WHERE rate_key = $1
        AND created_at >= NOW() - ($2 * INTERVAL '1 second')
    )
    SELECT recent_count FROM counted;
    `,
    [key, windowSeconds],
  );

  const count = Number(rows[0]?.recent_count ?? 0);
  if (count >= maxRequests) {
    throw new RateLimitError("Too many requests. Please wait a moment and try again.");
  }

  await dbQuery(`INSERT INTO rate_limit_events (rate_key) VALUES ($1);`, [key]);
}
