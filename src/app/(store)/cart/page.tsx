"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { Plus, Minus, Trash2, ArrowRight, ShoppingBag, Building, Truck, Sparkles, MapPin, MessageSquare } from "lucide-react";
import { useCart } from "@/store/use-cart";
import { formatNaira } from "@/lib/formatters";
import { generateCartWhatsAppUrl } from "@/lib/whatsapp";

export default function CartPage() {
  const { items, updateQuantity, removeItem, clearCart, subtotal, totalCount } = useCart();
  const [deliverySettings, setDeliverySettings] = useState<{
    enableFreeDelivery: boolean;
    freeDeliveryThreshold: number;
    enablePickup: boolean;
  }>({
    enableFreeDelivery: false,
    freeDeliveryThreshold: 100000,
    enablePickup: false,
  });
  const [whatsappSettings, setWhatsappSettings] = useState<{
    brandName: string;
    whatsappNumber: string;
  } | null>(null);

  useEffect(() => {
    async function loadSettings() {
      try {
        const [feeRes, siteRes] = await Promise.all([
          fetch("/api/delivery-fees"),
          fetch("/api/settings"),
        ]);
        const [feeData, siteData] = await Promise.all([feeRes.json(), siteRes.json()]);
        if (feeData.settings) {
          setDeliverySettings(feeData.settings);
        }
        if (siteData.settings) {
          setWhatsappSettings({
            brandName: siteData.settings.brandName,
            whatsappNumber: siteData.settings.whatsappNumber,
          });
        }
      } catch (err) {
        console.warn("Failed to load cart settings:", err);
      }
    }
    loadSettings();
  }, []);

  if (items.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center">
        <div className="liquid-glass rounded-3xl p-10 sm:p-14 space-y-4">
          <div className="w-20 h-20 liquid-glass-subtle rounded-2xl flex items-center justify-center mx-auto text-brand">
            <ShoppingBag className="w-9 h-9" />
          </div>
          <h1 className="text-2xl font-extrabold text-stone-900">Your Bag is Empty</h1>
          <p className="text-sm text-stone-600 max-w-sm mx-auto leading-relaxed">
            Looks like you haven't added any fragrances to your bag yet. Explore our signature scents today.
          </p>
          <div className="pt-2">
            <Link
              href="/shop"
              className="inline-flex items-center gap-2 px-6 py-3 liquid-glass-button text-white text-sm font-semibold rounded-full transition"
            >
              Explore Fragrances <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="liquid-glass rounded-3xl p-6 flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-stone-900 tracking-tight">
            Shopping Bag ({totalCount})
          </h1>
          <p className="text-xs text-stone-500 mt-1">
            Review your selected fragrances before proceeding to WhatsApp checkout.
          </p>
        </div>
        <button
          type="button"
          onClick={clearCart}
          className="px-3.5 py-2 rounded-full liquid-glass-pill text-xs font-semibold text-stone-600 hover:text-red-700 transition"
        >
          Clear All
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Items List */}
        <div className="lg:col-span-2 space-y-4">
          {items.map((item) => (
            <div
              key={`${item.productId}-${item.variantId || "default"}`}
              className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 sm:p-5 liquid-glass-card rounded-2xl"
            >
              <div className="flex items-center gap-4">
                <div className="relative w-20 h-24 bg-stone-100 rounded-xl overflow-hidden flex-shrink-0 border border-white/60">
                  <Image
                    src={item.image}
                    alt={item.name}
                    fill
                    className="object-cover"
                    sizes="96px"
                  />
                </div>
                <div>
                  <Link
                    href={`/products/${encodeURIComponent(item.slug)}`}
                    className="text-base font-bold text-stone-900 hover:text-brand transition"
                  >
                    {item.name}
                  </Link>
                  {item.variantLabel && (
                    <p className="text-xs text-stone-500 mt-0.5">{item.variantLabel}</p>
                  )}
                  <p className="text-sm font-extrabold text-stone-950 mt-1">
                    {formatNaira(item.price)}
                  </p>
                </div>
              </div>

              {/* Controls */}
              <div className="flex items-center justify-between w-full sm:w-auto gap-6 pt-3 sm:pt-0 border-t sm:border-0 border-stone-200/70">
                <div className="flex items-center rounded-full liquid-glass-pill overflow-hidden">
                  <button
                    type="button"
                    onClick={() => updateQuantity(item.productId, item.variantId, item.quantity - 1)}
                    className="p-2 hover:bg-stone-100 text-stone-700 transition"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="px-3.5 text-xs font-bold text-stone-900">
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => updateQuantity(item.productId, item.variantId, item.quantity + 1)}
                    disabled={typeof item.maxStock === "number" && item.quantity >= item.maxStock}
                    className="p-2 hover:bg-stone-100 text-stone-700 transition disabled:opacity-40"
                    aria-label="Increase quantity"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="text-right">
                  <p className="text-sm font-extrabold text-stone-900">
                    {formatNaira(item.price * item.quantity)}
                  </p>
                  <button
                    type="button"
                    onClick={() => removeItem(item.productId, item.variantId)}
                    className="text-xs text-stone-500 hover:text-red-600 mt-1 transition inline-flex items-center gap-1"
                  >
                    <Trash2 className="w-3 h-3" /> Remove
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Liquid Glass Order Summary Box */}
        <div className="p-6 liquid-glass rounded-3xl space-y-5 h-fit">
          <h2 className="text-sm font-bold text-stone-900 uppercase tracking-[0.14em] pb-3 border-b border-stone-200/70">
            Order Summary
          </h2>

          <div className="space-y-3 text-sm">
            <div className="flex justify-between text-stone-600">
              <span>Items Subtotal</span>
              <span className="font-semibold text-stone-900">{formatNaira(subtotal)}</span>
            </div>
            <div className="flex justify-between text-stone-600">
              <span>Estimated Delivery</span>
              <span className="text-xs text-stone-500">Calculated at Checkout</span>
            </div>
            {deliverySettings.enableFreeDelivery && subtotal >= deliverySettings.freeDeliveryThreshold && (
              <div className="p-3 bg-emerald-50/90 text-emerald-800 border border-emerald-200/70 rounded-xl text-xs flex items-center gap-2 font-semibold">
                <Sparkles className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                <span>Eligible for Free Nationwide Delivery</span>
              </div>
            )}
            {deliverySettings.enableFreeDelivery && subtotal < deliverySettings.freeDeliveryThreshold && (
              <div className="p-2.5 liquid-glass-subtle rounded-xl text-[11px] text-stone-600 flex items-center gap-1.5">
                <Truck className="w-3.5 h-3.5 text-brand flex-shrink-0" />
                <span>
                  Add {formatNaira(deliverySettings.freeDeliveryThreshold - subtotal)} more for Free Delivery
                </span>
              </div>
            )}
            {deliverySettings.enablePickup && (
              <div className="p-2.5 bg-amber-50/80 border border-amber-200/70 rounded-xl text-[11px] text-amber-900 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-amber-700 flex-shrink-0" />
                <span>Free self-pickup also available at checkout</span>
              </div>
            )}
            <div className="pt-3 border-t border-stone-200/70 flex justify-between text-base font-extrabold text-stone-950">
              <span>Subtotal</span>
              <span className="text-brand">{formatNaira(subtotal)}</span>
            </div>
          </div>

          <div className="space-y-2.5 pt-2">
            <Link
              href="/checkout"
              className="w-full py-3.5 px-4 liquid-glass-button text-white text-center rounded-full text-sm font-semibold flex items-center justify-center gap-2 transition"
            >
              Proceed to Checkout <ArrowRight className="w-4 h-4" />
            </Link>
            {whatsappSettings && (
              <a
                href={generateCartWhatsAppUrl(whatsappSettings, items, subtotal)}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3 px-4 liquid-glass-pill text-stone-900 hover:text-brand text-center rounded-full text-xs font-semibold flex items-center justify-center gap-2 transition"
              >
                <MessageSquare className="w-4 h-4 text-brand" />
                Order this bag via WhatsApp
              </a>
            )}
            <Link
              href="/shop"
              className="w-full py-2 px-4 text-stone-600 hover:text-brand text-center rounded-full text-xs font-semibold block transition"
            >
              Continue Shopping
            </Link>
          </div>

          <div className="pt-4 border-t border-stone-200/70 flex items-center justify-center gap-3 text-[11px] text-stone-500">
            <span className="flex items-center gap-1">
              <Building className="w-3.5 h-3.5 text-brand" /> Bank Transfer on Confirmation
            </span>
            <span>•</span>
            <span>All 36 States</span>
          </div>
        </div>
      </div>
    </div>
  );
}
