"use client";

import Link from "next/link";
import { ProductCard } from "@/components/ProductCard";
import { useCatalog } from "@/lib/client/useCatalog";
import { useWishlist } from "@/lib/client/wishlist";

export default function WishlistPage() {
  const snap = useCatalog();
  const { ids, toggle } = useWishlist();
  const items = snap && ids ? snap.products.filter((p) => ids.has(p.id)) : null;
  return (
    <div>
      <h1 className="text-2xl font-bold text-brand">Wishlist</h1>
      {items === null ? <p className="mt-4 text-slate-500">Loading...</p> : items.length === 0 ? (
        <p className="mt-4 text-slate-600">Nothing saved yet. Tap &quot;Save to wishlist&quot; on a product. <Link href="/shop" className="font-semibold text-accent hover:underline">Browse products</Link></p>
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-3">
          {items.map((p) => (
            <div key={p.id}>
              <ProductCard product={p} />
              <button onClick={() => toggle(p.id).catch(() => {})} className="mt-1 w-full text-center text-xs text-red-600 hover:underline">Remove</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
