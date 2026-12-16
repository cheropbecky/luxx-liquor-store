import { NextRequest } from "next/server";
import {
  handleAdminGetOrder,
  handleAdminUpdateOrder,
} from "@/server/controllers/adminController";
import { handleApiError } from "@/server/middleware/errorHandler";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    return await handleAdminGetOrder(request, id);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    return await handleAdminUpdateOrder(request, id);
  } catch (error) {
    return handleApiError(error);
  }
}
