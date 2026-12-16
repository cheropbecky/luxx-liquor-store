import type { NextRequest } from "next/server";
import { getProductBySlugController } from "@/server/controllers/catalogueController";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;
  return getProductBySlugController(slug);
}
