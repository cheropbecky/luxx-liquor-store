import { dbQuery } from "@/server/db/pool";
import { ConflictError, NotFoundError } from "@/server/errors/AppError";
import type { CategoryDTO, ProductDTO } from "@/types/catalogue";
import type {
  AdminCategoryCreateInput,
  AdminCategoryUpdateInput,
  AdminProductCreateInput,
  AdminProductUpdateInput,
} from "@/lib/validators/admin";

interface AdminProductRow {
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

interface AdminCategoryRow {
  id: number;
  name: string;
  slug: string;
  description: string;
  image_url: string;
  sort_order: number;
  product_count: string;
}

function mapProduct(row: AdminProductRow): ProductDTO {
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
    createdAt:
      row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
  };
}

function mapCategory(row: AdminCategoryRow): CategoryDTO {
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

function isPgUniqueViolation(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: string }).code === "23505"
  );
}

function isPgForeignKeyViolation(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: string }).code === "23503"
  );
}

export async function listAdminProducts(filters: {
  q?: string;
  categoryId?: number;
  status?: "all" | "active" | "inactive" | "low_stock";
}): Promise<ProductDTO[]> {
  const conditions: string[] = ["p.deleted_at IS NULL"];
  const params: unknown[] = [];

  if (filters.q) {
    params.push(filters.q.trim());
    const idx = params.length;
    conditions.push(`(p.name ILIKE '%' || $${idx} || '%' OR p.slug ILIKE '%' || $${idx} || '%')`);
  }

  if (filters.categoryId) {
    params.push(filters.categoryId);
    conditions.push(`p.category_id = $${params.length}`);
  }

  if (filters.status === "active") {
    conditions.push("p.is_active = TRUE");
  } else if (filters.status === "inactive") {
    conditions.push("p.is_active = FALSE");
  } else if (filters.status === "low_stock") {
    conditions.push("p.stock_quantity <= 10");
  }

  const { rows } = await dbQuery<AdminProductRow>(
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
    WHERE ${conditions.join(" AND ")}
    ORDER BY p.is_featured DESC, p.created_at DESC, p.id DESC;
    `,
    params,
  );

  return rows.map(mapProduct);
}

export async function findAdminProductById(id: number): Promise<ProductDTO | null> {
  const { rows } = await dbQuery<AdminProductRow>(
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
    WHERE p.id = $1 AND p.deleted_at IS NULL
    LIMIT 1;
    `,
    [id],
  );
  const row = rows[0];
  return row ? mapProduct(row) : null;
}

export async function insertAdminProduct(
  input: AdminProductCreateInput & { slug: string },
): Promise<ProductDTO> {
  try {
    const { rows } = await dbQuery<{ id: number }>(
      `
      INSERT INTO products (
        category_id, name, slug, short_description, description,
        price_cents, stock_quantity, image_url, is_active, is_featured, volume_label
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
      RETURNING id;
      `,
      [
        input.categoryId,
        input.name,
        input.slug,
        input.shortDescription,
        input.description,
        input.priceCents,
        input.stockQuantity,
        input.imageUrl,
        input.isActive,
        input.isFeatured,
        input.volumeLabel,
      ],
    );

    const createdId = rows[0]?.id;
    if (!createdId) {
      throw new Error("Product insert did not return an ID.");
    }

    const created = await findAdminProductById(createdId);
    if (!created) {
      throw new Error("Created product could not be reloaded.");
    }
    return created;
  } catch (error) {
    if (isPgUniqueViolation(error)) {
      throw new ConflictError("A beverage with this URL slug already exists.");
    }
    if (isPgForeignKeyViolation(error)) {
      throw new NotFoundError("Selected category does not exist.");
    }
    throw error;
  }
}

export async function updateAdminProductRecord(
  id: number,
  patch: AdminProductUpdateInput,
): Promise<ProductDTO> {
  const assignments: string[] = [];
  const params: unknown[] = [];

  const pushField = (col: string, val: unknown) => {
    params.push(val);
    assignments.push(`${col} = $${params.length}`);
  };

  if (patch.categoryId !== undefined) pushField("category_id", patch.categoryId);
  if (patch.name !== undefined) pushField("name", patch.name);
  if (patch.slug !== undefined && patch.slug !== "") pushField("slug", patch.slug);
  if (patch.shortDescription !== undefined) {
    pushField("short_description", patch.shortDescription);
  }
  if (patch.description !== undefined) pushField("description", patch.description);
  if (patch.priceCents !== undefined) pushField("price_cents", patch.priceCents);
  if (patch.stockQuantity !== undefined) pushField("stock_quantity", patch.stockQuantity);
  if (patch.imageUrl !== undefined) pushField("image_url", patch.imageUrl);
  if (patch.isActive !== undefined) pushField("is_active", patch.isActive);
  if (patch.isFeatured !== undefined) pushField("is_featured", patch.isFeatured);
  if (patch.volumeLabel !== undefined) pushField("volume_label", patch.volumeLabel);

  if (assignments.length === 0) {
    const existing = await findAdminProductById(id);
    if (!existing) throw new NotFoundError("Product not found.");
    return existing;
  }

  params.push(id);
  const idIdx = params.length;

  try {
    const { rows } = await dbQuery<{ id: number }>(
      `
      UPDATE products
      SET ${assignments.join(", ")}
      WHERE id = $${idIdx} AND deleted_at IS NULL
      RETURNING id;
      `,
      params,
    );

    if (rows.length === 0) {
      throw new NotFoundError("Product not found.");
    }

    const updated = await findAdminProductById(id);
    if (!updated) {
      throw new NotFoundError("Product not found.");
    }
    return updated;
  } catch (error) {
    if (isPgUniqueViolation(error)) {
      throw new ConflictError("Another beverage already uses this slug.");
    }
    if (isPgForeignKeyViolation(error)) {
      throw new NotFoundError("Selected category does not exist.");
    }
    throw error;
  }
}

