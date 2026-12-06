"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { site } from "@/config/site";
import type { CatalogSnapshot, CatalogVariant } from "@/lib/catalog-types";
import { cart, itemKey, useCart } from "@/lib/client/cart";
import { discountPercent, formatPrice } from "@/lib/format";

type Initial = { id: string; slug: string; name: string; image: string | null; price: number; compareAtPrice: number | null; stock: number; variantLabel?: string | null; variants?: CatalogVariant[] };

// Shows the build-time price/stock immediately, then refreshes it from the
// catalog snapshot so admin edits appear without a site rebuild.
export function LiveOffer({ initial }: { initial: Initial }) {
  const [offer, setOffer] = useState(initial);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const [variantId, setVariantId] = useState<string | null>(null);
  const { items } = useCart();

  useEffect(() => {
    let cancelled = false;
    fetch(site.catalogUrl)
      .then((r) => (r.ok ? (r.json() as Promise<CatalogSnapshot>) : null))
      .then((snap) => {
        const p = snap?.products.find((x) => x.id === initial.id);
        if (!cancelled && p) setOffer((o) => ({ ...o, price: p.price, compareAtPrice: p.compareAtPrice, stock: p.stock, variants: p.variants, variantLabel: p.variantLabel }));
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [initial.id]);

  const variants = offer.variants?.length ? offer.variants : null;
  const chosen = variants?.find((v) => v.id === variantId) ?? null;
  const shownPrice = chosen ? chosen.price : offer.price; // product price is "from" the cheapest option
  const shownStock = chosen ? chosen.stock : variants ? offer.stock : offer.stock;
  const needsChoice = !!variants && !chosen;
  const off = discountPercent(shownPrice, offer.compareAtPrice);
  const inCart = items.find((i) => itemKey(i) === itemKey({ productId: offer.id, variantId: chosen?.id }))?.quantity ?? 0;
  const available = Math.max(0, Math.min(20, shownStock) - inCart);

  function add() {
    if (needsChoice) return;
    cart.add({ productId: offer.id, variantId: chosen?.id ?? null, variantLabel: chosen?.label ?? null, slug: offer.slug, name: offer.name, price: shownPrice, image: offer.image }, qty, shownStock);
    setAdded(true);
    setQty(1);
    setTimeout(() => setAdded(false), 2500);
  }

  return (
    <div>
      <div className="flex items-baseline gap-3">
        {variants && !chosen && new Set(variants.map((v) => v.price)).size > 1 && <span className="text-sm text-slate-500">From</span>}
        <span className="text-3xl font-bold text-brand">{formatPrice(shownPrice)}</span>
        {offer.compareAtPrice && offer.compareAtPrice > offer.price && (
          <>
            <span className="text-slate-400 line-through">{formatPrice(offer.compareAtPrice)}</span>
            <span className="rounded bg-accent px-2 py-0.5 text-xs font-semibold text-white">Save {off}%</span>
          </>
        )}
      </div>
      {variants && (
        <fieldset className="mt-4">
          <legend className="text-sm font-medium">{offer.variantLabel || "Option"}{chosen ? `: ${chosen.label}` : ""}</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {variants.map((v) => (
              <button type="button" key={v.id} disabled={v.stock <= 0} aria-pressed={variantId === v.id} onClick={() => { setVariantId(v.id); setQty(1); }}
                className={`rounded-lg border px-3 py-2 text-sm ${variantId === v.id ? "border-brand bg-brand text-white" : "border-slate-300 hover:border-brand"} disabled:cursor-not-allowed disabled:text-slate-300 disabled:line-through`}>{v.label}</button>
            ))}
          </div>
        </fieldset>
      )}
      <p className={`mt-3 text-sm font-medium ${shownStock > 0 ? "text-green-700" : "text-red-600"}`}>
        {needsChoice ? (offer.stock > 0 ? "Choose an option" : "Out of stock") : shownStock > 0 ? (shownStock <= 5 ? `Only ${shownStock} left` : "In stock") : "Out of stock"}
      </p>

      {offer.stock > 0 && (
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <div className="flex items-center rounded-full border border-slate-300">
            <button type="button" aria-label="Decrease" onClick={() => setQty((q) => Math.max(1, q - 1))} className="px-4 py-2 text-lg">-</button>
            <span className="w-8 text-center font-medium" aria-live="polite">{Math.min(qty, Math.max(1, available))}</span>
            <button type="button" aria-label="Increase" onClick={() => setQty((q) => Math.min(Math.max(1, available), q + 1))} className="px-4 py-2 text-lg">+</button>
          </div>
          <button onClick={add} disabled={needsChoice || available <= 0} className="flex-1 rounded-full bg-brand px-6 py-3 font-semibold text-white hover:bg-brand-600 disabled:bg-slate-300 disabled:text-slate-600 sm:flex-none">
            {needsChoice ? "Choose an option" : available <= 0 ? "Max quantity in cart" : "Add to cart"}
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
