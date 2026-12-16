"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";
import type { CategoryDTO } from "@/types/catalogue";
import type { ProductSort } from "@/lib/validators/catalogue";

interface CatalogueControlsProps {
  categories: CategoryDTO[];
  activeCategory: string;
  activeQuery: string;
  activeSort: ProductSort;
  totalResults: number;
}

export function CatalogueControls({
  categories,
  activeCategory,
  activeQuery,
  activeSort,
  totalResults,
}: CatalogueControlsProps) {
  const router = useRouter();
  const [searchValue, setSearchValue] = useState(activeQuery);

  function pushParams(overrides: {
    q?: string;
    category?: string;
    sort?: ProductSort;
    page?: number;
  }) {
    const params = new URLSearchParams();
    const nextQ = overrides.q !== undefined ? overrides.q : activeQuery;
    const nextCategory =
      overrides.category !== undefined ? overrides.category : activeCategory;
    const nextSort = overrides.sort !== undefined ? overrides.sort : activeSort;
    const nextPage = overrides.page !== undefined ? overrides.page : 1;

    if (nextQ.trim()) params.set("q", nextQ.trim());
    if (nextCategory) params.set("category", nextCategory);
    if (nextSort && nextSort !== "featured") params.set("sort", nextSort);
    if (nextPage > 1) params.set("page", String(nextPage));

    const queryString = params.toString();
    router.push(queryString ? `/shop?${queryString}` : "/shop");
  }

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    pushParams({ q: searchValue, page: 1 });
  }

  function handleClearAll() {
    setSearchValue("");
    router.push("/shop");
  }

  return (
    <div className="space-y-6">
      <div className="glass-surface rounded-2xl p-4 sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          {/* Search Form */}
          <form onSubmit={handleSearchSubmit} className="relative flex-1 max-w-xl">
            <label htmlFor="catalogue-search" className="sr-only">
              Search beverages
            </label>
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-soft-grey"
              aria-hidden="true"
            />
            <input
              id="catalogue-search"
              type="search"
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              placeholder="Search botanicals, tonics, teas, cold brew..."
              className="w-full rounded-full border border-gold/25 bg-charcoal/80 py-2.5 pl-10 pr-24 text-sm text-cream placeholder:text-soft-grey/70 focus:border-gold focus:outline-none"
            />
            <button
              type="submit"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-full bg-gold px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-charcoal transition-colors hover:bg-cream"
            >
              Search
            </button>
          </form>

          {/* Sort & Result Count */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="text-xs text-soft-grey tabular-nums">
              {totalResults} {totalResults === 1 ? "beverage" : "beverages"}
            </p>

            <div className="flex items-center gap-2">
              <label htmlFor="catalogue-sort" className="text-xs text-soft-grey">
                Sort by
              </label>
              <select
                id="catalogue-sort"
                value={activeSort}
                onChange={(e) =>
                  pushParams({ sort: e.target.value as ProductSort, page: 1 })
                }
                className="rounded-full border border-gold/25 bg-charcoal px-4 py-2 text-xs font-medium text-cream focus:border-gold focus:outline-none"
              >
                <option value="featured">Featured</option>
                <option value="newest">Newest</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="name_asc">Name: A to Z</option>
              </select>
            </div>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div
          role="group"
          aria-label="Filter by category"
          className="mt-4 flex flex-wrap items-center gap-2 border-t border-gold/15 pt-4"
        >
          <button
            type="button"
            onClick={() => pushParams({ category: "", page: 1 })}
            className={`rounded-full px-4 py-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
              activeCategory === ""
                ? "bg-gold text-charcoal font-semibold"
                : "border border-gold/25 bg-charcoal/60 text-cream hover:border-gold"
            }`}
          >
            All Collections
          </button>

          {categories.map((cat) => {
            const isSelected = activeCategory === cat.slug;
            return (
              <button
                key={cat.slug}
                type="button"
                onClick={() => pushParams({ category: cat.slug, page: 1 })}
                className={`rounded-full px-4 py-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  isSelected
                    ? "bg-gold text-charcoal font-semibold"
                    : "border border-gold/25 bg-charcoal/60 text-cream hover:border-gold"
                }`}
              >
                {cat.name}
              </button>
            );
          })}

          {(activeCategory !== "" || activeQuery !== "") && (
            <button
              type="button"
              onClick={handleClearAll}
              className="ml-auto inline-flex items-center gap-1 text-xs text-soft-grey underline decoration-gold/50 underline-offset-4 hover:text-cream"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
