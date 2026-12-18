"use client";

import { useState } from "react";
import Link from "next/link";
import { Search, X, ArrowRight } from "lucide-react";
import type {
  AdminCustomerDetail,
  AdminCustomerSummary,
} from "@/server/repositories/adminOrderRepository";
import { formatPrice } from "@/lib/format";

interface CustomersManagerProps {
  initialCustomers: AdminCustomerSummary[];
}

export function CustomersManager({ initialCustomers }: CustomersManagerProps) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<AdminCustomerDetail | null>(null);
  const [loadingId, setLoadingId] = useState<number | null>(null);
  const [detailError, setDetailError] = useState<string | null>(null);

  const filtered = initialCustomers.filter((cust) => {
    if (!query.trim()) return true;
    const q = query.trim().toLowerCase();
    return (
      cust.fullName.toLowerCase().includes(q) ||
      cust.email.toLowerCase().includes(q) ||
      cust.phone.toLowerCase().includes(q)
    );
  });

  async function openHistory(customerId: number) {
    setLoadingId(customerId);
    setDetailError(null);
    try {
      const response = await fetch(`/api/admin/customers/${customerId}`);
      const payload = (await response.json()) as {
        success?: boolean;
        data?: AdminCustomerDetail;
        error?: { message?: string };
      };
      if (!response.ok || !payload.success || !payload.data) {
        setDetailError(payload.error?.message ?? "Could not load customer order history.");
        return;
      }
      setSelected(payload.data);
    } catch {
      setDetailError("Network error while loading customer order history.");
    } finally {
      setLoadingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-gold/20 pb-5">
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-soft-grey">
          Guest Checkout Directory
        </p>
        <h1 className="mt-1 font-display text-3xl font-semibold text-cream sm:text-4xl">
          Customers
        </h1>
      </div>

      <div className="glass-surface rounded-xl p-4">
        <div className="relative max-w-md">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-soft-grey"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search customers by name, email, or phone..."
            aria-label="Search customers"
            className="w-full rounded-sm border border-gold/25 bg-charcoal/80 py-2.5 pl-10 pr-4 text-xs text-cream placeholder:text-soft-grey/60 focus:border-gold focus:outline-none"
          />
        </div>
      </div>

      {detailError && (
        <p role="alert" className="text-xs text-amber-300">
          {detailError}
        </p>
      )}

      <div className="glass-surface overflow-hidden rounded-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-gold/20 bg-warm-black/60 text-xs uppercase text-soft-grey">
              <tr>
                <th className="px-4 py-3 font-medium">Customer</th>
                <th className="px-4 py-3 font-medium">Phone</th>
                <th className="px-4 py-3 text-right font-medium">Orders</th>
                <th className="px-4 py-3 text-right font-medium">Total Spend</th>
                <th className="px-4 py-3 font-medium">Last Order</th>
                <th className="px-4 py-3 text-right font-medium">History</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gold/10">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-sm text-soft-grey">
                    No customers found yet.
                  </td>
                </tr>
              ) : (
                filtered.map((cust) => (
                  <tr key={cust.id} className="hover:bg-warm-black/40">
                    <td className="px-4 py-3">
                      <p className="font-medium text-cream">{cust.fullName}</p>
                      {!cust.email.endsWith("@guest.luxx.local") && (
                        <p className="text-xs text-soft-grey">{cust.email}</p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-cream/90 tabular-nums">
                      {cust.phone}
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-cream tabular-nums">
                      {cust.orderCount}
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-cream tabular-nums">
                      {formatPrice(cust.totalSpentCents, "KES")}
                    </td>
                    <td className="px-4 py-3 text-xs text-soft-grey tabular-nums">
                      {cust.lastOrderAt
                        ? new Date(cust.lastOrderAt).toLocaleDateString("en-KE", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })
                        : "—"}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        disabled={loadingId === cust.id}
                        onClick={() => openHistory(cust.id)}
                        className="rounded-full border border-gold/35 px-3 py-1.5 text-xs font-medium text-cream hover:border-gold hover:text-gold disabled:opacity-50"
                      >
                        {loadingId === cust.id ? "Loading..." : "Order History"}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Customer History Dialog */}
      {selected && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-charcoal/85 p-4 backdrop-blur-sm"
        >
          <div className="glass-panel my-8 w-full max-w-2xl rounded-2xl p-6 sm:p-8">
            <div className="flex items-start justify-between border-b border-gold/20 pb-4">
              <div>
                <h2 className="font-display text-2xl font-semibold text-cream">
                  {selected.fullName}
                </h2>
                <p className="mt-0.5 text-xs text-soft-grey">
                  {[
                    selected.email.endsWith("@guest.luxx.local") ? "" : selected.email,
                    selected.phone,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close customer detail"
                className="rounded-sm border border-gold/25 p-1.5 text-soft-grey hover:text-cream"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-4 rounded-xl border border-gold/15 bg-warm-black/60 p-4 text-xs">
              <div>
                <span className="text-soft-grey">Total Orders</span>
                <p className="mt-1 text-lg font-semibold text-cream tabular-nums">
                  {selected.orderCount}
                </p>
              </div>
              <div>
                <span className="text-soft-grey">Lifetime Spend (Active)</span>
                <p className="mt-1 text-lg font-semibold text-gold tabular-nums">
                  {formatPrice(selected.totalSpentCents, "KES")}
                </p>
              </div>
            </div>

            <div className="mt-5 space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-soft-grey">
                Order History
              </h3>
              {selected.orders.length === 0 ? (
                <p className="text-xs text-soft-grey">No orders recorded.</p>
              ) : (
                <div className="divide-y divide-gold/15 rounded-xl border border-gold/15 bg-charcoal/50">
                  {selected.orders.map((ord) => (
                    <div
                      key={ord.id}
                      className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-cream tabular-nums">
                          {ord.orderNumber}
                        </p>
                        <p className="text-soft-grey">
                          {ord.deliveryArea ? `${ord.deliveryArea} · ` : ""}
                          {new Date(ord.createdAt).toLocaleDateString("en-KE", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })}
                        </p>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="capitalize text-gold">
                          {ord.status.replaceAll("_", " ")}
                        </span>
                        <span className="font-semibold text-cream tabular-nums">
                          {formatPrice(ord.totalCents, "KES")}
                        </span>
                        <Link
                          href={`/admin/orders/${ord.id}`}
                          className="inline-flex items-center gap-1 text-cream underline decoration-gold/60 underline-offset-4 hover:text-gold"
                        >
                          <span>View</span>
                          <ArrowRight className="h-3 w-3" aria-hidden="true" />
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
