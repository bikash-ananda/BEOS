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
          typeof item.unitPrice === "number" && Number.isFinite(item.unitPrice) &&
          ["NPR", "USD", "EUR", "INR"].includes(item.currency) &&
          Number.isInteger(item.quantity) && item.quantity > 0 && item.quantity <= 100000
        ).slice(0, 8));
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
  }, [items]);
