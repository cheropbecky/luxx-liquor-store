import Link from "next/link";
import { requireAdminPageSession } from "@/server/auth/session";
import { fetchAdminOverviewMetrics } from "@/server/repositories/adminOverviewRepository";
import { AdminShell } from "@/components/admin/AdminShell";
import { formatPrice } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function AdminOverviewPage() {
  const session = await requireAdminPageSession();
  const metrics = await fetchAdminOverviewMetrics();

  return (
    <AdminShell adminEmail={session.email}>
      <div className="space-y-8">
        <div className="border-b border-gold/20 pb-5">
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-soft-grey">
            Cellar Operations
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-cream sm:text-4xl">
            Dashboard Overview
          </h1>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
          <div className="glass-surface rounded-xl p-5">
            <p className="text-xs uppercase tracking-wider text-soft-grey">
              Revenue (Last 7 Days)
            </p>
            <p className="mt-2 font-display text-3xl font-semibold text-cream tabular-nums">
              {formatPrice(metrics.revenue7DaysCents, "KES")}
            </p>
            <p className="mt-1 text-xs text-soft-grey tabular-nums">
              {metrics.orders7DaysCount} active order(s)
            </p>
          </div>

          <div className="glass-surface rounded-xl p-5">
            <p className="text-xs uppercase tracking-wider text-soft-grey">
              Revenue (Last 30 Days)
            </p>
            <p className="mt-2 font-display text-3xl font-semibold text-cream tabular-nums">
              {formatPrice(metrics.revenue30DaysCents, "KES")}
            </p>
            <p className="mt-1 text-xs text-soft-grey tabular-nums">
              {metrics.orders30DaysCount} active order(s)
            </p>
          </div>

          <div className="glass-surface rounded-xl p-5">
            <p className="text-xs uppercase tracking-wider text-soft-grey">
              Low-Stock Items (&le; 10)
            </p>
            <p className="mt-2 font-display text-3xl font-semibold text-cream tabular-nums">
              {metrics.lowStockProducts.length}
            </p>
            <Link
              href="/admin/products"
              className="mt-1 inline-block text-xs text-gold underline underline-offset-4"
            >
              Manage inventory
            </Link>
          </div>

          <div className="glass-surface rounded-xl p-5">
            <p className="text-xs uppercase tracking-wider text-soft-grey">
              Order Statuses
            </p>
            <div className="mt-2 space-y-1 text-xs">
              {metrics.ordersByStatus.length === 0 ? (
                <p className="text-soft-grey">No orders placed yet.</p>
              ) : (
                metrics.ordersByStatus.map((row) => (
                  <div key={row.status} className="flex justify-between">
                    <span className="capitalize text-soft-grey">
                      {row.status.replaceAll("_", " ")}
                    </span>
                    <span className="font-semibold text-cream tabular-nums">
                      {row.count}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Top Products & Low Stock */}
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          <section className="glass-surface rounded-xl p-6">
            <h2 className="font-display text-2xl font-semibold text-cream">
              Top Products
            </h2>
            {metrics.topProducts.length === 0 ? (
              <p className="mt-4 text-sm text-soft-grey">
                Top-selling beverages will appear once customer orders are placed.
              </p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-gold/20 text-xs uppercase text-soft-grey">
                    <tr>
                      <th className="py-2 pr-4 font-medium">Product</th>
                      <th className="py-2 px-4 text-right font-medium">Units</th>
                      <th className="py-2 pl-4 text-right font-medium">Revenue</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gold/10">
                    {metrics.topProducts.map((item) => (
                      <tr key={item.productId}>
                        <td className="py-3 pr-4 font-medium text-cream">
                          {item.productName}
                        </td>
                        <td className="py-3 px-4 text-right text-soft-grey tabular-nums">
                          {item.unitsSold}
                        </td>
                        <td className="py-3 pl-4 text-right font-medium text-cream tabular-nums">
                          {formatPrice(item.revenueCents, "KES")}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="glass-surface rounded-xl p-6">
            <h2 className="font-display text-2xl font-semibold text-cream">
              Low-Stock Watchlist
            </h2>
            {metrics.lowStockProducts.length === 0 ? (
              <p className="mt-4 text-sm text-soft-grey">
                All active beverages have healthy stock levels (&gt; 10 bottles).
              </p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-gold/20 text-xs uppercase text-soft-grey">
                    <tr>
                      <th className="py-2 pr-4 font-medium">Beverage</th>
                      <th className="py-2 px-4 text-right font-medium">Price</th>
                      <th className="py-2 pl-4 text-right font-medium">Remaining</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gold/10">
                    {metrics.lowStockProducts.map((prod) => (
                      <tr key={prod.id}>
                        <td className="py-3 pr-4 font-medium text-cream">
                          {prod.name}
                        </td>
                        <td className="py-3 px-4 text-right text-soft-grey tabular-nums">
                          {formatPrice(prod.priceCents, "KES")}
                        </td>
                        <td className="py-3 pl-4 text-right font-semibold text-amber-300 tabular-nums">
                          {prod.stockQuantity}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>

        {/* Recent Orders */}
        <section className="glass-surface rounded-xl p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-semibold text-cream">
              Recent Orders
            </h2>
            <Link
              href="/admin/orders"
              className="text-xs text-gold underline underline-offset-4"
            >
              View all orders
            </Link>
          </div>
          {metrics.recentOrders.length === 0 ? (
            <p className="mt-4 text-sm text-soft-grey">No recent orders found.</p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-gold/20 text-xs uppercase text-soft-grey">
                  <tr>
                    <th className="py-2 pr-4 font-medium">Order</th>
                    <th className="py-2 px-4 font-medium">Customer</th>
                    <th className="py-2 px-4 font-medium">Status</th>
                    <th className="py-2 px-4 font-medium">Date</th>
                    <th className="py-2 pl-4 text-right font-medium">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gold/10">
                  {metrics.recentOrders.map((order) => (
                    <tr key={order.id}>
                      <td className="py-3 pr-4 font-semibold text-cream tabular-nums">
                        <Link
                          href={`/admin/orders/${order.id}`}
                          className="underline decoration-gold/40 underline-offset-4 hover:text-gold"
                        >
                          {order.orderNumber}
                        </Link>
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-medium text-cream">{order.customerName}</p>
                        <p className="text-xs text-soft-grey">{order.customerEmail}</p>
                      </td>
                      <td className="py-3 px-4 capitalize text-gold">
                        {order.status.replaceAll("_", " ")}
                      </td>
                      <td className="py-3 px-4 text-xs text-soft-grey tabular-nums">
                        {new Date(order.createdAt).toLocaleDateString("en-KE", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </td>
                      <td className="py-3 pl-4 text-right font-medium text-cream tabular-nums">
                        {formatPrice(order.totalCents, "KES")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </AdminShell>
  );
}
