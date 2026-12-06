"use client";

import { useSyncExternalStore } from "react";

export type CartItem = { productId: string; slug: string; name: string; price: number; image: string | null; quantity: number };

const KEY = "cart:v1";
const MAX_QTY = 20;
const EMPTY: CartItem[] = [];
let raw: string | null = null;
let parsed: CartItem[] = EMPTY;
const listeners = new Set<() => void>();

function read(): CartItem[] {
  if (typeof window === "undefined") return EMPTY;
  const now = window.localStorage.getItem(KEY);
  if (now !== raw) {
    raw = now;
    try {
      const v = now ? JSON.parse(now) : [];
      parsed = Array.isArray(v) ? v : EMPTY;
    } catch {
      parsed = EMPTY;
    }
  }
  return parsed;
}

function write(items: CartItem[]) {
  window.localStorage.setItem(KEY, JSON.stringify(items));
  listeners.forEach((l) => l());
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => e.key === KEY && cb();
  window.addEventListener("storage", onStorage); // other tabs
  return () => { listeners.delete(cb); window.removeEventListener("storage", onStorage); };
}

export function useCart() {
  const items = useSyncExternalStore(subscribe, read, () => EMPTY);
  return {
    items,
    count: items.reduce((n, i) => n + i.quantity, 0),
    subtotal: items.reduce((n, i) => n + i.price * i.quantity, 0),
  };
}

export const cart = {
  add(item: Omit<CartItem, "quantity">, quantity = 1, maxStock = MAX_QTY) {
    const items = [...read()];
    const cap = Math.min(MAX_QTY, maxStock);
    const i = items.findIndex((x) => x.productId === item.productId);
    if (i >= 0) items[i] = { ...items[i], ...item, quantity: Math.min(cap, items[i].quantity + quantity) };
    else items.push({ ...item, quantity: Math.min(cap, quantity) });
    write(items);
  },
  setQuantity(productId: string, quantity: number) {
    write(read().map((i) => (i.productId === productId ? { ...i, quantity: Math.max(1, Math.min(MAX_QTY, quantity)) } : i)));
  },
  remove(productId: string) { write(read().filter((i) => i.productId !== productId)); },
  /** Syncs prices from the live catalog; drops items that no longer exist. */
  refresh(live: { id: string; price: number; stock: number; name: string; image: string | null }[]) {
    const map = new Map(live.map((p) => [p.id, p]));
    const next = read().flatMap((i) => {
      const p = map.get(i.productId);
      if (!p) return [];
      return [{ ...i, price: p.price, name: p.name, image: p.image }];
    });
    if (JSON.stringify(next) !== JSON.stringify(read())) write(next);
  },
  clear() { write([]); },
};
