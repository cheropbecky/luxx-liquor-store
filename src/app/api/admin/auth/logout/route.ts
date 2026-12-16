import type { NextRequest } from "next/server";
import { logoutAdminController } from "@/server/controllers/adminAuthController";

export async function POST(request: NextRequest) {
  return logoutAdminController(request);
}
