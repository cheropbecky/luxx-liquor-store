import { NextRequest } from "next/server";
import { handleAdminListEngagement } from "@/server/controllers/adminController";
import { handleApiError } from "@/server/middleware/errorHandler";

export async function GET(request: NextRequest) {
  try {
    return await handleAdminListEngagement(request);
  } catch (error) {
    return handleApiError(error);
  }
}
