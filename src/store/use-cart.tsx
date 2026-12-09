"use client";

import React, { createContext, useContext, useEffect, useState, useMemo } from "react";

export interface CartItem {
  productId: string;
  slug: string;
  name: string;
  variantId?: string | null;
  variantLabel?: string | null;
  price: number;
  quantity: number;
  image: string;
  maxStock?: number;
}

interface CartContextType {
  items: CartItem[];
  isOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  toggleCart: () => void;
  addItem: (item: Omit<CartItem, "quantity">, quantity?: number) => void;
  removeItem: (productId: string, variantId?: string | null) => void;
  updateQuantity: (productId: string, variantId: string | null | undefined, quantity: number) => void;
  clearCart: () => void;
  subtotal: number;
  totalCount: number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

const STORAGE_KEY = "md_store_cart_v1";

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isMounted, setIsMounted] = useState(false);

  // Load from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        setItems(JSON.parse(stored));
      }
    } catch (e) {
      console.error("Failed to load cart from storage:", e);
    }
    setIsMounted(true);
  }, []);

  // Save to localStorage when items change
  useEffect(() => {
    if (!isMounted) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch (e) {
      console.error("Failed to persist cart:", e);
    }
  }, [items, isMounted]);

  const openCart = () => setIsOpen(true);
  const closeCart = () => setIsOpen(false);
  const toggleCart = () => setIsOpen((prev) => !prev);

  const addItem = (item: Omit<CartItem, "quantity">, quantity = 1) => {
    if (typeof item.maxStock === "number" && item.maxStock <= 0) {
      return;
    }
    const safeQuantity = Math.max(1, quantity);
    setItems((prev) => {
      const index = prev.findIndex(
        (i) => i.productId === item.productId && (i.variantId || null) === (item.variantId || null)
      );

      if (index > -1) {
        const next = [...prev];
        const newQty = next[index].quantity + safeQuantity;
        const cap = typeof item.maxStock === "number" ? item.maxStock : next[index].maxStock;
        next[index] = {
          ...next[index],
          maxStock: cap,
          quantity: typeof cap === "number" ? Math.min(newQty, cap) : newQty,
        };
        return next;
      }

      const initialQty =
        typeof item.maxStock === "number" ? Math.min(safeQuantity, item.maxStock) : safeQuantity;
      return [...prev, { ...item, quantity: initialQty }];
    });
    setIsOpen(true);
  };

  const removeItem = (productId: string, variantId?: string | null) => {
    setItems((prev) =>
      prev.filter(
        (i) => !(i.productId === productId && (i.variantId || null) === (variantId || null))
      )
    );
  };

  const updateQuantity = (
    productId: string,
    variantId: string | null | undefined,
    quantity: number
  ) => {
    if (quantity <= 0) {
      removeItem(productId, variantId);
      return;
    }

    setItems((prev) =>
      prev.map((i) => {
        if (i.productId === productId && (i.variantId || null) === (variantId || null)) {
          return {
            ...i,
            quantity: typeof i.maxStock === "number" ? Math.min(quantity, Math.max(1, i.maxStock)) : quantity,
          };
        }
        return i;
      })
    );
  };

  const clearCart = () => setItems([]);

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [items]
  );

  const totalCount = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  return (
    <CartContext.Provider
      value={{
        items,
        isOpen,
        openCart,
        closeCart,
        toggleCart,
        addItem,
        removeItem,
        updateQuantity,
        clearCart,
        subtotal,
        totalCount,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}
