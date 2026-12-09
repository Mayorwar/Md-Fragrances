"use client";

import React, { useState } from "react";
import Image from "next/image";
import { Plus, Minus, ShoppingBag, ShieldCheck, Truck, ArrowRight, Check, MessageSquare } from "lucide-react";
import { formatNaira } from "@/lib/formatters";
import { useCart } from "@/store/use-cart";
import { BRAND_CONFIG } from "@/config/brand";
import type { SeedProduct, SeedVariant } from "@/lib/seed-data";
import { generateProductWhatsAppUrl } from "@/lib/whatsapp";

interface ProductViewerProps {
  product: SeedProduct;
  whatsappNumber?: string;
  brandName?: string;
  productWhatsAppTemplate?: string;
}

export function ProductViewer({
  product,
  whatsappNumber,
  brandName,
  productWhatsAppTemplate,
}: ProductViewerProps) {
  const storeName = brandName || BRAND_CONFIG.name;
  const targetWa = whatsappNumber || BRAND_CONFIG.contact.whatsappNumber;

  const initialVariant =
    product.variants.find((v) => v.stock > 0) || product.variants[0] || null;
  const [selectedVariant, setSelectedVariant] = useState<SeedVariant | null>(initialVariant);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [isAdding, setIsAdding] = useState(false);
  const { addItem } = useCart();

  const currentPrice = selectedVariant ? selectedVariant.price : product.basePrice;
  const currentStock = selectedVariant ? selectedVariant.stock : product.totalStock;
  const isOutOfStock = currentStock <= 0;

  const selectedMedia = product.images[selectedImageIndex] || product.images[0];
  const currentImage = selectedMedia?.posterUrl || selectedMedia?.url || "/placeholder.svg";

  const handleSelectVariant = (variant: SeedVariant) => {
    setSelectedVariant(variant);
    setQuantity((prev) => (variant.stock > 0 ? Math.min(prev, variant.stock) : 1));
  };

  const handleAddToCart = () => {
    if (isOutOfStock) return;
    setIsAdding(true);

    addItem(
      {
        productId: product.id,
        slug: product.slug,
        name: product.name,
        variantId: selectedVariant?.id || null,
        variantLabel: selectedVariant ? `${selectedVariant.name}: ${selectedVariant.value}` : null,
        price: currentPrice,
        image: currentImage,
        maxStock: currentStock,
      },
      quantity
    );

    setTimeout(() => {
      setIsAdding(false);
    }, 800);
  };

  const handleWhatsAppOrder = () => {
    const url = generateProductWhatsAppUrl(
      { brandName: storeName, whatsappNumber: targetWa, productWhatsAppTemplate },
      {
        product: product.name,
        variant: selectedVariant ? `${selectedVariant.name}: ${selectedVariant.value}` : "Standard",
        quantity,
        price: currentPrice,
        link: window.location.href,
      }
    );
    window.open(url, "_blank", "noopener,noreferrer");
  };

  return (
    <>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">
        {/* Left Column: Liquid Glass Media Gallery */}
        <div className="space-y-4">
          <div className="relative aspect-[4/5] rounded-3xl overflow-hidden liquid-glass p-2">
            <div className="relative w-full h-full rounded-2xl overflow-hidden bg-stone-100/80">
              {selectedMedia?.videoUrl ? (
                <video
                  src={selectedMedia.videoUrl}
                  poster={selectedMedia.posterUrl || currentImage}
                  muted
                  loop
                  playsInline
                  autoPlay
                  controls
                  preload="metadata"
                  aria-label={`${product.name} product video`}
                  className="absolute inset-0 h-full w-full object-cover"
                />
              ) : (
                <Image
                  src={currentImage}
                  alt={product.name}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover object-center"
                />
              )}
              {product.isNew && (
                <span className="absolute top-4 left-4 px-3 py-1 text-[11px] font-bold uppercase tracking-wider liquid-glass-dark rounded-full">
                  New Arrival
                </span>
              )}
            </div>
          </div>

          {/* Thumbnails */}
          {product.images.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-2">
              {product.images.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedImageIndex(idx)}
                  aria-label={`View image ${idx + 1} of ${product.name}`}
                  className={`relative w-20 h-20 rounded-2xl overflow-hidden border-2 flex-shrink-0 transition-all ${
                    selectedImageIndex === idx
                      ? "border-brand shadow-md scale-[1.03]"
                      : "border-white/70 opacity-70 hover:opacity-100"
                  }`}
                >
                  <Image
                    src={img.thumbnailUrl || img.posterUrl || img.url}
                    alt={img.altText}
                    fill
                    className="object-cover"
                    sizes="80px"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right Column: Liquid Glass Purchasing Details */}
        <div className="liquid-glass rounded-3xl p-6 sm:p-8 flex flex-col justify-between space-y-6 h-fit">
          <div className="space-y-5">
            <div>
              <p className="text-[11px] uppercase tracking-[0.18em] text-brand font-bold mb-1.5">
                {product.attributes?.Concentration || `${storeName} Collection`}
              </p>
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-stone-900 tracking-tight">
                {product.name}
              </h1>
            </div>

            {/* Price Row */}
            <div className="flex flex-wrap items-baseline gap-3">
              <span className="text-2xl sm:text-3xl font-extrabold text-stone-950">
                {formatNaira(currentPrice)}
              </span>
              {product.compareAtPrice && product.compareAtPrice > currentPrice && (
                <>
                  <span className="text-base text-stone-400 line-through">
                    {formatNaira(product.compareAtPrice)}
                  </span>
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-800 bg-emerald-50/90 px-2.5 py-1 rounded-full border border-emerald-200/80">
                    Save {formatNaira(product.compareAtPrice - currentPrice)}
                  </span>
                </>
              )}
            </div>

            {/* Stock Status */}
            <div>
              {isOutOfStock ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-red-700 bg-red-50/90 border border-red-200/80 px-3 py-1.5 rounded-full">
                  Out of Stock
                </span>
              ) : currentStock <= 5 ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-800 bg-amber-50/90 border border-amber-200/80 px-3 py-1.5 rounded-full">
                  Only {currentStock} bottles left in Lagos hub
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800 bg-emerald-50/90 border border-emerald-200/80 px-3 py-1.5 rounded-full">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
                  In Stock — Ready for dispatch
                </span>
              )}
            </div>

            {/* Description */}
            <p className="text-sm text-stone-600 leading-relaxed">{product.description}</p>

            {/* Variant Selector */}
            {product.variants.length > 0 && (
              <div className="space-y-2.5 pt-2">
                <label className="text-xs font-bold text-stone-800 uppercase tracking-wider block">
                  Select {product.variants[0]?.name || "Size"}:
                </label>
                <div className="flex flex-wrap gap-2.5">
                  {product.variants.map((variant) => {
                    const isSelected = selectedVariant?.id === variant.id;
                    const variantSoldOut = variant.stock <= 0;
                    return (
                      <button
                        key={variant.id}
                        type="button"
                        onClick={() => handleSelectVariant(variant)}
                        className={`px-4 py-2.5 text-xs font-semibold rounded-full transition-all ${
                          isSelected
                            ? "bg-stone-900 text-white shadow-md ring-2 ring-[#6B4226]/25"
                            : "liquid-glass-pill text-stone-800 hover:text-brand"
                        } ${variantSoldOut ? "opacity-60" : ""}`}
                      >
                        {variant.value} — {formatNaira(variant.price)}
                        {variantSoldOut ? " (Sold Out)" : ""}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Quantity Stepper & Add to Bag Buttons */}
            <div className="space-y-3 pt-3">
              <div className="flex items-center gap-3">
                <div className="flex items-center rounded-full liquid-glass-pill overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    disabled={quantity <= 1 || isOutOfStock}
                    className="p-3 hover:bg-stone-100/80 text-stone-700 transition disabled:opacity-40"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-10 text-center text-sm font-bold text-stone-900">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(currentStock, q + 1))}
                    disabled={quantity >= currentStock || isOutOfStock}
                    className="p-3 hover:bg-stone-100/80 text-stone-700 transition disabled:opacity-40"
                    aria-label="Increase quantity"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                {/* Primary Add to Cart */}
                <button
                  type="button"
                  onClick={handleAddToCart}
                  disabled={isOutOfStock || isAdding}
                  className="flex-1 py-3.5 px-6 liquid-glass-button text-white text-sm font-semibold rounded-full flex items-center justify-center gap-2 transition disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {isAdding ? (
                    <>
                      <Check className="w-4 h-4" /> Added to Bag
                    </>
                  ) : isOutOfStock ? (
                    <span>Out of Stock</span>
                  ) : (
                    <>
                      <ShoppingBag className="w-4 h-4" /> Add to Bag ({formatNaira(currentPrice * quantity)})
                    </>
                  )}
                </button>
              </div>

              {/* Alternative: Order via WhatsApp */}
              <button
                type="button"
                onClick={handleWhatsAppOrder}
                className="w-full py-3 px-4 liquid-glass-pill text-stone-900 hover:text-brand text-xs font-semibold rounded-full flex items-center justify-center gap-2 transition"
              >
                <MessageSquare className="w-4 h-4 text-brand" />
                Order This via WhatsApp <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Quick Guarantees */}
            <div className="grid grid-cols-2 gap-3 pt-4 border-t border-stone-200/70 text-xs text-stone-600">
              <div className="flex items-center gap-2">
                <Truck className="w-4 h-4 text-brand" />
                <span>Fast Dispatch Nationwide</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-brand" />
                <span>Authentic Extraits</span>
              </div>
            </div>
          </div>

          {/* Scent Notes & Composition */}
          {product.attributes && Object.keys(product.attributes).length > 0 && (
            <div className="pt-5 border-t border-stone-200/70 space-y-3">
              <h2 className="text-xs font-bold text-stone-900 uppercase tracking-[0.14em]">
                Fragrance Notes & Composition
              </h2>
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                {Object.entries(product.attributes).map(([key, value]) => (
                  <div key={key} className="p-3 rounded-2xl liquid-glass-subtle">
                    <dt className="font-bold text-stone-900">{key}</dt>
                    <dd className="text-stone-600 mt-0.5 leading-relaxed">{value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </div>
      </div>

      {/* Sticky Mobile Liquid Glass Add to Bag Bar */}
      <div className="lg:hidden fixed bottom-3 inset-x-3 z-40 liquid-glass rounded-2xl p-3 px-4 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs text-stone-600 line-clamp-1 font-medium">{product.name}</p>
          <p className="text-sm font-extrabold text-stone-950">{formatNaira(currentPrice)}</p>
        </div>
        <button
          type="button"
          onClick={handleAddToCart}
          disabled={isOutOfStock || isAdding}
          className="px-5 py-2.5 liquid-glass-button text-white text-xs font-semibold rounded-full flex items-center gap-1.5 transition disabled:opacity-40 flex-shrink-0"
        >
          {isAdding ? <Check className="w-4 h-4" /> : <ShoppingBag className="w-4 h-4" />}
          {isOutOfStock ? "Sold Out" : "Add to Bag"}
        </button>
      </div>
    </>
  );
}
