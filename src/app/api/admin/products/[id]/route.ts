import { NextRequest } from "next/server";
import {
  handleAdminDeleteProduct,
  handleAdminGetProduct,
  handleAdminUpdateProduct,
} from "@/server/controllers/adminController";
import { handleApiError } from "@/server/middleware/errorHandler";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    return await handleAdminGetProduct(request, id);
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
    return await handleAdminUpdateProduct(request, id);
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
    return await handleAdminDeleteProduct(request, id);
  } catch (error) {
    return handleApiError(error);
  }
}
