import { z } from "zod";

export const DELIVERY_FEE_CENTS = 25000; // Central Nairobi KES 250
export const FREE_DELIVERY_THRESHOLD_CENTS = 350000; // KES 3,500

export type DeliveryZoneId = "central" | "outer" | "upcountry";

export interface DeliveryZoneOption {
  id: DeliveryZoneId;
  label: string;
  areas: string;
  city: string;
  feeCents: number;
  freeEligible: boolean;
  eta: string;
}

export const DELIVERY_ZONES: DeliveryZoneOption[] = [
  {
    id: "central",
    label: "Central Nairobi",
    areas: "Westlands, Kilimani, Lavington, Kileleshwa, Parklands, CBD",
    city: "Nairobi",
    feeCents: 25000,
    freeEligible: true,
    eta: "Same-day (1–3 hrs)",
  },
  {
    id: "outer",
    label: "Greater Nairobi",
    areas: "Karen, Lang'ata, South B/C, Ruaka, Kiambu Rd, Syokimau, Rongai",
    city: "Nairobi",
    feeCents: 40000,
    freeEligible: true,
    eta: "Same-day (2–5 hrs)",
  },
  {
    id: "upcountry",
    label: "Outside Nairobi (Courier)",
    areas: "Mombasa, Kisumu, Nakuru, Eldoret & other Kenyan towns",
    city: "Kenya",
    feeCents: 60000,
    freeEligible: false,
    eta: "Next business day",
  },
];

export const deliveryZoneIdSchema = z.enum(["central", "outer", "upcountry"]);

export function getDeliveryZone(zoneId: DeliveryZoneId = "central"): DeliveryZoneOption {
  return DELIVERY_ZONES.find((zone) => zone.id === zoneId) ?? DELIVERY_ZONES[0]!;
}

export function calculateDeliveryFeeCents(
  subtotalCents: number,
  zoneId: DeliveryZoneId = "central",
): number {
  if (subtotalCents <= 0) return 0;
  const zone = getDeliveryZone(zoneId);
  if (zone.freeEligible && subtotalCents >= FREE_DELIVERY_THRESHOLD_CENTS) {
    return 0;
  }
  return zone.feeCents;
}

export function normalizeKenyanPhoneDigits(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("0") && digits.length === 10) {
    return `254${digits.slice(1)}`;
  }
  return digits;
}

export const cartValidateItemSchema = z.object({
  productId: z.number().int().positive(),
  quantity: z.number().int().min(1).max(99),
  expectedPriceCents: z.number().int().nonnegative().optional(),
});

export const cartValidateRequestSchema = z.object({
  items: z.array(cartValidateItemSchema).max(50),
  deliveryZone: deliveryZoneIdSchema.optional().default("central"),
});

export const checkoutItemInputSchema = z.object({
  productId: z.number().int().positive(),
  quantity: z.number().int().min(1).max(50),
});

export const kenyanPhoneSchema = z
  .string()
  .trim()
  .regex(
    /^(\+254|0)(7|1)\d{8}$|^\+\d{8,15}$/,
    "Enter a valid Kenyan phone number (e.g. 0712345678 or +254712345678).",
  );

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
    .max(180)
    .optional()
    .or(z.literal("")),
  phone: kenyanPhoneSchema,
  deliveryZone: deliveryZoneIdSchema.default("central"),
  deliveryStreet: z
    .string()
    .trim()
    .min(3, "Please enter your delivery address.")
    .max(200),
  deliveryArea: z.string().trim().max(120).optional().default(""),
  deliveryCity: z.string().trim().max(80).optional().default("Nairobi"),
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

export const orderTrackRequestSchema = z.object({
  orderNumber: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^LX-\d{4,}$/, "Enter a valid order number (e.g. LX-000101)."),
  phone: kenyanPhoneSchema,
});

export type CheckoutFormValues = z.infer<typeof checkoutFormSchema>;
export type CreateOrderInput = z.infer<typeof createOrderRequestSchema>;
export type CartValidateInput = z.infer<typeof cartValidateRequestSchema>;
export type OrderTrackInput = z.infer<typeof orderTrackRequestSchema>;
