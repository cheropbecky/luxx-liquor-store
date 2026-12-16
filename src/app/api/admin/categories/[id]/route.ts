import { NextRequest } from "next/server";
import {
  handleAdminDeleteCategory,
  handleAdminUpdateCategory,
} from "@/server/controllers/adminController";
import { handleApiError } from "@/server/middleware/errorHandler";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    return await handleAdminUpdateCategory(request, id);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    return await handleAdminDeleteCategory(request, id);
  } catch (error) {
    return handleApiError(error);
  }
}
