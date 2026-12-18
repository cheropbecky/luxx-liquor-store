"use client";

import { useState } from "react";
import Link from "next/link";
import { Search, ArrowRight } from "lucide-react";
import type { AdminOrderSummary } from "@/server/repositories/adminOrderRepository";
import { ORDER_STATUSES } from "@/lib/validators/admin";
import { formatPrice } from "@/lib/format";

interface OrdersManagerProps {
  initialOrders: AdminOrderSummary[];
}

export function OrdersManager({ initialOrders }: OrdersManagerProps) {
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [query, setQuery] = useState("");

  const filtered = initialOrders.filter((order) => {
    if (statusFilter !== "all" && order.status !== statusFilter) return false;
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      if (
        !order.orderNumber.toLowerCase().includes(q) &&
        !order.customerName.toLowerCase().includes(q) &&
        !order.customerEmail.toLowerCase().includes(q) &&
        !order.customerPhone.toLowerCase().includes(q) &&
        !order.deliveryArea.toLowerCase().includes(q)
      ) {
        return false;
      }
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="border-b border-gold/20 pb-5">
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-soft-grey">
          Fulfillment &amp; Dispatch
        </p>
        <h1 className="mt-1 font-display text-3xl font-semibold text-cream sm:text-4xl">
          Orders
        </h1>
      </div>

      {/* Status Filter Tabs + Search */}
      <div className="glass-surface space-y-4 rounded-xl p-4">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setStatusFilter("all")}
            className={`rounded-sm border px-3 py-1.5 text-xs font-medium transition-colors ${
              statusFilter === "all"
                ? "border-gold bg-gold text-charcoal font-semibold"
                : "border-gold/25 bg-charcoal/70 text-cream/85 hover:border-gold/60"
            }`}
          >
            All ({initialOrders.length})
          </button>
          {ORDER_STATUSES.map((status) => {
            const count = initialOrders.filter((o) => o.status === status).length;
            return (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`rounded-sm border px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                  statusFilter === status
                    ? "border-gold bg-gold text-charcoal font-semibold"
                    : "border-gold/25 bg-charcoal/70 text-cream/85 hover:border-gold/60"
                }`}
              >
                {status.replaceAll("_", " ")} ({count})
              </button>
            );
          })}
        </div>

        <div className="relative max-w-md">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-soft-grey"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search order #, customer, phone, or Nairobi area..."
            aria-label="Search orders"
            className="w-full rounded-sm border border-gold/25 bg-charcoal/80 py-2.5 pl-10 pr-4 text-xs text-cream placeholder:text-soft-grey/60 focus:border-gold focus:outline-none"
          />
        </div>
      </div>

      {/* Orders Table */}
      <div className="glass-surface overflow-hidden rounded-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-gold/20 bg-warm-black/60 text-xs uppercase text-soft-grey">
              <tr>
                <th className="px-4 py-3 font-medium">Order</th>
                <th className="px-4 py-3 font-medium">Customer</th>
                <th className="px-4 py-3 font-medium">Delivery Area</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Payment</th>
                <th className="px-4 py-3 text-right font-medium">Total</th>
                <th className="px-4 py-3 text-right font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gold/10">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-sm text-soft-grey">
                    No orders match your filter criteria.
                  </td>
                </tr>
              ) : (
                filtered.map((order) => (
                  <tr key={order.id} className="hover:bg-warm-black/40">
                    <td className="px-4 py-3">
                      <Link
                        href={`/admin/orders/${order.id}`}
                        className="font-semibold text-cream tabular-nums hover:text-gold"
                      >
                        {order.orderNumber}
                      </Link>
                      <p className="text-xs text-soft-grey tabular-nums">
                        {new Date(order.createdAt).toLocaleDateString("en-KE", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}{" "}
                        · {order.itemCount} bottle(s)
                      </p>
                    </td>

                    <td className="px-4 py-3">
                      <p className="font-medium text-cream">{order.customerName}</p>
                      <p className="text-xs text-soft-grey">{order.customerPhone}</p>
                    </td>

                    <td className="px-4 py-3 text-xs text-cream/90">
                      {[order.deliveryArea, order.deliveryCity].filter(Boolean).join(", ")}
                    </td>

                    <td className="px-4 py-3">
                      <span
                        className={`text-xs font-semibold capitalize ${
                          order.status === "cancelled"
                            ? "text-amber-300"
                            : order.status === "delivered"
                              ? "text-cream"
                              : "text-gold"
                        }`}
                      >
                        {order.status.replaceAll("_", " ")}
                      </span>
                    </td>

                    <td className="px-4 py-3 text-xs capitalize text-soft-grey">
                      {order.paymentStatus}
                    </td>

                    <td className="px-4 py-3 text-right font-medium text-cream tabular-nums">
                      {formatPrice(order.totalCents, "KES")}
                    </td>

                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/admin/orders/${order.id}`}
                        className="inline-flex items-center gap-1 rounded-full border border-gold/35 px-3 py-1.5 text-xs font-medium text-cream transition-colors hover:border-gold hover:text-gold"
                      >
                        <span>Manage</span>
                        <ArrowRight className="h-3 w-3" aria-hidden="true" />
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
