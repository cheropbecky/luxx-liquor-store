import type { NextRequest } from "next/server";
import { validateCartController } from "@/server/controllers/orderController";

export async function POST(request: NextRequest) {
  return validateCartController(request);
}
