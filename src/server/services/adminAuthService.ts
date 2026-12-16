import bcrypt from "bcryptjs";
import {
  countRecentFailedLogins,
  findAdminByEmail,
  recordLoginAttempt,
} from "@/server/repositories/adminAuthRepository";
import { signAdminSessionToken } from "@/server/auth/session";
import { RateLimitError, UnauthorizedError, ValidationError } from "@/server/errors/AppError";

// Pre-computed dummy bcrypt hash so unknown emails take the same verification time
const DUMMY_BCRYPT_HASH =
  "$2b$12$C6UzMDM.H6dfI/f/IKxGhu5lG4wH3gW3uC4Q8B2g4N2mI9hJ5kP2K";

export async function loginAdmin(input: {
  email: string;
  password: string;
  ipAddress: string;
}): Promise<{ token: string; admin: { id: number; email: string } }> {
  if (!process.env.DATABASE_URL) {
    throw new ValidationError("Database must be configured to sign in as admin.");
  }

  const normalizedEmail = input.email.trim().toLowerCase();

  const { ipFailures, emailFailures } = await countRecentFailedLogins(
    input.ipAddress,
    normalizedEmail,
    15,
  );

  if (ipFailures >= 10 || emailFailures >= 5) {
    throw new RateLimitError(
      "Too many failed sign-in attempts. Please wait 15 minutes before trying again.",
    );
  }

  const admin = await findAdminByEmail(normalizedEmail);
  const hashToCheck = admin ? admin.password_hash : DUMMY_BCRYPT_HASH;
  const passwordMatches = await bcrypt.compare(input.password, hashToCheck);

  if (!admin || !passwordMatches) {
    await recordLoginAttempt({
      ipAddress: input.ipAddress,
      email: normalizedEmail,
      success: false,
    });
    // Generic message: never reveal whether the email exists
    throw new UnauthorizedError("Invalid email or password.");
  }

  await recordLoginAttempt({
    ipAddress: input.ipAddress,
    email: normalizedEmail,
    success: true,
  });

  const token = await signAdminSessionToken({
    adminId: admin.id,
    email: admin.email,
  });

  return {
    token,
    admin: {
      id: admin.id,
      email: admin.email,
    },
  };
}
