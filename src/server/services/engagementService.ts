import {
  insertContactMessage,
  upsertNewsletterSubscriber,
} from "@/server/repositories/engagementRepository";
import type { ContactMessageInput } from "@/lib/validators/engagement";

function stripControlChars(value: string): string {
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim();
}

export async function submitContactMessage(input: ContactMessageInput) {
  const cleaned: ContactMessageInput = {
    fullName: stripControlChars(input.fullName),
    email: stripControlChars(input.email).toLowerCase(),
    phone: stripControlChars(input.phone ?? ""),
    subject: stripControlChars(input.subject),
    message: stripControlChars(input.message),
  };

  if (!process.env.DATABASE_URL) {
    return {
      saved: false,
      message:
        "Message validated (connect DATABASE_URL to persist concierge inquiries).",
    };
  }

  const record = await insertContactMessage(cleaned);
  return {
    saved: true,
    id: record.id,
    createdAt: record.createdAt,
    message:
      "Thank you for reaching out. Our Westlands concierge will respond within one business day.",
  };
}

export async function subscribeToNewsletter(email: string) {
  const normalized = stripControlChars(email).toLowerCase();

  if (!process.env.DATABASE_URL) {
    return {
      alreadySubscribed: false,
      message: "Subscribed (connect DATABASE_URL to persist subscribers).",
    };
  }

  const { alreadySubscribed } = await upsertNewsletterSubscriber(normalized);
  return {
    alreadySubscribed,
    message: alreadySubscribed
      ? "You are already on the Luxx cellar dispatch list."
      : "Welcome to Luxx. You will receive our next seasonal release note.",
  };
}
