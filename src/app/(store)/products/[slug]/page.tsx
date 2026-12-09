import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ChevronRight } from "lucide-react";
import { getCategories, getProductBySlug, getRelatedProducts } from "@/lib/data";
import { ProductViewer } from "@/components/product/ProductViewer";
import { ProductCard } from "@/components/storefront/ProductCard";
import { BRAND_CONFIG } from "@/config/brand";
import { getSiteSettings } from "@/lib/settings";
import { getCMS, DEFAULT_BRAND } from "@/lib/cms";

interface ProductPageProps {
  params: {
    slug: string;
  };
}

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const [product, settings, brand] = await Promise.all([
    getProductBySlug(params.slug),
    getSiteSettings(),
    getCMS("cms_brand", DEFAULT_BRAND),
  ]);
  const storeName = brand?.name || settings.brandName || BRAND_CONFIG.name;

  if (!product) {
    return { title: "Fragrance Not Found" };
  }

  return {
    title: product.seoTitle || product.name,
    description: product.seoDescription || product.description.slice(0, 160),
    openGraph: {
      title: product.seoTitle || `${product.name} — ${storeName}`,
      description: product.seoDescription || product.description.slice(0, 160),
      images: [
        {
          url: product.images[0]?.posterUrl || product.images[0]?.url || BRAND_CONFIG.seo.openGraphImage,
          width: 800,
          height: 1000,
          alt: product.name,
        },
      ],
    },
  };
}

export default async function ProductPage({ params }: ProductPageProps) {
  const [product, settings, brand, categories] = await Promise.all([
    getProductBySlug(params.slug),
    getSiteSettings(),
    getCMS("cms_brand", DEFAULT_BRAND),
    getCategories(false),
  ]);

  if (!product) {
    notFound();
  }

  const storeName = brand?.name || settings.brandName || BRAND_CONFIG.name;
  const category = categories.find((c) => c.slug.toLowerCase() === product.categorySlug.toLowerCase());
  const relatedProducts = await getRelatedProducts(product.categorySlug, product.slug, 4);
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://mdstore.ng";

  const jsonLd = {
    "@context": "https://schema.org/",
    "@type": "Product",
    name: product.name,
    image: product.images.map((img) => img.url),
    description: product.description,
    brand: {
      "@type": "Brand",
      name: storeName,
    },
    offers: {
      "@type": "Offer",
      url: `${siteUrl}/products/${encodeURIComponent(product.slug)}`,
      priceCurrency: "NGN",
      price: product.basePrice,
      availability: product.totalStock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      seller: {
        "@type": "Organization",
        name: storeName,
      },
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-12 pb-24 lg:pb-14">
        {/* Breadcrumb Navigation */}
        <nav aria-label="Breadcrumb" className="inline-flex flex-wrap items-center gap-1.5 text-xs text-stone-500 liquid-glass-subtle px-3.5 py-1.5 rounded-full">
          <Link href="/" className="hover:text-brand transition">
            Home
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-stone-400" />
          <Link href="/shop" className="hover:text-brand transition">
            Shop
          </Link>
          {category && (
            <>
              <ChevronRight className="w-3.5 h-3.5 text-stone-400" />
              <Link href={`/shop/${encodeURIComponent(category.slug)}`} className="hover:text-brand transition">
                {category.name}
              </Link>
            </>
          )}
          <ChevronRight className="w-3.5 h-3.5 text-stone-400" />
          <span className="font-semibold text-stone-900">{product.name}</span>
        </nav>

        {/* Main Product Viewer */}
        <ProductViewer
          product={product}
          whatsappNumber={settings.whatsappNumber}
          brandName={storeName}
          productWhatsAppTemplate={settings.productWhatsAppTemplate}
        />

        {/* "You May Also Like" Row */}
        {relatedProducts.length > 0 && (
          <section className="pt-10 border-t border-stone-200/70">
            <div className="mb-6">
              <h2 className="text-xl sm:text-2xl font-extrabold text-stone-900 tracking-tight">
                You May Also Like
              </h2>
              <p className="text-xs text-stone-500 mt-1">
                Complementary fragrances curated to match this olfactory profile.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              {relatedProducts.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </section>
        )}
      </div>
    </>
  );
}
