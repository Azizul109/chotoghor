"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { site } from "@/config/site";
import type { CatalogSnapshot } from "@/lib/catalog-types";
import { cart, useCart } from "@/lib/client/cart";
import { discountPercent, formatPrice } from "@/lib/format";

type Initial = { id: string; slug: string; name: string; image: string | null; price: number; compareAtPrice: number | null; stock: number };

// Shows the build-time price/stock immediately, then refreshes it from the
// catalog snapshot so admin edits appear without a site rebuild.
export function LiveOffer({ initial }: { initial: Initial }) {
  const [offer, setOffer] = useState(initial);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const { items } = useCart();
  const inCart = items.find((i) => i.productId === initial.id)?.quantity ?? 0;

  useEffect(() => {
    let cancelled = false;
    fetch(site.catalogUrl)
      .then((r) => (r.ok ? (r.json() as Promise<CatalogSnapshot>) : null))
      .then((snap) => {
        const p = snap?.products.find((x) => x.id === initial.id);
        if (!cancelled && p) setOffer((o) => ({ ...o, price: p.price, compareAtPrice: p.compareAtPrice, stock: p.stock }));
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [initial.id]);

  const off = discountPercent(offer.price, offer.compareAtPrice);
  const available = Math.max(0, Math.min(20, offer.stock) - inCart);

  function add() {
    cart.add({ productId: offer.id, slug: offer.slug, name: offer.name, price: offer.price, image: offer.image }, qty, offer.stock);
    setAdded(true);
    setQty(1);
    setTimeout(() => setAdded(false), 2500);
  }

  return (
    <div>
      <div className="flex items-baseline gap-3">
        <span className="text-3xl font-bold text-brand">{formatPrice(offer.price)}</span>
        {offer.compareAtPrice && offer.compareAtPrice > offer.price && (
          <>
            <span className="text-slate-400 line-through">{formatPrice(offer.compareAtPrice)}</span>
            <span className="rounded bg-accent px-2 py-0.5 text-xs font-semibold text-white">Save {off}%</span>
          </>
        )}
      </div>
      <p className={`mt-2 text-sm font-medium ${offer.stock > 0 ? "text-green-700" : "text-red-600"}`}>
        {offer.stock > 0 ? (offer.stock <= 5 ? `Only ${offer.stock} left` : "In stock") : "Out of stock"}
      </p>

      {offer.stock > 0 && (
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <div className="flex items-center rounded-full border border-slate-300">
            <button type="button" aria-label="Decrease" onClick={() => setQty((q) => Math.max(1, q - 1))} className="px-4 py-2 text-lg">-</button>
            <span className="w-8 text-center font-medium" aria-live="polite">{Math.min(qty, Math.max(1, available))}</span>
            <button type="button" aria-label="Increase" onClick={() => setQty((q) => Math.min(Math.max(1, available), q + 1))} className="px-4 py-2 text-lg">+</button>
          </div>
          <button onClick={add} disabled={available <= 0} className="flex-1 rounded-full bg-brand px-6 py-3 font-semibold text-white hover:bg-brand-600 disabled:bg-slate-300 disabled:text-slate-600 sm:flex-none">
            {available <= 0 ? "Max quantity in cart" : "Add to cart"}
          </button>
        </div>
      )}
      {added && (
        <p role="status" className="mt-3 text-sm text-green-700">
          Added to cart. <Link href="/cart" className="font-semibold underline">View cart</Link>
        </p>
      )}
    </div>
  );
}
