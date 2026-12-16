import { NextRequest, NextResponse } from "next/server";
import { requireAdminApiSession } from "@/server/auth/session";
import { fetchAdminOverviewMetrics } from "@/server/repositories/adminOverviewRepository";
import { handleApiError } from "@/server/middleware/errorHandler";

export async function GET(request: NextRequest) {
  try {
    await requireAdminApiSession(request, { checkCsrf: false });
    const data = await fetchAdminOverviewMetrics();
    return NextResponse.json({ success: true, data });
  } catch (error) {
    return handleApiError(error);
  }
}
