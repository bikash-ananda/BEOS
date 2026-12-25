"use client";

import Link from "next/link";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export interface QuoteCartItem {
  id: string;
  sku: string;
  name: string;
  slug: string;
  unitPrice: number | null;
  currency: string;
  quantity: number;
}
interface QuoteCartValue {
  items: QuoteCartItem[];
  itemCount: number;
  addItem: (item: Omit<QuoteCartItem, "quantity">) => boolean;
  setQuantity: (id: string, quantity: number) => void;
  removeItem: (id: string) => void;
  clear: () => void;
  checkoutItems: QuoteCartItem[];
  addCheckoutItem: (item: Omit<QuoteCartItem, "quantity">) => boolean;
  setCheckoutQuantity: (id: string, quantity: number) => void;
  removeCheckoutItem: (id: string) => void;
  clearCheckout: () => void;
}
const STORAGE_KEY = "mitra-store-quote-cart";
const CHECKOUT_STORAGE_KEY = "mitra-store-checkout-cart";
const QuoteCartContext = createContext<QuoteCartValue | null>(null);

export function QuoteCartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<QuoteCartItem[]>([]);
  const [checkoutItems, setCheckoutItems] = useState<QuoteCartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const stored: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
      if (Array.isArray(stored)) {
        setItems(
          stored
            .filter(
              (item): item is QuoteCartItem =>
                item &&
                typeof item.id === "string" &&
                typeof item.sku === "string" &&
                typeof item.name === "string" &&
                typeof item.slug === "string" &&
                (item.unitPrice === null ||
                  (typeof item.unitPrice === "number" &&
                    Number.isFinite(item.unitPrice))) &&
                typeof item.currency === "string" &&
                ["NPR", "USD", "EUR", "INR"].includes(item.currency) &&
                Number.isInteger(item.quantity) &&
                item.quantity > 0 &&
                item.quantity <= 100000,
            )
            .slice(0, 8),
        );
      }
    } catch {
      localStorage.removeItem(STORAGE_KEY);
    }
    try {
      const storedCheckout: unknown = JSON.parse(
        localStorage.getItem(CHECKOUT_STORAGE_KEY) ?? "[]",
      );
      if (Array.isArray(storedCheckout)) {
        setCheckoutItems(
          storedCheckout
            .filter(
              (item): item is QuoteCartItem =>
                item &&
                typeof item.id === "string" &&
                typeof item.sku === "string" &&
                typeof item.name === "string" &&
                typeof item.slug === "string" &&
                typeof item.unitPrice === "number" &&
                Number.isFinite(item.unitPrice) &&
                typeof item.currency === "string" &&
                ["NPR", "USD", "EUR", "INR"].includes(item.currency) &&
                Number.isInteger(item.quantity) &&
                item.quantity > 0 &&
                item.quantity <= 100000,
            )
            .slice(0, 30),
        );
      }
    } catch {
      localStorage.removeItem(CHECKOUT_STORAGE_KEY);
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // The basket remains usable for this browser session if storage is unavailable.
    }
    try {
      localStorage.setItem(CHECKOUT_STORAGE_KEY, JSON.stringify(checkoutItems));
    } catch {
      // Checkout basket remains available for this browser session.
    }
  }, [hydrated, items, checkoutItems]);

  const addItem = useCallback(
    (item: Omit<QuoteCartItem, "quantity">) => {
      const existing = items.find((entry) => entry.id === item.id);
      if (!existing && items.length >= 8) return false;
      setItems(
        existing
          ? items.map((entry) =>
              entry.id === item.id
                ? { ...entry, quantity: Math.min(100000, entry.quantity + 1) }
                : entry,
            )
          : [...items, { ...item, quantity: 1 }],
      );
      return true;
    },
    [items],
  );

  const setQuantity = useCallback((id: string, quantity: number) => {
    if (!Number.isInteger(quantity) || quantity < 1) return;
    setItems((current) =>
      current.map((item) =>
        item.id === id ? { ...item, quantity: Math.min(quantity, 100000) } : item,
      ),
    );
  }, []);

  const removeItem = useCallback((id: string) => {
    setItems((current) => current.filter((item) => item.id !== id));
  }, []);
  const clear = useCallback(() => setItems([]), []);
  const addCheckoutItem = useCallback(
    (item: Omit<QuoteCartItem, "quantity">) => {
      const existing = checkoutItems.find((entry) => entry.id === item.id);
      if (!existing && checkoutItems.length >= 30) return false;
      setCheckoutItems(
        existing
          ? checkoutItems.map((entry) =>
              entry.id === item.id
                ? { ...entry, quantity: Math.min(100000, entry.quantity + 1) }
                : entry,
            )
          : [...checkoutItems, { ...item, quantity: 1 }],
      );
      return true;
    },
    [checkoutItems],
  );
  const setCheckoutQuantity = useCallback((id: string, quantity: number) => {
    if (!Number.isInteger(quantity) || quantity < 1) return;
    setCheckoutItems((current) =>
      current.map((item) =>
        item.id === id
          ? { ...item, quantity: Math.min(quantity, 100000) }
          : item,
      ),
    );
  }, []);
  const removeCheckoutItem = useCallback((id: string) => {
    setCheckoutItems((current) => current.filter((item) => item.id !== id));
  }, []);
  const clearCheckout = useCallback(() => setCheckoutItems([]), []);

  const value = useMemo(
    () => ({
      items,
      itemCount: items.reduce((total, item) => total + item.quantity, 0),
      addItem,
      setQuantity,
      removeItem,
      clear,
      checkoutItems,
      addCheckoutItem,
      setCheckoutQuantity,
      removeCheckoutItem,
      clearCheckout,
    }),
    [
      items,
      addItem,
      setQuantity,
      removeItem,
      clear,
      checkoutItems,
      addCheckoutItem,
      setCheckoutQuantity,
      removeCheckoutItem,
      clearCheckout,
    ],
  );

  return (
    <QuoteCartContext.Provider value={value}>
      {children}
    </QuoteCartContext.Provider>
  );
}

export function useQuoteCart() {
  const value = useContext(QuoteCartContext);
  if (!value) throw new Error("useQuoteCart must be used within QuoteCartProvider");
  return value;
}

export function StoreQuoteCartLink({ lang }: { lang: string }) {
  const { itemCount } = useQuoteCart();
  const label = lang === "ne" ? "कोटेसन सूची" : "Quote basket";
  const ariaLabel =
    lang === "ne"
      ? `कोटेसन सूची, ${itemCount} थान`
      : `Quotation basket, ${itemCount} units`;
  return (
    <Link
      className="store-cart-link"
      href={`/${lang}/store/quote`}
      aria-label={ariaLabel}
    >
      <span>{label}</span>
      <strong>{itemCount}</strong>
    </Link>
  );
}

export function StoreCheckoutCartLink({ lang }: { lang: string }) {
  const { checkoutItems } = useQuoteCart();
  const itemCount = checkoutItems.reduce((sum, item) => sum + item.quantity, 0);
  return (
    <Link
      className="store-cart-link"
      href={`/${lang}/store/checkout`}
      aria-label={
        lang === "ne"
          ? `किनमेल कार्ट, ${itemCount} थान`
          : `Shopping cart, ${itemCount} units`
      }
    >
      <span>{lang === "ne" ? "कार्ट" : "Cart"}</span>
      <strong>{itemCount}</strong>
    </Link>
  );
}
