import { NextRequest } from "next/server";
import {
  handleAdminCreateCategory,
  handleAdminListCategories,
} from "@/server/controllers/adminController";
import { handleApiError } from "@/server/middleware/errorHandler";

export async function GET(request: NextRequest) {
  try {
    return await handleAdminListCategories(request);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    return await handleAdminCreateCategory(request);
  } catch (error) {
    return handleApiError(error);
  }
}
