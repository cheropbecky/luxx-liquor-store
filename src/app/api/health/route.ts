import { NextResponse } from "next/server";
import { dbQuery } from "@/server/db/pool";
import { handleApiError } from "@/server/middleware/errorHandler";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    if (!process.env.DATABASE_URL) {
      return NextResponse.json(
        {
          success: true,
          status: "unconfigured",
          database: "not_configured",
          message: "DATABASE_URL is not set. Configure .env.local to test Neon connectivity.",
        },
        { status: 200 },
      );
    }

    const start = Date.now();
    const { rows } = await dbQuery<{ now: string }>("SELECT NOW()::text AS now");
    const latencyMs = Date.now() - start;

    return NextResponse.json({
      success: true,
      status: "ok",
      database: "connected",
      latencyMs,
      serverTime: rows[0]?.now ?? null,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
