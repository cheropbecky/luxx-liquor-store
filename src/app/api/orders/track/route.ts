import type { NextRequest } from "next/server";
import { trackOrderController } from "@/server/controllers/orderController";

export async function POST(request: NextRequest) {
  return trackOrderController(request);
}
