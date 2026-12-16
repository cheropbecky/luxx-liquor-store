import type { Metadata } from "next";
import Link from "next/link";
import { catalogueQuerySchema } from "@/lib/validators/catalogue";
import { listCatalogueProducts, listCategories } from "@/server/services/catalogueService";
import { CatalogueControls } from "@/components/CatalogueControls";
import { ProductCard } from "@/components/ProductCard";

export const metadata: Metadata = {
  title: "Catalogue",
  description:
    "Browse Luxx's full collection of zero-proof botanical elixirs, sparkling tonics, cold-pressed juices, highland teas, and Kenyan craft cold brews.",
};

interface ShopPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function ShopPage({ searchParams }: ShopPageProps) {
  const rawParams = await searchParams;
  const parsed = catalogueQuerySchema.safeParse({
    q: firstParam(rawParams.q),
    category: firstParam(rawParams.category),
    sort: firstParam(rawParams.sort),
    page: firstParam(rawParams.page),
    limit: 12,
  });

  const query = parsed.success
    ? parsed.data
    : { q: "", category: "", sort: "featured" as const, page: 1, limit: 12 };

  const [categories, catalogue] = await Promise.all([
    listCategories(),
    listCatalogueProducts(query),
  ]);

  const activeCategoryObj = categories.find((c) => c.slug === query.category);

  function buildPageHref(pageNumber: number): string {
    const params = new URLSearchParams();
    if (query.q) params.set("q", query.q);
    if (query.category) params.set("category", query.category);
    if (query.sort !== "featured") params.set("sort", query.sort);
    if (pageNumber > 1) params.set("page", String(pageNumber));
    const qs = params.toString();
    return qs ? `/shop?${qs}` : "/shop";
  }

  return (
    <div className="relative min-h-screen">
      {/* Subtle atmospheric backdrop matching the original shop aesthetic */}
      <div
        aria-hidden="true"
        className="fixed inset-0 -z-20 bg-cover bg-center opacity-20"
        style={{ backgroundImage: "url('/assets/image2.jpg')" }}
      />
      <div
        aria-hidden="true"
        className="fixed inset-0 -z-10 bg-gradient-to-b from-charcoal/95 via-charcoal/90 to-charcoal"
      />

      <div className="mx-auto max-w-7xl px-6 py-12">
        <div className="border-b border-gold/20 pb-8">
          <p className="text-xs font-medium uppercase tracking-[0.22em] text-soft-grey">
            0.0% ABV Cellar
          </p>
          <h1 className="mt-2 font-display text-4xl font-semibold text-cream sm:text-5xl">
            {activeCategoryObj ? activeCategoryObj.name : "The Zero-Proof Catalogue"}
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-soft-grey">
            {activeCategoryObj
              ? activeCategoryObj.description
              : "Small-batch botanical distillates, sparkling tonics, cold-pressed tropical nectars, and single-origin Kenyan cold brews crafted for unhurried pouring."}
          </p>
        </div>

        <div className="mt-8">
          <CatalogueControls
            categories={categories}
            activeCategory={query.category}
            activeQuery={query.q}
            activeSort={query.sort}
            totalResults={catalogue.total}
          />
        </div>

        {catalogue.items.length === 0 ? (
          <div className="glass-panel mt-12 rounded-2xl px-6 py-16 text-center">
            <h2 className="font-display text-3xl font-semibold text-cream">
              No beverages matched your selection
            </h2>
            <p className="mx-auto mt-3 max-w-md text-sm text-soft-grey">
              Try clearing your search term or switching back to all collections to explore
              the full cellar.
            </p>
            <Link
              href="/shop"
              className="mt-6 inline-block rounded-full bg-gold px-6 py-3 text-xs font-semibold uppercase tracking-wider text-charcoal transition-colors hover:bg-cream"
            >
              Show All Beverages
            </Link>
          </div>
        ) : (
          <>
            <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {catalogue.items.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>

            {catalogue.totalPages > 1 && (
              <nav
                aria-label="Catalogue pagination"
                className="mt-12 flex items-center justify-center gap-3"
              >
                {catalogue.page > 1 && (
                  <Link
                    href={buildPageHref(catalogue.page - 1)}
                    className="rounded-full border border-gold/30 px-5 py-2 text-xs font-medium text-cream transition-colors hover:border-gold"
                  >
                    Previous
                  </Link>
                )}

                <span className="px-4 text-xs text-soft-grey tabular-nums">
                  Page {catalogue.page} of {catalogue.totalPages}
                </span>

                {catalogue.page < catalogue.totalPages && (
                  <Link
                    href={buildPageHref(catalogue.page + 1)}
                    className="rounded-full border border-gold/30 px-5 py-2 text-xs font-medium text-cream transition-colors hover:border-gold"
                  >
                    Next
                  </Link>
                )}
              </nav>
            )}
          </>
        )}
      </div>
    </div>
  );
}
