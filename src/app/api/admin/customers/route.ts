import { NextRequest } from "next/server";
import { handleAdminListCustomers } from "@/server/controllers/adminController";
import { handleApiError } from "@/server/middleware/errorHandler";

export async function GET(request: NextRequest) {
  try {
    return await handleAdminListCustomers(request);
  } catch (error) {
    return handleApiError(error);
  }
}
