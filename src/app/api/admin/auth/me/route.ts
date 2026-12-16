import type { NextRequest } from "next/server";
import { meAdminController } from "@/server/controllers/adminAuthController";

export async function GET(request: NextRequest) {
  return meAdminController(request);
}
