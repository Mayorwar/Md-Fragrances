import React from "react";
import Link from "next/link";
import { ProductCard } from "@/components/storefront/ProductCard";
import { getCategories, getProducts } from "@/lib/data";
import { Search as SearchIcon, X } from "lucide-react";
import { SortSelect } from "@/components/storefront/SortSelect";

interface ShopPageProps {
  searchParams: {
    category?: string;
    search?: string;
    sort?: "newest" | "price_asc" | "price_desc" | "featured";
    minPrice?: string;
    maxPrice?: string;
    size?: string;
  };
}

export default async function ShopPage({ searchParams }: ShopPageProps) {
  const currentCategory = searchParams.category || "all";
  const currentSearch = searchParams.search || "";
  const currentSort = searchParams.sort || "newest";
  const currentSize = searchParams.size || "";
  const minPrice = searchParams.minPrice ? parseInt(searchParams.minPrice, 10) : undefined;
  const maxPrice = searchParams.maxPrice ? parseInt(searchParams.maxPrice, 10) : undefined;

  const [categories, { products, total }] = await Promise.all([
    getCategories(false),
    getProducts({
      categorySlug: currentCategory,
      search: currentSearch,
      sort: currentSort,
      variantValue: currentSize,
      minPrice,
      maxPrice,
      limit: 30,
    }),
  ]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Title & Filter Header */}
      <div className="border-b border-stone-200 pb-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-stone-900 tracking-tight">
              {currentCategory === "all"
                ? "All Products"
                : categories.find((c) => c.slug === currentCategory)?.name || "Shop Collection"}
            </h1>
            <p className="text-sm text-stone-500 mt-1">
              Showing {products.length} of {total} products
              {currentSearch && ` matching "${currentSearch}"`}
            </p>
          </div>

          {/* Quick Category Tabs */}
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/shop?sort=${currentSort}`}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
                currentCategory === "all"
                  ? "bg-stone-900 text-white"
                  : "bg-white text-stone-700 border border-stone-200 hover:border-stone-400"
              }`}
            >
              All Categories
            </Link>
            {categories.map((c) => (
              <Link
                key={c.id}
                href={`/shop?category=${c.slug}&sort=${currentSort}`}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
                  currentCategory === c.slug
                    ? "bg-stone-900 text-white"
                    : "bg-white text-stone-700 border border-stone-200 hover:border-stone-400"
                }`}
              >
                {c.name}
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* Filter and Sort Toolbar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 bg-white rounded-lg border border-stone-200/80 shadow-clean">
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          {/* Size / Variant Filter Pills */}
          <span className="text-xs font-semibold text-stone-400 uppercase tracking-wider mr-1">
            Sizes:
          </span>
          <Link
            href={`/shop?category=${currentCategory}&sort=${currentSort}`}
            className={`px-2.5 py-1 text-xs rounded border transition ${
              !currentSize
                ? "bg-stone-900 text-white border-stone-900"
                : "bg-stone-50 text-stone-600 border-stone-200 hover:bg-stone-100"
            }`}
          >
            All
          </Link>
          <Link
            href={`/shop?category=${currentCategory}&sort=${currentSort}&size=50ml`}
            className={`px-2.5 py-1 text-xs rounded border transition ${
              currentSize === "50ml"
                ? "bg-stone-900 text-white border-stone-900"
                : "bg-stone-50 text-stone-600 border-stone-200 hover:bg-stone-100"
            }`}
          >
            50ml
          </Link>
          <Link
            href={`/shop?category=${currentCategory}&sort=${currentSort}&size=100ml`}
            className={`px-2.5 py-1 text-xs rounded border transition ${
              currentSize === "100ml"
                ? "bg-stone-900 text-white border-stone-900"
                : "bg-stone-50 text-stone-600 border-stone-200 hover:bg-stone-100"
            }`}
          >
            100ml
          </Link>

          {(currentSearch || currentSize || currentCategory !== "all") && (
            <Link
              href="/shop"
              className="ml-auto sm:ml-2 text-xs text-red-600 hover:text-red-700 font-medium flex items-center gap-1"
            >
              <X className="w-3.5 h-3.5" /> Clear Filters
            </Link>
          )}
        </div>

        {/* Sort Dropdown Component */}
        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <SortSelect currentSort={currentSort} />
        </div>
      </div>

      {/* Product Grid */}
      {products.length === 0 ? (
        <div className="py-20 text-center bg-white rounded-lg border border-dashed border-stone-300">
          <SearchIcon className="w-10 h-10 text-stone-400 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-stone-900">No products found</h3>
          <p className="text-sm text-stone-500 max-w-sm mx-auto mt-1 mb-6">
            We couldn't find any items matching your selected criteria. Try adjusting your search or filters.
          </p>
          <Link
            href="/shop"
            className="inline-flex px-4 py-2 bg-stone-900 text-white text-xs font-semibold rounded-md hover:bg-black transition"
          >
            Reset Filters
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
