import { NextRequest } from "next/server";
import { handleAdminUploadImage } from "@/server/controllers/adminController";
import { handleApiError } from "@/server/middleware/errorHandler";

export async function POST(request: NextRequest) {
  try {
    return await handleAdminUploadImage(request);
  } catch (error) {
    return handleApiError(error);
  }
}
