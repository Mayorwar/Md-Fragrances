import React, { Suspense } from "react";
import Link from "next/link";
import { ChevronRight, Search as SearchIcon, Sparkles, X } from "lucide-react";
import { ProductCard } from "@/components/storefront/ProductCard";
import { SortSelect } from "@/components/storefront/SortSelect";
import type { SeedCategory, SeedProduct } from "@/lib/seed-data";

interface ShopCatalogViewProps {
  categories: SeedCategory[];
  products: SeedProduct[];
  total: number;
  currentCategory: string;
  currentSearch: string;
  currentSort: "newest" | "price_asc" | "price_desc" | "featured";
  currentSize: string;
  minPrice?: number;
  maxPrice?: number;
  useSlugRoutes?: boolean;
}

function buildShopHref(params: {
  category?: string;
  search?: string;
  sort?: string;
  size?: string;
  minPrice?: number;
  maxPrice?: number;
  useSlugRoutes?: boolean;
}) {
  const qs = new URLSearchParams();
  const useSlug = Boolean(params.useSlugRoutes);
  const hasCategory = Boolean(params.category && params.category !== "all");
  const basePath = useSlug && hasCategory ? `/shop/${encodeURIComponent(params.category!)}` : "/shop";

  if (!useSlug && hasCategory) {
    qs.set("category", params.category!);
  }
  if (params.search?.trim()) qs.set("search", params.search.trim());
  if (params.sort && params.sort !== "newest") qs.set("sort", params.sort);
  if (params.size?.trim()) qs.set("size", params.size.trim());
  if (typeof params.minPrice === "number" && Number.isFinite(params.minPrice)) {
    qs.set("minPrice", String(params.minPrice));
  }
  if (typeof params.maxPrice === "number" && Number.isFinite(params.maxPrice)) {
    qs.set("maxPrice", String(params.maxPrice));
  }

  const query = qs.toString();
  return query ? `${basePath}?${query}` : basePath;
}

