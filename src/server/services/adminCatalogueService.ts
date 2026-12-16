import { revalidatePath, revalidateTag } from "next/cache";
import {
  deleteAdminCategoryRecord,
  findAdminCategoryById,
  findAdminProductById,
  insertAdminCategory,
  insertAdminProduct,
  listAdminCategories,
  listAdminProducts,
  softDeleteAdminProductRecord,
  updateAdminCategoryRecord,
  updateAdminProductRecord,
} from "@/server/repositories/adminCatalogueRepository";
import {
  slugifyLabel,
  type AdminCategoryCreateInput,
  type AdminCategoryUpdateInput,
  type AdminProductCreateInput,
  type AdminProductUpdateInput,
} from "@/lib/validators/admin";
import { NotFoundError, ValidationError } from "@/server/errors/AppError";
import {
  extractManagedMediaKey,
  storageService,
} from "@/server/storage/storageService";
import type { CategoryDTO, ProductDTO } from "@/types/catalogue";

function revalidateStorefrontCatalogue(slugs: string[] = []) {
  revalidateTag("products");
  revalidateTag("categories");
  revalidatePath("/");
  revalidatePath("/shop");
  for (const slug of slugs) {
    if (slug) {
      revalidatePath(`/products/${slug}`);
    }
  }
}

async function cleanupUnusedMedia(previousUrl: string, nextUrl?: string): Promise<void> {
  const prevKey = extractManagedMediaKey(previousUrl);
  if (!prevKey) return;
  const nextKey = nextUrl ? extractManagedMediaKey(nextUrl) : null;
  if (nextKey && nextKey === prevKey) return;

  try {
    await storageService.deleteObject(prevKey);
  } catch (err) {
    console.warn("[AdminCatalogueService] Failed to delete replaced media object:", err);
  }
}

export async function getAdminProductsList(filters: {
  q?: string;
  categoryId?: number;
  status?: "all" | "active" | "inactive" | "low_stock";
}): Promise<ProductDTO[]> {
  return listAdminProducts(filters);
}

export async function getAdminProduct(id: number): Promise<ProductDTO> {
  const product = await findAdminProductById(id);
  if (!product) {
    throw new NotFoundError("Product not found.");
  }
  return product;
}

export async function createAdminProduct(
  input: AdminProductCreateInput,
): Promise<ProductDTO> {
  const resolvedSlug = input.slug?.trim() || slugifyLabel(input.name);
  if (!resolvedSlug || resolvedSlug.length < 2) {
    throw new ValidationError("Could not derive a valid URL slug from the product name.");
  }

  const created = await insertAdminProduct({
    ...input,
    slug: resolvedSlug,
  });

  revalidateStorefrontCatalogue([created.slug]);
  return created;
}

export async function updateAdminProduct(
  id: number,
  patch: AdminProductUpdateInput,
): Promise<ProductDTO> {
  const existing = await findAdminProductById(id);
  if (!existing) {
    throw new NotFoundError("Product not found.");
  }

  const nextPatch: AdminProductUpdateInput = { ...patch };
  if (patch.slug !== undefined && patch.slug.trim() === "" && patch.name) {
    nextPatch.slug = slugifyLabel(patch.name);
  }

  const updated = await updateAdminProductRecord(id, nextPatch);

  if (patch.imageUrl && patch.imageUrl !== existing.imageUrl) {
    await cleanupUnusedMedia(existing.imageUrl, updated.imageUrl);
  }

  revalidateStorefrontCatalogue([existing.slug, updated.slug]);
  return updated;
}

export async function deleteAdminProduct(id: number): Promise<{ id: number; slug: string }> {
  const deleted = await softDeleteAdminProductRecord(id);
  await cleanupUnusedMedia(deleted.imageUrl);
  revalidateStorefrontCatalogue([deleted.slug]);
  return { id, slug: deleted.slug };
}

export async function getAdminCategoriesList(): Promise<CategoryDTO[]> {
  return listAdminCategories();
}

export async function createAdminCategory(
  input: AdminCategoryCreateInput,
): Promise<CategoryDTO> {
  const resolvedSlug = input.slug?.trim() || slugifyLabel(input.name);
  if (!resolvedSlug || resolvedSlug.length < 2) {
    throw new ValidationError("Could not derive a valid URL slug from the category name.");
  }

  const created = await insertAdminCategory({
    ...input,
    slug: resolvedSlug,
  });

  revalidateStorefrontCatalogue();
  return created;
}

export async function updateAdminCategory(
  id: number,
  patch: AdminCategoryUpdateInput,
): Promise<CategoryDTO> {
  const existing = await findAdminCategoryById(id);
  if (!existing) {
    throw new NotFoundError("Category not found.");
  }

  const nextPatch: AdminCategoryUpdateInput = { ...patch };
  if (patch.slug !== undefined && patch.slug.trim() === "" && patch.name) {
    nextPatch.slug = slugifyLabel(patch.name);
  }

  const updated = await updateAdminCategoryRecord(id, nextPatch);

  if (patch.imageUrl && patch.imageUrl !== existing.imageUrl) {
    await cleanupUnusedMedia(existing.imageUrl, updated.imageUrl);
  }

  revalidateStorefrontCatalogue();
  return updated;
}

export async function deleteAdminCategory(id: number): Promise<{ id: number }> {
  const deleted = await deleteAdminCategoryRecord(id);
  await cleanupUnusedMedia(deleted.imageUrl);
  revalidateStorefrontCatalogue();
  return { id };
}
