"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShoppingBag, Menu, X } from "lucide-react";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/shop", label: "Catalogue" },
  { href: "/about", label: "About Us" },
  { href: "/contact", label: "Contact" },
];

export function Navbar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [cartCount, setCartCount] = useState(0);

  useEffect(() => {
    const syncCartCount = () => {
      try {
        const raw = localStorage.getItem("luxx_cart");
        if (!raw) {
          setCartCount(0);
          return;
        }
        const parsed: unknown = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          const total = parsed.reduce((sum, item) => {
            if (typeof item === "object" && item !== null && "quantity" in item) {
              const qty = Number((item as { quantity: unknown }).quantity);
              return Number.isFinite(qty) && qty > 0 ? sum + qty : sum;
            }
            return sum;
          }, 0);
          setCartCount(total);
        }
      } catch {
        setCartCount(0);
      }
    };

    syncCartCount();
    window.addEventListener("storage", syncCartCount);
    window.addEventListener("luxx-cart-updated", syncCartCount);
    return () => {
      window.removeEventListener("storage", syncCartCount);
      window.removeEventListener("luxx-cart-updated", syncCartCount);
    };
  }, []);

  if (pathname?.startsWith("/admin")) {
    return null;
  }

  return (
    <header className="fixed top-0 inset-x-0 z-50 h-20 border-b border-gold/20 bg-charcoal/80 backdrop-blur-md">
      <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-8 px-6">
        {/* Zone 1: Single text element wordmark */}
        <Link
          href="/"
          className="font-display text-3xl font-semibold tracking-wider text-cream whitespace-nowrap shrink-0 transition-colors hover:text-gold"
        >
          Luxx
        </Link>

        {/* Zone 2: Clean single-line typography nav links */}
        <nav aria-label="Main navigation" className="hidden md:flex items-center gap-8">
          {NAV_LINKS.map((link) => {
            const isActive =
              link.href === "/" ? pathname === "/" : pathname?.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`text-sm font-medium tracking-wide whitespace-nowrap shrink-0 transition-colors pb-1 border-b ${
                  isActive
                    ? "text-cream border-gold"
                    : "text-soft-grey border-transparent hover:text-cream hover:border-gold/50"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action + mobile drawer trigger */}
        <div className="flex items-center gap-3 shrink-0">
          <Link
            href="/cart"
            className="inline-flex items-center gap-2 rounded-sm bg-gold px-4 py-2 text-xs font-semibold tracking-wider uppercase text-charcoal whitespace-nowrap shrink-0 transition-colors hover:bg-cream"
          >
            <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            <span>Cart</span>
            <span className="tabular-nums">({cartCount})</span>
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            className="inline-flex md:hidden h-10 w-10 items-center justify-center rounded-sm border border-gold/30 text-cream hover:border-gold"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-b border-gold/20 bg-charcoal/95 backdrop-blur-lg px-6 py-4"
        >
          <div className="flex flex-col gap-3">
            {NAV_LINKS.map((link) => {
              const isActive =
                link.href === "/" ? pathname === "/" : pathname?.startsWith(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className={`py-2 text-sm font-medium tracking-wide ${
                    isActive ? "text-gold" : "text-cream/90 hover:text-gold"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </div>
        </nav>
      )}
    </header>
  );
}