export async function softDeleteAdminProductRecord(
  id: number,
): Promise<{ slug: string; imageUrl: string }> {
  const { rows } = await dbQuery<{ slug: string; image_url: string }>(
    `
    UPDATE products
    SET deleted_at = NOW(), is_active = FALSE, is_featured = FALSE
    WHERE id = $1 AND deleted_at IS NULL
    RETURNING slug, image_url;
    `,
    [id],
  );

  const row = rows[0];
  if (!row) {
    throw new NotFoundError("Product not found.");
  }

  return { slug: row.slug, imageUrl: row.image_url };
}

export async function listAdminCategories(): Promise<CategoryDTO[]> {
  const { rows } = await dbQuery<AdminCategoryRow>(`
    SELECT
      c.id,
      c.name,
      c.slug,
      c.description,
      c.image_url,
      c.sort_order,
      COUNT(p.id) FILTER (WHERE p.deleted_at IS NULL)::text AS product_count
    FROM categories c
    LEFT JOIN products p ON p.category_id = c.id
    GROUP BY c.id
    ORDER BY c.sort_order ASC, c.name ASC;
  `);

  return rows.map(mapCategory);
}

export async function findAdminCategoryById(id: number): Promise<CategoryDTO | null> {
  const { rows } = await dbQuery<AdminCategoryRow>(
    `
    SELECT
      c.id,
      c.name,
      c.slug,
      c.description,
      c.image_url,
      c.sort_order,
      COUNT(p.id) FILTER (WHERE p.deleted_at IS NULL)::text AS product_count
    FROM categories c
    LEFT JOIN products p ON p.category_id = c.id
    WHERE c.id = $1
    GROUP BY c.id
    LIMIT 1;
    `,
    [id],
  );
  const row = rows[0];
  return row ? mapCategory(row) : null;
}

export async function insertAdminCategory(
  input: AdminCategoryCreateInput & { slug: string },
): Promise<CategoryDTO> {
  try {
    const { rows } = await dbQuery<{ id: number }>(
      `
      INSERT INTO categories (name, slug, description, image_url, sort_order)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING id;
      `,
      [input.name, input.slug, input.description, input.imageUrl, input.sortOrder],
    );
    const createdId = rows[0]?.id;
    if (!createdId) throw new Error("Category insert did not return an ID.");
    const category = await findAdminCategoryById(createdId);
    if (!category) throw new Error("Created category could not be reloaded.");
    return category;
  } catch (error) {
    if (isPgUniqueViolation(error)) {
      throw new ConflictError("A category with this slug already exists.");
    }
    throw error;
  }
}

export async function updateAdminCategoryRecord(
  id: number,
  patch: AdminCategoryUpdateInput,
): Promise<CategoryDTO> {
  const assignments: string[] = [];
  const params: unknown[] = [];

  const pushField = (col: string, val: unknown) => {
    params.push(val);
    assignments.push(`${col} = $${params.length}`);
  };

  if (patch.name !== undefined) pushField("name", patch.name);
  if (patch.slug !== undefined && patch.slug !== "") pushField("slug", patch.slug);
  if (patch.description !== undefined) pushField("description", patch.description);
  if (patch.imageUrl !== undefined) pushField("image_url", patch.imageUrl);
  if (patch.sortOrder !== undefined) pushField("sort_order", patch.sortOrder);

  if (assignments.length === 0) {
    const existing = await findAdminCategoryById(id);
    if (!existing) throw new NotFoundError("Category not found.");
    return existing;
  }

  params.push(id);
  try {
    const { rows } = await dbQuery<{ id: number }>(
      `
      UPDATE categories
      SET ${assignments.join(", ")}
      WHERE id = $${params.length}
      RETURNING id;
      `,
      params,
    );

    if (rows.length === 0) {
      throw new NotFoundError("Category not found.");
    }

    const updated = await findAdminCategoryById(id);
    if (!updated) throw new NotFoundError("Category not found.");
    return updated;
  } catch (error) {
    if (isPgUniqueViolation(error)) {
      throw new ConflictError("Another category already uses this slug.");
    }
    throw error;
  }
}

export async function deleteAdminCategoryRecord(id: number): Promise<{ imageUrl: string }> {
  const { rows: refRows } = await dbQuery<{ count: string }>(
    `SELECT COUNT(*)::text AS count FROM products WHERE category_id = $1;`,
    [id],
  );
  if (Number(refRows[0]?.count ?? 0) > 0) {
    throw new ConflictError(
      "Cannot delete this category because one or more beverages (including archived items) reference it.",
    );
  }

  const { rows } = await dbQuery<{ image_url: string }>(
    `DELETE FROM categories WHERE id = $1 RETURNING image_url;`,
    [id],
  );
  const row = rows[0];
  if (!row) {
    throw new NotFoundError("Category not found.");
  }
  return { imageUrl: row.image_url };
}
