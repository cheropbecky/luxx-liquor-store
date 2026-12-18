"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function Footer() {
  const pathname = usePathname();
  if (pathname?.startsWith("/admin")) {
    return null;
  }

  return (
    <footer className="relative mt-auto border-t border-gold/10 overflow-hidden">
      {/* Preserved signature footer backdrop image */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: "url('/assets/image2.jpg')" }}
      />
      {/* Dark glassy scrim for WCAG AA contrast */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-charcoal/55 backdrop-blur-10"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-6 py-16">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {/* Brand Column */}
          <div>
            <Link
              href="/"
              className="font-display text-3xl font-semibold tracking-wider text-cream"
            >
              Luxx
            </Link>
            <p className="mt-3 text-sm leading-relaxed text-soft-grey max-w-xs">
              Zero-proof botanical elixirs, cold-pressed nectars, and refined
              non-alcoholic hospitality crafted for unforgettable gatherings.
            </p>
          </div>

          {/* Shop Links */}
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-widest text-gold pb-3 border-b border-gold/20">
              Collections
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link href="/shop" className="text-cream/90 hover:text-gold transition-colors">
                  All Beverages
                </Link>
              </li>
              <li>
                <Link
                  href="/shop?category=botanical-elixirs"
                  className="text-cream/90 hover:text-gold transition-colors"
                >
                  Botanical Elixirs
                </Link>
              </li>
              <li>
                <Link
                  href="/shop?category=sparkling-tonics"
                  className="text-cream/90 hover:text-gold transition-colors"
                >
                  Sparkling &amp; Tonics
                </Link>
              </li>
              <li>
                <Link
                  href="/shop?category=craft-cold-brew"
                  className="text-cream/90 hover:text-gold transition-colors"
                >
                  Craft Cold Brew
                </Link>
              </li>
            </ul>
          </div>

          {/* House Links */}
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-widest text-gold pb-3 border-b border-gold/20">
              The House
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link href="/about" className="text-cream/90 hover:text-gold transition-colors">
                  About Us
                </Link>
              </li>
              <li>
                <Link href="/contact" className="text-cream/90 hover:text-gold transition-colors">
                  Contact Concierge
                </Link>
              </li>
              <li>
                <Link href="/contact#faq" className="text-cream/90 hover:text-gold transition-colors">
                  FAQ
                </Link>
              </li>
              <li>
                <Link href="/cart" className="text-cream/90 hover:text-gold transition-colors">
                  Your Cart
                </Link>
              </li>
              <li>
                <Link href="/checkout" className="text-cream/90 hover:text-gold transition-colors">
                  Checkout
                </Link>
              </li>
              <li>
                <Link href="/track" className="text-cream/90 hover:text-gold transition-colors">
                  Track Order
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact Column */}
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-widest text-gold pb-3 border-b border-gold/20">
              Concierge
            </h2>
            <div className="mt-4 space-y-2.5 text-sm text-cream/90">
              <p>Westlands, Nairobi, Kenya</p>
              <p className="tabular-nums">+254 712 345 678</p>
              <p>concierge@luxxbotanicals.com</p>
              <p className="pt-1 text-xs text-soft-grey">
                Same-day Nairobi delivery · Pay on delivery
              </p>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-gold/20 pt-8 text-xs text-soft-grey sm:flex-row">
          <p>&copy; {new Date().getFullYear()} Luxx Botanicals. Crafted in Kenya.</p>
          <div className="flex items-center gap-4">
            <p>100% Zero-Proof · 0.0% ABV</p>
            <span aria-hidden="true" className="text-gold/30">
              ·
            </span>
            <Link
              href="/admin"
              className="text-soft-grey hover:text-gold transition-colors"
            >
              Admin
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
