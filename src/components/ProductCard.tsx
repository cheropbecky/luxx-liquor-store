"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Check, ShoppingBag } from "lucide-react";
import type { ProductDTO } from "@/types/catalogue";
import { addProductToCart } from "@/lib/cart";
import { formatPrice } from "@/lib/format";

interface ProductCardProps {
  product: ProductDTO;
}

export function ProductCard({ product }: ProductCardProps) {
  const [added, setAdded] = useState(false);
  const [imgError, setImgError] = useState(false);
  const isOutOfStock = product.stockQuantity <= 0;

  function handleAddToCart() {
    if (isOutOfStock) return;
    addProductToCart(product, 1);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1800);
  }

  return (
    <article className="group flex flex-col justify-between rounded-2xl border border-gold/25 bg-charcoal/88 p-4 backdrop-blur-md shadow-[0_0_16px_rgba(197,164,109,0.12)] transition-transform duration-200 hover:-translate-y-0.5 hover:border-gold/50">
      <div>
        {/* Image Frame with Preserved Slide-Up Hover Description Overlay */}
        <Link
          href={`/products/${product.slug}`}
          className="relative block aspect-[4/3] w-full overflow-hidden rounded-xl bg-warm-black"
        >
          {!imgError ? (
            <Image
              src={product.imageUrl}
              alt={product.name}
              fill
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
              onError={() => setImgError(true)}
              className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-warm-black px-4 text-center">
              <span className="font-display text-lg text-cream">{product.name}</span>
            </div>
          )}

          {/* Preserved original hover slide-up tasting description */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 translate-y-full bg-charcoal/92 px-4 py-3 text-xs leading-relaxed text-cream opacity-0 backdrop-blur-md transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:translate-y-0 group-focus-within:opacity-100">
            {product.shortDescription}
          </div>
        </Link>

        {/* Clean Unboxed Metadata */}
        <div className="mt-4 flex items-center justify-between gap-2 text-xs text-soft-grey">
          <span className="truncate">{product.categoryName}</span>
          <span aria-hidden="true">·</span>
          <span className="shrink-0 tabular-nums">{product.volumeLabel}</span>
        </div>

        <h3 className="mt-1.5 font-display text-xl font-semibold leading-snug text-cream">
          <Link
            href={`/products/${product.slug}`}
            className="transition-colors hover:text-gold"
          >
            {product.name}
          </Link>
        </h3>
      </div>

      <div className="mt-4 pt-3 border-t border-gold/15">
        <div className="flex items-baseline justify-between gap-2">
          <p className="text-base font-semibold text-cream tabular-nums">
            {formatPrice(product.priceCents, product.currency)}
          </p>
          <span className="text-xs text-soft-grey tabular-nums">
            {isOutOfStock
              ? "Out of stock"
              : product.stockQuantity <= 5
                ? `Only ${product.stockQuantity} left`
                : "In stock"}
          </span>
        </div>

        <div className="mt-3 flex items-center gap-2">
          <button
            type="button"
            disabled={isOutOfStock}
            onClick={handleAddToCart}
            className={`inline-flex flex-1 items-center justify-center gap-2 rounded-full px-4 py-2.5 text-xs font-semibold uppercase tracking-wider transition-colors ${
              isOutOfStock
                ? "cursor-not-allowed bg-warm-black text-soft-grey border border-gold/15"
                : added
                  ? "bg-cream text-charcoal"
                  : "bg-gold text-charcoal hover:bg-cream"
            }`}
          >
            {added ? (
              <>
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Added</span>
              </>
            ) : (
              <>
                <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isOutOfStock ? "Sold Out" : "Add to Cart"}</span>
              </>
            )}
          </button>

          <Link
            href={`/products/${product.slug}`}
            className="inline-flex items-center justify-center rounded-full border border-gold/35 px-3.5 py-2.5 text-xs font-medium text-cream transition-colors hover:border-gold hover:text-gold whitespace-nowrap shrink-0"
          >
            View
          </Link>
        </div>
      </div>
    </article>
  );
}
