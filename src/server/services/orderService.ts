import { revalidateTag } from "next/cache";
import { withTransaction } from "@/server/db/pool";
import {
  calculateDeliveryFeeCents,
  type CartValidateInput,
  type CreateOrderInput,
} from "@/lib/validators/checkout";
import {
  decrementProductStockAtomic,
  findOrderByIdempotencyKey,
  findProductsByIds,
  insertOrder,
  insertOrderItem,
  upsertCustomerByEmail,
  type OrderItemRecordRow,
  type OrderRecordRow,
} from "@/server/repositories/orderRepository";
import { FALLBACK_PRODUCTS } from "@/server/repositories/fallbackCatalogue";
import { ConflictError, ValidationError } from "@/server/errors/AppError";
import type { CartItem } from "@/lib/validators/catalogue";

export interface CartChangeNotice {
  productId: number;
  productName: string;
  reason: "unavailable" | "out_of_stock" | "quantity_adjusted" | "price_changed";
  message: string;
}

export interface ValidatedCartResponse {
  items: CartItem[];
  changes: CartChangeNotice[];
  subtotalCents: number;
  deliveryFeeCents: number;
  totalCents: number;
}

export interface OrderConfirmationDTO {
  orderNumber: string;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  subtotalCents: number;
  deliveryFeeCents: number;
  totalCents: number;
  deliveryStreet: string;
  deliveryArea: string;
  deliveryCity: string;
  deliveryLandmark: string;
  notes: string;
  createdAt: string;
  idempotentReplay: boolean;
  items: Array<{
    productId: number;
    productName: string;
    unitPriceCents: number;
    quantity: number;
    lineTotalCents: number;
  }>;
}

function formatOrderConfirmation(
  order: OrderRecordRow,
  items: OrderItemRecordRow[],
  idempotentReplay: boolean,
): OrderConfirmationDTO {
  return {
    orderNumber: order.order_number,
    status: order.status,
    paymentMethod: order.payment_method,
    paymentStatus: order.payment_status,
    subtotalCents: order.subtotal_cents,
    deliveryFeeCents: order.delivery_fee_cents,
    totalCents: order.total_cents,
    deliveryStreet: order.delivery_street,
    deliveryArea: order.delivery_area,
    deliveryCity: order.delivery_city,
    deliveryLandmark: order.delivery_landmark,
    notes: order.notes,
    createdAt:
      order.created_at instanceof Date
        ? order.created_at.toISOString()
        : String(order.created_at),
    idempotentReplay,
    items: items.map((item) => ({
      productId: item.product_id,
      productName: item.product_name,
      unitPriceCents: item.unit_price_cents,
      quantity: item.quantity,
      lineTotalCents: item.line_total_cents,
    })),
  };
}

export async function validateCartAgainstServer(
  input: CartValidateInput,
): Promise<ValidatedCartResponse> {
  if (input.items.length === 0) {
    return {
      items: [],
      changes: [],
      subtotalCents: 0,
      deliveryFeeCents: 0,
      totalCents: 0,
    };
  }

  const productIds = [...new Set(input.items.map((item) => item.productId))];
  const rows = process.env.DATABASE_URL
    ? await findProductsByIds(productIds)
    : FALLBACK_PRODUCTS.filter((p) => productIds.includes(p.id)).map((p) => ({
        id: p.id,
        name: p.name,
        slug: p.slug,
        price_cents: p.priceCents,
        currency: p.currency,
        stock_quantity: p.stockQuantity,
        image_url: p.imageUrl,
        volume_label: p.volumeLabel,
        is_active: p.isActive,
        deleted_at: null,
      }));

  const productMap = new Map(rows.map((row) => [row.id, row]));
  const verifiedItems: CartItem[] = [];
  const changes: CartChangeNotice[] = [];

  for (const requested of input.items) {
    const product = productMap.get(requested.productId);
    if (!product || !product.is_active || product.deleted_at !== null) {
      changes.push({
        productId: requested.productId,
        productName: product?.name ?? `Product #${requested.productId}`,
        reason: "unavailable",
        message: `${product?.name ?? "An item"} is no longer available and was removed from your cart.`,
      });
      continue;
    }

    if (product.stock_quantity <= 0) {
      changes.push({
        productId: product.id,
        productName: product.name,
        reason: "out_of_stock",
        message: `${product.name} is currently out of stock and was removed from your cart.`,
      });
      continue;
    }

    let finalQty = requested.quantity;
    if (requested.quantity > product.stock_quantity) {
      finalQty = product.stock_quantity;
      changes.push({
        productId: product.id,
        productName: product.name,
        reason: "quantity_adjusted",
        message: `${product.name} quantity was adjusted to ${finalQty} (maximum currently in stock).`,
      });
    }

    if (
      requested.expectedPriceCents !== undefined &&
      requested.expectedPriceCents !== product.price_cents
    ) {
      changes.push({
        productId: product.id,
        productName: product.name,
        reason: "price_changed",
        message: `Price for ${product.name} updated to ${product.currency.trim()} ${(product.price_cents / 100).toLocaleString("en-KE")}.`,
      });
    }

    verifiedItems.push({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      priceCents: product.price_cents,
      currency: product.currency.trim(),
      imageUrl: product.image_url,
      volumeLabel: product.volume_label,
      quantity: finalQty,
    });
  }

  const subtotalCents = verifiedItems.reduce(
    (sum, item) => sum + item.priceCents * item.quantity,
    0,
  );
  const deliveryFeeCents = calculateDeliveryFeeCents(subtotalCents);
  const totalCents = subtotalCents + deliveryFeeCents;

  return {
    items: verifiedItems,
    changes,
    subtotalCents,
    deliveryFeeCents,
    totalCents,
  };
}

