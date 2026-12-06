"use client";

import { useEffect, useSyncExternalStore } from "react";
import { api } from "./api";
import { useUser } from "./user";

// Shared set of the signed-in customer's saved product ids.
let ids: ReadonlySet<string> | undefined;
let loadPromise: Promise<void> | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function load() {
  loadPromise ??= api<{ productIds: string[] }>("/api/v1/wishlist")
    .then((d) => { ids = new Set(d.productIds); emit(); })
    .catch(() => { loadPromise = null; });
  return loadPromise;
}

export function useWishlist() {
  const user = useUser();
  const current = useSyncExternalStore((cb) => { listeners.add(cb); return () => { listeners.delete(cb); }; }, () => ids, () => undefined);
  useEffect(() => {
    if (user === null) { ids = undefined; loadPromise = null; return; }
    if (user) void load();
  }, [user]);

  async function toggle(productId: string) {
    await load(); // never toggle against a half-loaded list
    const had = ids?.has(productId) ?? false;
    const next = new Set(ids ?? []);
    if (had) next.delete(productId); else next.add(productId);
    ids = next; emit(); // optimistic
    try {
      await api("/api/v1/wishlist", { method: had ? "DELETE" : "POST", json: { productId } });
    } catch (e) {
      const back = new Set(ids); if (had) back.add(productId); else back.delete(productId);
      ids = back; emit();
      throw e;
    }
  }
  return { ids: current, signedIn: user === undefined ? undefined : !!user, toggle }; // undefined = still checking
}
