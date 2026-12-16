"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import { Plus, Pencil, Trash2, X, AlertCircle } from "lucide-react";
import type { CategoryDTO } from "@/types/catalogue";
import { adminCategoryCreateSchema, slugifyLabel } from "@/lib/validators/admin";
import { ImageUploaderField } from "@/components/admin/ImageUploaderField";

interface CategoriesManagerProps {
  initialCategories: CategoryDTO[];
  storageConfigured: boolean;
}

interface CategoryFormState {
  id: number | null;
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  sortOrder: string;
}

const EMPTY_FORM: CategoryFormState = {
  id: null,
  name: "",
  slug: "",
  description: "",
  imageUrl: "/assets/categories/botanical-elixirs.jpg",
  sortOrder: "0",
};

export function CategoriesManager({
  initialCategories,
  storageConfigured,
}: CategoriesManagerProps) {
  const [categories, setCategories] = useState<CategoryDTO[]>(initialCategories);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<CategoryFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<CategoryDTO | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [bannerError, setBannerError] = useState<string | null>(null);

  function openCreate() {
    setForm(EMPTY_FORM);
    setFormError(null);
    setModalOpen(true);
  }

  function openEdit(cat: CategoryDTO) {
    setForm({
      id: cat.id,
      name: cat.name,
      slug: cat.slug,
      description: cat.description,
      imageUrl: cat.imageUrl,
      sortOrder: String(cat.sortOrder),
    });
    setFormError(null);
    setModalOpen(true);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setFormError(null);

    const candidate = {
      name: form.name,
      slug: form.slug.trim() || slugifyLabel(form.name),
      description: form.description,
      imageUrl: form.imageUrl,
      sortOrder: Number(form.sortOrder),
    };

    const parsed = adminCategoryCreateSchema.safeParse(candidate);
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? "Check category fields.");
      return;
    }

    setSaving(true);
    try {
      const isEdit = form.id !== null;
      const endpoint = isEdit
        ? `/api/admin/categories/${form.id}`
        : "/api/admin/categories";
      const response = await fetch(endpoint, {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });

      const payload = (await response.json()) as {
        success?: boolean;
        data?: CategoryDTO;
        error?: { message?: string };
      };

      if (!response.ok || !payload.success || !payload.data) {
        setFormError(payload.error?.message ?? "Could not save category.");
        return;
      }

      const saved = payload.data;
      setCategories((prev) => {
        const next = isEdit
          ? prev.map((c) => (c.id === saved.id ? saved : c))
          : [...prev, saved];
        return [...next].sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
      });
      setModalOpen(false);
    } catch {
      setFormError("Network error while saving category.");
    } finally {
      setSaving(false);
    }
  }

  async function handleConfirmDelete() {
    if (!confirmDelete) return;
    setDeleting(true);
    setBannerError(null);
    try {
      const response = await fetch(`/api/admin/categories/${confirmDelete.id}`, {
        method: "DELETE",
      });
      const payload = (await response.json()) as {
        success?: boolean;
        error?: { message?: string };
      };
      if (!response.ok || !payload.success) {
        setBannerError(payload.error?.message ?? "Could not delete category.");
        setConfirmDelete(null);
        return;
      }
      setCategories((prev) => prev.filter((c) => c.id !== confirmDelete.id));
      setConfirmDelete(null);
    } catch {
      setBannerError("Network error while deleting category.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-gold/20 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-soft-grey">
            Collection Taxonomy
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-cream sm:text-4xl">
            Categories
          </h1>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-full bg-gold px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-charcoal transition-colors hover:bg-cream"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add Category</span>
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

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
        {categories.map((cat) => (
          <div key={cat.id} className="glass-surface flex flex-col justify-between rounded-xl p-5">
            <div>
              <div className="relative aspect-[16/9] w-full overflow-hidden rounded-lg border border-gold/20 bg-warm-black">
                <Image
                  src={cat.imageUrl}
                  alt={cat.name}
                  fill
                  sizes="(max-width: 768px) 100vw, 33vw"
                  className="object-cover"
                  unoptimized={cat.imageUrl.startsWith("/api/media/")}
                />
              </div>

              <div className="mt-4 flex items-baseline justify-between gap-2">
                <h2 className="font-display text-2xl font-semibold text-cream">{cat.name}</h2>
                <span className="text-xs text-soft-grey tabular-nums">
                  Order #{cat.sortOrder}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-gold">/{cat.slug}</p>
              {cat.description && (
                <p className="mt-2 text-xs leading-relaxed text-soft-grey">
                  {cat.description}
                </p>
              )}
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-gold/15 pt-3">
              <span className="text-xs text-soft-grey tabular-nums">
                {cat.productCount} beverage(s)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openEdit(cat)}
                  aria-label={`Edit ${cat.name}`}
                  className="rounded-sm border border-gold/25 p-1.5 text-cream hover:border-gold hover:text-gold"
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(cat)}
                  aria-label={`Delete ${cat.name}`}
                  className="rounded-sm border border-gold/25 p-1.5 text-amber-200 hover:border-amber-300"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {confirmDelete && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/80 p-4 backdrop-blur-sm"
        >
          <div className="glass-panel w-full max-w-md rounded-2xl p-6">
            <h2 className="font-display text-2xl font-semibold text-cream">
              Delete Category?
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-soft-grey">
              Confirm deletion of <strong className="text-cream">{confirmDelete.name}</strong>.
              Categories still linked to any beverage cannot be deleted.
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
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="rounded-full bg-amber-300 px-5 py-2 text-xs font-semibold text-charcoal hover:bg-amber-200 disabled:opacity-60"
              >
                {deleting ? "Deleting..." : "Confirm Delete"}
              </button>
            </div>
          </div>
        </div>
      )}

      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-charcoal/85 p-4 backdrop-blur-sm"
        >
          <div className="glass-panel my-8 w-full max-w-xl rounded-2xl p-6 sm:p-8">
            <div className="flex items-center justify-between border-b border-gold/20 pb-4">
              <h2 className="font-display text-2xl font-semibold text-cream">
                {form.id === null ? "Add Category" : "Edit Category"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close category dialog"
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

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="cat-name" className="block text-xs font-medium text-cream">
                    Category Name
                  </label>
                  <input
                    id="cat-name"
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                    className="mt-1.5 w-full rounded-sm border border-gold/25 bg-charcoal/80 px-3 py-2.5 text-xs text-cream focus:border-gold focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="cat-slug" className="block text-xs font-medium text-cream">
                    URL Slug (auto if blank)
                  </label>
                  <input
                    id="cat-slug"
                    type="text"
                    value={form.slug}
                    onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))}
                    placeholder={slugifyLabel(form.name) || "botanical-elixirs"}
                    className="mt-1.5 w-full rounded-sm border border-gold/25 bg-charcoal/80 px-3 py-2.5 text-xs text-cream focus:border-gold focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="cat-sort" className="block text-xs font-medium text-cream">
                  Display Sort Order
                </label>
                <input
                  id="cat-sort"
                  type="number"
                  min="0"
                  value={form.sortOrder}
                  onChange={(e) => setForm((f) => ({ ...f, sortOrder: e.target.value }))}
                  className="mt-1.5 w-32 rounded-sm border border-gold/25 bg-charcoal/80 px-3 py-2.5 text-xs text-cream tabular-nums focus:border-gold focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="cat-desc" className="block text-xs font-medium text-cream">
                  Description
                </label>
                <textarea
                  id="cat-desc"
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  className="mt-1.5 w-full rounded-sm border border-gold/25 bg-charcoal/80 px-3 py-2.5 text-xs text-cream focus:border-gold focus:outline-none"
                />
              </div>

              <ImageUploaderField
                folder="categories"
                value={form.imageUrl}
                onChange={(url) => setForm((f) => ({ ...f, imageUrl: url }))}
                storageConfigured={storageConfigured}
                label="Category Cover Photo"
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
                  {saving ? "Saving..." : "Save Category"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
