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

  const defaultVariant =
    product.variants.find((v) => v.stock > 0) || product.variants[0] || null;
  const displayPrice = defaultVariant ? defaultVariant.price : product.basePrice;
  const effectiveStock = defaultVariant ? defaultVariant.stock : product.totalStock;
  const isOutOfStock = effectiveStock <= 0;
  const primaryImage =
    product.images[0]?.thumbnailUrl ||
    product.images[0]?.posterUrl ||
    product.images[0]?.url ||
    "/placeholder.svg";

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (isOutOfStock) return;

    setIsAdding(true);
    addItem({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      variantId: defaultVariant?.id || null,
      variantLabel: defaultVariant ? `${defaultVariant.name}: ${defaultVariant.value}` : null,
      price: displayPrice,
      image: primaryImage,
      maxStock: effectiveStock,
    });

    setTimeout(() => {
      setIsAdding(false);
    }, 700);
  };

  return (
    <div className="group relative flex flex-col liquid-glass-card rounded-2xl overflow-hidden hover:-translate-y-1">
      {/* Product Image Frame (Button placed as sibling outside Link for valid HTML/a11y) */}
      <div className="relative aspect-[4/5] bg-stone-100/70 overflow-hidden">
        <Link href={`/products/${encodeURIComponent(product.slug)}`} className="block relative w-full h-full">
          <Image
            src={primaryImage}
            alt={product.name}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className={`object-cover object-center group-hover:scale-105 transition-transform duration-500 ease-out ${
              isOutOfStock ? "opacity-75 grayscale-[20%]" : ""
            }`}
          />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#2B1A10]/25 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
        </Link>

        {/* Liquid Glass Badges */}
        <div className="pointer-events-none absolute top-3 left-3 flex flex-col gap-1.5 z-10">
          {isOutOfStock && (
            <span className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider liquid-glass-dark rounded-full">
              Sold Out
            </span>
          )}
          {!isOutOfStock && product.isNew && (
            <span className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider liquid-glass-dark rounded-full">
              New
            </span>
          )}
          {!isOutOfStock && product.compareAtPrice && product.compareAtPrice > displayPrice && (
            <span className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider bg-[#6B4226]/90 backdrop-blur-md text-white border border-white/25 rounded-full">
              Save {Math.round(((product.compareAtPrice - displayPrice) / product.compareAtPrice) * 100)}%
            </span>
          )}
        </div>

        {/* Quick Add Liquid Glass Pill */}
        {!isOutOfStock && (
          <button
            type="button"
            onClick={handleQuickAdd}
            disabled={isAdding}
            className="absolute bottom-3 right-3 z-10 p-2.5 rounded-full liquid-glass-pill text-stone-900 hover:bg-[#6B4226] hover:text-white hover:border-[#6B4226] transition-all duration-200"
            aria-label={`Quick add ${product.name} to bag`}
          >
            {isAdding ? (
              <Check className="w-4 h-4 text-emerald-700" />
            ) : (
              <Plus className="w-4 h-4" />
            )}
          </button>
        )}
      </div>

      {/* Product Information */}
      <div className="p-4 flex flex-col flex-1 justify-between">
        <div>
          {product.attributes?.Concentration && (
            <p className="text-[10px] uppercase tracking-[0.14em] text-brand font-bold mb-1">
              {product.attributes.Concentration.split("(")[0].trim()}
            </p>
          )}

          <Link href={`/products/${encodeURIComponent(product.slug)}`}>
            <h3 className="text-sm font-semibold text-stone-900 group-hover:text-brand transition line-clamp-1">
              {product.name}
            </h3>
          </Link>
        </div>

        <div className="mt-3 flex items-baseline justify-between pt-2.5 border-t border-stone-200/60">
          <div className="flex items-baseline gap-2">
            <span className="text-sm font-extrabold text-stone-950">
              {formatNaira(displayPrice)}
            </span>
            {product.compareAtPrice && product.compareAtPrice > displayPrice && (
              <span className="text-xs text-stone-400 line-through">
                {formatNaira(product.compareAtPrice)}
              </span>
            )}
          </div>

          {defaultVariant && (
            <span className="text-[11px] font-medium text-stone-500 px-2 py-0.5 rounded-full bg-stone-100/70">
              {defaultVariant.value}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