export function ShopCatalogView({
  categories,
  products,
  total,
  currentCategory,
  currentSearch,
  currentSort,
  currentSize,
  minPrice,
  maxPrice,
  useSlugRoutes = false,
}: ShopCatalogViewProps) {
  const activeCategory = categories.find(
    (c) => c.slug.toLowerCase() === currentCategory.toLowerCase()
  );

  // Collect distinct variant sizes from displayed products, merged with classic fragrance sizes
  const sizeSet = new Set<string>(["30ml", "50ml", "100ml"]);
  for (const product of products) {
    for (const variant of product.variants) {
      if (variant.value.trim()) sizeSet.add(variant.value.trim());
    }
  }
  const sizeOptions = Array.from(sizeSet).slice(0, 8);

  const hasActiveFilters = Boolean(
    currentSearch || currentSize || currentCategory !== "all" || minPrice !== undefined || maxPrice !== undefined
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-7">
      {/* Breadcrumb Navigation */}
      <nav aria-label="Breadcrumb" className="inline-flex items-center gap-1.5 text-xs text-stone-500 liquid-glass-subtle px-3.5 py-1.5 rounded-full">
        <Link href="/" className="hover:text-brand transition">
          Home
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-stone-400" />
        {activeCategory ? (
          <>
            <Link href="/shop" className="hover:text-brand transition">
              Shop
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-stone-400" />
            <span className="font-semibold text-stone-900">{activeCategory.name}</span>
          </>
        ) : (
          <span className="font-semibold text-stone-900">Shop All Fragrances</span>
        )}
      </nav>

      {/* Title & Category Pills Header */}
      <div className="liquid-glass rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-brand">
              <Sparkles className="w-3.5 h-3.5" />
              {activeCategory ? "Fragrance Collection" : "Fine Perfumery"}
            </span>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-stone-900 tracking-tight">
              {currentCategory === "all"
                ? "Signature Fragrances"
                : activeCategory?.name || "Shop Collection"}
            </h1>
            <p className="text-sm text-stone-600 max-w-2xl">
              {activeCategory?.description ||
                `Showing ${products.length} of ${total} ${total === 1 ? "fragrance" : "fragrances"}${
                  currentSearch ? ` matching "${currentSearch}"` : ""
                }.`}
            </p>
            {activeCategory?.description && (
              <p className="text-xs text-stone-500 pt-0.5">
                Showing {products.length} of {total} {total === 1 ? "item" : "items"}
                {currentSearch ? ` matching "${currentSearch}"` : ""}
              </p>
            )}
          </div>

          {/* Quick Category Tabs */}
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={buildShopHref({
                category: "all",
                search: currentSearch,
                sort: currentSort,
                size: currentSize,
                minPrice,
                maxPrice,
                useSlugRoutes,
              })}
              className={`px-4 py-2 rounded-full text-xs font-semibold transition-all duration-200 ${
                currentCategory === "all"
                  ? "liquid-glass-button text-white"
                  : "liquid-glass-pill text-stone-700 hover:text-brand"
              }`}
            >
              All Collections
            </Link>
            {categories.map((c) => {
              const isSelected = currentCategory.toLowerCase() === c.slug.toLowerCase();
              return (
                <Link
                  key={c.id}
                  href={buildShopHref({
                    category: c.slug,
                    search: currentSearch,
                    sort: currentSort,
                    size: currentSize,
                    minPrice,
                    maxPrice,
                    useSlugRoutes,
                  })}
                  className={`px-4 py-2 rounded-full text-xs font-semibold transition-all duration-200 ${
                    isSelected
                      ? "liquid-glass-button text-white"
                      : "liquid-glass-pill text-stone-700 hover:text-brand"
                  }`}
                >
                  {c.name}
                </Link>
              );
            })}
          </div>
        </div>
      </div>

      {/* Filter and Sort Toolbar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 liquid-glass rounded-2xl">
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <span className="text-xs font-bold text-stone-500 uppercase tracking-wider mr-1">
            Bottle Size:
          </span>
          <Link
            href={buildShopHref({
              category: currentCategory,
              search: currentSearch,
              sort: currentSort,
              size: "",
              minPrice,
              maxPrice,
              useSlugRoutes,
            })}
            className={`px-3 py-1.5 text-xs font-semibold rounded-full transition ${
              !currentSize
                ? "bg-stone-900 text-white shadow-sm"
                : "liquid-glass-pill text-stone-700 hover:text-brand"
            }`}
          >
            All
          </Link>
          {sizeOptions.map((size) => {
            const selected = currentSize.toLowerCase() === size.toLowerCase();
            return (
              <Link
                key={size}
                href={buildShopHref({
                  category: currentCategory,
                  search: currentSearch,
                  sort: currentSort,
                  size,
                  minPrice,
                  maxPrice,
                  useSlugRoutes,
                })}
                className={`px-3 py-1.5 text-xs font-semibold rounded-full transition ${
                  selected
                    ? "bg-stone-900 text-white shadow-sm"
                    : "liquid-glass-pill text-stone-700 hover:text-brand"
                }`}
              >
                {size}
              </Link>
            );
          })}

          {hasActiveFilters && (
            <Link
              href="/shop"
              className="ml-auto sm:ml-2 px-3 py-1.5 rounded-full text-xs text-red-700 bg-red-50/80 border border-red-200/70 hover:bg-red-100 font-semibold flex items-center gap-1 transition"
            >
              <X className="w-3.5 h-3.5" /> Clear Filters
            </Link>
          )}
        </div>

        {/* Sort Dropdown wrapped in Suspense */}
        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <Suspense fallback={<div className="h-9 w-40 rounded-full liquid-glass-subtle animate-pulse" />}>
            <SortSelect currentSort={currentSort} />
          </Suspense>
        </div>
      </div>

      {/* Product Grid */}
      {products.length === 0 ? (
        <div className="py-20 px-6 text-center liquid-glass rounded-3xl">
          <div className="w-14 h-14 mx-auto mb-4 rounded-2xl liquid-glass-subtle flex items-center justify-center text-brand">
            <SearchIcon className="w-7 h-7" />
          </div>
          <h2 className="text-lg font-bold text-stone-900">No fragrances found</h2>
          <p className="text-sm text-stone-500 max-w-md mx-auto mt-1.5 mb-6 leading-relaxed">
            {hasActiveFilters
              ? "We couldn't find any scents matching your selected filters. Try clearing filters or exploring all collections."
              : "Our signature fragrance collection is being curated. Check back soon or reach out on WhatsApp for bespoke recommendations."}
          </p>
          <Link
            href="/shop"
            className="inline-flex items-center gap-2 px-5 py-2.5 liquid-glass-button text-white text-xs font-semibold rounded-full transition"
          >
            {hasActiveFilters ? "Reset All Filters" : "Explore Storefront"}
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
