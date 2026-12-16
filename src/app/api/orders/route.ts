import type { NextRequest } from "next/server";
import { createOrderController } from "@/server/controllers/orderController";

export async function POST(request: NextRequest) {
  return createOrderController(request);
}
