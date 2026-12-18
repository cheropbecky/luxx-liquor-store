"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, AlertCircle, CheckCircle2 } from "lucide-react";
import type { AdminOrderDetail } from "@/server/repositories/adminOrderRepository";
import {
  ALLOWED_ORDER_TRANSITIONS,
  PAYMENT_STATUSES,
  type OrderStatus,
  type PaymentStatus,
} from "@/lib/validators/admin";
import { formatPrice } from "@/lib/format";

interface OrderDetailManagerProps {
  initialOrder: AdminOrderDetail;
}

export function OrderDetailManager({ initialOrder }: OrderDetailManagerProps) {
  const [order, setOrder] = useState<AdminOrderDetail>(initialOrder);
  const [updating, setUpdating] = useState(false);
  const [pendingCancel, setPendingCancel] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const nextStatuses = ALLOWED_ORDER_TRANSITIONS[order.status] ?? [];

  async function applyUpdate(patch: {
    status?: OrderStatus;
    paymentStatus?: PaymentStatus;
  }) {
    if (updating) return;
    setUpdating(true);
    setError(null);
    setSuccessMsg(null);

    try {
      const response = await fetch(`/api/admin/orders/${order.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });

      const payload = (await response.json()) as {
        success?: boolean;
        data?: AdminOrderDetail;
        error?: { message?: string };
      };

      if (!response.ok || !payload.success || !payload.data) {
        setError(payload.error?.message ?? "Could not update order.");
        return;
      }

      setOrder(payload.data);
      setPendingCancel(false);
      setSuccessMsg(
        patch.status === "cancelled"
          ? "Order cancelled and beverage stock restored to inventory."
          : "Order updated.",
      );
    } catch {
      setError("Network error while updating order.");
    } finally {
      setUpdating(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 border-b border-gold/20 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Link
            href="/admin/orders"
            className="inline-flex items-center gap-1.5 text-xs text-soft-grey hover:text-gold"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Orders</span>
          </Link>
          <h1 className="mt-2 font-display text-3xl font-semibold text-cream tabular-nums sm:text-4xl">
            Order {order.orderNumber}
          </h1>
          <p className="mt-1 text-xs text-soft-grey tabular-nums">
            Placed{" "}
            {new Date(order.createdAt).toLocaleString("en-KE", {
              dateStyle: "medium",
              timeStyle: "short",
            })}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="rounded-sm border border-gold/30 bg-warm-black px-4 py-2 text-xs">
            <span className="text-soft-grey">Fulfillment: </span>
            <strong className="capitalize text-gold">
              {order.status.replaceAll("_", " ")}
            </strong>
          </div>
          <div className="rounded-sm border border-gold/30 bg-warm-black px-4 py-2 text-xs">
            <span className="text-soft-grey">Payment: </span>
            <strong className="capitalize text-cream">{order.paymentStatus}</strong>
          </div>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2.5 rounded-xl border border-amber-300/40 bg-warm-black p-4 text-xs text-amber-200"
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-xl border border-gold/40 bg-warm-black p-4 text-xs text-cream"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Workflow Transitions */}
      <section className="glass-surface rounded-xl p-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div>
            <h2 className="font-display text-xl font-semibold text-cream">
              Update Order Status
            </h2>
            <p className="mt-1 text-xs text-soft-grey">
              Only valid forward workflow transitions are permitted. Cancelling an active
              order restores bottle stock automatically.
            </p>

            {nextStatuses.length === 0 ? (
              <p className="mt-4 text-xs font-medium text-soft-grey">
                This order is in a terminal state ({order.status.replaceAll("_", " ")}). No
                further fulfillment transitions are available.
              </p>
            ) : (
              <div className="mt-4 flex flex-wrap gap-3">
                {nextStatuses.map((target) => {
                  if (target === "cancelled") {
                    return (
                      <button
                        key={target}
                        type="button"
                        disabled={updating}
                        onClick={() => setPendingCancel(true)}
                        className="rounded-full border border-amber-300/50 px-5 py-2 text-xs font-semibold uppercase tracking-wider text-amber-200 transition-colors hover:bg-amber-300/10 disabled:opacity-50"
                      >
                        Cancel Order
                      </button>
                    );
                  }
                  return (
                    <button
                      key={target}
                      type="button"
                      disabled={updating}
                      onClick={() => applyUpdate({ status: target })}
                      className="rounded-full bg-gold px-5 py-2 text-xs font-semibold uppercase tracking-wider text-charcoal transition-colors hover:bg-cream disabled:opacity-50"
                    >
                      Mark {target.replaceAll("_", " ")}
                    </button>
                  );
                })}
              </div>
            )}

            {pendingCancel && (
              <div className="mt-4 rounded-xl border border-amber-300/40 bg-warm-black p-4">
                <p className="text-xs leading-relaxed text-amber-200">
                  Confirm cancelling <strong>{order.orderNumber}</strong>? This action cannot
                  be undone and will return all {order.itemCount} bottle(s) back to inventory.
                </p>
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    disabled={updating}
                    onClick={() => applyUpdate({ status: "cancelled" })}
                    className="rounded-full bg-amber-300 px-4 py-1.5 text-xs font-semibold text-charcoal"
                  >
                    {updating ? "Cancelling..." : "Yes, Cancel & Restore Stock"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPendingCancel(false)}
                    className="rounded-full border border-gold/30 px-4 py-1.5 text-xs text-cream"
                  >
                    Keep Order
                  </button>
                </div>
              </div>
            )}
          </div>

          <div>
            <h2 className="font-display text-xl font-semibold text-cream">
              Payment Status
            </h2>
            <p className="mt-1 text-xs text-soft-grey">
              Method: Pay on Delivery (Cash or M-Pesa upon courier handover).
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {PAYMENT_STATUSES.map((pStatus) => (
                <button
                  key={pStatus}
                  type="button"
                  disabled={updating || order.paymentStatus === pStatus}
                  onClick={() => applyUpdate({ paymentStatus: pStatus })}
                  className={`rounded-sm border px-4 py-2 text-xs font-semibold capitalize transition-colors ${
                    order.paymentStatus === pStatus
                      ? "border-gold bg-gold text-charcoal"
                      : "border-gold/30 bg-charcoal text-cream hover:border-gold"
                  } disabled:cursor-default`}
                >
                  {pStatus}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Customer & Delivery Address */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="glass-surface rounded-xl p-6">
          <h2 className="font-display text-xl font-semibold text-cream">Customer</h2>
          <dl className="mt-4 space-y-2.5 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-soft-grey">Name</dt>
              <dd className="font-medium text-cream">{order.customerName}</dd>
            </div>
            {!order.customerEmail.endsWith("@guest.luxx.local") && (
              <div className="flex justify-between gap-4">
                <dt className="text-soft-grey">Email</dt>
                <dd className="text-cream">{order.customerEmail}</dd>
              </div>
            )}
            <div className="flex justify-between gap-4">
              <dt className="text-soft-grey">Phone</dt>
              <dd className="tabular-nums text-cream">{order.customerPhone}</dd>
            </div>
          </dl>
        </section>

        <section className="glass-surface rounded-xl p-6">
          <h2 className="font-display text-xl font-semibold text-cream">
            Delivery Details
          </h2>
          <dl className="mt-4 space-y-2.5 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-soft-grey">Address</dt>
              <dd className="text-right font-medium text-cream">{order.deliveryStreet}</dd>
            </div>
            {(order.deliveryArea || order.deliveryCity) && (
              <div className="flex justify-between gap-4">
                <dt className="text-soft-grey">Area &amp; City</dt>
                <dd className="text-right text-cream">
                  {[order.deliveryArea, order.deliveryCity].filter(Boolean).join(", ")}
                </dd>
              </div>
            )}
            {order.deliveryLandmark && (
              <div className="flex justify-between gap-4">
                <dt className="text-soft-grey">Landmark</dt>
                <dd className="text-right text-cream">{order.deliveryLandmark}</dd>
              </div>
            )}
            {order.notes && (
              <div className="border-t border-gold/15 pt-2.5">
                <dt className="text-xs text-soft-grey">Courier Notes</dt>
                <dd className="mt-1 text-xs text-cream/90">{order.notes}</dd>
              </div>
            )}
          </dl>
        </section>
      </div>

      {/* Itemized Receipt */}
      <section className="glass-surface rounded-xl p-6">
        <h2 className="font-display text-2xl font-semibold text-cream">Order Items</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-gold/20 text-xs uppercase text-soft-grey">
              <tr>
                <th className="py-2 pr-4 font-medium">Beverage (Snapshot)</th>
                <th className="py-2 px-4 text-right font-medium">Unit Price</th>
                <th className="py-2 px-4 text-right font-medium">Qty</th>
                <th className="py-2 pl-4 text-right font-medium">Line Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gold/10">
              {order.items.map((item) => (
                <tr key={item.id}>
                  <td className="py-3 pr-4 font-medium text-cream">{item.productName}</td>
                  <td className="py-3 px-4 text-right text-soft-grey tabular-nums">
                    {formatPrice(item.unitPriceCents, "KES")}
                  </td>
                  <td className="py-3 px-4 text-right text-cream tabular-nums">
                    {item.quantity}
                  </td>
                  <td className="py-3 pl-4 text-right font-medium text-cream tabular-nums">
                    {formatPrice(item.lineTotalCents, "KES")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <dl className="mt-6 ml-auto max-w-xs space-y-2 border-t border-gold/20 pt-4 text-sm">
          <div className="flex justify-between">
            <dt className="text-soft-grey">Subtotal</dt>
            <dd className="text-cream tabular-nums">
              {formatPrice(order.subtotalCents, "KES")}
            </dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-soft-grey">Delivery Fee</dt>
            <dd className="text-cream tabular-nums">
              {order.deliveryFeeCents === 0
                ? "Complimentary"
                : formatPrice(order.deliveryFeeCents, "KES")}
            </dd>
          </div>
          <div className="flex justify-between border-t border-gold/20 pt-2 text-base font-semibold">
            <dt className="text-cream">Total</dt>
            <dd className="text-gold tabular-nums">{formatPrice(order.totalCents, "KES")}</dd>
          </div>
        </dl>
      </section>
    </div>
  );
}
