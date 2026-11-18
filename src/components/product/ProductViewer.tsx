"use client";

import React, { useState } from "react";
import Image from "next/image";
import { Plus, Minus, ShoppingBag, ShieldCheck, Truck, ArrowRight, Check } from "lucide-react";
import { formatNaira } from "@/lib/formatters";
import { useCart } from "@/store/use-cart";
import { BRAND_CONFIG } from "@/config/brand";
import type { SeedProduct } from "@/lib/seed-data";
import { generateProductWhatsAppUrl } from "@/lib/whatsapp";

interface ProductViewerProps {
  product: SeedProduct;
  whatsappNumber?: string;
  brandName?: string;
  productWhatsAppTemplate?: string;
}

export function ProductViewer({ product, whatsappNumber, brandName, productWhatsAppTemplate }: ProductViewerProps) {
  const storeName = brandName || BRAND_CONFIG.name;
  const targetWa = whatsappNumber || BRAND_CONFIG.contact.whatsappNumber;
  const [selectedVariant, setSelectedVariant] = useState(
    product.variants[0] || null
  );
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [isAdding, setIsAdding] = useState(false);
  const { addItem } = useCart();

  const currentPrice = selectedVariant ? selectedVariant.price : product.basePrice;
  const currentStock = selectedVariant ? selectedVariant.stock : product.totalStock;
  const isOutOfStock = currentStock <= 0;

  const currentImage =
    product.images[selectedImageIndex]?.url ||
    product.images[0]?.url ||
    "/placeholder.svg";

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
    const url = generateProductWhatsAppUrl({ brandName: storeName, whatsappNumber: targetWa, productWhatsAppTemplate }, { product: product.name, variant: selectedVariant ? `${selectedVariant.name}: ${selectedVariant.value}` : "Standard", quantity, price: currentPrice, link: window.location.href });
    window.open(url, "_blank");
  };

  return (
    <>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-14">
        {/* Left Column: Image Gallery */}
        <div className="space-y-4">
          <div className="relative aspect-[4/5] bg-stone-100 rounded-xl overflow-hidden border border-stone-200">
            <Image
              src={currentImage}
              alt={product.name}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover object-center"
            />
            {product.isNew && (
              <span className="absolute top-4 left-4 px-2.5 py-1 text-xs font-semibold uppercase tracking-wider bg-stone-900 text-white rounded">
                New Arrival
              </span>
            )}
          </div>

          {/* Thumbnails */}
          {product.images.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-2">
              {product.images.map((img, idx) => (
                <button
                  key={idx}
                  onClick={() => setSelectedImageIndex(idx)}
                  className={`relative w-20 h-20 rounded-lg overflow-hidden border-2 flex-shrink-0 transition ${
                    selectedImageIndex === idx ? "border-brand" : "border-stone-200 opacity-70 hover:opacity-100"
                  }`}
                >
                  <Image src={img.url} alt={img.altText} fill className="object-cover" sizes="80px" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right Column: Product Purchasing Details */}
        <div className="flex flex-col justify-between space-y-6">
          <div className="space-y-5">
            <div>
              <p className="text-xs uppercase tracking-widest text-brand font-bold mb-1.5">
                {product.attributes?.Concentration || "MD Collection"}
              </p>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-stone-900 tracking-tight">
                {product.name}
              </h1>
            </div>

            {/* Price Row */}
            <div className="flex items-baseline gap-3">
              <span className="text-2xl sm:text-3xl font-extrabold text-stone-950">
                {formatNaira(currentPrice)}
              </span>
              {product.compareAtPrice && product.compareAtPrice > currentPrice && (
                <>
                  <span className="text-base text-stone-400 line-through">
                    {formatNaira(product.compareAtPrice)}
                  </span>
                  <span className="text-xs font-semibold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                    Save {formatNaira(product.compareAtPrice - currentPrice)}
                  </span>
                </>
              )}
            </div>

            {/* Stock Status */}
            <div>
              {isOutOfStock ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-600 bg-red-50 px-2.5 py-1 rounded">
                  Out of Stock
                </span>
              ) : currentStock <= 5 ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 bg-amber-50 px-2.5 py-1 rounded">
                  Only {currentStock} bottles left in Lagos hub
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
                  In Stock — Ready for dispatch
                </span>
              )}
            </div>

            {/* Description */}
            <p className="text-sm text-stone-600 leading-relaxed">
              {product.description}
            </p>

            {/* Generic Variant Selector */}
            {product.variants.length > 0 && (
              <div className="space-y-2 pt-2">
                <label className="text-xs font-bold text-stone-800 uppercase tracking-wider">
                  Select {product.variants[0]?.name || "Size"}:
                </label>
                <div className="flex flex-wrap gap-2.5">
                  {product.variants.map((variant) => {
                    const isSelected = selectedVariant?.id === variant.id;
                    return (
                      <button
                        key={variant.id}
                        type="button"
                        onClick={() => setSelectedVariant(variant)}
                        className={`px-4 py-2 text-xs font-semibold rounded-md border transition ${
                          isSelected
                            ? "bg-stone-900 text-white border-stone-900 shadow-sm"
                            : "bg-white text-stone-700 border-stone-300 hover:border-stone-500"
                        }`}
                      >
                        {variant.value} — {formatNaira(variant.price)}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Quantity Stepper & Add to Bag Buttons */}
            <div className="space-y-3 pt-3">
              <div className="flex items-center gap-3">
                <div className="flex items-center border border-stone-300 rounded-md bg-white">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    disabled={quantity <= 1 || isOutOfStock}
                    className="p-2.5 hover:bg-stone-100 text-stone-600 transition disabled:opacity-40"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-12 text-center text-sm font-semibold text-stone-900">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(currentStock, q + 1))}
                    disabled={quantity >= currentStock || isOutOfStock}
                    className="p-2.5 hover:bg-stone-100 text-stone-600 transition disabled:opacity-40"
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
                  className="flex-1 py-3 px-6 bg-brand hover:bg-brand-hover text-white text-sm font-semibold rounded-md flex items-center justify-center gap-2 transition shadow-md disabled:bg-stone-300 disabled:cursor-not-allowed"
                >
                  {isAdding ? (
                    <>
                      <Check className="w-4 h-4" /> Added to Bag
                    </>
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
                className="w-full py-3 px-4 bg-stone-100 hover:bg-stone-200 text-stone-900 text-xs font-semibold rounded-md border border-stone-300 flex items-center justify-center gap-2 transition"
              >
                Order This via WhatsApp <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Quick Guarantees */}
            <div className="grid grid-cols-2 gap-3 pt-4 border-t border-stone-200 text-xs text-stone-500">
              <div className="flex items-center gap-2">
                <Truck className="w-4 h-4 text-stone-700" />
                <span>Fast Dispatch Nationwide</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-stone-700" />
                <span>Order on WhatsApp</span>
              </div>
            </div>
          </div>

          {/* Details / Flexible Attributes List */}
          {product.attributes && Object.keys(product.attributes).length > 0 && (
            <div className="pt-6 border-t border-stone-200 space-y-3">
              <h3 className="text-xs font-bold text-stone-900 uppercase tracking-wider">
                Product Details & Composition
              </h3>
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                {Object.entries(product.attributes).map(([key, value]) => (
                  <div key={key} className="p-2.5 bg-stone-50 rounded border border-stone-200/60">
                    <dt className="font-semibold text-stone-900">{key}</dt>
                    <dd className="text-stone-600 mt-0.5">{value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </div>
      </div>

      {/* Sticky Mobile Add to Bag Bar */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 glass-panel border-t border-stone-200 p-3 px-4 shadow-elevated flex items-center justify-between gap-3">
        <div>
          <p className="text-xs text-stone-500 line-clamp-1">{product.name}</p>
          <p className="text-sm font-bold text-stone-950">
            {formatNaira(currentPrice)}
          </p>
        </div>
        <button
          onClick={handleAddToCart}
          disabled={isOutOfStock || isAdding}
          className="px-5 py-2.5 bg-brand hover:bg-brand-hover text-white text-xs font-semibold rounded-md flex items-center gap-1.5 transition shadow-sm disabled:opacity-40"
        >
          {isAdding ? <Check className="w-4 h-4" /> : <ShoppingBag className="w-4 h-4" />}
          Add to Bag
        </button>
      </div>
    </>
  );
}
