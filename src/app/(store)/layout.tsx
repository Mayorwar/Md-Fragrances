import React from "react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { getSiteSettings } from "@/lib/settings";
import { getCMS, DEFAULT_BRAND, DEFAULT_NAV, DEFAULT_PAGES } from "@/lib/cms";
import { getCategories } from "@/lib/data";

function normalizeHref(href: string): string {
  const trimmed = href.trim();
  if (trimmed === "/") return "/";
  return trimmed.replace(/\/+$/, "").toLowerCase();
}

function deduplicateLinks<T extends { href: string }>(links: T[]): T[] {
  const seen = new Set<string>();
  const result: T[] = [];
  for (const link of links) {
    const key = normalizeHref(link.href);
    if (!seen.has(key)) {
      seen.add(key);
      result.push(link);
    }
  }
  return result;
}

export default async function StoreLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [settings, navigation, brand, pages, categories] = await Promise.all([
    getSiteSettings(),
    getCMS("cms_navigation", DEFAULT_NAV),
    getCMS("cms_brand", DEFAULT_BRAND),
    getCMS("cms_pages", DEFAULT_PAGES),
    getCategories(true),
  ]);

  const activeCategories = categories.filter((category) => category.status === "ACTIVE");
  const activeCategorySlugs = new Set(activeCategories.map((category) => category.slug.toLowerCase()));

  const isVisibleLink = (link: { href: string }) => {
    const categorySlug = new URLSearchParams(link.href.split("?")[1] || "").get("category");
    if (categorySlug) return activeCategorySlugs.has(categorySlug.toLowerCase());
    if (link.href.startsWith("/shop/")) {
      const slug = link.href.slice("/shop/".length).split("?")[0].replace(/\/+$/, "");
      if (slug) return activeCategorySlugs.has(slug.toLowerCase());
    }
    return true;
  };

  const headerPages = Object.entries(pages || {})
    .filter(([, page]: any) => page?.published && page?.menu === "header")
    .map(([slug, page]: any, index) => ({
      id: `page-${slug}`,
      label: page.title,
      href: `/${slug}`,
      visible: true,
      order: 100 + index,
    }));

  const footerPages = Object.entries(pages || {})
    .filter(([, page]: any) => page?.published && page?.menu === "footer")
    .map(([slug, page]: any, index) => ({
      id: `page-${slug}`,
      label: page.title,
      href: `/${slug}`,
      visible: true,
      order: 100 + index,
    }));

  const headerLinks = deduplicateLinks([
    ...(navigation?.header || [])
      .filter((x) => x.visible && isVisibleLink(x))
      .sort((a, b) => a.order - b.order),
    ...headerPages,
  ]);

  const footerLinks = deduplicateLinks([
    ...(navigation?.footer || [])
      .filter((x) => x.visible && isVisibleLink(x))
      .sort((a, b) => a.order - b.order),
    ...footerPages,
  ]);

  const effectiveSettings = {
    ...settings,
    brandName: brand?.name || settings.brandName,
  };

  return (
    <>
      <Header
        settings={effectiveSettings}
        navigation={headerLinks}
        logo={brand?.logo || ""}
      />
      <main className="flex-1 relative">{children}</main>
      <Footer
        settings={effectiveSettings}
        navigation={footerLinks}
        activeCategories={activeCategories}
        activeCategorySlugs={activeCategorySlugs}
      />
    </>
  );
}
