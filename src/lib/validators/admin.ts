import { z } from "zod";

export const ORDER_STATUSES = [
  "pending",
  "confirmed",
  "preparing",
  "out_for_delivery",
  "delivered",
  "cancelled",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const PAYMENT_STATUSES = ["unpaid", "paid", "refunded"] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const ALLOWED_ORDER_TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["preparing", "cancelled"],
  preparing: ["out_for_delivery", "cancelled"],
  out_for_delivery: ["delivered"],
  delivered: [],
  cancelled: [],
};

const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const safeImageUrlSchema = z
  .string()
  .trim()
  .min(1, "Image URL is required.")
  .max(500)
  .refine(
    (val) => val.startsWith("/assets/") || val.startsWith("/api/media/"),
    "Image URL must reference a curated /assets/ path or an uploaded /api/media/ image.",
  );

export const adminProductCreateSchema = z.object({
  categoryId: z.coerce.number().int().positive("Select a valid category."),
  name: z.string().trim().min(2, "Product name is required.").max(120),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(slugRegex, "Slug may only contain lowercase letters, numbers, and hyphens.")
    .max(140)
    .optional()
    .or(z.literal("")),
  shortDescription: z
    .string()
    .trim()
    .min(10, "Short tasting note must be at least 10 characters.")
    .max(200),
  description: z
    .string()
    .trim()
    .min(20, "Full description must be at least 20 characters.")
    .max(2500),
  priceCents: z.coerce
    .number()
    .int("Price must be an integer in minor units (cents).")
    .min(0, "Price cannot be negative.")
    .max(100_000_000),
  stockQuantity: z.coerce
    .number()
    .int("Stock quantity must be a whole number.")
    .min(0, "Stock cannot be negative.")
    .max(100_000),
  volumeLabel: z.string().trim().min(2, "Volume label is required.").max(60),
  imageUrl: safeImageUrlSchema,
  isActive: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
});

export const adminProductUpdateSchema = adminProductCreateSchema
  .partial()
  .refine((obj) => Object.keys(obj).length > 0, {
    message: "At least one field is required to update a product.",
  });

export const adminCategoryCreateSchema = z.object({
  name: z.string().trim().min(2, "Category name is required.").max(80),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(slugRegex, "Slug may only contain lowercase letters, numbers, and hyphens.")
    .max(100)
    .optional()
    .or(z.literal("")),
  description: z.string().trim().max(500).default(""),
  imageUrl: safeImageUrlSchema,
  sortOrder: z.coerce.number().int().min(0).max(999).default(0),
});

export const adminCategoryUpdateSchema = adminCategoryCreateSchema
  .partial()
  .refine((obj) => Object.keys(obj).length > 0, {
    message: "At least one field is required to update a category.",
  });

export const adminOrderUpdateSchema = z
  .object({
    status: z.enum(ORDER_STATUSES).optional(),
    paymentStatus: z.enum(PAYMENT_STATUSES).optional(),
  })
  .refine((obj) => obj.status !== undefined || obj.paymentStatus !== undefined, {
    message: "Provide a status or payment status update.",
  });

export const adminMessageUpdateSchema = z.object({
  isRead: z.boolean(),
});

export type AdminProductCreateInput = z.infer<typeof adminProductCreateSchema>;
export type AdminProductUpdateInput = z.infer<typeof adminProductUpdateSchema>;
export type AdminCategoryCreateInput = z.infer<typeof adminCategoryCreateSchema>;
export type AdminCategoryUpdateInput = z.infer<typeof adminCategoryUpdateSchema>;
export type AdminOrderUpdateInput = z.infer<typeof adminOrderUpdateSchema>;
export type AdminMessageUpdateInput = z.infer<typeof adminMessageUpdateSchema>;

export function slugifyLabel(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}
