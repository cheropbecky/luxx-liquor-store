"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import Image from "next/image";
import { Minus, Plus, Trash2, ArrowRight, AlertTriangle, X } from "lucide-react";
import type { CartItem } from "@/lib/validators/catalogue";
import {
  readCart,
  removeCartItem,
  updateCartItemQuantity,
  writeCart,
} from "@/lib/cart";
import {
  calculateDeliveryFeeCents,
  FREE_DELIVERY_THRESHOLD_CENTS,
} from "@/lib/validators/checkout";
import { formatPrice } from "@/lib/format";
import type { CartChangeNotice, ValidatedCartResponse } from "@/server/services/orderService";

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
  if (raw === lastRawCart) {
    return lastParsedCart;
  }
  lastRawCart = raw;
  lastParsedCart = readCart();
  return lastParsedCart;
}

function getServerCartSnapshot(): CartItem[] {
  return EMPTY_CART;
}

const subscribeNoop = () => () => {};

export default function CartPage() {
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

  const [changes, setChanges] = useState<CartChangeNotice[]>([]);
  const [validating, setValidating] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const validatedOnceRef = useRef(false);

  useEffect(() => {
    if (!hydrated || validatedOnceRef.current) return;
    validatedOnceRef.current = true;

    const currentItems = readCart();
    if (currentItems.length === 0) return;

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
            items: currentItems.map((item) => ({
              productId: item.productId,
              quantity: item.quantity,
              expectedPriceCents: item.priceCents,
            })),
          }),
        });

        const json = (await res.json()) as {
          success?: boolean;
          data?: ValidatedCartResponse;
          error?: { message?: string };
        };
        if (!res.ok || !json.success || !json.data) {
          throw new Error(json.error?.message ?? "Could not verify cellar stock.");
        }

        if (cancelled) return;
        if (json.data.changes.length > 0) {
          setChanges(json.data.changes);
        }
        writeCart(json.data.items);
      } catch (err: unknown) {
        if (cancelled) return;
        setValidationError(
          err instanceof Error ? err.message : "Could not verify live stock.",
        );
      } finally {
        if (!cancelled) setValidating(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [hydrated]);

  const subtotalCents = items.reduce(
    (sum, item) => sum + item.priceCents * item.quantity,
    0,
  );
  const deliveryFeeCents = calculateDeliveryFeeCents(subtotalCents);
  const totalCents = subtotalCents + deliveryFeeCents;
  const remainingForFreeDelivery = Math.max(0, FREE_DELIVERY_THRESHOLD_CENTS - subtotalCents);

  return (
    <div className="mx-auto max-w-6xl px-6 py-12">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-gold/20 pb-6">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-soft-grey">
            Your Selection
          </p>
          <h1 className="mt-2 font-display text-4xl font-semibold text-cream">
            Shopping Cart
          </h1>
        </div>
        <Link
          href="/shop"
          className="text-xs font-medium text-cream underline decoration-gold/60 underline-offset-4 hover:text-gold"
        >
          Continue browsing
        </Link>
      </div>

      {validating && (
        <p role="status" className="mt-4 text-xs text-soft-grey">
          Checking live cellar stock and current prices...
        </p>
      )}

      {validationError && (
        <div
          role="alert"
          className="mt-6 rounded-xl border border-amber-300/40 bg-warm-black px-4 py-3 text-xs text-amber-200"
        >
          {validationError}
        </div>
      )}

      {changes.length > 0 && (
        <div
          role="status"
          className="glass-surface mt-6 rounded-xl border border-gold/40 p-4"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
              <div className="space-y-1 text-xs text-cream">
                <p className="font-semibold uppercase tracking-wider text-gold">
                  Cart updated from cellar inventory
                </p>
                <ul className="list-disc pl-4 space-y-1 text-soft-grey">
                  {changes.map((change) => (
                    <li key={`${change.productId}-${change.reason}`}>{change.message}</li>
                  ))}
                </ul>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setChanges([])}
              aria-label="Dismiss cart update notice"
              className="text-soft-grey hover:text-cream"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {!hydrated ? (
        <div className="mt-10 space-y-4">
          <div className="h-28 animate-pulse rounded-2xl bg-warm-black" />
          <div className="h-28 animate-pulse rounded-2xl bg-warm-black" />
        </div>
      ) : items.length === 0 ? (
        <div className="glass-panel mt-12 rounded-2xl px-8 py-16 text-center">
          <h2 className="font-display text-3xl font-semibold text-cream">
            Your cellar bag is empty
          </h2>
          <p className="mx-auto mt-3 max-w-md text-sm text-soft-grey">
            Explore our zero-proof botanical elixirs, sparkling tonics, and highland cold
            brews to start curating your order.
          </p>
          <Link
            href="/shop"
            className="mt-7 inline-flex items-center gap-2 rounded-full bg-gold px-7 py-3.5 text-xs font-semibold uppercase tracking-wider text-charcoal transition-colors hover:bg-cream"
          >
            <span>Explore Catalogue</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            {items.map((item) => (
              <div
                key={item.productId}
                className="glass-surface flex flex-col gap-5 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-center gap-4">
                  <Link
                    href={`/products/${item.slug}`}
                    className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-warm-black"
                  >
                    <Image
                      src={item.imageUrl}
                      alt={item.name}
                      fill
                      sizes="96px"
                      className="object-cover"
                    />
                  </Link>
                  <div>
                    <p className="text-xs text-soft-grey tabular-nums">
                      {item.volumeLabel}
                    </p>
                    <Link
                      href={`/products/${item.slug}`}
                      className="mt-1 block font-display text-xl font-semibold text-cream hover:text-gold"
                    >
                      {item.name}
                    </Link>
                    <p className="mt-1 text-sm text-soft-grey tabular-nums">
                      {formatPrice(item.priceCents, item.currency)} each
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4 sm:justify-end">
                  <div className="inline-flex items-center rounded-full border border-gold/30 bg-charcoal/80 px-2 py-1">
                    <button
                      type="button"
                      onClick={() => updateCartItemQuantity(item.productId, item.quantity - 1)}
                      aria-label={`Decrease ${item.name} quantity`}
                      className="flex h-8 w-8 items-center justify-center rounded-full text-cream hover:bg-warm-black"
                    >
                      <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <span className="min-w-8 text-center text-sm font-semibold text-cream tabular-nums">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateCartItemQuantity(item.productId, item.quantity + 1)}
                      aria-label={`Increase ${item.name} quantity`}
                      className="flex h-8 w-8 items-center justify-center rounded-full text-cream hover:bg-warm-black"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  <p className="min-w-24 text-right text-sm font-semibold text-cream tabular-nums">
                    {formatPrice(item.priceCents * item.quantity, item.currency)}
                  </p>

                  <button
                    type="button"
                    onClick={() => removeCartItem(item.productId)}
                    aria-label={`Remove ${item.name} from cart`}
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-gold/20 text-soft-grey transition-colors hover:border-amber-300/60 hover:text-amber-300"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <aside className="glass-panel h-fit rounded-2xl p-6 lg:col-span-4">
            <h2 className="font-display text-2xl font-semibold text-cream">
              Order Summary
            </h2>
            <dl className="mt-5 space-y-3 border-t border-gold/20 pt-4 text-sm">
              <div className="flex justify-between">
                <dt className="text-soft-grey">Subtotal</dt>
                <dd className="font-semibold text-cream tabular-nums">
                  {formatPrice(subtotalCents, "KES")}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-soft-grey">Delivery (from)</dt>
                <dd className="font-medium text-cream tabular-nums">
                  {deliveryFeeCents === 0 ? "Complimentary*" : formatPrice(deliveryFeeCents, "KES")}
                </dd>
              </div>
              <div className="flex justify-between border-t border-gold/20 pt-3 text-base">
                <dt className="font-semibold text-cream">Estimated Total</dt>
                <dd className="font-semibold text-cream tabular-nums">
                  {formatPrice(totalCents, "KES")}
                </dd>
              </div>
            </dl>

            <p className="mt-4 text-xs leading-relaxed text-soft-grey tabular-nums">
              {remainingForFreeDelivery > 0
                ? `Add ${formatPrice(remainingForFreeDelivery, "KES")} more for complimentary Nairobi delivery. Final fee depends on your delivery zone at checkout.`
                : "*Complimentary for Central & Greater Nairobi. Outside Nairobi courier is KES 600."}
            </p>

            <Link
              href="/checkout"
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-gold px-6 py-3.5 text-xs font-semibold uppercase tracking-wider text-charcoal transition-colors hover:bg-cream"
            >
              <span>Proceed to Checkout</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </aside>
        </div>
      )}
    </div>
  );
}
