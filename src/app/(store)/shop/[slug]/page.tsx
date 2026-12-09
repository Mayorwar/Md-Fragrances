import React from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getCategories, getProducts } from "@/lib/data";
import { getSiteSettings } from "@/lib/settings";
import { getCMS, DEFAULT_BRAND } from "@/lib/cms";
import { ShopCatalogView } from "@/components/storefront/ShopCatalogView";

interface ShopCategoryPageProps {
  params: {
    slug: string;
  };
  searchParams: {
    search?: string;
    sort?: "newest" | "price_asc" | "price_desc" | "featured";
    minPrice?: string;
    maxPrice?: string;
    size?: string;
  };
}

export async function generateMetadata({ params }: ShopCategoryPageProps): Promise<Metadata> {
  const [categories, settings, brand] = await Promise.all([
    getCategories(false),
    getSiteSettings(),
    getCMS("cms_brand", DEFAULT_BRAND),
  ]);
  const storeName = brand.name || settings.brandName;
  const category = categories.find((c) => c.slug.toLowerCase() === params.slug.toLowerCase());

  if (!category) {
    return { title: "Collection Not Found" };
  }

  return {
    title: category.name,
    description:
      category.description || `Browse ${category.name} fragrances crafted by ${storeName}.`,
  };
}

export default async function ShopCategoryPage({ params, searchParams }: ShopCategoryPageProps) {
  const categories = await getCategories(false);
  const category = categories.find((c) => c.slug.toLowerCase() === params.slug.toLowerCase());

  if (!category) {
    notFound();
  }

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

  const { products, total } = await getProducts({
    categorySlug: category.slug,
    search: currentSearch,
    sort: currentSort,
    variantValue: currentSize,
    minPrice,
    maxPrice,
    limit: 30,
  });

  return (
    <ShopCatalogView
      categories={categories}
      products={products}
      total={total}
      currentCategory={category.slug}
      currentSearch={currentSearch}
      currentSort={currentSort}
      currentSize={currentSize}
      minPrice={minPrice}
      maxPrice={maxPrice}
      useSlugRoutes={true}
    />
  );
}
