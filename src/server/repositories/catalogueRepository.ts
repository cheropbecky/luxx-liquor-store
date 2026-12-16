import { dbQuery } from "@/server/db/pool";
import type {
  CategoryDTO,
  PaginatedProductsResult,
  ProductDTO,
} from "@/types/catalogue";
import type { CatalogueQueryInput, ProductSort } from "@/lib/validators/catalogue";

interface CategoryRow {
  id: number;
  name: string;
  slug: string;
  description: string;
  image_url: string;
  sort_order: number;
  product_count: string;
}

interface ProductRow {
  id: number;
  category_id: number;
  category_name: string;
  category_slug: string;
  name: string;
  slug: string;
  short_description: string;
  description: string;
  price_cents: number;
  currency: string;
  stock_quantity: number;
  image_url: string;
  is_active: boolean;
  is_featured: boolean;
  volume_label: string;
  created_at: Date;
}

function mapCategory(row: CategoryRow): CategoryDTO {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description,
    imageUrl: row.image_url,
    sortOrder: row.sort_order,
    productCount: Number(row.product_count ?? 0),
  };
}

function mapProduct(row: ProductRow): ProductDTO {
  return {
    id: row.id,
    categoryId: row.category_id,
    categoryName: row.category_name,
    categorySlug: row.category_slug,
    name: row.name,
    slug: row.slug,
    shortDescription: row.short_description,
    description: row.description,
    priceCents: row.price_cents,
    currency: row.currency.trim(),
    stockQuantity: row.stock_quantity,
    imageUrl: row.image_url,
    isActive: row.is_active,
    isFeatured: row.is_featured,
    volumeLabel: row.volume_label,
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
  };
}

const ORDER_BY_MAP: Record<ProductSort, string> = {
  featured: "p.is_featured DESC, p.created_at DESC, p.id ASC",
  newest: "p.created_at DESC, p.id DESC",
  price_asc: "p.price_cents ASC, p.id ASC",
  price_desc: "p.price_cents DESC, p.id ASC",
  name_asc: "p.name ASC, p.id ASC",
};

export async function findActiveCategories(): Promise<CategoryDTO[]> {
  const { rows } = await dbQuery<CategoryRow>(`
    SELECT
      c.id,
      c.name,
      c.slug,
      c.description,
      c.image_url,
      c.sort_order,
      COUNT(p.id) FILTER (WHERE p.is_active = TRUE AND p.deleted_at IS NULL)::text AS product_count
    FROM categories c
    LEFT JOIN products p ON p.category_id = c.id
    GROUP BY c.id
    ORDER BY c.sort_order ASC, c.name ASC;
  `);

  return rows.map(mapCategory);
}

export async function findFeaturedProducts(limit = 8): Promise<ProductDTO[]> {
  const { rows } = await dbQuery<ProductRow>(
    `
    SELECT
      p.id,
      p.category_id,
      c.name AS category_name,
      c.slug AS category_slug,
      p.name,
      p.slug,
      p.short_description,
      p.description,
      p.price_cents,
      p.currency,
      p.stock_quantity,
      p.image_url,
      p.is_active,
      p.is_featured,
      p.volume_label,
      p.created_at
    FROM products p
    INNER JOIN categories c ON c.id = p.category_id
    WHERE p.is_active = TRUE
      AND p.deleted_at IS NULL
    ORDER BY p.is_featured DESC, p.stock_quantity DESC, p.id ASC
    LIMIT $1;
    `,
    [limit],
  );

  return rows.map(mapProduct);
}

