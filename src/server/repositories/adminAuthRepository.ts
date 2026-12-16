import { dbQuery } from "@/server/db/pool";

export interface AdminUserRow {
  id: number;
  email: string;
  password_hash: string;
  created_at: Date;
}

export async function findAdminByEmail(email: string): Promise<AdminUserRow | null> {
  const { rows } = await dbQuery<AdminUserRow>(
    `
    SELECT id, email, password_hash, created_at
    FROM admin_users
    WHERE email = $1
    LIMIT 1;
    `,
    [email],
  );
  return rows[0] ?? null;
}

export async function findAdminById(
  id: number,
): Promise<{ id: number; email: string } | null> {
  const { rows } = await dbQuery<{ id: number; email: string }>(
    `
    SELECT id, email
    FROM admin_users
    WHERE id = $1
    LIMIT 1;
    `,
    [id],
  );
  return rows[0] ?? null;
}

export async function countRecentFailedLogins(
  ipAddress: string,
  email: string,
  windowMinutes = 15,
): Promise<{ ipFailures: number; emailFailures: number }> {
  const { rows } = await dbQuery<{ ip_failures: string; email_failures: string }>(
    `
    SELECT
      COUNT(*) FILTER (WHERE ip_address = $1)::text AS ip_failures,
      COUNT(*) FILTER (WHERE email = $2)::text AS email_failures
    FROM login_attempts
    WHERE success = FALSE
      AND attempted_at >= NOW() - ($3 * INTERVAL '1 minute');
    `,
    [ipAddress, email, windowMinutes],
  );

  return {
    ipFailures: Number(rows[0]?.ip_failures ?? 0),
    emailFailures: Number(rows[0]?.email_failures ?? 0),
  };
}

export async function recordLoginAttempt(input: {
  ipAddress: string;
  email: string;
  success: boolean;
}): Promise<void> {
  await dbQuery(
    `
    INSERT INTO login_attempts (ip_address, email, success)
    VALUES ($1, $2, $3);
    `,
    [input.ipAddress, input.email, input.success],
  );
}
