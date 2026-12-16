"use client";

import { useEffect, useState, useSyncExternalStore, type FormEvent } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, AlertCircle, ShieldCheck, Truck } from "lucide-react";
import type { CartItem } from "@/lib/validators/catalogue";
import {
  calculateDeliveryFeeCents,
  checkoutFormSchema,
  type CheckoutFormValues,
} from "@/lib/validators/checkout";
import { clearCart, readCart, writeCart } from "@/lib/cart";
import { formatPrice } from "@/lib/format";
import type {
  CartChangeNotice,
  OrderConfirmationDTO,
  ValidatedCartResponse,
} from "@/server/services/orderService";

const EMPTY_CART: CartItem[] = [];
let lastRawCart: string | null = null;
let lastParsedCart: CartItem[] = EMPTY_CART;

function subscribeToCart(callback: () => void): () => void {
  window.addEventListener("storage", callback);
  window.addEventListener("luxx-cart-updated", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("luxx-cart-updated", callback);
  };
}

function getCartSnapshot(): CartItem[] {
  if (typeof window === "undefined") return EMPTY_CART;
  const raw = window.localStorage.getItem("luxx_cart");
  if (raw === lastRawCart) return lastParsedCart;
  lastRawCart = raw;
  lastParsedCart = readCart();
  return lastParsedCart;
}

function getServerCartSnapshot(): CartItem[] {
  return EMPTY_CART;
}

const subscribeNoop = () => () => {};

const IDEMPOTENCY_STORAGE_KEY = "luxx_checkout_idempotency_key";

function getOrCreateIdempotencyKey(): string {
  const existing = window.sessionStorage.getItem(IDEMPOTENCY_STORAGE_KEY);
  if (existing && existing.length >= 16) return existing;
  const fresh = crypto.randomUUID();
  window.sessionStorage.setItem(IDEMPOTENCY_STORAGE_KEY, fresh);
  return fresh;
}

type FieldErrors = Partial<Record<keyof CheckoutFormValues, string>>;

