import { NextRequest } from "next/server";
import { handleAdminListOrders } from "@/server/controllers/adminController";
import { handleApiError } from "@/server/middleware/errorHandler";

export async function GET(request: NextRequest) {
  try {
    return await handleAdminListOrders(request);
  } catch (error) {
    return handleApiError(error);
  }
}
