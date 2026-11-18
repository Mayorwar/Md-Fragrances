import React from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getProductBySlug, getRelatedProducts } from "@/lib/data";
import { ProductViewer } from "@/components/product/ProductViewer";
import { ProductCard } from "@/components/storefront/ProductCard";
import { BRAND_CONFIG } from "@/config/brand";
import { getSiteSettings } from "@/lib/settings";

interface ProductPageProps {
  params: {
    slug: string;
  };
}

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const product = await getProductBySlug(params.slug);
  if (!product) {
    return { title: "Product Not Found" };
  }

  return {
    title: `${product.name} | ${BRAND_CONFIG.name}`,
    description: product.description.slice(0, 160),
    openGraph: {
      title: `${product.name} — ${BRAND_CONFIG.name}`,
      description: product.description.slice(0, 160),
      images: [
        {
          url: product.images[0]?.url || BRAND_CONFIG.seo.openGraphImage,
          width: 800,
          height: 1000,
          alt: product.name,
        },
      ],
    },
  };
}

export default async function ProductPage({ params }: ProductPageProps) {
  const [product, settings] = await Promise.all([
    getProductBySlug(params.slug),
    getSiteSettings(),
  ]);

  if (!product) {
    notFound();
  }

  const relatedProducts = await getRelatedProducts(product.categorySlug, product.slug, 4);

  const jsonLd = {
    "@context": "https://schema.org/",
    "@type": "Product",
    name: product.name,
    image: product.images.map((img) => img.url),
    description: product.description,
    brand: {
      "@type": "Brand",
      name: BRAND_CONFIG.name,
    },
    offers: {
      "@type": "Offer",
      url: `https://mdstore.ng/products/${product.slug}`,
      priceCurrency: "NGN",
      price: product.basePrice,
      availability: product.totalStock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      seller: {
        "@type": "Organization",
        name: BRAND_CONFIG.name,
      },
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-16">
        {/* Main Product Viewer */}
        <ProductViewer
          product={product}
          whatsappNumber={settings.whatsappNumber}
          brandName={settings.brandName}
          productWhatsAppTemplate={settings.productWhatsAppTemplate}
        />

        {/* "You May Also Like" Row */}
        {relatedProducts.length > 0 && (
          <section className="pt-10 border-t border-stone-200">
            <div className="mb-6">
              <h2 className="text-xl font-bold text-stone-900">
                You May Also Like
              </h2>
              <p className="text-xs text-stone-500 mt-1">
                Complementary fragrances curated to match this profile.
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