export default function CheckoutPage() {
  const items = useSyncExternalStore(
    subscribeToCart,
    getCartSnapshot,
    getServerCartSnapshot,
  );
  const hydrated = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false,
  );

  const [form, setForm] = useState<CheckoutFormValues>({
    fullName: "",
    email: "",
    phone: "",
    deliveryStreet: "",
    deliveryArea: "",
    deliveryCity: "Nairobi",
    deliveryLandmark: "",
    notes: "",
    paymentMethod: "pay_on_delivery",
  });

  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [cartNotices, setCartNotices] = useState<CartChangeNotice[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [validating, setValidating] = useState(false);
  const [confirmation, setConfirmation] = useState<OrderConfirmationDTO | null>(null);

  useEffect(() => {
    if (!hydrated || confirmation) return;
    const current = readCart();
    if (current.length === 0) return;

    let cancelled = false;

    void (async () => {
      try {
        await Promise.resolve();
        if (cancelled) return;
        setValidating(true);

        const res = await fetch("/api/cart/validate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            items: current.map((i) => ({
              productId: i.productId,
              quantity: i.quantity,
              expectedPriceCents: i.priceCents,
            })),
          }),
        });

        const json = (await res.json()) as {
          success?: boolean;
          data?: ValidatedCartResponse;
        };
        if (cancelled || !res.ok || !json.success || !json.data) return;

        if (json.data.changes.length > 0) {
          setCartNotices(json.data.changes);
        }
        writeCart(json.data.items);
      } catch {
        // Non-fatal: server will re-validate inside transaction anyway
      } finally {
        if (!cancelled) setValidating(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [hydrated, confirmation]);

  function updateField<K extends keyof CheckoutFormValues>(
    field: K,
    value: CheckoutFormValues[K],
  ) {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    }
    if (submitError) setSubmitError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    setSubmitError(null);

    const parsed = checkoutFormSchema.safeParse(form);
    if (!parsed.success) {
      const nextErrors: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof CheckoutFormValues | undefined;
        if (key && !nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      return;
    }

    if (items.length === 0) {
      setSubmitError("Your cart is empty. Add beverages before placing an order.");
      return;
    }

    setSubmitting(true);
    const idempotencyKey = getOrCreateIdempotencyKey();

    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...parsed.data,
          items: items.map((i) => ({
            productId: i.productId,
            quantity: i.quantity,
          })),
          idempotencyKey,
        }),
      });

      const payload = (await response.json()) as {
        success?: boolean;
        data?: OrderConfirmationDTO;
        error?: {
          code?: string;
          message?: string;
          details?: Record<string, string[]>;
        };
      };

      if (!response.ok || !payload.success || !payload.data) {
        if (payload.error?.details) {
          const serverFields: FieldErrors = {};
          for (const [k, messages] of Object.entries(payload.error.details)) {
            if (messages?.[0]) {
              serverFields[k as keyof CheckoutFormValues] = messages[0];
            }
          }
          setFieldErrors(serverFields);
        }
        setSubmitError(
          payload.error?.message ?? "Unable to place your order. Please try again.",
        );
        return;
      }

      clearCart();
      window.sessionStorage.removeItem(IDEMPOTENCY_STORAGE_KEY);
      setConfirmation(payload.data);
    } catch {
      setSubmitError(
        "Network error while submitting your order. Your cart is safe — click Place Order again to retry without creating a duplicate.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (confirmation) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-16">
        <div className="glass-panel rounded-2xl p-8 sm:p-12">
          <div className="flex items-center gap-3 text-gold">
            <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
            <p className="text-xs font-semibold uppercase tracking-[0.2em]">
              Order Confirmed
            </p>
          </div>

          <h1 className="mt-4 font-display text-4xl font-semibold text-cream sm:text-5xl">
            Thank you for your order
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-soft-grey">
            Your zero-proof selection is reserved from our Westlands cellar. Pay on delivery
            via cash or mobile transfer when your courier arrives.
          </p>

          <div className="mt-8 grid grid-cols-1 gap-4 rounded-xl border border-gold/25 bg-charcoal/70 p-5 sm:grid-cols-3">
            <div>
              <p className="text-xs text-soft-grey">Order Number</p>
              <p className="mt-1 font-display text-2xl font-semibold text-cream tabular-nums">
                {confirmation.orderNumber}
              </p>
            </div>
            <div>
              <p className="text-xs text-soft-grey">Status</p>
              <p className="mt-1 text-sm font-semibold capitalize text-gold">
                {confirmation.status.replaceAll("_", " ")}
              </p>
            </div>
            <div>
              <p className="text-xs text-soft-grey">Payment Due on Delivery</p>
              <p className="mt-1 text-sm font-semibold text-cream tabular-nums">
                {formatPrice(confirmation.totalCents, "KES")}
              </p>
            </div>
          </div>

          <div className="mt-8 border-t border-gold/20 pt-6">
            <h2 className="font-display text-2xl font-semibold text-cream">
              Items Reserved
            </h2>
            <ul className="mt-4 divide-y divide-gold/15 text-sm">
              {confirmation.items.map((item) => (
                <li
                  key={item.productId}
                  className="flex items-center justify-between py-3"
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
                  {formatPrice(confirmation.subtotalCents, "KES")}
                </dd>
              </div>
              <div className="flex justify-between text-soft-grey">
                <dt>Delivery Fee</dt>
                <dd className="tabular-nums">
                  {confirmation.deliveryFeeCents === 0
                    ? "Complimentary"
                    : formatPrice(confirmation.deliveryFeeCents, "KES")}
                </dd>
              </div>
              <div className="flex justify-between text-base font-semibold text-cream">
                <dt>Total (Pay on Delivery)</dt>
                <dd className="tabular-nums">
                  {formatPrice(confirmation.totalCents, "KES")}
                </dd>
              </div>
            </dl>
          </div>

          <div className="mt-8 rounded-xl border border-gold/20 bg-warm-black/60 p-4 text-xs text-soft-grey">
            <p className="font-semibold text-cream">Delivery Address</p>
            <p className="mt-1">
              {confirmation.deliveryStreet}, {confirmation.deliveryArea},{" "}
              {confirmation.deliveryCity}
              {confirmation.deliveryLandmark ? ` (Near ${confirmation.deliveryLandmark})` : ""}
            </p>
          </div>

          <div className="mt-8 flex flex-wrap gap-4">
            <Link
              href="/shop"
              className="rounded-full bg-gold px-7 py-3.5 text-xs font-semibold uppercase tracking-wider text-charcoal transition-colors hover:bg-cream"
            >
              Continue Browsing
            </Link>
            <Link
              href="/"
              className="rounded-full border border-gold/35 px-7 py-3.5 text-xs font-medium uppercase tracking-wider text-cream transition-colors hover:border-gold"
            >
              Return Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const subtotalCents = items.reduce(
    (sum, item) => sum + item.priceCents * item.quantity,
    0,
  );
  const deliveryFeeCents = calculateDeliveryFeeCents(subtotalCents);
  const totalCents = subtotalCents + deliveryFeeCents;

  return (
    <div className="mx-auto max-w-6xl px-6 py-12">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-gold/20 pb-6">
        <div>
          <Link
            href="/cart"
            className="inline-flex items-center gap-1.5 text-xs text-soft-grey hover:text-gold"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Cart</span>
          </Link>
          <h1 className="mt-2 font-display text-4xl font-semibold text-cream">
            Checkout
          </h1>
        </div>
        <p className="text-xs text-soft-grey">Payment method: Pay on delivery</p>
      </div>

      {!hydrated ? (
        <div className="mt-10 h-64 animate-pulse rounded-2xl bg-warm-black" />
      ) : items.length === 0 ? (
        <div className="glass-panel mt-12 rounded-2xl px-8 py-16 text-center">
          <h2 className="font-display text-3xl font-semibold text-cream">
            Your cart is empty
          </h2>
          <p className="mx-auto mt-3 max-w-md text-sm text-soft-grey">
            Add beverages from the cellar before proceeding to checkout.
          </p>
          <Link
            href="/shop"
            className="mt-7 inline-block rounded-full bg-gold px-7 py-3.5 text-xs font-semibold uppercase tracking-wider text-charcoal transition-colors hover:bg-cream"
          >
            Explore Catalogue
          </Link>
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Customer & Delivery Form */}
          <form onSubmit={handleSubmit} noValidate className="space-y-6 lg:col-span-7">
            {cartNotices.length > 0 && (
              <div
                role="status"
                className="rounded-xl border border-gold/40 bg-warm-black p-4 text-xs text-cream"
              >
                <p className="font-semibold text-gold">Inventory notice</p>
                <ul className="mt-1 list-disc pl-4 text-soft-grey space-y-1">
                  {cartNotices.map((n) => (
                    <li key={`${n.productId}-${n.reason}`}>{n.message}</li>
                  ))}
                </ul>
              </div>
            )}

            {submitError && (
              <div
                role="alert"
                className="flex items-start gap-3 rounded-xl border border-amber-300/50 bg-warm-black p-4 text-sm text-amber-200"
              >
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                <div>
                  <p>{submitError}</p>
                  <Link
                    href="/cart"
                    className="mt-2 inline-block text-xs font-semibold text-gold underline underline-offset-4"
                  >
                    Review Cart
                  </Link>
                </div>
              </div>
            )}

            <div className="glass-panel rounded-2xl p-6 sm:p-8 space-y-5">
              <h2 className="font-display text-2xl font-semibold text-cream">
                Recipient Details
              </h2>

              <div>
                <label htmlFor="fullName" className="block text-xs font-medium text-cream">
                  Full Name
                </label>
                <input
                  id="fullName"
                  name="fullName"
                  type="text"
                  autoComplete="name"
                  required
                  value={form.fullName}
                  onChange={(e) => updateField("fullName", e.target.value)}
                  aria-invalid={Boolean(fieldErrors.fullName)}
                  className="mt-1.5 w-full rounded-sm border border-gold/30 bg-charcoal/80 px-4 py-3 text-sm text-cream placeholder:text-soft-grey/60 focus:border-gold focus:outline-none"
                  placeholder="Amina Wanjiku"
                />
                {fieldErrors.fullName && (
                  <p className="mt-1 text-xs text-amber-300">{fieldErrors.fullName}</p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="email" className="block text-xs font-medium text-cream">
                    Email Address
                  </label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={form.email}
                    onChange={(e) => updateField("email", e.target.value)}
                    aria-invalid={Boolean(fieldErrors.email)}
                    className="mt-1.5 w-full rounded-sm border border-gold/30 bg-charcoal/80 px-4 py-3 text-sm text-cream placeholder:text-soft-grey/60 focus:border-gold focus:outline-none"
                    placeholder="amina@example.com"
                  />
                  {fieldErrors.email && (
                    <p className="mt-1 text-xs text-amber-300">{fieldErrors.email}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="phone" className="block text-xs font-medium text-cream">
                    Phone Number
                  </label>
                  <input
                    id="phone"
                    name="phone"
                    type="tel"
                    autoComplete="tel"
                    required
                    value={form.phone}
                    onChange={(e) => updateField("phone", e.target.value)}
                    aria-invalid={Boolean(fieldErrors.phone)}
                    className="mt-1.5 w-full rounded-sm border border-gold/30 bg-charcoal/80 px-4 py-3 text-sm text-cream placeholder:text-soft-grey/60 focus:border-gold focus:outline-none tabular-nums"
                    placeholder="0712345678"
                  />
                  {fieldErrors.phone && (
                    <p className="mt-1 text-xs text-amber-300">{fieldErrors.phone}</p>
                  )}
                </div>
              </div>
            </div>

            <div className="glass-panel rounded-2xl p-6 sm:p-8 space-y-5">
              <h2 className="font-display text-2xl font-semibold text-cream">
                Delivery Address
              </h2>

              <div>
                <label
                  htmlFor="deliveryStreet"
                  className="block text-xs font-medium text-cream"
                >
                  Street, Building &amp; Apartment
                </label>
                <input
                  id="deliveryStreet"
                  name="deliveryStreet"
                  type="text"
                  autoComplete="street-address"
                  required
                  value={form.deliveryStreet}
                  onChange={(e) => updateField("deliveryStreet", e.target.value)}
                  aria-invalid={Boolean(fieldErrors.deliveryStreet)}
                  className="mt-1.5 w-full rounded-sm border border-gold/30 bg-charcoal/80 px-4 py-3 text-sm text-cream placeholder:text-soft-grey/60 focus:border-gold focus:outline-none"
                  placeholder="Riverside Drive, Acacia Residences Apt 4B"
                />
                {fieldErrors.deliveryStreet && (
                  <p className="mt-1 text-xs text-amber-300">
                    {fieldErrors.deliveryStreet}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="deliveryArea"
                    className="block text-xs font-medium text-cream"
                  >
                    Neighborhood / Area
                  </label>
                  <input
                    id="deliveryArea"
                    name="deliveryArea"
                    type="text"
                    required
                    value={form.deliveryArea}
                    onChange={(e) => updateField("deliveryArea", e.target.value)}
                    aria-invalid={Boolean(fieldErrors.deliveryArea)}
                    className="mt-1.5 w-full rounded-sm border border-gold/30 bg-charcoal/80 px-4 py-3 text-sm text-cream placeholder:text-soft-grey/60 focus:border-gold focus:outline-none"
                    placeholder="Westlands, Kilimani, Karen..."
                  />
                  {fieldErrors.deliveryArea && (
                    <p className="mt-1 text-xs text-amber-300">
                      {fieldErrors.deliveryArea}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="deliveryCity"
                    className="block text-xs font-medium text-cream"
                  >
                    City
                  </label>
                  <input
                    id="deliveryCity"
                    name="deliveryCity"
                    type="text"
                    required
                    value={form.deliveryCity}
                    onChange={(e) => updateField("deliveryCity", e.target.value)}
                    aria-invalid={Boolean(fieldErrors.deliveryCity)}
                    className="mt-1.5 w-full rounded-sm border border-gold/30 bg-charcoal/80 px-4 py-3 text-sm text-cream focus:border-gold focus:outline-none"
                  />
                  {fieldErrors.deliveryCity && (
                    <p className="mt-1 text-xs text-amber-300">
                      {fieldErrors.deliveryCity}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor="deliveryLandmark"
                  className="block text-xs font-medium text-cream"
                >
                  Nearest Landmark (Optional)
                </label>
                <input
                  id="deliveryLandmark"
                  name="deliveryLandmark"
                  type="text"
                  value={form.deliveryLandmark}
                  onChange={(e) => updateField("deliveryLandmark", e.target.value)}
                  className="mt-1.5 w-full rounded-sm border border-gold/30 bg-charcoal/80 px-4 py-3 text-sm text-cream placeholder:text-soft-grey/60 focus:border-gold focus:outline-none"
                  placeholder="Opposite Sarit Centre main gate"
                />
              </div>

              <div>
                <label htmlFor="notes" className="block text-xs font-medium text-cream">
                  Delivery Instructions / Gift Note (Optional)
                </label>
                <textarea
                  id="notes"
                  name="notes"
                  rows={3}
                  value={form.notes}
                  onChange={(e) => updateField("notes", e.target.value)}
                  className="mt-1.5 w-full rounded-sm border border-gold/30 bg-charcoal/80 px-4 py-3 text-sm text-cream placeholder:text-soft-grey/60 focus:border-gold focus:outline-none"
                  placeholder="Call on arrival at the gate..."
                />
              </div>
            </div>

            <div className="glass-surface rounded-2xl p-6">
              <div className="flex items-start gap-3">
                <Truck className="mt-0.5 h-5 w-5 shrink-0 text-gold" aria-hidden="true" />
                <div>
                  <h2 className="text-sm font-semibold text-cream">
                    Payment on Delivery
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-soft-grey">
                    No card details are collected online. Settle directly with our courier
                    via cash or mobile transfer when your chilled bottles arrive.
                  </p>
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || validating}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-gold px-7 py-4 text-xs font-semibold uppercase tracking-wider text-charcoal transition-colors hover:bg-cream disabled:opacity-60"
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>
                {submitting
                  ? "Confirming Order..."
                  : `Place Order (${formatPrice(totalCents, "KES")})`}
              </span>
            </button>
          </form>

          {/* Order Summary Sidebar */}
          <aside className="glass-panel h-fit rounded-2xl p-6 lg:col-span-5">
            <h2 className="font-display text-2xl font-semibold text-cream">
              Order Summary
            </h2>
            {validating && (
              <p className="mt-2 text-xs text-soft-grey">Verifying live prices...</p>
            )}

            <ul className="mt-5 divide-y divide-gold/15 border-t border-gold/20 text-sm">
              {items.map((item) => (
                <li
                  key={item.productId}
                  className="flex items-start justify-between gap-4 py-3.5"
                >
                  <div>
                    <p className="font-medium text-cream">{item.name}</p>
                    <p className="mt-0.5 text-xs text-soft-grey tabular-nums">
                      {item.volumeLabel} &times; {item.quantity}
                    </p>
                  </div>
                  <p className="shrink-0 font-semibold text-cream tabular-nums">
                    {formatPrice(item.priceCents * item.quantity, item.currency)}
                  </p>
                </li>
              ))}
            </ul>

            <dl className="mt-4 space-y-2.5 border-t border-gold/20 pt-4 text-sm">
              <div className="flex justify-between text-soft-grey">
                <dt>Subtotal</dt>
                <dd className="tabular-nums">{formatPrice(subtotalCents, "KES")}</dd>
              </div>
              <div className="flex justify-between text-soft-grey">
                <dt>Nairobi Delivery</dt>
                <dd className="tabular-nums">
                  {deliveryFeeCents === 0
                    ? "Complimentary"
                    : formatPrice(deliveryFeeCents, "KES")}
                </dd>
              </div>
              <div className="flex justify-between border-t border-gold/20 pt-3 text-base font-semibold text-cream">
                <dt>Total (Pay on Delivery)</dt>
                <dd className="tabular-nums">{formatPrice(totalCents, "KES")}</dd>
              </div>
            </dl>
          </aside>
        </div>
      )}
    </div>
  );
}
