import { NextRequest } from "next/server";
import { handleAdminUpdateMessage } from "@/server/controllers/adminController";
import { handleApiError } from "@/server/middleware/errorHandler";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    return await handleAdminUpdateMessage(request, id);
  } catch (error) {
    return handleApiError(error);
  }
}
