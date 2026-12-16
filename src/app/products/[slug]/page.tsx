import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2, AlertCircle } from "lucide-react";
import {
  getProductDetail,
  listAllProductSlugs,
} from "@/server/services/catalogueService";
import { NotFoundError } from "@/server/errors/AppError";
import { formatPrice } from "@/lib/format";
import { AddToCartPanel } from "@/components/AddToCartPanel";
import { ProductCard } from "@/components/ProductCard";

export const revalidate = 3600;

interface ProductPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  const slugs = await listAllProductSlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  try {
    const { product } = await getProductDetail(slug);
    return {
      title: product.name,
      description: product.shortDescription,
      openGraph: {
        title: `${product.name} | Luxx`,
        description: product.shortDescription,
        type: "website",
        images: [{ url: product.imageUrl, alt: product.name }],
      },
    };
  } catch {
    return {
      title: "Product Not Found",
    };
  }
}

export default async function ProductDetailPage({ params }: ProductPageProps) {
  const { slug } = await params;

  let detail: Awaited<ReturnType<typeof getProductDetail>>;
  try {
    detail = await getProductDetail(slug);
  } catch (error) {
    if (error instanceof NotFoundError) {
      notFound();
    }
    throw error;
  }

  const { product, related } = detail;
  const inStock = product.stockQuantity > 0;

  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    image: product.imageUrl,
    category: product.categoryName,
    offers: {
      "@type": "Offer",
      priceCurrency: product.currency,
      price: (product.priceCents / 100).toFixed(2),
      availability: inStock
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
    },
  };

  return (
    <div className="mx-auto max-w-7xl px-6 py-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
      />

      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="mb-8 flex items-center gap-2 text-xs text-soft-grey">
        <Link
          href="/shop"
          className="inline-flex items-center gap-1.5 text-cream hover:text-gold transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to Catalogue</span>
        </Link>
        <span aria-hidden="true">/</span>
        <Link
          href={`/shop?category=${product.categorySlug}`}
          className="hover:text-gold transition-colors"
        >
          {product.categoryName}
        </Link>
        <span aria-hidden="true">/</span>
        <span className="truncate text-soft-grey">{product.name}</span>
      </nav>

      {/* Main Contiguous Purchase Module */}
      <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12">
        {/* Gallery */}
        <div className="glass-surface overflow-hidden rounded-2xl p-3 lg:col-span-6">
          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-warm-black">
            <Image
              src={product.imageUrl}
              alt={product.name}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
          </div>
        </div>

        {/* Purchase Details */}
        <div className="glass-panel rounded-2xl p-7 sm:p-10 lg:col-span-6">
          <div className="flex flex-wrap items-center gap-2 text-xs text-soft-grey">
            <span>{product.categoryName}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{product.volumeLabel}</span>
            <span aria-hidden="true">·</span>
            <span>0.0% ABV</span>
          </div>

          <h1 className="mt-3 font-display text-3xl font-semibold leading-tight text-cream sm:text-5xl text-balance">
            {product.name}
          </h1>

          <p className="mt-4 text-2xl font-semibold text-cream tabular-nums">
            {formatPrice(product.priceCents, product.currency)}
          </p>

          <div className="mt-4 flex items-center gap-2 text-xs font-medium">
            {inStock ? (
              <>
                <CheckCircle2 className="h-4 w-4 text-gold" aria-hidden="true" />
                <span className="text-cream tabular-nums">
                  {product.stockQuantity <= 5
                    ? `Low stock — ${product.stockQuantity} bottles remaining`
                    : `In stock (${product.stockQuantity} available)`}
                </span>
              </>
            ) : (
              <>
                <AlertCircle className="h-4 w-4 text-amber-300" aria-hidden="true" />
                <span className="text-amber-300">Currently out of stock</span>
              </>
            )}
          </div>

          <p className="mt-6 border-t border-gold/20 pt-6 text-sm leading-relaxed text-cream/90">
            {product.description}
          </p>

          <div className="mt-8">
            <AddToCartPanel product={product} />
          </div>

          <dl className="mt-8 grid grid-cols-2 gap-4 border-t border-gold/20 pt-6 text-xs">
            <div>
              <dt className="text-soft-grey">Serving Ritual</dt>
              <dd className="mt-1 font-medium text-cream">Chilled over clear ice</dd>
            </div>
            <div>
              <dt className="text-soft-grey">Payment &amp; Dispatch</dt>
              <dd className="mt-1 font-medium text-cream">Pay on delivery · Nairobi</dd>
            </div>
          </dl>
        </div>
      </div>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="mt-20 border-t border-gold/20 pt-14">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.2em] text-soft-grey">
                Pair Alongside
              </p>
              <h2 className="mt-2 font-display text-3xl font-semibold text-cream">
                Related Pours
              </h2>
            </div>
            <Link
              href={`/shop?category=${product.categorySlug}`}
              className="text-xs font-medium text-cream underline decoration-gold/60 underline-offset-4 hover:text-gold"
            >
              More in {product.categoryName}
            </Link>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
