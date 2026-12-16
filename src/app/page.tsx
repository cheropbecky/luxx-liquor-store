import Link from "next/link";
import Image from "next/image";
import { ArrowRight, ShoppingBag, ShieldCheck, Truck } from "lucide-react";
import { listCategories, listFeaturedProducts } from "@/server/services/catalogueService";
import { ProductCard } from "@/components/ProductCard";
import { NewsletterSignup } from "@/components/NewsletterSignup";

export const revalidate = 3600;

export default async function HomePage() {
  const [categories, featuredProducts] = await Promise.all([
    listCategories(),
    listFeaturedProducts(8),
  ]);

  const marqueeItems = [...categories, ...categories];

  return (
    <div className="flex flex-col">
      {/* 1. Hero Section with Preserved Ambient Video & Glassy Overlay */}
      <section className="relative flex min-h-[88vh] items-center justify-center overflow-hidden px-6 py-24">
        <video
          className="absolute inset-0 h-full w-full object-cover motion-reduce:hidden"
          autoPlay
          muted
          loop
          playsInline
          aria-hidden="true"
        >
          <source src="/assets/video.mp4" type="video/mp4" />
        </video>

        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-charcoal/80 via-charcoal/55 to-charcoal"
        />

        <div className="glass-panel relative z-10 mx-auto max-w-3xl rounded-2xl px-8 py-12 text-center sm:px-14 sm:py-16">
          <p className="text-xs font-medium tracking-[0.22em] uppercase text-soft-grey">
            Zero-Proof Reserve · Nairobi
          </p>
          <h1 className="mt-4 font-display text-4xl font-semibold leading-tight text-cream sm:text-6xl text-balance">
            Welcome to Luxx
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-cream/90 sm:text-lg">
            Where flavor meets finesse. Take a sip, take a moment, take it all in —
            botanical elixirs, sparkling tonics, and highland infusions crafted at 0.0% ABV.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Link
              href="/shop"
              className="inline-flex items-center gap-2 rounded-full bg-gold px-7 py-3.5 text-sm font-semibold tracking-wider uppercase text-charcoal transition-colors hover:bg-cream"
            >
              <span>Shop Now</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/about"
              className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-charcoal/50 px-7 py-3.5 text-sm font-medium tracking-wider uppercase text-cream transition-colors hover:border-gold hover:bg-charcoal/80"
            >
              Our Story
            </Link>
          </div>
        </div>
      </section>

      {/* Slim Complimentary Delivery & Zero-Proof Highlight */}
      <div className="border-y border-gold/20 bg-warm-black/80 px-6 py-3 text-center text-xs tracking-wide text-cream/90">
        <span>0.0% ABV Botanical Craft</span>
        <span className="mx-3 text-gold" aria-hidden="true">·</span>
        <span>Complimentary Nairobi delivery on orders KES 3,500+</span>
        <span className="mx-3 text-gold" aria-hidden="true">·</span>
        <span>Pay on delivery</span>
      </div>

      {/* 2. Featured Products (Original Dark Glassy Product Card Aesthetic) */}
      <section id="featured" className="mx-auto w-full max-w-7xl px-6 py-20">
        <div className="flex flex-col justify-between gap-4 border-b border-gold/20 pb-6 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-soft-grey">
              Signature Selection
            </p>
            <h2 className="mt-2 font-display text-3xl font-semibold text-cream sm:text-4xl">
              Featured Products
            </h2>
          </div>
          <Link
            href="/shop"
            className="text-sm font-medium text-cream underline decoration-gold/60 underline-offset-4 hover:text-gold"
          >
            Browse full catalogue
          </Link>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {featuredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* 3. Shop by Categories (Preserved Horizontal Scrolling Marquee, Fully Clickable) */}
      <section className="w-full border-y border-gold/15 bg-warm-black/60 py-16 overflow-hidden">
        <div className="mx-auto max-w-7xl px-6">
          <div className="flex flex-col items-center text-center">
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-soft-grey">
              Explore by Style
            </p>
            <h2 className="mt-2 font-display text-3xl font-semibold text-cream sm:text-4xl">
              Shop by Categories
            </h2>
          </div>
        </div>

        <div className="marquee-wrapper mt-10 overflow-hidden px-4">
          <div className="marquee-track gap-5">
            {marqueeItems.map((category, idx) => (
              <Link
                key={`${category.slug}-${idx}`}
                href={`/shop?category=${category.slug}`}
                className="group w-48 shrink-0 overflow-hidden rounded-xl border border-gold/20 bg-charcoal/90 transition-transform duration-200 hover:-translate-y-1 hover:border-gold/60"
              >
                <div className="relative h-36 w-full overflow-hidden bg-warm-black">
                  <Image
                    src={category.imageUrl}
                    alt={category.name}
                    fill
                    sizes="192px"
                    className="object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
                <div className="p-3.5 text-center">
                  <h3 className="font-display text-lg font-semibold text-cream group-hover:text-gold transition-colors">
                    {category.name}
                  </h3>
                  <p className="mt-0.5 text-xs text-soft-grey tabular-nums">
                    {category.productCount ?? 0} pours
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 4. House Philosophy & How It Works */}
      <section className="mx-auto w-full max-w-7xl px-6 py-20">
        <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
          <div className="glass-panel flex flex-col justify-between rounded-2xl p-8 lg:col-span-5">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.2em] text-soft-grey">
                The Luxx Standard
              </p>
              <h2 className="mt-3 font-display text-3xl font-semibold leading-tight text-cream sm:text-4xl text-balance">
                Ritual without compromise
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-soft-grey">
                Every bottle in our cellar is 100% non-alcoholic, formulated around Kenyan
                highland botanicals, sun-ripened coastal citrus, and cold-steeped single
                origin teas and coffees. Designed for hosts, diners, and quiet evenings.
              </p>
            </div>
            <div className="mt-8">
              <Link
                href="/about"
                className="inline-flex items-center gap-2 text-sm font-medium text-cream underline decoration-gold underline-offset-4 hover:text-gold"
              >
                <span>Read our story</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-3 lg:col-span-7">
            <Link
              href="/shop"
              className="glass-surface flex flex-col justify-between rounded-2xl p-6 transition-colors hover:border-gold/50"
            >
              <div>
                <ShoppingBag className="h-6 w-6 text-gold" aria-hidden="true" />
                <h3 className="mt-5 font-display text-2xl font-semibold text-cream">
                  01. Browse &amp; Curate
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-soft-grey">
                  Filter by botanical profile, sparkling tonics, or cold brew and build your
                  chilled selection.
                </p>
              </div>
              <span className="mt-6 text-xs font-medium uppercase tracking-wider text-gold">
                Open Catalogue
              </span>
            </Link>

            <Link
              href="/cart"
              className="glass-surface flex flex-col justify-between rounded-2xl p-6 transition-colors hover:border-gold/50"
            >
              <div>
                <ShieldCheck className="h-6 w-6 text-gold" aria-hidden="true" />
                <h3 className="mt-5 font-display text-2xl font-semibold text-cream">
                  02. Pay on Delivery
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-soft-grey">
                  Reserve your order online with live inventory locking and settle via
                  cash or mobile transfer upon arrival.
                </p>
              </div>
              <span className="mt-6 text-xs font-medium uppercase tracking-wider text-gold">
                Review Cart
              </span>
            </Link>

            <Link
              href="/contact"
              className="glass-surface flex flex-col justify-between rounded-2xl p-6 transition-colors hover:border-gold/50"
            >
              <div>
                <Truck className="h-6 w-6 text-gold" aria-hidden="true" />
                <h3 className="mt-5 font-display text-2xl font-semibold text-cream">
                  03. Chilled Dispatch
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-soft-grey">
                  Dispatched from Westlands across Nairobi neighborhoods in insulated
                  chilled carriers.
                </p>
              </div>
              <span className="mt-6 text-xs font-medium uppercase tracking-wider text-gold">
                Delivery Info
              </span>
            </Link>
          </div>
        </div>
      </section>

      {/* 5. Newsletter Dispatch */}
      <section className="mx-auto w-full max-w-7xl px-6 pb-20">
        <NewsletterSignup />
      </section>
    </div>
  );
}
