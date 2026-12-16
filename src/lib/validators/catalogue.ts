import { z } from "zod";

export const PRODUCT_SORT_VALUES = [
  "featured",
  "newest",
  "price_asc",
  "price_desc",
  "name_asc",
] as const;

export type ProductSort = (typeof PRODUCT_SORT_VALUES)[number];

export const catalogueQuerySchema = z.object({
  q: z
    .string()
    .trim()
    .max(100, "Search query must be 100 characters or fewer")
    .optional()
    .default(""),
  category: z
    .string()
    .trim()
    .max(80)
    .regex(/^[a-z0-9-]*$/, "Invalid category slug")
    .optional()
    .default(""),
  sort: z.enum(PRODUCT_SORT_VALUES).optional().default("featured"),
  page: z.coerce.number().int().min(1).max(100).optional().default(1),
  limit: z.coerce.number().int().min(1).max(48).optional().default(12),
});

export type CatalogueQueryInput = z.infer<typeof catalogueQuerySchema>;

export const cartItemSchema = z.object({
  productId: z.number().int().positive(),
  slug: z.string().min(1),
  name: z.string().min(1),
  priceCents: z.number().int().nonnegative(),
  currency: z.string().length(3).default("KES"),
  imageUrl: z.string().min(1),
  volumeLabel: z.string().min(1),
  quantity: z.number().int().min(1).max(99),
});

export type CartItem = z.infer<typeof cartItemSchema>;
export const cartArraySchema = z.array(cartItemSchema);
