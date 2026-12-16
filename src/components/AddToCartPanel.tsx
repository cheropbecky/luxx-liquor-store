"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Minus, Plus, ShoppingBag } from "lucide-react";
import type { ProductDTO } from "@/types/catalogue";
import { addProductToCart } from "@/lib/cart";

interface AddToCartPanelProps {
  product: ProductDTO;
}

export function AddToCartPanel({ product }: AddToCartPanelProps) {
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);

  const maxStock = Math.max(0, product.stockQuantity);
  const isOutOfStock = maxStock === 0;

  function decrease() {
    setQuantity((prev) => Math.max(1, prev - 1));
  }

  function increase() {
    setQuantity((prev) => Math.min(maxStock, prev + 1));
  }

  function handleAdd() {
    if (isOutOfStock) return;
    addProductToCart(product, quantity);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 2200);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-4">
        <div
          className="inline-flex items-center rounded-full border border-gold/35 bg-charcoal/80 px-2 py-1"
          role="group"
          aria-label="Select quantity"
        >
          <button
            type="button"
            onClick={decrease}
            disabled={isOutOfStock || quantity <= 1}
            aria-label="Decrease quantity"
            className="flex h-9 w-9 items-center justify-center rounded-full text-cream transition-colors hover:bg-warm-black disabled:opacity-40"
          >
            <Minus className="h-4 w-4" aria-hidden="true" />
          </button>

          <span className="min-w-10 text-center text-sm font-semibold text-cream tabular-nums">
            {isOutOfStock ? 0 : quantity}
          </span>

          <button
            type="button"
            onClick={increase}
            disabled={isOutOfStock || quantity >= maxStock}
            aria-label="Increase quantity"
            className="flex h-9 w-9 items-center justify-center rounded-full text-cream transition-colors hover:bg-warm-black disabled:opacity-40"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <button
          type="button"
          disabled={isOutOfStock}
          onClick={handleAdd}
          className={`inline-flex flex-1 min-w-[200px] items-center justify-center gap-2 rounded-full px-7 py-3.5 text-xs font-semibold uppercase tracking-wider transition-colors ${
            isOutOfStock
              ? "cursor-not-allowed border border-gold/20 bg-warm-black text-soft-grey"
              : added
                ? "bg-cream text-charcoal"
                : "bg-gold text-charcoal hover:bg-cream"
          }`}
        >
          {added ? (
            <>
              <Check className="h-4 w-4" aria-hidden="true" />
              <span>Added to Cart</span>
            </>
          ) : (
            <>
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              <span>{isOutOfStock ? "Currently Sold Out" : "Add to Cart"}</span>
            </>
          )}
        </button>
      </div>

      {added && (
        <p role="status" className="text-xs text-cream">
          Added {quantity} &times; {product.name}.{" "}
          <Link
            href="/cart"
            className="font-semibold text-gold underline underline-offset-4 hover:text-cream"
          >
            Proceed to Cart
          </Link>
        </p>
      )}
    </div>
  );
}
