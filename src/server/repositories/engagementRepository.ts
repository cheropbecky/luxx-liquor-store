import { dbQuery } from "@/server/db/pool";
import type { ContactMessageInput } from "@/lib/validators/engagement";

export async function insertContactMessage(
  input: ContactMessageInput,
): Promise<{ id: number; createdAt: string }> {
  const { rows } = await dbQuery<{ id: number; created_at: Date }>(
    `
    INSERT INTO contact_messages (full_name, email, phone, subject, message)
    VALUES ($1, $2, $3, $4, $5)
    RETURNING id, created_at;
    `,
    [input.fullName, input.email, input.phone ?? "", input.subject, input.message],
  );

  const row = rows[0];
  if (!row) {
    throw new Error("Failed to save contact message.");
  }

  return {
    id: row.id,
    createdAt:
      row.created_at instanceof Date
        ? row.created_at.toISOString()
        : String(row.created_at),
  };
}

export async function upsertNewsletterSubscriber(
  email: string,
): Promise<{ alreadySubscribed: boolean }> {
  const { rowCount } = await dbQuery(
    `
    INSERT INTO newsletter_subscribers (email)
    VALUES ($1)
    ON CONFLICT (email) DO NOTHING;
    `,
    [email],
  );

  return { alreadySubscribed: (rowCount ?? 0) === 0 };
}
