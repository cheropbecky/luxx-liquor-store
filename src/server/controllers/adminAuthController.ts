import { NextRequest, NextResponse } from "next/server";
import { adminLoginSchema } from "@/lib/validators/auth";
import { loginAdmin } from "@/server/services/adminAuthService";
import {
  ADMIN_SESSION_COOKIE,
  buildAdminCookieOptions,
  requireAdminApiSession,
  verifyCsrfOrigin,
} from "@/server/auth/session";
import { getClientIp } from "@/server/middleware/rateLimit";
import { handleApiError } from "@/server/middleware/errorHandler";

export async function loginAdminController(request: NextRequest): Promise<NextResponse> {
  try {
    verifyCsrfOrigin(request);
    const body: unknown = await request.json();
    const parsed = adminLoginSchema.parse(body);

    const result = await loginAdmin({
      email: parsed.email,
      password: parsed.password,
      ipAddress: getClientIp(request),
    });

    const response = NextResponse.json({
      success: true,
      data: {
        admin: result.admin,
      },
    });

    response.cookies.set({
      ...buildAdminCookieOptions(),
      value: result.token,
    });

    return response;
  } catch (error) {
    return handleApiError(error);
  }
}

export async function logoutAdminController(request: NextRequest): Promise<NextResponse> {
  try {
    verifyCsrfOrigin(request);
    const response = NextResponse.json({ success: true });
    response.cookies.set({
      ...buildAdminCookieOptions(0),
      name: ADMIN_SESSION_COOKIE,
      value: "",
    });
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}

export async function meAdminController(request: NextRequest): Promise<NextResponse> {
  try {
    const session = await requireAdminApiSession(request, { checkCsrf: false });
    return NextResponse.json({
      success: true,
      data: { admin: session },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
