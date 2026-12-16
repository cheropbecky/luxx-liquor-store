import type { NextRequest } from "next/server";
import { loginAdminController } from "@/server/controllers/adminAuthController";

export async function POST(request: NextRequest) {
  return loginAdminController(request);
}
