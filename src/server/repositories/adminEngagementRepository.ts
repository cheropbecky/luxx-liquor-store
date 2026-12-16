import { dbQuery } from "@/server/db/pool";
import { NotFoundError } from "@/server/errors/AppError";

export interface AdminContactMessage {
  id: number;
  fullName: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface AdminNewsletterSubscriber {
  id: number;
  email: string;
  createdAt: string;
}

export async function listAdminContactMessages(
  filter: "all" | "unread" | "read" = "all",
): Promise<AdminContactMessage[]> {
  let where = "";
  if (filter === "unread") where = "WHERE is_read = FALSE";
  if (filter === "read") where = "WHERE is_read = TRUE";

  const { rows } = await dbQuery<{
    id: number;
    full_name: string;
    email: string;
    phone: string;
    subject: string;
    message: string;
    is_read: boolean;
    created_at: Date;
  }>(`
    SELECT id, full_name, email, phone, subject, message, is_read, created_at
    FROM contact_messages
    ${where}
    ORDER BY is_read ASC, created_at DESC
    LIMIT 150;
  `);

  return rows.map((row) => ({
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    phone: row.phone,
    subject: row.subject,
    message: row.message,
    isRead: row.is_read,
    createdAt:
      row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
  }));
}

export async function updateAdminContactMessageRead(
  id: number,
  isRead: boolean,
): Promise<AdminContactMessage> {
  const { rows } = await dbQuery<{
    id: number;
    full_name: string;
    email: string;
    phone: string;
    subject: string;
    message: string;
    is_read: boolean;
    created_at: Date;
  }>(
    `
    UPDATE contact_messages
    SET is_read = $1
    WHERE id = $2
    RETURNING id, full_name, email, phone, subject, message, is_read, created_at;
    `,
    [isRead, id],
  );

  const row = rows[0];
  if (!row) {
    throw new NotFoundError("Contact message not found.");
  }

  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    phone: row.phone,
    subject: row.subject,
    message: row.message,
    isRead: row.is_read,
    createdAt:
      row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
  };
}

export async function listAdminNewsletterSubscribers(): Promise<AdminNewsletterSubscriber[]> {
  const { rows } = await dbQuery<{
    id: number;
    email: string;
    created_at: Date;
  }>(`
    SELECT id, email, created_at
    FROM newsletter_subscribers
    ORDER BY created_at DESC
    LIMIT 250;
  `);

  return rows.map((row) => ({
    id: row.id,
    email: row.email,
    createdAt:
      row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
  }));
}
