import { NextRequest } from "next/server";
import { handleAdminGetCustomer } from "@/server/controllers/adminController";
import { handleApiError } from "@/server/middleware/errorHandler";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    return await handleAdminGetCustomer(request, id);
  } catch (error) {
    return handleApiError(error);
  }
}
