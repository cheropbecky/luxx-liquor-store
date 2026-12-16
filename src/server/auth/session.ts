import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { SignJWT, jwtVerify } from "jose";
import { getServerEnv } from "@/server/env";
import { ForbiddenError, UnauthorizedError } from "@/server/errors/AppError";
import { findAdminById } from "@/server/repositories/adminAuthRepository";
import { ADMIN_SESSION_COOKIE, SESSION_TTL_SECONDS } from "@/server/auth/constants";

export { ADMIN_SESSION_COOKIE };

export interface AdminSessionPayload {
  adminId: number;
  email: string;
}

function getSessionSecretKey(): Uint8Array {
  const { SESSION_SECRET } = getServerEnv();
  if (!SESSION_SECRET || SESSION_SECRET.length < 32) {
    throw new Error(
      "SESSION_SECRET must be configured with at least 32 characters in .env.local or Vercel environment variables.",
    );
  }
  return new TextEncoder().encode(SESSION_SECRET);
}

export async function signAdminSessionToken(payload: AdminSessionPayload): Promise<string> {
  const key = getSessionSecretKey();
  return new SignJWT({ email: payload.email })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(payload.adminId))
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .sign(key);
}

export async function verifyAdminSessionToken(
  token: string,
): Promise<AdminSessionPayload | null> {
  try {
    const key = getSessionSecretKey();
    const { payload } = await jwtVerify(token, key, {
      algorithms: ["HS256"],
    });
    const adminId = Number(payload.sub);
    const email = typeof payload.email === "string" ? payload.email : null;
    if (!Number.isInteger(adminId) || adminId <= 0 || !email) {
      return null;
    }
    return { adminId, email };
  } catch {
    return null;
  }
}

export function buildAdminCookieOptions(maxAge = SESSION_TTL_SECONDS) {
  return {
    name: ADMIN_SESSION_COOKIE,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge,
  };
}

/**
 * Verifies CSRF protection on mutating requests using Origin / Referer header comparison
 * in addition to SameSite=Lax cookies.
 */
export function verifyCsrfOrigin(request: NextRequest): void {
  const method = request.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") {
    return;
  }

  const originHeader = request.headers.get("origin");
  const refererHeader = request.headers.get("referer");
  const candidate = originHeader || refererHeader;

  if (!candidate) {
    throw new ForbiddenError("Missing request origin for mutating admin request.");
  }

  let candidateHost: string;
  try {
    candidateHost = new URL(candidate).host.toLowerCase();
  } catch {
    throw new ForbiddenError("Invalid request origin header.");
  }

  const allowedHosts = new Set<string>();
  const hostHeader = request.headers.get("x-forwarded-host") || request.headers.get("host");
  if (hostHeader) {
    for (const h of hostHeader.split(",")) {
      allowedHosts.add(h.trim().toLowerCase());
    }
  }

  const { APP_URL } = getServerEnv();
  try {
    allowedHosts.add(new URL(APP_URL).host.toLowerCase());
  } catch {
    // Ignore malformed APP_URL fallback
  }

  if (!allowedHosts.has(candidateHost)) {
    throw new ForbiddenError("Cross-origin administrative requests are not permitted.");
  }
}

export async function getVerifiedAdminSession(): Promise<AdminSessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  if (!token) return null;

  const decoded = await verifyAdminSessionToken(token);
  if (!decoded) return null;

  if (process.env.DATABASE_URL) {
    const admin = await findAdminById(decoded.adminId);
    if (!admin) return null;
    return { adminId: admin.id, email: admin.email };
  }

  return decoded;
}

export async function requireAdminPageSession(): Promise<AdminSessionPayload> {
  const session = await getVerifiedAdminSession();
  if (!session) {
    redirect("/admin/login");
  }
  return session;
}

export async function requireAdminApiSession(
  request: NextRequest,
  options: { checkCsrf?: boolean } = {},
): Promise<AdminSessionPayload> {
  if (options.checkCsrf !== false) {
    verifyCsrfOrigin(request);
  }

  const token = request.cookies.get(ADMIN_SESSION_COOKIE)?.value;
  if (!token) {
    throw new UnauthorizedError("Admin authentication required.");
  }

  const decoded = await verifyAdminSessionToken(token);
  if (!decoded) {
    throw new UnauthorizedError("Admin session expired or invalid.");
  }

  if (process.env.DATABASE_URL) {
    const admin = await findAdminById(decoded.adminId);
    if (!admin) {
      throw new UnauthorizedError("Admin account no longer active.");
    }
    return { adminId: admin.id, email: admin.email };
  }

  return decoded;
}
