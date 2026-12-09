import React from "react";
import type { Metadata } from "next";
import { getCategories, getProducts } from "@/lib/data";
import { getSiteSettings } from "@/lib/settings";
import { getCMS, DEFAULT_BRAND } from "@/lib/cms";
import { ShopCatalogView } from "@/components/storefront/ShopCatalogView";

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

export async function generateMetadata({ searchParams }: ShopPageProps): Promise<Metadata> {
  const [settings, brand, categories] = await Promise.all([
    getSiteSettings(),
    getCMS("cms_brand", DEFAULT_BRAND),
    getCategories(false),
  ]);
  const storeName = brand.name || settings.brandName;
  const activeCat = searchParams.category
    ? categories.find((c) => c.slug.toLowerCase() === searchParams.category?.toLowerCase())
    : undefined;

  return {
    title: activeCat ? activeCat.name : "Shop Fragrances",
    description:
      activeCat?.description ||
      `Explore signature extraits, eau de parfums, and luxury fragrances from ${storeName}. Delivered nationwide across Nigeria.`,
  };
}

export default async function ShopPage({ searchParams }: ShopPageProps) {
  const currentCategory = searchParams.category || "all";
  const currentSearch = searchParams.search || "";
  const validSorts = new Set(["newest", "price_asc", "price_desc", "featured"]);
  const currentSort = (validSorts.has(searchParams.sort || "") ? searchParams.sort : "newest") as
    | "newest"
    | "price_asc"
    | "price_desc"
    | "featured";
  const currentSize = searchParams.size || "";
  const parsedMin = searchParams.minPrice ? parseInt(searchParams.minPrice, 10) : undefined;
  const parsedMax = searchParams.maxPrice ? parseInt(searchParams.maxPrice, 10) : undefined;
  const minPrice = Number.isFinite(parsedMin) ? parsedMin : undefined;
  const maxPrice = Number.isFinite(parsedMax) ? parsedMax : undefined;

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
    <ShopCatalogView
      categories={categories}
      products={products}
      total={total}
      currentCategory={currentCategory}
      currentSearch={currentSearch}
      currentSort={currentSort}
      currentSize={currentSize}
      minPrice={minPrice}
      maxPrice={maxPrice}
      useSlugRoutes={false}
    />
  );
}
