"use client";

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from "react";
import { effectivePrice } from "./pricing";
import type { Product, CartItem } from "./store-data";

import { trackEvent } from "./track";
type CartContextType = {
  items: CartItem[];
  addItem: (productId: string, size: string, color: string, quantity?: number) => void;
  removeItem: (productId: string, size: string, color: string) => void;
  updateQuantity: (productId: string, size: string, color: string, quantity: number) => void;
  clearCart: () => void;
  /**
   * Removes lines whose product is no longer on sale (deleted, hidden or its
   * brand removed). Returns how many lines were dropped.
   */
  pruneMissing: (availableIds: Set<string>) => number;
  /** Swaps the whole bag — used when merging with the bag saved on the account. */
  replaceItems: (items: CartItem[]) => void;
  getCartTotal: () => number;
  getCartCount: () => number;
  getProduct: (productId: string) => Product | undefined;
  setProducts: (products: Product[]) => void;
  isHydrated: boolean;
  /** The slide-in bag: opened after an add so the shopper sees it land. */
  bagOpen: boolean;
  /** Line just added, `productId|size|color`, so the bag can highlight it. */
  bagHighlight: string | null;
  openBag: (highlight?: string | null) => void;
  closeBag: () => void;
};

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [isHydrated, setIsHydrated] = useState(false);
  const [bagOpen, setBagOpen] = useState(false);
  const [bagHighlight, setBagHighlight] = useState<string | null>(null);
  const openBag = useCallback((highlight: string | null = null) => {
    setBagHighlight(highlight);
    setBagOpen(true);
  }, []);
  const closeBag = useCallback(() => setBagOpen(false), []);

  useEffect(() => {
    const saved = localStorage.getItem("rudraksh-cart");
    if (saved) {
      try {
        setItems(JSON.parse(saved));
      } catch {
        setItems([]);
      }
    }
    setIsHydrated(true);
  }, []);

  useEffect(() => {
    if (isHydrated) {
      localStorage.setItem("rudraksh-cart", JSON.stringify(items));
    }
  }, [items, isHydrated]);

  const addItem = useCallback((productId: string, size: string, color: string, quantity = 1) => {
    trackEvent("add_to_cart");
    setItems((prev) => {
      const existing = prev.find(
        (item) => item.productId === productId && item.size === size && item.color === color
      );
      if (existing) {
        return prev.map((item) =>
          item.productId === productId && item.size === size && item.color === color
            ? { ...item, quantity: item.quantity + quantity }
            : item
        );
      }
      return [...prev, { productId, size, color, quantity }];
    });
  }, []);

  const removeItem = useCallback((productId: string, size: string, color: string) => {
    setItems((prev) =>
      prev.filter(
        (item) => !(item.productId === productId && item.size === size && item.color === color)
      )
    );
  }, []);

  const updateQuantity = useCallback((productId: string, size: string, color: string, quantity: number) => {
    if (quantity <= 0) {
      removeItem(productId, size, color);
      return;
    }
    setItems((prev) =>
      prev.map((item) =>
        item.productId === productId && item.size === size && item.color === color
          ? { ...item, quantity }
          : item
      )
    );
  }, [removeItem]);

  const clearCart = useCallback(() => setItems([]), []);
  const replaceItems = useCallback((next: CartItem[]) => setItems(next), []);
  const pruneMissing = useCallback(
    (availableIds: Set<string>) => {
      const missing = items.filter((item) => !availableIds.has(item.productId)).length;
      if (missing) setItems((prev) => prev.filter((item) => availableIds.has(item.productId)));
      return missing;
    },
    [items],
  );

  const getCartTotal = useCallback(() => {
    return items.reduce((total, item) => {
      const product = products.find((p) => p.id === item.productId);
      // Never `sale_price ?? price`: a ₹0 sale price would show the bag as free
      // while the server charges the list price.
      const price = product ? effectivePrice(product) : 0;
      return total + price * item.quantity;
    }, 0);
  }, [items, products]);

  const getCartCount = useCallback(() => {
    return items.reduce((count, item) => count + item.quantity, 0);
  }, [items]);

  const getProduct = useCallback((productId: string) => {
    return products.find((p) => p.id === productId);
  }, [products]);

  return (
    <CartContext.Provider
      value={{
        items,
        addItem,
        removeItem,
        updateQuantity,
        clearCart,
        replaceItems,
        pruneMissing,
        getCartTotal,
        getCartCount,
        getProduct,
        setProducts,
        isHydrated,
        bagOpen,
        bagHighlight,
        openBag,
        closeBag,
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
