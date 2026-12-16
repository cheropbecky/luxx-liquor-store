import { unstable_cache } from "next/cache";
import {
  findActiveCategories,
  findAllActiveProductSlugs,
  findFeaturedProducts,
  findProductBySlug,
  findRelatedProducts,
  searchActiveProducts,
} from "@/server/repositories/catalogueRepository";
import {
  FALLBACK_CATEGORIES,
  FALLBACK_PRODUCTS,
} from "@/server/repositories/fallbackCatalogue";
import type { CatalogueQueryInput } from "@/lib/validators/catalogue";
import type {
  CategoryDTO,
  PaginatedProductsResult,
  ProductDTO,
} from "@/types/catalogue";
import { NotFoundError } from "@/server/errors/AppError";

function hasDatabase(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

const getCachedCategories = unstable_cache(
  async (): Promise<CategoryDTO[]> => {
    if (!hasDatabase()) return FALLBACK_CATEGORIES;
    try {
      return await findActiveCategories();
    } catch {
      return FALLBACK_CATEGORIES;
    }
  },
  ["catalogue-categories"],
  { revalidate: 3600, tags: ["categories", "products"] },
);

const getCachedFeaturedProducts = unstable_cache(
  async (limit: number): Promise<ProductDTO[]> => {
    if (!hasDatabase()) return FALLBACK_PRODUCTS.filter((p) => p.isFeatured).slice(0, limit);
    try {
      return await findFeaturedProducts(limit);
    } catch {
      return FALLBACK_PRODUCTS.filter((p) => p.isFeatured).slice(0, limit);
    }
  },
  ["catalogue-featured-products"],
  { revalidate: 3600, tags: ["products"] },
);

const getCachedProductBySlug = unstable_cache(
  async (slug: string): Promise<ProductDTO | null> => {
    if (!hasDatabase()) {
      return FALLBACK_PRODUCTS.find((p) => p.slug === slug) ?? null;
    }
    try {
      return await findProductBySlug(slug);
    } catch {
      return FALLBACK_PRODUCTS.find((p) => p.slug === slug) ?? null;
    }
  },
  ["catalogue-product-by-slug"],
  { revalidate: 3600, tags: ["products"] },
);

const getCachedRelatedProducts = unstable_cache(
  async (categoryId: number, excludeProductId: number, limit: number): Promise<ProductDTO[]> => {
    if (!hasDatabase()) {
      return FALLBACK_PRODUCTS.filter((p) => p.id !== excludeProductId)
        .sort((a, b) => Number(b.categoryId === categoryId) - Number(a.categoryId === categoryId))
        .slice(0, limit);
    }
    try {
      return await findRelatedProducts(categoryId, excludeProductId, limit);
    } catch {
      return FALLBACK_PRODUCTS.filter((p) => p.id !== excludeProductId).slice(0, limit);
    }
  },
  ["catalogue-related-products"],
  { revalidate: 3600, tags: ["products"] },
);

export async function listCategories(): Promise<CategoryDTO[]> {
  return getCachedCategories();
}

export async function listFeaturedProducts(limit = 8): Promise<ProductDTO[]> {
  return getCachedFeaturedProducts(limit);
}

function filterFallbackProducts(input: CatalogueQueryInput): PaginatedProductsResult {
  const q = input.q.toLowerCase();
  const filtered = FALLBACK_PRODUCTS.filter((p) => {
    if (input.category && p.categorySlug !== input.category) return false;
    if (
      q &&
      !p.name.toLowerCase().includes(q) &&
      !p.shortDescription.toLowerCase().includes(q) &&
      !p.description.toLowerCase().includes(q)
    ) {
      return false;
    }
    return true;
  });

  const sorted = [...filtered].sort((a, b) => {
    switch (input.sort) {
      case "price_asc":
        return a.priceCents - b.priceCents;
      case "price_desc":
        return b.priceCents - a.priceCents;
      case "name_asc":
        return a.name.localeCompare(b.name);
      case "newest":
        return b.id - a.id;
      case "featured":
      default:
        return Number(b.isFeatured) - Number(a.isFeatured) || a.id - b.id;
    }
  });

  const total = sorted.length;
  const start = (input.page - 1) * input.limit;
  const items = sorted.slice(start, start + input.limit);

  return {
    items,
    total,
    page: input.page,
    limit: input.limit,
    totalPages: Math.max(1, Math.ceil(total / input.limit)),
  };
}

export async function listCatalogueProducts(
  input: CatalogueQueryInput,
): Promise<PaginatedProductsResult> {
  const cachedSearch = unstable_cache(
    async () => {
      if (!hasDatabase()) {
        return filterFallbackProducts(input);
      }
      try {
        return await searchActiveProducts(input);
      } catch {
        return filterFallbackProducts(input);
      }
    },
    [
      "catalogue-search",
      input.q,
      input.category,
      input.sort,
      String(input.page),
      String(input.limit),
    ],
    { revalidate: 1800, tags: ["products", "categories"] },
  );

  return cachedSearch();
}

export async function getProductDetail(slug: string): Promise<{
  product: ProductDTO;
  related: ProductDTO[];
}> {
  const product = await getCachedProductBySlug(slug);
  if (!product) {
    throw new NotFoundError("Product not found");
  }
  const related = await getCachedRelatedProducts(product.categoryId, product.id, 4);
  return { product, related };
}

export async function listAllProductSlugs(): Promise<string[]> {
  if (!hasDatabase()) {
    return FALLBACK_PRODUCTS.map((p) => p.slug);
  }
  try {
    return await findAllActiveProductSlugs();
  } catch {
    return FALLBACK_PRODUCTS.map((p) => p.slug);
  }
}
