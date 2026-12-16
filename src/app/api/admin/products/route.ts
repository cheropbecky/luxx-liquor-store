import { NextRequest } from "next/server";
import {
  handleAdminCreateProduct,
  handleAdminListProducts,
} from "@/server/controllers/adminController";
import { handleApiError } from "@/server/middleware/errorHandler";

export async function GET(request: NextRequest) {
  try {
    return await handleAdminListProducts(request);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    return await handleAdminCreateProduct(request);
  } catch (error) {
    return handleApiError(error);
  }
}
