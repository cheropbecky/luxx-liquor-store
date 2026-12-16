import { dbQuery, withTransaction } from "@/server/db/pool";
import { ConflictError, NotFoundError } from "@/server/errors/AppError";
import {
  ALLOWED_ORDER_TRANSITIONS,
  type OrderStatus,
  type PaymentStatus,
} from "@/lib/validators/admin";

export interface AdminOrderSummary {
  id: number;
  orderNumber: string;
  customerId: number;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  status: OrderStatus;
  paymentMethod: string;
  paymentStatus: PaymentStatus;
  subtotalCents: number;
  deliveryFeeCents: number;
  totalCents: number;
  deliveryArea: string;
  deliveryCity: string;
  itemCount: number;
  createdAt: string;
}

export interface AdminOrderDetail extends AdminOrderSummary {
  deliveryStreet: string;
  deliveryLandmark: string;
  notes: string;
  updatedAt: string;
  items: Array<{
    id: number;
    productId: number;
    productName: string;
    unitPriceCents: number;
    quantity: number;
    lineTotalCents: number;
  }>;
}

export interface AdminCustomerSummary {
  id: number;
  fullName: string;
  email: string;
  phone: string;
  orderCount: number;
  totalSpentCents: number;
  lastOrderAt: string | null;
  createdAt: string;
}

export interface AdminCustomerDetail extends AdminCustomerSummary {
  orders: Array<{
    id: number;
    orderNumber: string;
    status: OrderStatus;
    paymentStatus: PaymentStatus;
    totalCents: number;
    deliveryArea: string;
    createdAt: string;
  }>;
}

export async function listAdminOrders(filters: {
  status?: string;
  q?: string;
}): Promise<AdminOrderSummary[]> {
  const conditions: string[] = ["1=1"];
  const params: unknown[] = [];

  if (filters.status && filters.status !== "all") {
    params.push(filters.status);
    conditions.push(`o.status = $${params.length}`);
  }

  if (filters.q) {
    params.push(filters.q.trim());
    const idx = params.length;
    conditions.push(`(
      o.order_number ILIKE '%' || $${idx} || '%'
      OR c.full_name ILIKE '%' || $${idx} || '%'
      OR c.email ILIKE '%' || $${idx} || '%'
      OR c.phone ILIKE '%' || $${idx} || '%'
    )`);
  }

  const { rows } = await dbQuery<{
    id: number;
    order_number: string;
    customer_id: number;
    full_name: string;
    email: string;
    phone: string;
    status: OrderStatus;
    payment_method: string;
    payment_status: PaymentStatus;
    subtotal_cents: number;
    delivery_fee_cents: number;
    total_cents: number;
    delivery_area: string;
    delivery_city: string;
    item_count: string;
    created_at: Date;
  }>(
    `
    SELECT
      o.id,
      o.order_number,
      o.customer_id,
      c.full_name,
      c.email,
      c.phone,
      o.status,
      o.payment_method,
      o.payment_status,
      o.subtotal_cents,
      o.delivery_fee_cents,
      o.total_cents,
      o.delivery_area,
      o.delivery_city,
      COALESCE(SUM(oi.quantity), 0)::text AS item_count,
      o.created_at
    FROM orders o
    INNER JOIN customers c ON c.id = o.customer_id
    LEFT JOIN order_items oi ON oi.order_id = o.id
    WHERE ${conditions.join(" AND ")}
    GROUP BY o.id, c.id
    ORDER BY o.created_at DESC
    LIMIT 100;
    `,
    params,
  );

  return rows.map((row) => ({
    id: row.id,
    orderNumber: row.order_number,
    customerId: row.customer_id,
    customerName: row.full_name,
    customerEmail: row.email,
    customerPhone: row.phone,
    status: row.status,
    paymentMethod: row.payment_method,
    paymentStatus: row.payment_status,
    subtotalCents: row.subtotal_cents,
    deliveryFeeCents: row.delivery_fee_cents,
    totalCents: row.total_cents,
    deliveryArea: row.delivery_area,
    deliveryCity: row.delivery_city,
    itemCount: Number(row.item_count),
    createdAt:
      row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
  }));
}

