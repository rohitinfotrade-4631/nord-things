"use client";

import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import {
  normalizeVariation,
  type CartItem,
  type CustomizationOption,
  type MenuItem,
  type SizeOption,
} from "@/types";

interface CartContextValue {
  items: CartItem[];
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  addItem: (
    menuItem: MenuItem,
    quantity?: number,
    selectedSize?: SizeOption | null,
    selectedVariation?: string | null,
    selectedCustomizations?: CustomizationOption[],
    variationDelta?: number
  ) => void;
  replaceItem: (
    oldCartKey: string,
    menuItem: MenuItem,
    quantity?: number,
    selectedSize?: SizeOption | null,
    selectedVariation?: string | null,
    selectedCustomizations?: CustomizationOption[],
    variationDelta?: number
  ) => void;
  removeItem: (cartKey: string) => void;
  updateQuantity: (cartKey: string, delta: number) => void;
  clearCart: () => void;
  totalCount: number;
  subtotal: number;
  tax: number;
  total: number;
}

const CartContext = createContext<CartContextValue | null>(null);
const STORAGE_KEY = "nord_things_cart_v1";

export function formatINR(amount: number): string {
  return `₹${Math.round(amount).toLocaleString("en-IN")}`;
}

export function buildCartItem(
  menuItem: MenuItem,
  quantity = 1,
  selectedSize: SizeOption | null = null,
  selectedVariation: string | null = null,
  selectedCustomizations: CustomizationOption[] = [],
  variationDelta?: number
): CartItem {
  const size = selectedSize ?? (menuItem.sizes.length > 0 ? menuItem.sizes[0] : null);
  const firstVar =
    menuItem.variations.length > 0 ? normalizeVariation(menuItem.variations[0]) : null;
  const variation = selectedVariation ?? (firstVar?.label || null);
  const varDelta =
    variationDelta !== undefined
      ? variationDelta
      : variation
      ? normalizeVariation(
          menuItem.variations.find((v) => normalizeVariation(v).label === variation) ||
            variation
        ).priceDelta
      : 0;

  const customSorted = [...selectedCustomizations].sort((a, b) =>
    a.label.localeCompare(b.label)
  );

  const unitPrice =
    menuItem.price +
    (size?.priceDelta || 0) +
    varDelta +
    customSorted.reduce((sum, c) => sum + c.price, 0);

  const cartKey = [
    menuItem.id,
    size?.label || "default",
    variation || "default",
    customSorted.map((c) => c.label).join(",") || "none",
  ].join("::");

  return {
    cartKey,
    menuItem,
    quantity,
    selectedSize: size,
    selectedVariation: variation,
    selectedVariationDelta: varDelta,
    selectedCustomizations: customSorted,
    unitPrice,
  };
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setItems(parsed);
      }
    } catch {
      // ignore storage errors
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore
    }
  }, [items, hydrated]);

  const addItem = (
    menuItem: MenuItem,
    quantity = 1,
    selectedSize: SizeOption | null = null,
    selectedVariation: string | null = null,
    selectedCustomizations: CustomizationOption[] = [],
    variationDelta?: number
  ) => {
    const built = buildCartItem(
      menuItem,
      quantity,
      selectedSize,
      selectedVariation,
      selectedCustomizations,
      variationDelta
    );

    setItems((prev) => {
      const idx = prev.findIndex((i) => i.cartKey === built.cartKey);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + quantity };
        return next;
      }
      return [...prev, built];
    });
  };

  const replaceItem = (
    oldCartKey: string,
    menuItem: MenuItem,
    quantity = 1,
    selectedSize: SizeOption | null = null,
    selectedVariation: string | null = null,
    selectedCustomizations: CustomizationOption[] = [],
    variationDelta?: number
  ) => {
    const built = buildCartItem(
      menuItem,
      quantity,
      selectedSize,
      selectedVariation,
      selectedCustomizations,
      variationDelta
    );

    setItems((prev) => {
      const filtered = prev.filter((i) => i.cartKey !== oldCartKey);
      const existingNewIdx = filtered.findIndex((i) => i.cartKey === built.cartKey);
      if (existingNewIdx >= 0) {
        const next = [...filtered];
        next[existingNewIdx] = {
          ...next[existingNewIdx],
          quantity: next[existingNewIdx].quantity + quantity,
        };
        return next;
      }
      return [...filtered, built];
    });
  };

  const removeItem = (cartKey: string) => {
    setItems((prev) => prev.filter((i) => i.cartKey !== cartKey));
  };

  const updateQuantity = (cartKey: string, delta: number) => {
    setItems((prev) =>
      prev
        .map((i) => (i.cartKey === cartKey ? { ...i, quantity: i.quantity + delta } : i))
        .filter((i) => i.quantity > 0)
    );
  };

  const clearCart = () => setItems([]);

  const { totalCount, subtotal, tax, total } = useMemo(() => {
    const count = items.reduce((acc, i) => acc + i.quantity, 0);
    const sub = items.reduce((acc, i) => acc + i.unitPrice * i.quantity, 0);
    const gst = Math.round(sub * 0.05);
    return {
      totalCount: count,
      subtotal: sub,
      tax: gst,
      total: sub + gst,
    };
  }, [items]);

  return (
    <CartContext.Provider
      value={{
        items,
        isOpen,
        setIsOpen,
        addItem,
        replaceItem,
        removeItem,
        updateQuantity,
        clearCart,
        totalCount,
        subtotal,
        tax,
        total,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
