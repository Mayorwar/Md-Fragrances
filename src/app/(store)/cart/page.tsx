"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { Plus, Minus, Trash2, ArrowRight, ShoppingBag, Building, Truck, Sparkles, MapPin } from "lucide-react";
import { useCart } from "@/store/use-cart";
import { formatNaira } from "@/lib/formatters";
import { BRAND_CONFIG } from "@/config/brand";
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
  const [whatsappSettings,setWhatsappSettings]=useState<{brandName:string;whatsappNumber:string}|null>(null);

  useEffect(() => {
    async function loadSettings() {
      try {
        const res = await fetch("/api/delivery-fees");
        const data = await res.json();
        if (data.settings) {
          setDeliverySettings(data.settings);
        }
      } catch (err) {
        console.warn("Failed to load cart delivery settings:", err);
      }
    }
    loadSettings();
  }, []);

  useEffect(()=>{fetch("/api/settings").then(r=>r.json()).then(d=>{if(d.settings)setWhatsappSettings({brandName:d.settings.brandName,whatsappNumber:d.settings.whatsappNumber})}).catch(()=>{});},[]);

  if (items.length === 0) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center">
        <div className="w-20 h-20 bg-stone-100 rounded-full flex items-center justify-center mx-auto mb-4 text-stone-400">
          <ShoppingBag className="w-10 h-10" />
        </div>
        <h1 className="text-2xl font-bold text-stone-900 mb-2">Your Bag is Empty</h1>
        <p className="text-sm text-stone-500 max-w-sm mx-auto mb-6">
          Looks like you haven't added anything to your bag yet. Explore our signature collection today.
        </p>
        <Link
          href="/shop"
          className="inline-flex items-center gap-2 px-6 py-3 bg-brand hover:bg-brand-hover text-white text-sm font-semibold rounded-md transition shadow-sm"
        >
          Explore the Catalog <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="border-b border-stone-200 pb-4 flex items-center justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-stone-900">
            Shopping Bag ({totalCount})
          </h1>
          <p className="text-xs text-stone-500 mt-1">
            Review your selected items before proceeding to secure checkout.
          </p>
        </div>
        <button
          onClick={clearCart}
          className="text-xs text-stone-500 hover:text-red-600 transition"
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
              className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 bg-white rounded-lg border border-stone-200 shadow-clean"
            >
              <div className="flex items-center gap-4">
                <div className="relative w-20 h-24 bg-stone-100 rounded-md overflow-hidden flex-shrink-0">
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
                    href={`/products/${item.slug}`}
                    className="text-base font-semibold text-stone-900 hover:text-brand transition"
                  >
                    {item.name}
                  </Link>
                  {item.variantLabel && (
                    <p className="text-xs text-stone-500 mt-0.5">{item.variantLabel}</p>
                  )}
                  <p className="text-sm font-bold text-stone-950 mt-1">
                    {formatNaira(item.price)}
                  </p>
                </div>
              </div>

              {/* Controls */}
              <div className="flex items-center justify-between w-full sm:w-auto gap-6 pt-2 sm:pt-0 border-t sm:border-0 border-stone-100">
                <div className="flex items-center border border-stone-300 rounded bg-stone-50">
                  <button
                    onClick={() => updateQuantity(item.productId, item.variantId, item.quantity - 1)}
                    className="p-1.5 hover:bg-stone-200 text-stone-600 transition"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="px-3 text-xs font-semibold text-stone-800">
                    {item.quantity}
                  </span>
                  <button
                    onClick={() => updateQuantity(item.productId, item.variantId, item.quantity + 1)}
                    className="p-1.5 hover:bg-stone-200 text-stone-600 transition"
                    aria-label="Increase quantity"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="text-right">
                  <p className="text-sm font-bold text-stone-900">
                    {formatNaira(item.price * item.quantity)}
                  </p>
                  <button
                    onClick={() => removeItem(item.productId, item.variantId)}
                    className="text-xs text-stone-400 hover:text-red-500 mt-0.5 transition flex items-center gap-1"
                  >
                    <Trash2 className="w-3 h-3" /> Remove
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Order Summary Box */}
        <div className="p-6 bg-white rounded-lg border border-stone-200 shadow-clean space-y-5 h-fit">
          <h2 className="text-base font-bold text-stone-900 uppercase tracking-wider pb-3 border-b border-stone-100">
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
              <div className="p-2.5 bg-emerald-50 text-emerald-800 rounded text-xs flex items-center gap-1.5 font-medium">
                <Sparkles className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                <span>Eligible for Free Nationwide Delivery</span>
              </div>
            )}
            {deliverySettings.enableFreeDelivery && subtotal < deliverySettings.freeDeliveryThreshold && (
              <div className="p-2 bg-stone-50 border border-stone-200/80 rounded text-[11px] text-stone-600 flex items-center gap-1.5">
                <Truck className="w-3.5 h-3.5 text-stone-500 flex-shrink-0" />
                <span>Add {formatNaira(deliverySettings.freeDeliveryThreshold - subtotal)} more for Free Delivery</span>
              </div>
            )}
            {deliverySettings.enablePickup && (
              <div className="p-2 bg-amber-50/70 border border-amber-200/60 rounded text-[11px] text-amber-900 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-amber-700 flex-shrink-0" />
                <span>Free self-pickup also available at checkout</span>
              </div>
            )}
            <div className="pt-3 border-t border-stone-100 flex justify-between text-base font-extrabold text-stone-950">
              <span>Subtotal</span>
              <span className="text-brand">{formatNaira(subtotal)}</span>
            </div>
          </div>

          <div className="space-y-2 pt-2">
            <Link
              href="/checkout"
              className="w-full py-3.5 px-4 bg-brand hover:bg-brand-hover text-white text-center rounded-md text-sm font-semibold flex items-center justify-center gap-2 transition shadow-sm"
            >
              Proceed to Checkout <ArrowRight className="w-4 h-4" />
            </Link>
            {whatsappSettings&&<a href={generateCartWhatsAppUrl(whatsappSettings,items,subtotal)} target="_blank" rel="noopener noreferrer" className="w-full py-3 px-4 bg-[#6B4226] hover:bg-[#4A2C17] text-white text-center rounded-md text-sm font-semibold flex items-center justify-center gap-2 transition">Order this cart via WhatsApp</a>}
            <Link
              href="/shop"
              className="w-full py-2.5 px-4 text-stone-600 hover:text-stone-900 text-center rounded-md text-xs font-medium block transition"
            >
              Continue Shopping
            </Link>
          </div>

          <div className="pt-4 border-t border-stone-100 flex items-center justify-center gap-4 text-xs text-stone-400">
            <span className="flex items-center gap-1">
              <Building className="w-3.5 h-3.5 text-stone-600" /> Bank Transfer on Confirmation
            </span>
            <span>•</span>
            <span>All 36 States Covered</span>
          </div>
        </div>
      </div>
    </div>
  );
}
