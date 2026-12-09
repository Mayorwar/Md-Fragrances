import { MetadataRoute } from "next";
import prisma from "@/lib/prisma";
import { getCMS, DEFAULT_PAGES } from "@/lib/cms";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://mdstore.ng";
  const now = new Date();

  const staticPages: MetadataRoute.Sitemap = [
    { url: baseUrl, lastModified: now, changeFrequency: "daily", priority: 1.0 },
    { url: `${baseUrl}/shop`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${baseUrl}/about`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${baseUrl}/contact`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${baseUrl}/delivery-returns`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${baseUrl}/faq`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${baseUrl}/privacy`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${baseUrl}/terms`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
  ];

  const reservedSlugs = new Set(["about", "contact", "delivery-returns", "faq", "privacy", "terms"]);

  try {
    const [categories, products, cmsPages] = await Promise.all([
      prisma.category.findMany({
        where: { status: "ACTIVE" },
        select: { slug: true, updatedAt: true },
        orderBy: { displayOrder: "asc" },
      }),
      prisma.product.findMany({
        where: { isActive: true, category: { status: "ACTIVE" } },
        select: { slug: true, updatedAt: true },
        orderBy: { updatedAt: "desc" },
      }),
      getCMS<Record<string, { slug?: string; published?: boolean }>>("cms_pages", DEFAULT_PAGES),
    ]);

    const categoryPages: MetadataRoute.Sitemap = categories.map((c) => ({
      url: `${baseUrl}/shop/${encodeURIComponent(c.slug)}`,
      lastModified: c.updatedAt || now,
      changeFrequency: "weekly",
      priority: 0.8,
    }));

    const productPages: MetadataRoute.Sitemap = products.map((p) => ({
      url: `${baseUrl}/products/${encodeURIComponent(p.slug)}`,
      lastModified: p.updatedAt || now,
      changeFrequency: "weekly",
      priority: 0.85,
    }));

    const customPages: MetadataRoute.Sitemap = Object.entries(cmsPages || {})
      .filter(([slug, page]) => page?.published && !reservedSlugs.has(slug))
      .map(([slug]) => ({
        url: `${baseUrl}/${encodeURIComponent(slug)}`,
        lastModified: now,
        changeFrequency: "monthly",
        priority: 0.5,
      }));

    return [...staticPages, ...categoryPages, ...productPages, ...customPages];
  } catch {
    return staticPages;
  }
}