export async function searchActiveProducts(
  input: CatalogueQueryInput,
): Promise<PaginatedProductsResult> {
  const conditions: string[] = ["p.is_active = TRUE", "p.deleted_at IS NULL"];
  const params: unknown[] = [];

  if (input.category) {
    params.push(input.category);
    conditions.push(`c.slug = $${params.length}`);
  }

  if (input.q) {
    params.push(input.q);
    const qIdx = params.length;
    conditions.push(`(
      to_tsvector(
        'english',
        coalesce(p.name, '') || ' ' || coalesce(p.short_description, '') || ' ' || coalesce(p.description, '')
      ) @@ plainto_tsquery('english', $${qIdx})
      OR p.name ILIKE '%' || $${qIdx} || '%'
      OR p.short_description ILIKE '%' || $${qIdx} || '%'
    )`);
  }

  const whereClause = conditions.join(" AND ");
  const orderBy = ORDER_BY_MAP[input.sort];
  const offset = (input.page - 1) * input.limit;

  const countResult = await dbQuery<{ total: string }>(
    `
    SELECT COUNT(*)::text AS total
    FROM products p
    INNER JOIN categories c ON c.id = p.category_id
    WHERE ${whereClause};
    `,
    params,
  );

  const total = Number(countResult.rows[0]?.total ?? 0);

  const listParams = [...params, input.limit, offset];
  const limitIdx = params.length + 1;
  const offsetIdx = params.length + 2;

  const { rows } = await dbQuery<ProductRow>(
    `
    SELECT
      p.id,
      p.category_id,
      c.name AS category_name,
      c.slug AS category_slug,
      p.name,
      p.slug,
      p.short_description,
      p.description,
      p.price_cents,
      p.currency,
      p.stock_quantity,
      p.image_url,
      p.is_active,
      p.is_featured,
      p.volume_label,
      p.created_at
    FROM products p
    INNER JOIN categories c ON c.id = p.category_id
    WHERE ${whereClause}
    ORDER BY ${orderBy}
    LIMIT $${limitIdx} OFFSET $${offsetIdx};
    `,
    listParams,
  );

  return {
    items: rows.map(mapProduct),
    total,
    page: input.page,
    limit: input.limit,
    totalPages: Math.max(1, Math.ceil(total / input.limit)),
  };
}

export async function findProductBySlug(slug: string): Promise<ProductDTO | null> {
  const { rows } = await dbQuery<ProductRow>(
    `
    SELECT
      p.id,
      p.category_id,
      c.name AS category_name,
      c.slug AS category_slug,
      p.name,
      p.slug,
      p.short_description,
      p.description,
      p.price_cents,
      p.currency,
      p.stock_quantity,
      p.image_url,
      p.is_active,
      p.is_featured,
      p.volume_label,
      p.created_at
    FROM products p
    INNER JOIN categories c ON c.id = p.category_id
    WHERE p.slug = $1
      AND p.is_active = TRUE
      AND p.deleted_at IS NULL
    LIMIT 1;
    `,
    [slug],
  );

  const row = rows[0];
  return row ? mapProduct(row) : null;
}

export async function findRelatedProducts(
  categoryId: number,
  excludeProductId: number,
  limit = 4,
): Promise<ProductDTO[]> {
  const { rows } = await dbQuery<ProductRow>(
    `
    SELECT
      p.id,
      p.category_id,
      c.name AS category_name,
      c.slug AS category_slug,
      p.name,
      p.slug,
      p.short_description,
      p.description,
      p.price_cents,
      p.currency,
      p.stock_quantity,
      p.image_url,
      p.is_active,
      p.is_featured,
      p.volume_label,
      p.created_at
    FROM products p
    INNER JOIN categories c ON c.id = p.category_id
    WHERE p.is_active = TRUE
      AND p.deleted_at IS NULL
      AND p.id <> $1
    ORDER BY (p.category_id = $2) DESC, p.is_featured DESC, p.id ASC
    LIMIT $3;
    `,
    [excludeProductId, categoryId, limit],
  );

  return rows.map(mapProduct);
}

export async function findAllActiveProductSlugs(): Promise<string[]> {
  const { rows } = await dbQuery<{ slug: string }>(`
    SELECT slug
    FROM products
    WHERE is_active = TRUE AND deleted_at IS NULL
    ORDER BY id ASC;
  `);
  return rows.map((row) => row.slug);
}
