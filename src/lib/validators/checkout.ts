import { z } from "zod";

export const DELIVERY_FEE_CENTS = 25000; // KES 250
export const FREE_DELIVERY_THRESHOLD_CENTS = 350000; // KES 3,500

export function calculateDeliveryFeeCents(subtotalCents: number): number {
  if (subtotalCents <= 0) return 0;
  return subtotalCents >= FREE_DELIVERY_THRESHOLD_CENTS ? 0 : DELIVERY_FEE_CENTS;
}

export const cartValidateItemSchema = z.object({
  productId: z.number().int().positive(),
  quantity: z.number().int().min(1).max(99),
  expectedPriceCents: z.number().int().nonnegative().optional(),
});

export const cartValidateRequestSchema = z.object({
  items: z.array(cartValidateItemSchema).max(50),
});

export const checkoutItemInputSchema = z.object({
  productId: z.number().int().positive(),
  quantity: z.number().int().min(1).max(50),
});

export const checkoutFormSchema = z.object({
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
    .regex(
      /^(\+254|0)(7|1)\d{8}$|^\+\d{8,15}$/,
      "Enter a valid Kenyan phone number (e.g. 0712345678 or +254712345678).",
    ),
  deliveryStreet: z
    .string()
    .trim()
    .min(3, "Please enter your street, building, or apartment.")
    .max(200),
  deliveryArea: z
    .string()
    .trim()
    .min(2, "Please specify your neighborhood or area.")
    .max(120),
  deliveryCity: z.string().trim().min(2).max(80).default("Nairobi"),
  deliveryLandmark: z.string().trim().max(200).optional().default(""),
  notes: z.string().trim().max(500).optional().default(""),
  paymentMethod: z.literal("pay_on_delivery").default("pay_on_delivery"),
});

export const createOrderRequestSchema = checkoutFormSchema.extend({
  items: z
    .array(checkoutItemInputSchema)
    .min(1, "Your cart is empty.")
    .max(50, "Too many distinct items in one order."),
  idempotencyKey: z
    .string()
    .trim()
    .min(16, "Invalid idempotency key.")
    .max(128),
});

export type CheckoutFormValues = z.infer<typeof checkoutFormSchema>;
export type CreateOrderInput = z.infer<typeof createOrderRequestSchema>;
export type CartValidateInput = z.infer<typeof cartValidateRequestSchema>;