export async function findAdminOrderById(id: number): Promise<AdminOrderDetail | null> {
  const { rows: orderRows } = await dbQuery<{
    id: number;
    order_number: string;
    customer_id: number;
    full_name: string;
    email: string;
    phone: string;
    status: OrderStatus;
    payment_method: string;
    payment_status: PaymentStatus;
    subtotal_cents: number;
    delivery_fee_cents: number;
    total_cents: number;
    delivery_street: string;
    delivery_area: string;
    delivery_city: string;
    delivery_landmark: string;
    notes: string;
    created_at: Date;
    updated_at: Date;
  }>(
    `
    SELECT
      o.id,
      o.order_number,
      o.customer_id,
      c.full_name,
      c.email,
      c.phone,
      o.status,
      o.payment_method,
      o.payment_status,
      o.subtotal_cents,
      o.delivery_fee_cents,
      o.total_cents,
      o.delivery_street,
      o.delivery_area,
      o.delivery_city,
      o.delivery_landmark,
      o.notes,
      o.created_at,
      o.updated_at
    FROM orders o
    INNER JOIN customers c ON c.id = o.customer_id
    WHERE o.id = $1
    LIMIT 1;
    `,
    [id],
  );

  const row = orderRows[0];
  if (!row) return null;

  const { rows: itemRows } = await dbQuery<{
    id: number;
    product_id: number;
    product_name: string;
    unit_price_cents: number;
    quantity: number;
    line_total_cents: number;
  }>(
    `
    SELECT id, product_id, product_name, unit_price_cents, quantity, line_total_cents
    FROM order_items
    WHERE order_id = $1
    ORDER BY id ASC;
    `,
    [id],
  );

  const itemCount = itemRows.reduce((sum, item) => sum + item.quantity, 0);

  return {
    id: row.id,
    orderNumber: row.order_number,
    customerId: row.customer_id,
    customerName: row.full_name,
    customerEmail: row.email,
    customerPhone: row.phone,
    status: row.status,
    paymentMethod: row.payment_method,
    paymentStatus: row.payment_status,
    subtotalCents: row.subtotal_cents,
    deliveryFeeCents: row.delivery_fee_cents,
    totalCents: row.total_cents,
    deliveryStreet: row.delivery_street,
    deliveryArea: row.delivery_area,
    deliveryCity: row.delivery_city,
    deliveryLandmark: row.delivery_landmark,
    notes: row.notes,
    itemCount,
    createdAt:
      row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
    updatedAt:
      row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at),
    items: itemRows.map((item) => ({
      id: item.id,
      productId: item.product_id,
      productName: item.product_name,
      unitPriceCents: item.unit_price_cents,
      quantity: item.quantity,
      lineTotalCents: item.line_total_cents,
    })),
  };
}

export async function transitionAdminOrderStatus(
  id: number,
  input: { status?: OrderStatus; paymentStatus?: PaymentStatus },
): Promise<{ order: AdminOrderDetail; stockRestored: boolean }> {
  let stockRestored = false;

  await withTransaction(async (client) => {
    const { rows } = await client.query<{
      id: number;
      status: OrderStatus;
      payment_status: PaymentStatus;
    }>(
      `
      SELECT id, status, payment_status
      FROM orders
      WHERE id = $1
      FOR UPDATE;
      `,
      [id],
    );

    const existing = rows[0];
    if (!existing) {
      throw new NotFoundError("Order not found.");
    }

    let nextStatus = existing.status;
    if (input.status && input.status !== existing.status) {
      const allowed = ALLOWED_ORDER_TRANSITIONS[existing.status] ?? [];
      if (!allowed.includes(input.status)) {
        throw new ConflictError(
          `Cannot transition order from '${existing.status.replaceAll("_", " ")}' to '${input.status.replaceAll("_", " ")}'.`,
        );
      }
      nextStatus = input.status;

      // Restore inventory once when cancelling an active order
      if (input.status === "cancelled") {
        const { rows: items } = await client.query<{
          product_id: number;
          quantity: number;
        }>(
          `SELECT product_id, quantity FROM order_items WHERE order_id = $1;`,
          [id],
        );

        for (const item of items) {
          await client.query(
            `
            UPDATE products
            SET stock_quantity = stock_quantity + $1
            WHERE id = $2;
            `,
            [item.quantity, item.product_id],
          );
        }
        stockRestored = true;
      }
    }

    const nextPaymentStatus = input.paymentStatus ?? existing.payment_status;

    await client.query(
      `
      UPDATE orders
      SET status = $1, payment_status = $2
      WHERE id = $3;
      `,
      [nextStatus, nextPaymentStatus, id],
    );
  });

  const updated = await findAdminOrderById(id);
  if (!updated) {
    throw new NotFoundError("Order not found.");
  }

  return { order: updated, stockRestored };
}

