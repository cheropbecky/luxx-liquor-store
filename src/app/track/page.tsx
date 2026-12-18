"use client";

import { Suspense, useState, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Package,
  Search,
  Truck,
  XCircle,
} from "lucide-react";
import { orderTrackRequestSchema } from "@/lib/validators/checkout";
import { formatPrice } from "@/lib/format";
import type { OrderTrackingDTO } from "@/server/services/orderService";

const STATUS_STEPS = [
  { key: "pending", label: "Order Received" },
  { key: "confirmed", label: "Confirmed" },
  { key: "preparing", label: "Preparing" },
  { key: "out_for_delivery", label: "Out for Delivery" },
  { key: "delivered", label: "Delivered" },
] as const;

function getStepIndex(status: string): number {
  return STATUS_STEPS.findIndex((step) => step.key === status);
}

function TrackOrderContent() {
  const searchParams = useSearchParams();
  const initialOrder = searchParams.get("order") ?? "";

  const [orderNumber, setOrderNumber] = useState(initialOrder);
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [tracked, setTracked] = useState<OrderTrackingDTO | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    setError(null);

    const parsed = orderTrackRequestSchema.safeParse({ orderNumber, phone });
    if (!parsed.success) {
      setError(
        parsed.error.issues[0]?.message ??
          "Please enter a valid order number and phone number.",
      );
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/orders/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });

      const payload = (await response.json()) as {
        success?: boolean;
        data?: OrderTrackingDTO;
        error?: { message?: string };
      };

      if (!response.ok || !payload.success || !payload.data) {
        setTracked(null);
        setError(
          payload.error?.message ??
            "No order found matching that order number and phone number.",
        );
        return;
      }

      setTracked(payload.data);
    } catch {
      setError("Network error while looking up your order. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const currentStep = tracked ? getStepIndex(tracked.status) : -1;

  return (
    <div className="mx-auto max-w-4xl px-6 py-14">
      <div className="border-b border-gold/20 pb-8">
        <p className="text-xs font-medium uppercase tracking-[0.22em] text-soft-grey">
          Delivery Status
        </p>
        <h1 className="mt-2 font-display text-4xl font-semibold text-cream sm:text-5xl">
          Track Your Order
        </h1>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-soft-grey">
          Enter your order number and the phone number used at checkout to see live
          fulfillment status.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="glass-panel mt-8 grid grid-cols-1 gap-4 rounded-2xl p-6 sm:grid-cols-12 sm:items-end sm:p-8"
      >
        <div className="sm:col-span-5">
          <label
            htmlFor="track-order-number"
            className="block text-xs font-medium text-cream"
          >
            Order Number
          </label>
          <input
            id="track-order-number"
            name="orderNumber"
            type="text"
            required
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value.toUpperCase())}
            className="mt-1.5 w-full rounded-sm border border-gold/30 bg-charcoal/80 px-4 py-3 text-sm text-cream uppercase placeholder:text-soft-grey/60 placeholder:normal-case focus:border-gold focus:outline-none tabular-nums"
            placeholder="LX-000101"
          />
        </div>

        <div className="sm:col-span-4">
          <label
            htmlFor="track-phone"
            className="block text-xs font-medium text-cream"
          >
            Phone Number
          </label>
          <input
            id="track-phone"
            name="phone"
            type="tel"
            autoComplete="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="mt-1.5 w-full rounded-sm border border-gold/30 bg-charcoal/80 px-4 py-3 text-sm text-cream placeholder:text-soft-grey/60 focus:border-gold focus:outline-none tabular-nums"
            placeholder="0712345678"
          />
        </div>

        <div className="sm:col-span-3">
          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-gold px-6 py-3.5 text-xs font-semibold uppercase tracking-wider text-charcoal transition-colors hover:bg-cream disabled:opacity-60"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Search className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{loading ? "Checking..." : "Track"}</span>
          </button>
        </div>
      </form>

      {error && (
        <div
          role="alert"
          className="mt-6 flex items-start gap-3 rounded-xl border border-amber-300/50 bg-warm-black p-4 text-sm text-amber-200"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {tracked && (
        <div className="glass-panel mt-8 space-y-8 rounded-2xl p-6 sm:p-10">
          {/* Header summary */}
          <div className="grid grid-cols-1 gap-4 border-b border-gold/20 pb-6 sm:grid-cols-3">
            <div>
              <p className="text-xs text-soft-grey">Order Number</p>
              <p className="mt-1 font-display text-2xl font-semibold text-cream tabular-nums">
                {tracked.orderNumber}
              </p>
              <p className="mt-0.5 text-xs text-soft-grey tabular-nums">
                Placed{" "}
                {new Date(tracked.createdAt).toLocaleString("en-KE", {
                  dateStyle: "medium",
                  timeStyle: "short",
                })}
              </p>
            </div>
            <div>
              <p className="text-xs text-soft-grey">Delivery Zone</p>
              <p className="mt-1 text-sm font-semibold text-cream">
                {[tracked.deliveryArea, tracked.deliveryCity]
                  .filter(Boolean)
                  .join(", ") || "Nairobi"}
              </p>
            </div>
            <div className="sm:text-right">
              <p className="text-xs text-soft-grey">
                {tracked.paymentStatus === "paid"
                  ? "Total Paid"
                  : "Total Due on Delivery"}
              </p>
              <p className="mt-1 text-lg font-semibold text-gold tabular-nums">
                {formatPrice(tracked.totalCents, "KES")}
              </p>
              <p className="mt-0.5 text-xs capitalize text-soft-grey">
                Payment: {tracked.paymentStatus}
              </p>
            </div>
          </div>

          {/* Fulfillment Stepper */}
          {tracked.status === "cancelled" ? (
            <div className="flex items-start gap-3 rounded-xl border border-amber-300/40 bg-warm-black/80 p-5 text-sm text-amber-200">
              <XCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
              <div>
                <p className="font-semibold">Order Cancelled</p>
                <p className="mt-1 text-xs text-soft-grey">
                  This order has been cancelled. Reach out to our Westlands concierge
                  if you have questions.
                </p>
              </div>
            </div>
          ) : (
            <div>
              <h2 className="font-display text-2xl font-semibold text-cream">
                Order Progress
              </h2>
              <ol className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-5">
                {STATUS_STEPS.map((step, index) => {
                  const completed = index <= currentStep;
                  const isCurrent = index === currentStep;
                  const Icon =
                    step.key === "out_for_delivery"
                      ? Truck
                      : step.key === "delivered"
                        ? CheckCircle2
                        : Package;
                  return (
                    <li
                      key={step.key}
                      className={`rounded-xl border p-4 transition-colors ${
                        isCurrent
                          ? "border-gold bg-gold/10"
                          : completed
                            ? "border-gold/40 bg-warm-black/60"
                            : "border-gold/15 bg-charcoal/50 opacity-60"
                      }`}
                    >
                      <Icon
                        className={`h-5 w-5 ${
                          completed ? "text-gold" : "text-soft-grey"
                        }`}
                        aria-hidden="true"
                      />
                      <p
                        className={`mt-2 text-xs font-semibold ${
                          completed ? "text-cream" : "text-soft-grey"
                        }`}
                      >
                        {step.label}
                      </p>
                    </li>
                  );
                })}
              </ol>
            </div>
          )}

          {/* Items */}
          <div className="border-t border-gold/20 pt-6">
            <h2 className="font-display text-2xl font-semibold text-cream">Items</h2>
            <ul className="mt-4 divide-y divide-gold/15 text-sm">
              {tracked.items.map((item) => (
                <li
                  key={item.productId}
                  className="flex items-center justify-between gap-4 py-3"
                >
                  <span className="text-cream">
                    {item.productName}{" "}
                    <span className="text-soft-grey tabular-nums">
                      &times; {item.quantity}
                    </span>
                  </span>
                  <span className="font-semibold text-cream tabular-nums">
                    {formatPrice(item.lineTotalCents, "KES")}
                  </span>
                </li>
              ))}
            </ul>

            <dl className="mt-4 space-y-2 border-t border-gold/20 pt-4 text-sm">
              <div className="flex justify-between text-soft-grey">
                <dt>Subtotal</dt>
                <dd className="tabular-nums">
                  {formatPrice(tracked.subtotalCents, "KES")}
                </dd>
              </div>
              <div className="flex justify-between text-soft-grey">
                <dt>Delivery Fee</dt>
                <dd className="tabular-nums">
                  {tracked.deliveryFeeCents === 0
                    ? "Complimentary"
                    : formatPrice(tracked.deliveryFeeCents, "KES")}
                </dd>
              </div>
              <div className="flex justify-between border-t border-gold/20 pt-2.5 text-base font-semibold text-cream">
                <dt>Total</dt>
                <dd className="tabular-nums">
                  {formatPrice(tracked.totalCents, "KES")}
                </dd>
              </div>
            </dl>
          </div>

          <div className="flex flex-wrap justify-between gap-4 border-t border-gold/20 pt-6 text-xs">
            <Link
              href="/contact"
              className="text-soft-grey underline decoration-gold/40 underline-offset-4 hover:text-gold"
            >
              Need help with this order?
            </Link>
            <Link
              href="/shop"
              className="text-cream underline decoration-gold/60 underline-offset-4 hover:text-gold"
            >
              Browse Catalogue
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

export default function TrackOrderPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-4xl px-6 py-14">
          <div className="h-48 animate-pulse rounded-2xl bg-warm-black" />
        </div>
      }
    >
      <TrackOrderContent />
    </Suspense>
  );
}
