import { z } from "zod";

export const newsletterSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Please enter a valid email address.")
    .max(180, "Email address is too long."),
});

export const contactMessageSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Please enter your full name.")
    .max(120, "Name must be 120 characters or fewer."),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Please enter a valid email address.")
    .max(180),
  phone: z
    .string()
    .trim()
    .max(30, "Phone number is too long.")
    .refine(
      (val) => val === "" || /^(\+254|0)(7|1)\d{8}$|^\+\d{8,15}$/.test(val),
      "Enter a valid phone number (e.g. 0712345678) or leave blank.",
    )
    .optional()
    .default(""),
  subject: z
    .string()
    .trim()
    .min(3, "Please enter a brief subject.")
    .max(160, "Subject must be 160 characters or fewer."),
  message: z
    .string()
    .trim()
    .min(10, "Please share a few more details (at least 10 characters).")
    .max(2000, "Message must be 2,000 characters or fewer."),
});

export type NewsletterInput = z.infer<typeof newsletterSchema>;
export type ContactMessageInput = z.infer<typeof contactMessageSchema>;
