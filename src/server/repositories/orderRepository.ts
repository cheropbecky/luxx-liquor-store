import type { PoolClient } from "pg";
import { dbQuery } from "@/server/db/pool";

export interface CheckoutProductRow {
  id: number;
  name: string;
  slug: string;
  price_cents: number;
  currency: string;
  stock_quantity: number;
  image_url: string;
  volume_label: string;
  is_active: boolean;
  deleted_at: Date | null;
}

export interface OrderRecordRow {
  id: number;
  order_number: string;
  customer_id: number;
  status: string;
  payment_method: string;
  payment_status: string;
  subtotal_cents: number;
  delivery_fee_cents: number;
  total_cents: number;
  delivery_street: string;
  delivery_area: string;
  delivery_city: string;
  delivery_landmark: string;
  notes: string;
  created_at: Date;
}

export interface OrderItemRecordRow {
  id: number;
  order_id: number;
  product_id: number;
  product_name: string;
  unit_price_cents: number;
  quantity: number;
  line_total_cents: number;
}

export async function findProductsByIds(
  productIds: number[],
  client?: PoolClient,
): Promise<CheckoutProductRow[]> {
  if (productIds.length === 0) return [];
  const sql = `
    SELECT
      id, name, slug, price_cents, currency, stock_quantity,
      image_url, volume_label, is_active, deleted_at
    FROM products
    WHERE id = ANY($1::int[]);
  `;
  const result = client
    ? await client.query<CheckoutProductRow>(sql, [productIds])
    : await dbQuery<CheckoutProductRow>(sql, [productIds]);
  return result.rows;
}

export async function findOrderByIdempotencyKey(
  idempotencyKey: string,
  client?: PoolClient,
): Promise<{ order: OrderRecordRow; items: OrderItemRecordRow[] } | null> {
  const orderSql = `
    SELECT
      id, order_number, customer_id, status, payment_method, payment_status,
      subtotal_cents, delivery_fee_cents, total_cents,
      delivery_street, delivery_area, delivery_city, delivery_landmark,
      notes, created_at
    FROM orders
    WHERE idempotency_key = $1
    LIMIT 1;
  `;

  const orderRes = client
    ? await client.query<OrderRecordRow>(orderSql, [idempotencyKey])
    : await dbQuery<OrderRecordRow>(orderSql, [idempotencyKey]);

  const order = orderRes.rows[0];
  if (!order) return null;

  const itemsSql = `
    SELECT
      id, order_id, product_id, product_name,
      unit_price_cents, quantity, line_total_cents
    FROM order_items
    WHERE order_id = $1
    ORDER BY id ASC;
  `;
  const itemsRes = client
    ? await client.query<OrderItemRecordRow>(itemsSql, [order.id])
    : await dbQuery<OrderItemRecordRow>(itemsSql, [order.id]);

  return { order, items: itemsRes.rows };
}

export async function decrementProductStockAtomic(
  client: PoolClient,
  productId: number,
  quantity: number,
): Promise<boolean> {
  const { rowCount } = await client.query(
    `
    UPDATE products
    SET stock_quantity = stock_quantity - $1
    WHERE id = $2
      AND is_active = TRUE
      AND deleted_at IS NULL
      AND stock_quantity >= $1;
    `,
    [quantity, productId],
  );
  return (rowCount ?? 0) === 1;
}

export async function upsertCustomerByEmail(
  client: PoolClient,
  input: { fullName: string; email: string; phone: string },
): Promise<number> {
  const { rows } = await client.query<{ id: number }>(
    `
    INSERT INTO customers (full_name, email, phone)
    VALUES ($1, $2, $3)
    ON CONFLICT (email) DO UPDATE SET
      full_name = EXCLUDED.full_name,
      phone = EXCLUDED.phone
    RETURNING id;
    `,
    [input.fullName, input.email, input.phone],
  );
  const customerId = rows[0]?.id;
  if (!customerId) {
    throw new Error("Failed to upsert customer record.");
  }
  return customerId;
}

