import type { NextRequest } from "next/server";
import { subscribeNewsletterController } from "@/server/controllers/engagementController";

export async function POST(request: NextRequest) {
  return subscribeNewsletterController(request);
}
