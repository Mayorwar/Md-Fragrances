"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Plus, Check } from "lucide-react";
import { formatNaira } from "@/lib/formatters";
import { useCart } from "@/store/use-cart";
import type { SeedProduct } from "@/lib/seed-data";

interface ProductCardProps {
  product: SeedProduct;
}

export function ProductCard({ product }: ProductCardProps) {
  const { addItem } = useCart();
  const [isAdding, setIsAdding] = useState(false);

  const defaultVariant = product.variants[0];
  const displayPrice = defaultVariant ? defaultVariant.price : product.basePrice;
  const primaryImage = product.images[0]?.url || "/placeholder.svg";

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    setIsAdding(true);
    addItem({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      variantId: defaultVariant?.id || null,
      variantLabel: defaultVariant ? `${defaultVariant.name}: ${defaultVariant.value}` : null,
      price: displayPrice,
      image: primaryImage,
      maxStock: defaultVariant ? defaultVariant.stock : product.totalStock,
    });

    setTimeout(() => {
      setIsAdding(false);
    }, 700);
  };

  return (
    <div className="group relative flex flex-col bg-white border border-stone-200/80 rounded-lg overflow-hidden transition-all duration-200 hover:border-stone-400/80 hover:shadow-clean">
      {/* Product Image Frame */}
      <Link href={`/products/${product.slug}`} className="relative aspect-[4/5] bg-stone-100 overflow-hidden block">
        <Image
          src={primaryImage}
          alt={product.name}
          fill
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
          className="object-cover object-center group-hover:scale-105 transition-transform duration-500 ease-out"
        />

        {/* Badges */}
        <div className="absolute top-2.5 left-2.5 flex flex-col gap-1 z-10">
          {product.isNew && (
            <span className="px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider bg-stone-900 text-white rounded">
              New
            </span>
          )}
          {product.compareAtPrice && product.compareAtPrice > displayPrice && (
            <span className="px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider bg-brand text-white rounded">
              Save {Math.round(((product.compareAtPrice - displayPrice) / product.compareAtPrice) * 100)}%
            </span>
          )}
        </div>

        {/* Mobile / Hover Quick Add Pill */}
        <button
          onClick={handleQuickAdd}
          disabled={isAdding || product.totalStock <= 0}
          className="absolute bottom-2.5 right-2.5 p-2.5 rounded-full bg-white/95 text-stone-900 shadow-sm border border-stone-200/80 hover:bg-stone-900 hover:text-white transition duration-200 sm:opacity-90 sm:group-hover:opacity-100"
          aria-label={`Quick add ${product.name} to cart`}
        >
          {isAdding ? (
            <Check className="w-4 h-4 text-emerald-600 animate-in zoom-in" />
          ) : (
            <Plus className="w-4 h-4" />
          )}
        </button>
      </Link>

      {/* Product Information */}
      <div className="p-3.5 flex flex-col flex-1 justify-between">
        <div>
          {/* Subtle Category or Concentration tag */}
          {product.attributes?.Concentration && (
            <p className="text-[11px] uppercase tracking-wide text-stone-400 font-medium mb-1">
              {product.attributes.Concentration.split("(")[0].trim()}
            </p>
          )}

          <Link href={`/products/${product.slug}`}>
            <h3 className="text-sm font-medium text-stone-900 group-hover:text-brand transition line-clamp-1">
              {product.name}
            </h3>
          </Link>
        </div>

        <div className="mt-2.5 flex items-baseline justify-between pt-2 border-t border-stone-100">
          <div className="flex items-baseline gap-2">
            <span className="text-sm font-bold text-stone-950">
              {formatNaira(displayPrice)}
            </span>
            {product.compareAtPrice && product.compareAtPrice > displayPrice && (
              <span className="text-xs text-stone-400 line-through">
                {formatNaira(product.compareAtPrice)}
              </span>
            )}
          </div>

          {defaultVariant && (
            <span className="text-xs text-stone-500">
              {defaultVariant.value}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
