import type { NextRequest } from "next/server";
import { getProductsController } from "@/server/controllers/catalogueController";

export async function GET(request: NextRequest) {
  return getProductsController(request);
}
