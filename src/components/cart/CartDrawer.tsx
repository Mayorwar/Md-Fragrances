"use client";

import React, { useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { X, Plus, Minus, Trash2, ShoppingBag, ArrowRight } from "lucide-react";
import { useCart } from "@/store/use-cart";
import { formatNaira } from "@/lib/formatters";

export function CartDrawer() {
  const { items, isOpen, closeCart, updateQuantity, removeItem, subtotal, totalCount } = useCart();

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        closeCart();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, closeCart]);

  // Lock body scroll when drawer is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden" role="dialog" aria-modal="true" aria-label="Shopping Bag">
      {/* Smoked Coconut Glass Backdrop */}
      <div
        className="fixed inset-0 bg-[#1D110A]/45 backdrop-blur-md transition-opacity"
        onClick={closeCart}
        aria-hidden="true"
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-6 sm:pl-10">
        <div className="w-screen max-w-md liquid-glass rounded-l-3xl border-r-0 flex flex-col overflow-hidden">
          {/* Header */}
          <div className="p-5 border-b border-stone-200/70 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-[#6B4226]/10 text-brand">
                <ShoppingBag className="w-4 h-4" />
              </div>
              <h2 className="text-base font-bold text-stone-900">
                Your Bag ({totalCount})
              </h2>
            </div>
            <button
              type="button"
              onClick={closeCart}
              className="p-2 text-stone-500 hover:text-stone-900 rounded-full liquid-glass-pill transition"
              aria-label="Close bag"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Cart Items List */}
          <div className="flex-1 overflow-y-auto p-5 space-y-3.5">
            {items.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-12">
                <div className="w-16 h-16 rounded-2xl liquid-glass-subtle flex items-center justify-center mb-4 text-brand">
                  <ShoppingBag className="w-7 h-7" />
                </div>
                <h3 className="text-base font-bold text-stone-900 mb-1">
                  Your bag is empty
                </h3>
                <p className="text-sm text-stone-500 max-w-xs mb-6 leading-relaxed">
                  Explore our collection of signature perfumes and find a scent that lingers.
                </p>
                <Link
                  href="/shop"
                  onClick={closeCart}
                  className="inline-flex items-center justify-center px-6 py-2.5 liquid-glass-button text-white text-xs font-semibold rounded-full transition"
                >
                  Explore Fragrances
                </Link>
              </div>
            ) : (
              items.map((item) => (
                <div
                  key={`${item.productId}-${item.variantId || "default"}`}
                  className="flex gap-3.5 p-3.5 rounded-2xl liquid-glass-subtle"
                >
                  <div className="relative w-20 h-24 bg-stone-100 rounded-xl overflow-hidden flex-shrink-0 border border-white/60">
                    <Image
                      src={item.image}
                      alt={item.name}
                      fill
                      className="object-cover"
                      sizes="80px"
                    />
                  </div>

                  <div className="flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex justify-between items-start gap-2">
                        <Link
                          href={`/products/${encodeURIComponent(item.slug)}`}
                          onClick={closeCart}
                          className="text-sm font-semibold text-stone-900 hover:text-brand transition line-clamp-1"
                        >
                          {item.name}
                        </Link>
                        <button
                          type="button"
                          onClick={() => removeItem(item.productId, item.variantId)}
                          className="text-stone-400 hover:text-red-600 p-1 transition"
                          aria-label={`Remove ${item.name}`}
                          title="Remove item"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      {item.variantLabel && (
                        <p className="text-xs text-stone-500 mt-0.5">{item.variantLabel}</p>
                      )}
                      <p className="text-sm font-bold text-stone-950 mt-1">
                        {formatNaira(item.price)}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-2 mt-2">
                      <div className="flex items-center rounded-full liquid-glass-pill overflow-hidden">
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(item.productId, item.variantId, item.quantity - 1)
                          }
                          className="p-1.5 hover:bg-stone-100 text-stone-700 transition"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="px-3 text-xs font-bold text-stone-900">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(item.productId, item.variantId, item.quantity + 1)
                          }
                          disabled={typeof item.maxStock === "number" && item.quantity >= item.maxStock}
                          className="p-1.5 hover:bg-stone-100 text-stone-700 transition disabled:opacity-40"
                          aria-label="Increase quantity"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                      <span className="text-xs font-semibold text-stone-600">
                        {formatNaira(item.price * item.quantity)}
                      </span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Footer & Checkout Call to Action */}
          {items.length > 0 && (
            <div className="p-5 border-t border-stone-200/70 bg-white/60 backdrop-blur-xl space-y-3.5">
              <div className="space-y-1">
                <div className="flex justify-between text-sm text-stone-600">
                  <span>Subtotal</span>
                  <span className="font-extrabold text-stone-950">{formatNaira(subtotal)}</span>
                </div>
                <p className="text-xs text-stone-500">
                  Delivery calculated at checkout based on destination state.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <Link
                  href="/cart"
                  onClick={closeCart}
                  className="w-full py-3 px-4 liquid-glass-pill text-stone-800 text-center rounded-full text-xs font-semibold transition"
                >
                  View Bag
                </Link>
                <Link
                  href="/checkout"
                  onClick={closeCart}
                  className="w-full py-3 px-4 liquid-glass-button text-white text-center rounded-full text-xs font-semibold flex items-center justify-center gap-1.5 transition"
                >
                  Checkout <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
