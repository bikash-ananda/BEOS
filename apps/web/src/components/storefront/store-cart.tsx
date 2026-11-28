"use client";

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
  unitPrice: number;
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
}
const STORAGE_KEY = "mitra-store-quote-cart";
const QuoteCartContext = createContext<QuoteCartValue | null>(null);

export function QuoteCartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<QuoteCartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const stored: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
      if (Array.isArray(stored)) {
        setItems(stored.filter((item): item is QuoteCartItem =>
          item && typeof item.id === "string" &&
          typeof item.sku === "string" &&
          typeof item.name === "string" &&
          typeof item.slug === "string" &&
          typeof item.unitPrice === "number" &&
          typeof item.currency === "string" &&
          Number.isInteger(item.quantity) && item.quantity > 0 && item.quantity <= 100000
        ).slice(0, 12));
      }
    } catch {
      localStorage.removeItem(STORAGE_KEY);
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [hydrated, items]);

  const addItem = useCallback((item: Omit<QuoteCartItem, "quantity">) => {
    let accepted = true;
    setItems((current) => {
      const existing = current.find((entry) => entry.id === item.id);
      if (existing) {
        return current.map((entry) =>
          entry.id === item.id
            ? { ...entry, quantity: Math.min(100000, entry.quantity + 1) }
            : entry,
        );
      }
      if (current.length >= 12) {
        accepted = false;
        return current;
      }
      return [...current, { ...item, quantity: 1 }];
    });
    return accepted;
  }, []);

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
  const value = useMemo(
    () => ({
      items,
      itemCount: items.reduce((total, item) => total + item.quantity, 0),
      addItem,
      setQuantity,
      removeItem,
      clear,
    }),
    [items, addItem, setQuantity, removeItem, clear],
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
  return (
    <a className="store-cart-link" href={`/${lang}/store/quote`} aria-label={`Quotation basket, ${itemCount} items`}>
      <span>Quote basket</span>
      <strong>{itemCount}</strong>
    </a>
  );
}