/**
 * Merges duplicate productId entries in the client payload and sorts by productId
 * so concurrent transactions update rows in a deterministic order (deadlock-safe).
 */
function normalizeOrderItems(
  items: CreateOrderInput["items"],
): Array<{ productId: number; quantity: number }> {
  const merged = new Map<number, number>();
  for (const item of items) {
    merged.set(item.productId, (merged.get(item.productId) ?? 0) + item.quantity);
  }
  return Array.from(merged.entries())
    .map(([productId, quantity]) => ({ productId, quantity }))
    .sort((a, b) => a.productId - b.productId);
}

export async function placeOrder(input: CreateOrderInput): Promise<OrderConfirmationDTO> {
  if (!process.env.DATABASE_URL) {
    throw new ValidationError(
      "Database is not configured. Add DATABASE_URL to place live orders.",
    );
  }

  const normalizedItems = normalizeOrderItems(input.items);

  try {
    const confirmation = await withTransaction(async (client) => {
      // 1. Idempotency check: if this key was already committed, return the existing order
      const existing = await findOrderByIdempotencyKey(input.idempotencyKey, client);
      if (existing) {
        return formatOrderConfirmation(existing.order, existing.items, true);
      }

      // 2. Re-read authoritative prices, active status, and stock from Neon PostgreSQL
      const productIds = normalizedItems.map((i) => i.productId);
      const dbProducts = await findProductsByIds(productIds, client);
      const productMap = new Map(dbProducts.map((p) => [p.id, p]));

      const preparedItems: Array<{
        productId: number;
        productName: string;
        unitPriceCents: number;
        quantity: number;
        lineTotalCents: number;
      }> = [];

      for (const reqItem of normalizedItems) {
        const product = productMap.get(reqItem.productId);
        if (!product || !product.is_active || product.deleted_at !== null) {
          throw new ValidationError(
            `${product?.name ?? "One of your selected beverages"} is no longer available.`,
          );
        }

        // 3. Atomic stock decrement — prevents overselling under concurrent requests
        const decremented = await decrementProductStockAtomic(
          client,
          product.id,
          reqItem.quantity,
        );

        if (!decremented) {
          throw new ConflictError(
            product.stock_quantity === 0
              ? `${product.name} is out of stock.`
              : `Only ${product.stock_quantity} bottle(s) of ${product.name} remain in stock.`,
          );
        }

        const lineTotalCents = product.price_cents * reqItem.quantity;
        preparedItems.push({
          productId: product.id,
          productName: product.name,
          unitPriceCents: product.price_cents,
          quantity: reqItem.quantity,
          lineTotalCents,
        });
      }

      // 4. Authoritative server totals (never trusting client prices or totals)
      const subtotalCents = preparedItems.reduce((sum, i) => sum + i.lineTotalCents, 0);
      const deliveryFeeCents = calculateDeliveryFeeCents(subtotalCents);
      const totalCents = subtotalCents + deliveryFeeCents;

      // 5. Upsert guest customer by email
      const customerId = await upsertCustomerByEmail(client, {
        fullName: input.fullName,
        email: input.email,
        phone: input.phone,
      });

      // 6. Insert order row and immutable order_items price/name snapshots
      const order = await insertOrder(client, {
        customerId,
        subtotalCents,
        deliveryFeeCents,
        totalCents,
        deliveryStreet: input.deliveryStreet,
        deliveryArea: input.deliveryArea,
        deliveryCity: input.deliveryCity,
        deliveryLandmark: input.deliveryLandmark,
        notes: input.notes,
        idempotencyKey: input.idempotencyKey,
      });

      const insertedItems: OrderItemRecordRow[] = [];
      for (const item of preparedItems) {
        const inserted = await insertOrderItem(client, {
          orderId: order.id,
          ...item,
        });
        insertedItems.push(inserted);
      }

      return formatOrderConfirmation(order, insertedItems, false);
    });

    if (!confirmation.idempotentReplay) {
      revalidateTag("products");
    }

    return confirmation;
  } catch (error) {
    // Handle simultaneous duplicate request racing on idempotency_key unique index
    const pgErr = error as { code?: string; constraint?: string };
    if (pgErr?.code === "23505" && pgErr?.constraint?.includes("idempotency_key")) {
      const winner = await findOrderByIdempotencyKey(input.idempotencyKey);
      if (winner) {
        return formatOrderConfirmation(winner.order, winner.items, true);
      }
    }
    throw error;
  }
}
