import { z } from "zod";

export const adminLoginSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Enter a valid email address.")
    .max(180),
  password: z
    .string()
    .min(1, "Password is required.")
    .max(128, "Password is too long."),
});

export const adminCreateSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Enter a valid email address.")
    .max(180),
  password: z
    .string()
    .min(10, "Admin password must be at least 10 characters long.")
    .max(128, "Password must be 128 characters or fewer."),
});

export type AdminLoginInput = z.infer<typeof adminLoginSchema>;