export async function insertOrder(
  client: PoolClient,
  input: {
    customerId: number;
    subtotalCents: number;
    deliveryFeeCents: number;
    totalCents: number;
    deliveryStreet: string;
    deliveryArea: string;
    deliveryCity: string;
    deliveryLandmark: string;
    notes: string;
    idempotencyKey: string;
  },
): Promise<OrderRecordRow> {
  const { rows } = await client.query<OrderRecordRow>(
    `
    INSERT INTO orders (
      customer_id,
      status,
      payment_method,
      payment_status,
      subtotal_cents,
      delivery_fee_cents,
      total_cents,
      delivery_street,
      delivery_area,
      delivery_city,
      delivery_landmark,
      notes,
      idempotency_key
    )
    VALUES ($1, 'pending', 'pay_on_delivery', 'unpaid', $2, $3, $4, $5, $6, $7, $8, $9, $10)
    RETURNING
      id, order_number, customer_id, status, payment_method, payment_status,
      subtotal_cents, delivery_fee_cents, total_cents,
      delivery_street, delivery_area, delivery_city, delivery_landmark,
      notes, created_at;
    `,
    [
      input.customerId,
      input.subtotalCents,
      input.deliveryFeeCents,
      input.totalCents,
      input.deliveryStreet,
      input.deliveryArea,
      input.deliveryCity,
      input.deliveryLandmark,
      input.notes,
      input.idempotencyKey,
    ],
  );
  const order = rows[0];
  if (!order) {
    throw new Error("Failed to insert order record.");
  }
  return order;
}

export async function insertOrderItem(
  client: PoolClient,
  input: {
    orderId: number;
    productId: number;
    productName: string;
    unitPriceCents: number;
    quantity: number;
    lineTotalCents: number;
  },
): Promise<OrderItemRecordRow> {
  const { rows } = await client.query<OrderItemRecordRow>(
    `
    INSERT INTO order_items (
      order_id,
      product_id,
      product_name,
      unit_price_cents,
      quantity,
      line_total_cents
    )
    VALUES ($1, $2, $3, $4, $5, $6)
    RETURNING
      id, order_id, product_id, product_name,
      unit_price_cents, quantity, line_total_cents;
    `,
    [
      input.orderId,
      input.productId,
      input.productName,
      input.unitPriceCents,
      input.quantity,
      input.lineTotalCents,
    ],
  );
  const item = rows[0];
  if (!item) {
    throw new Error("Failed to insert order item record.");
  }
  return item;
}

export interface TrackedOrderRecordRow extends OrderRecordRow {
  customer_phone: string;
  updated_at: Date;
}

export async function findOrderForTracking(
  orderNumber: string,
): Promise<{ order: TrackedOrderRecordRow; items: OrderItemRecordRow[] } | null> {
  const orderRes = await dbQuery<TrackedOrderRecordRow>(
    `
    SELECT
      o.id, o.order_number, o.customer_id, o.status, o.payment_method, o.payment_status,
      o.subtotal_cents, o.delivery_fee_cents, o.total_cents,
      o.delivery_street, o.delivery_area, o.delivery_city, o.delivery_landmark,
      o.notes, o.created_at, o.updated_at,
      c.phone AS customer_phone
    FROM orders o
    INNER JOIN customers c ON c.id = o.customer_id
    WHERE UPPER(o.order_number) = UPPER($1)
    LIMIT 1;
    `,
    [orderNumber],
  );

  const order = orderRes.rows[0];
  if (!order) return null;

  const itemsRes = await dbQuery<OrderItemRecordRow>(
    `
    SELECT
      id, order_id, product_id, product_name,
      unit_price_cents, quantity, line_total_cents
    FROM order_items
    WHERE order_id = $1
    ORDER BY id ASC;
    `,
    [order.id],
  );

  return { order, items: itemsRes.rows };
}
