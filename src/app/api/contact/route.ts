import type { NextRequest } from "next/server";
import { submitContactController } from "@/server/controllers/engagementController";

export async function POST(request: NextRequest) {
  return submitContactController(request);
}
