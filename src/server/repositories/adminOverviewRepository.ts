import { dbQuery } from "@/server/db/pool";

export interface AdminOverviewData {
  revenue7DaysCents: number;
  revenue30DaysCents: number;
  orders7DaysCount: number;
  orders30DaysCount: number;
  ordersByStatus: Array<{ status: string; count: number }>;
  topProducts: Array<{
    productId: number;
    productName: string;
    unitsSold: number;
    revenueCents: number;
  }>;
  lowStockProducts: Array<{
    id: number;
    name: string;
    slug: string;
    stockQuantity: number;
    priceCents: number;
  }>;
  recentOrders: Array<{
    id: number;
    orderNumber: string;
    customerName: string;
    customerEmail: string;
    status: string;
    totalCents: number;
    createdAt: string;
  }>;
}

export async function fetchAdminOverviewMetrics(): Promise<AdminOverviewData> {
  const [revenueRes, statusRes, topRes, lowStockRes, recentRes] = await Promise.all([
    dbQuery<{
      rev_7: string;
      rev_30: string;
      cnt_7: string;
      cnt_30: string;
    }>(`
      SELECT
        COALESCE(SUM(total_cents) FILTER (
          WHERE created_at >= NOW() - INTERVAL '7 days' AND status <> 'cancelled'
        ), 0)::text AS rev_7,
        COALESCE(SUM(total_cents) FILTER (
          WHERE created_at >= NOW() - INTERVAL '30 days' AND status <> 'cancelled'
        ), 0)::text AS rev_30,
        COUNT(*) FILTER (
          WHERE created_at >= NOW() - INTERVAL '7 days' AND status <> 'cancelled'
        )::text AS cnt_7,
        COUNT(*) FILTER (
          WHERE created_at >= NOW() - INTERVAL '30 days' AND status <> 'cancelled'
        )::text AS cnt_30
      FROM orders;
    `),

    dbQuery<{ status: string; count: string }>(`
      SELECT status, COUNT(*)::text AS count
      FROM orders
      GROUP BY status
      ORDER BY COUNT(*) DESC;
    `),

    dbQuery<{
      product_id: number;
      product_name: string;
      units_sold: string;
      revenue_cents: string;
    }>(`
      SELECT
        oi.product_id,
        oi.product_name,
        SUM(oi.quantity)::text AS units_sold,
        SUM(oi.line_total_cents)::text AS revenue_cents
      FROM order_items oi
      INNER JOIN orders o ON o.id = oi.order_id
      WHERE o.status <> 'cancelled'
      GROUP BY oi.product_id, oi.product_name
      ORDER BY SUM(oi.quantity) DESC, SUM(oi.line_total_cents) DESC
      LIMIT 5;
    `),

    dbQuery<{
      id: number;
      name: string;
      slug: string;
      stock_quantity: number;
      price_cents: number;
    }>(`
      SELECT id, name, slug, stock_quantity, price_cents
      FROM products
      WHERE is_active = TRUE
        AND deleted_at IS NULL
        AND stock_quantity <= 10
      ORDER BY stock_quantity ASC, name ASC
      LIMIT 8;
    `),

    dbQuery<{
      id: number;
      order_number: string;
      full_name: string;
      email: string;
      status: string;
      total_cents: number;
      created_at: Date;
    }>(`
      SELECT
        o.id,
        o.order_number,
        c.full_name,
        c.email,
        o.status,
        o.total_cents,
        o.created_at
      FROM orders o
      INNER JOIN customers c ON c.id = o.customer_id
      ORDER BY o.created_at DESC
      LIMIT 8;
    `),
  ]);

  const rev = revenueRes.rows[0];

  return {
    revenue7DaysCents: Number(rev?.rev_7 ?? 0),
    revenue30DaysCents: Number(rev?.rev_30 ?? 0),
    orders7DaysCount: Number(rev?.cnt_7 ?? 0),
    orders30DaysCount: Number(rev?.cnt_30 ?? 0),
    ordersByStatus: statusRes.rows.map((r) => ({
      status: r.status,
      count: Number(r.count),
    })),
    topProducts: topRes.rows.map((r) => ({
      productId: r.product_id,
      productName: r.product_name,
      unitsSold: Number(r.units_sold),
      revenueCents: Number(r.revenue_cents),
    })),
    lowStockProducts: lowStockRes.rows.map((r) => ({
      id: r.id,
      name: r.name,
      slug: r.slug,
      stockQuantity: r.stock_quantity,
      priceCents: r.price_cents,
    })),
    recentOrders: recentRes.rows.map((r) => ({
      id: r.id,
      orderNumber: r.order_number,
      customerName: r.full_name,
      customerEmail: r.email,
      status: r.status,
      totalCents: r.total_cents,
      createdAt:
        r.created_at instanceof Date ? r.created_at.toISOString() : String(r.created_at),
    })),
  };
}
