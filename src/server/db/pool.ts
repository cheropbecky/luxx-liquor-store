import { Pool, type PoolClient, type QueryResult, type QueryResultRow } from "pg";
import { getServerEnv } from "@/server/env";
import { DatabaseError } from "@/server/errors/AppError";

if (typeof window !== "undefined") {
  throw new Error("src/server/db/pool.ts must only be imported on the server.");
}

declare global {
  var __luxxPgPool: Pool | undefined;
}

const TRANSIENT_ERROR_CODES = new Set([
  "ECONNRESET",
  "ETIMEDOUT",
  "EPIPE",
  "ECONNREFUSED",
  "57P01", // admin_shutdown
  "57P02", // crash_shutdown
  "57P03", // cannot_connect_now (Neon waking from scale-to-zero)
  "08006", // connection_failure
  "08001", // sqlclient_unable_to_establish_sqlconnection
]);

function isTransientConnectionError(error: unknown): boolean {
  if (typeof error !== "object" || error === null) return false;
  const err = error as { code?: string; message?: string };
  if (err.code && TRANSIENT_ERROR_CODES.has(err.code)) return true;
  const msg = (err.message ?? "").toLowerCase();
  return (
    msg.includes("connection terminated unexpectedly") ||
    msg.includes("timeout exceeded when trying to connect") ||
    msg.includes("connection reset")
  );
}

function createMockPool(): Pool {
  console.warn("[AI Studio] DB not connected — mock active");
  const emptyResult = {
    rows: [],
    rowCount: 0,
    command: "",
    oid: 0,
    fields: [],
  };
  const mockClient = {
    query: async () => emptyResult,
    release: () => {},
  };
  return {
    query: async () => emptyResult,
    connect: async () => mockClient,
    on: () => mockClient,
    end: async () => {},
  } as unknown as Pool;
}

function normalizeSslMode(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    const sslMode = parsed.searchParams.get("sslmode");
    const hasCompat = parsed.searchParams.has("uselibpqcompat");
    if (
      !hasCompat &&
      (sslMode === "prefer" || sslMode === "require" || sslMode === "verify-ca")
    ) {
      parsed.searchParams.set("sslmode", "verify-full");
      return parsed.toString();
    }
    return rawUrl;
  } catch {
    return rawUrl;
  }
}

function createPool(): Pool {
  const rawConnectionString = getServerEnv().DATABASE_URL;
  if (!rawConnectionString) {
    return createMockPool();
  }

  try {
    const connectionString = normalizeSslMode(rawConnectionString);
    const isLocalHost =
      connectionString.includes("localhost") || connectionString.includes("127.0.0.1");

    const pool = new Pool({
      connectionString,
      max: 5,
      connectionTimeoutMillis: 10_000,
      idleTimeoutMillis: 30_000,
      ssl: isLocalHost ? false : { rejectUnauthorized: true },
    });

    pool.on("error", (err) => {
      console.error("[PG Pool] Unexpected idle client error:", err.message);
    });

    return pool;
  } catch {
    return createMockPool();
  }
}

export function getPool(): Pool {
  if (!globalThis.__luxxPgPool) {
    globalThis.__luxxPgPool = createPool();
  }
  return globalThis.__luxxPgPool;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Executes a parameterized SQL query with a single automatic retry
 * on transient connection errors (e.g., Neon waking from scale-to-zero).
 */
export async function dbQuery<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params: unknown[] = [],
): Promise<QueryResult<T>> {
  const pool = getPool();

  try {
    return await pool.query<T>(text, params);
  } catch (error) {
    if (!isTransientConnectionError(error)) {
      throw error;
    }
    await sleep(300);
    try {
      return await pool.query<T>(text, params);
    } catch (retryError) {
      console.error("[Neon Query] Retry failed:", retryError);
      throw new DatabaseError();
    }
  }
}

/**
 * Runs an interactive PostgreSQL transaction (BEGIN / COMMIT / ROLLBACK)
 * using a dedicated client from the pool.
 */
export async function withTransaction<T>(
  fn: (client: PoolClient) => Promise<T>,
): Promise<T> {
  const pool = getPool();
  let client: PoolClient;

  try {
    client = await pool.connect();
  } catch (error) {
    if (!isTransientConnectionError(error)) {
      throw error;
    }
    await sleep(300);
    try {
      client = await pool.connect();
    } catch (retryError) {
      console.error("[Neon Connect] Retry failed:", retryError);
      throw new DatabaseError();
    }
  }

  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    try {
      await client.query("ROLLBACK");
    } catch (rollbackError) {
      console.error("[Neon Transaction] Rollback failed:", rollbackError);
    }
    throw error;
  } finally {
    client.release();
  }
}
