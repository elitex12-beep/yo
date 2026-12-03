import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Product } from '@/lib/supabase';

export type CartLine = { product: Product; quantity: number };

const KEY = 'ilam-cart-v1';
const MAX_QTY = 20;

function load(): CartLine[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(raw) ? raw.filter((l) => l?.product?.id && l.quantity > 0) : [];
  } catch {
    return [];
  }
}

export function useCart() {
  const [lines, setLines] = useState<CartLine[]>(load);

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(lines));
  }, [lines]);

  const add = useCallback((product: Product, quantity = 1) => {
    setLines((prev) => {
      const limit = Math.min(MAX_QTY, product.stock);
      const existing = prev.find((l) => l.product.id === product.id);
      if (existing) {
        return prev.map((l) => (l.product.id === product.id ? { ...l, quantity: Math.min(limit, l.quantity + quantity) } : l));
      }
      return [...prev, { product, quantity: Math.min(limit, quantity) }];
    });
  }, []);

  const setQuantity = useCallback((id: string, quantity: number) => {
    setLines((prev) =>
      quantity <= 0
        ? prev.filter((l) => l.product.id !== id)
        : prev.map((l) => (l.product.id === id ? { ...l, quantity: Math.min(MAX_QTY, l.product.stock, quantity) } : l)),
    );
  }, []);

  const clear = useCallback(() => setLines([]), []);

  const count = useMemo(() => lines.reduce((s, l) => s + l.quantity, 0), [lines]);
  const subtotal = useMemo(() => lines.reduce((s, l) => s + l.quantity * Number(l.product.price), 0), [lines]);

  return { lines, add, setQuantity, clear, count, subtotal };
}

export type Cart = ReturnType<typeof useCart>;