export async function listAdminCustomers(q?: string): Promise<AdminCustomerSummary[]> {
  const params: unknown[] = [];
  let whereClause = "";

  if (q && q.trim()) {
    params.push(q.trim());
    whereClause = `WHERE c.full_name ILIKE '%' || $1 || '%' OR c.email ILIKE '%' || $1 || '%' OR c.phone ILIKE '%' || $1 || '%'`;
  }

  const { rows } = await dbQuery<{
    id: number;
    full_name: string;
    email: string;
    phone: string;
    order_count: string;
    total_spent_cents: string;
    last_order_at: Date | null;
    created_at: Date;
  }>(
    `
    SELECT
      c.id,
      c.full_name,
      c.email,
      c.phone,
      COUNT(o.id)::text AS order_count,
      COALESCE(SUM(o.total_cents) FILTER (WHERE o.status <> 'cancelled'), 0)::text AS total_spent_cents,
      MAX(o.created_at) AS last_order_at,
      c.created_at
    FROM customers c
    LEFT JOIN orders o ON o.customer_id = c.id
    ${whereClause}
    GROUP BY c.id
    ORDER BY MAX(o.created_at) DESC NULLS LAST, c.created_at DESC
    LIMIT 100;
    `,
    params,
  );

  return rows.map((row) => ({
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    phone: row.phone,
    orderCount: Number(row.order_count),
    totalSpentCents: Number(row.total_spent_cents),
    lastOrderAt: row.last_order_at
      ? row.last_order_at instanceof Date
        ? row.last_order_at.toISOString()
        : String(row.last_order_at)
      : null,
    createdAt:
      row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
  }));
}

export async function findAdminCustomerDetail(
  id: number,
): Promise<AdminCustomerDetail | null> {
  const { rows: customerRows } = await dbQuery<{
    id: number;
    full_name: string;
    email: string;
    phone: string;
    order_count: string;
    total_spent_cents: string;
    last_order_at: Date | null;
    created_at: Date;
  }>(
    `
    SELECT
      c.id,
      c.full_name,
      c.email,
      c.phone,
      COUNT(o.id)::text AS order_count,
      COALESCE(SUM(o.total_cents) FILTER (WHERE o.status <> 'cancelled'), 0)::text AS total_spent_cents,
      MAX(o.created_at) AS last_order_at,
      c.created_at
    FROM customers c
    LEFT JOIN orders o ON o.customer_id = c.id
    WHERE c.id = $1
    GROUP BY c.id
    LIMIT 1;
    `,
    [id],
  );

  const cust = customerRows[0];
  if (!cust) return null;

  const { rows: orderRows } = await dbQuery<{
    id: number;
    order_number: string;
    status: OrderStatus;
    payment_status: PaymentStatus;
    total_cents: number;
    delivery_area: string;
    created_at: Date;
  }>(
    `
    SELECT id, order_number, status, payment_status, total_cents, delivery_area, created_at
    FROM orders
    WHERE customer_id = $1
    ORDER BY created_at DESC;
    `,
    [id],
  );

  return {
    id: cust.id,
    fullName: cust.full_name,
    email: cust.email,
    phone: cust.phone,
    orderCount: Number(cust.order_count),
    totalSpentCents: Number(cust.total_spent_cents),
    lastOrderAt: cust.last_order_at
      ? cust.last_order_at instanceof Date
        ? cust.last_order_at.toISOString()
        : String(cust.last_order_at)
      : null,
    createdAt:
      cust.created_at instanceof Date
        ? cust.created_at.toISOString()
        : String(cust.created_at),
    orders: orderRows.map((o) => ({
      id: o.id,
      orderNumber: o.order_number,
      status: o.status,
      paymentStatus: o.payment_status,
      totalCents: o.total_cents,
      deliveryArea: o.delivery_area,
      createdAt:
        o.created_at instanceof Date ? o.created_at.toISOString() : String(o.created_at),
    })),
  };
}
