"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import { Plus, Search, Pencil, Trash2, X, AlertCircle } from "lucide-react";
import type { CategoryDTO, ProductDTO } from "@/types/catalogue";
import { formatPrice } from "@/lib/format";
import { adminProductCreateSchema, slugifyLabel } from "@/lib/validators/admin";
import { ImageUploaderField } from "@/components/admin/ImageUploaderField";

interface ProductsManagerProps {
  initialProducts: ProductDTO[];
  categories: CategoryDTO[];
  storageConfigured: boolean;
}

interface ProductFormState {
  id: number | null;
  categoryId: number;
  name: string;
  slug: string;
  shortDescription: string;
  description: string;
  priceKes: string;
  stockQuantity: string;
  volumeLabel: string;
  imageUrl: string;
  isActive: boolean;
  isFeatured: boolean;
}

function createEmptyForm(categories: CategoryDTO[]): ProductFormState {
  return {
    id: null,
    categoryId: categories[0]?.id ?? 1,
    name: "",
    slug: "",
    shortDescription: "",
    description: "",
    priceKes: "1200",
    stockQuantity: "24",
    volumeLabel: "750ml",
    imageUrl: "/assets/beverages/image1.jpeg",
    isActive: true,
    isFeatured: false,
  };
}

export function ProductsManager({
  initialProducts,
  categories,
  storageConfigured,
}: ProductsManagerProps) {
  const [products, setProducts] = useState<ProductDTO[]>(initialProducts);
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<ProductFormState>(() => createEmptyForm(categories));
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<ProductDTO | null>(null);
  const [bannerError, setBannerError] = useState<string | null>(null);

  const filteredProducts = products.filter((p) => {
    if (categoryFilter !== "all" && String(p.categoryId) !== categoryFilter) {
      return false;
    }
    if (statusFilter === "active" && !p.isActive) return false;
    if (statusFilter === "inactive" && p.isActive) return false;
    if (statusFilter === "low_stock" && p.stockQuantity > 10) return false;
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      if (
        !p.name.toLowerCase().includes(q) &&
        !p.slug.toLowerCase().includes(q) &&
        !p.categoryName.toLowerCase().includes(q)
      ) {
        return false;
      }
    }
    return true;
  });

  function openCreateModal() {
    setForm(createEmptyForm(categories));
    setFormError(null);
    setModalOpen(true);
  }

  function openEditModal(product: ProductDTO) {
    setForm({
      id: product.id,
      categoryId: product.categoryId,
      name: product.name,
      slug: product.slug,
      shortDescription: product.shortDescription,
      description: product.description,
      priceKes: (product.priceCents / 100).toFixed(2).replace(/\.00$/, ""),
      stockQuantity: String(product.stockQuantity),
      volumeLabel: product.volumeLabel,
      imageUrl: product.imageUrl,
      isActive: product.isActive,
      isFeatured: product.isFeatured,
    });
    setFormError(null);
    setModalOpen(true);
  }

  async function handleSaveProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setFormError(null);

    const parsedKes = Number(form.priceKes);
    if (!Number.isFinite(parsedKes) || parsedKes < 0) {
      setFormError("Enter a valid non-negative price in KES.");
      return;
    }

    const payloadCandidate = {
      categoryId: form.categoryId,
      name: form.name,
      slug: form.slug.trim() || slugifyLabel(form.name),
      shortDescription: form.shortDescription,
      description: form.description,
      priceCents: Math.round(parsedKes * 100),
      stockQuantity: Number(form.stockQuantity),
      volumeLabel: form.volumeLabel,
      imageUrl: form.imageUrl,
      isActive: form.isActive,
      isFeatured: form.isFeatured,
    };

    const validated = adminProductCreateSchema.safeParse(payloadCandidate);
    if (!validated.success) {
      setFormError(
        validated.error.issues[0]?.message ?? "Please check the highlighted product fields.",
      );
      return;
    }

    setSaving(true);
    try {
      const isEdit = form.id !== null;
      const endpoint = isEdit ? `/api/admin/products/${form.id}` : "/api/admin/products";
      const response = await fetch(endpoint, {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated.data),
      });

      const payload = (await response.json()) as {
        success?: boolean;
        data?: ProductDTO;
        error?: { message?: string };
      };

      if (!response.ok || !payload.success || !payload.data) {
        setFormError(payload.error?.message ?? "Could not save beverage.");
        return;
      }

      const saved = payload.data;
      setProducts((prev) =>
        isEdit ? prev.map((p) => (p.id === saved.id ? saved : p)) : [saved, ...prev],
      );
      setModalOpen(false);
    } catch {
      setFormError("Network error while saving beverage.");
    } finally {
      setSaving(false);
    }
  }

  async function handleQuickPatch(
    product: ProductDTO,
    patch: Partial<Pick<ProductDTO, "isActive" | "isFeatured" | "stockQuantity">>,
  ) {
    setBusyId(product.id);
    setBannerError(null);
    try {
      const response = await fetch(`/api/admin/products/${product.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const payload = (await response.json()) as {
        success?: boolean;
        data?: ProductDTO;
        error?: { message?: string };
      };
      if (!response.ok || !payload.success || !payload.data) {
        setBannerError(payload.error?.message ?? "Could not update product.");
        return;
      }
      const updated = payload.data;
      setProducts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    } catch {
      setBannerError("Network error while updating product.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleConfirmDelete() {
    if (!confirmDelete) return;
    setBusyId(confirmDelete.id);
    setBannerError(null);
    try {
      const response = await fetch(`/api/admin/products/${confirmDelete.id}`, {
        method: "DELETE",
      });
      const payload = (await response.json()) as {
        success?: boolean;
        error?: { message?: string };
      };
      if (!response.ok || !payload.success) {
        setBannerError(payload.error?.message ?? "Could not delete beverage.");
        return;
      }
      setProducts((prev) => prev.filter((p) => p.id !== confirmDelete.id));
      setConfirmDelete(null);
    } catch {
      setBannerError("Network error while deleting beverage.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-gold/20 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-soft-grey">
            Catalogue Management
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-cream sm:text-4xl">
            Beverage Inventory
          </h1>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 rounded-full bg-gold px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-charcoal transition-colors hover:bg-cream"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add Beverage</span>
        </button>
      </div>

      {bannerError && (
        <div
          role="alert"
          className="flex items-center gap-2.5 rounded-xl border border-amber-300/40 bg-warm-black p-4 text-xs text-amber-200"
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{bannerError}</span>
        </div>
      )}

      {/* Filters */}
      <div className="glass-surface grid grid-cols-1 gap-4 rounded-xl p-4 sm:grid-cols-4">
        <div className="relative sm:col-span-2">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-soft-grey"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by beverage name, slug, or category..."
            aria-label="Search beverages"
            className="w-full rounded-sm border border-gold/25 bg-charcoal/80 py-2.5 pl-10 pr-4 text-xs text-cream placeholder:text-soft-grey/60 focus:border-gold focus:outline-none"
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          aria-label="Filter by category"
          className="rounded-sm border border-gold/25 bg-charcoal/80 px-3 py-2.5 text-xs text-cream focus:border-gold focus:outline-none"
        >
          <option value="all">All Categories</option>
          {categories.map((cat) => (
            <option key={cat.id} value={String(cat.id)}>
              {cat.name}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter by status"
          className="rounded-sm border border-gold/25 bg-charcoal/80 px-3 py-2.5 text-xs text-cream focus:border-gold focus:outline-none"
        >
          <option value="all">All Statuses</option>
          <option value="active">Active Only</option>
          <option value="inactive">Hidden / Inactive</option>
          <option value="low_stock">Low Stock (&le; 10)</option>
        </select>
      </div>

      {/* Product Table */}
      <div className="glass-surface overflow-hidden rounded-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-gold/20 bg-warm-black/60 text-xs uppercase text-soft-grey">
              <tr>
                <th className="px-4 py-3 font-medium">Beverage</th>
                <th className="px-4 py-3 font-medium">Category</th>
                <th className="px-4 py-3 text-right font-medium">Price</th>
                <th className="px-4 py-3 text-center font-medium">Stock</th>
                <th className="px-4 py-3 text-center font-medium">Visible</th>
                <th className="px-4 py-3 text-center font-medium">Featured</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gold/10">
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-sm text-soft-grey">
                    No beverages match your current filters.
                  </td>
                </tr>
              ) : (
                filteredProducts.map((product) => {
                  const isBusy = busyId === product.id;
                  return (
                    <tr key={product.id} className="hover:bg-warm-black/40">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="relative h-12 w-16 shrink-0 overflow-hidden rounded-lg border border-gold/20 bg-warm-black">
                            <Image
                              src={product.imageUrl}
                              alt={product.name}
                              fill
                              sizes="64px"
                              className="object-cover"
                              unoptimized={product.imageUrl.startsWith("/api/media/")}
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-medium text-cream">{product.name}</p>
                            <p className="truncate text-xs text-soft-grey">
                              {product.volumeLabel} · /{product.slug}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3 text-xs text-soft-grey">
                        {product.categoryName}
                      </td>

                      <td className="px-4 py-3 text-right font-medium text-cream tabular-nums">
                        {formatPrice(product.priceCents, product.currency)}
                      </td>

                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            disabled={isBusy || product.stockQuantity <= 0}
                            onClick={() =>
                              handleQuickPatch(product, {
                                stockQuantity: Math.max(0, product.stockQuantity - 1),
                              })
                            }
                            aria-label={`Decrease stock for ${product.name}`}
                            className="h-6 w-6 rounded-sm border border-gold/25 text-xs text-cream hover:border-gold disabled:opacity-40"
                          >
                            -
                          </button>
                          <span
                            className={`w-9 text-center text-xs font-semibold tabular-nums ${
                              product.stockQuantity <= 10 ? "text-amber-300" : "text-cream"
                            }`}
                          >
                            {product.stockQuantity}
                          </span>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              handleQuickPatch(product, {
                                stockQuantity: product.stockQuantity + 1,
                              })
                            }
                            aria-label={`Increase stock for ${product.name}`}
                            className="h-6 w-6 rounded-sm border border-gold/25 text-xs text-cream hover:border-gold disabled:opacity-40"
                          >
                            +
                          </button>
                        </div>
                      </td>

                      <td className="px-4 py-3 text-center">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            handleQuickPatch(product, { isActive: !product.isActive })
                          }
                          className={`rounded-sm border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                            product.isActive
                              ? "border-gold/50 bg-gold/15 text-gold"
                              : "border-gold/20 bg-warm-black text-soft-grey"
                          }`}
                        >
                          {product.isActive ? "Active" : "Hidden"}
                        </button>
                      </td>

                      <td className="px-4 py-3 text-center">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            handleQuickPatch(product, { isFeatured: !product.isFeatured })
                          }
                          className={`rounded-sm border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                            product.isFeatured
                              ? "border-gold bg-gold text-charcoal"
                              : "border-gold/20 bg-warm-black text-soft-grey"
                          }`}
                        >
                          {product.isFeatured ? "Featured" : "Standard"}
                        </button>
                      </td>

                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEditModal(product)}
                            aria-label={`Edit ${product.name}`}
                            className="rounded-sm border border-gold/25 p-1.5 text-cream hover:border-gold hover:text-gold"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDelete(product)}
                            aria-label={`Delete ${product.name}`}
                            className="rounded-sm border border-gold/25 p-1.5 text-amber-200 hover:border-amber-300"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Inline Delete Confirmation Dialog */}
      {confirmDelete && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-product-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/80 p-4 backdrop-blur-sm"
        >
          <div className="glass-panel w-full max-w-md rounded-2xl p-6">
            <h2 id="delete-product-title" className="font-display text-2xl font-semibold text-cream">
              Archive Beverage?
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-soft-grey">
              <strong className="text-cream">{confirmDelete.name}</strong> will be removed from the
              public storefront and admin active list. Past order records remain intact for audit
              history.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="rounded-full border border-gold/30 px-4 py-2 text-xs font-medium text-cream hover:border-gold"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyId === confirmDelete.id}
                onClick={handleConfirmDelete}
                className="rounded-full bg-amber-300 px-5 py-2 text-xs font-semibold text-charcoal hover:bg-amber-200 disabled:opacity-60"
              >
                {busyId === confirmDelete.id ? "Archiving..." : "Confirm Archive"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="product-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-charcoal/85 p-4 backdrop-blur-sm"
        >
          <div className="glass-panel my-8 w-full max-w-2xl rounded-2xl p-6 sm:p-8">
            <div className="flex items-center justify-between border-b border-gold/20 pb-4">
              <h2 id="product-modal-title" className="font-display text-2xl font-semibold text-cream">
                {form.id === null ? "Add New Beverage" : "Edit Beverage"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close product dialog"
                className="rounded-sm border border-gold/25 p-1.5 text-soft-grey hover:text-cream"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {formError && (
              <div
                role="alert"
                className="mt-4 flex items-center gap-2 rounded-xl border border-amber-300/40 bg-warm-black p-3.5 text-xs text-amber-200"
              >
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSaveProduct} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="prod-name" className="block text-xs font-medium text-cream">
                    Beverage Name
                  </label>
                  <input
                    id="prod-name"
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                    className="mt-1.5 w-full rounded-sm border border-gold/25 bg-charcoal/80 px-3 py-2.5 text-xs text-cream focus:border-gold focus:outline-none"
                    placeholder="e.g. Aurelia Zero-Proof Reserve"
                  />
                </div>

                <div>
                  <label htmlFor="prod-slug" className="block text-xs font-medium text-cream">
                    URL Slug (auto if blank)
                  </label>
                  <input
                    id="prod-slug"
                    type="text"
                    value={form.slug}
                    onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))}
                    className="mt-1.5 w-full rounded-sm border border-gold/25 bg-charcoal/80 px-3 py-2.5 text-xs text-cream focus:border-gold focus:outline-none"
                    placeholder={slugifyLabel(form.name) || "aurelia-zero-proof-reserve"}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                <div className="sm:col-span-2">
                  <label htmlFor="prod-category" className="block text-xs font-medium text-cream">
                    Category
                  </label>
                  <select
                    id="prod-category"
                    value={form.categoryId}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, categoryId: Number(e.target.value) }))
                    }
                    className="mt-1.5 w-full rounded-sm border border-gold/25 bg-charcoal/80 px-3 py-2.5 text-xs text-cream focus:border-gold focus:outline-none"
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="prod-price" className="block text-xs font-medium text-cream">
                    Price (KES)
                  </label>
                  <input
                    id="prod-price"
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={form.priceKes}
                    onChange={(e) => setForm((f) => ({ ...f, priceKes: e.target.value }))}
                    className="mt-1.5 w-full rounded-sm border border-gold/25 bg-charcoal/80 px-3 py-2.5 text-xs text-cream tabular-nums focus:border-gold focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="prod-stock" className="block text-xs font-medium text-cream">
                    Stock Qty
                  </label>
                  <input
                    id="prod-stock"
                    type="number"
                    min="0"
                    required
                    value={form.stockQuantity}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, stockQuantity: e.target.value }))
                    }
                    className="mt-1.5 w-full rounded-sm border border-gold/25 bg-charcoal/80 px-3 py-2.5 text-xs text-cream tabular-nums focus:border-gold focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="prod-volume" className="block text-xs font-medium text-cream">
                    Volume / Pack Size
                  </label>
                  <input
                    id="prod-volume"
                    type="text"
                    required
                    value={form.volumeLabel}
                    onChange={(e) => setForm((f) => ({ ...f, volumeLabel: e.target.value }))}
                    className="mt-1.5 w-full rounded-sm border border-gold/25 bg-charcoal/80 px-3 py-2.5 text-xs text-cream focus:border-gold focus:outline-none"
                    placeholder="750ml Bottle"
                  />
                </div>

                <div className="flex items-end gap-6 pb-2">
                  <label className="inline-flex items-center gap-2 text-xs text-cream">
                    <input
                      type="checkbox"
                      checked={form.isActive}
                      onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
                      className="h-4 w-4 accent-gold"
                    />
                    <span>Active on Storefront</span>
                  </label>
                  <label className="inline-flex items-center gap-2 text-xs text-cream">
                    <input
                      type="checkbox"
                      checked={form.isFeatured}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, isFeatured: e.target.checked }))
                      }
                      className="h-4 w-4 accent-gold"
                    />
                    <span>Featured Pour</span>
                  </label>
                </div>
              </div>

              <div>
                <label htmlFor="prod-short" className="block text-xs font-medium text-cream">
                  Short Hover Tasting Note (10–200 chars)
                </label>
                <input
                  id="prod-short"
                  type="text"
                  required
                  value={form.shortDescription}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, shortDescription: e.target.value }))
                  }
                  className="mt-1.5 w-full rounded-sm border border-gold/25 bg-charcoal/80 px-3 py-2.5 text-xs text-cream focus:border-gold focus:outline-none"
                  placeholder="Crisp gentian root, blood orange zest, and dry oak spice."
                />
              </div>

              <div>
                <label htmlFor="prod-desc" className="block text-xs font-medium text-cream">
                  Full Tasting &amp; Craft Description
                </label>
                <textarea
                  id="prod-desc"
                  rows={3}
                  required
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  className="mt-1.5 w-full rounded-sm border border-gold/25 bg-charcoal/80 px-3 py-2.5 text-xs text-cream focus:border-gold focus:outline-none"
                />
              </div>

              <ImageUploaderField
                folder="products"
                value={form.imageUrl}
                onChange={(url) => setForm((f) => ({ ...f, imageUrl: url }))}
                storageConfigured={storageConfigured}
                label="Product Photo"
              />

              <div className="flex justify-end gap-3 border-t border-gold/20 pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-full border border-gold/30 px-5 py-2.5 text-xs font-medium text-cream hover:border-gold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-full bg-gold px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-charcoal hover:bg-cream disabled:opacity-60"
                >
                  {saving
                    ? "Saving..."
                    : form.id === null
                      ? "Create Beverage"
                      : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
