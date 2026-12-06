"use client";

import Link from "next/link";
import { useState } from "react";
import type { CatalogProduct } from "@/lib/catalog-types";
import { cart } from "@/lib/client/cart";
import { discountPercent } from "@/lib/format";
import { useLang } from "@/lib/i18n";
import { ProductImage } from "./ProductImage";
import { QuickView } from "./QuickView";
import { Stars } from "./Stars";

const NEW_DAYS = 14;

export function ProductCard({ product }: { product: CatalogProduct }) {
  const { t, pick, num, price } = useLang();
  const name = pick(product.name, product.nameBn);
  const [quick, setQuick] = useState(false);
  const [added, setAdded] = useState(false);
  const off = discountPercent(product.price, product.compareAtPrice);
  const out = product.stock <= 0;
  const n = product.variants?.length ?? 0;
  const from = n > 1 && new Set(product.variants!.map((v) => v.price)).size > 1;
  const isNew = Date.now() - new Date(product.createdAt).getTime() < NEW_DAYS * 86_400_000;

  function add() {
    cart.add({ productId: product.id, slug: product.slug, name: product.name, price: product.price, image: product.image }, 1, product.stock);
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  }

  return (
    <div className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition hover:shadow-md">
      <div className="relative aspect-square overflow-hidden bg-soft">
        <Link href={`/product/${product.slug}`} aria-label={name} className="absolute inset-0 block"><ProductImage src={product.image} name={name} /></Link>
        <div className="pointer-events-none absolute left-2 top-2 flex flex-col items-start gap-1">
          {off > 0 && <span className="rounded bg-accent px-2 py-0.5 text-xs font-semibold text-white">-{num(off)}%</span>}
          {isNew && !out && <span className="rounded bg-green-600 px-2 py-0.5 text-xs font-semibold text-white">{t("New", "নতুন")}</span>}
        </div>
        {out && <span className="pointer-events-none absolute right-2 top-2 rounded bg-slate-800 px-2 py-0.5 text-xs font-semibold text-white">{t("Sold out", "স্টক শেষ")}</span>}
        {n > 1 && !out && <span className="pointer-events-none absolute bottom-2 left-2 rounded bg-white/90 px-2 py-0.5 text-xs font-medium text-slate-700">{t(`${n} options`, `${num(n)}টি অপশন`)}</span>}
        <button type="button" onClick={() => setQuick(true)} aria-label={t(`Quick view ${name}`, `${name} দ্রুত দেখুন`)}
          className="absolute bottom-2 right-2 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-slate-700 shadow hover:bg-white sm:opacity-0 sm:transition sm:group-hover:opacity-100 sm:focus:opacity-100">{t("Quick view", "দ্রুত দেখুন")}</button>
      </div>
      <div className="flex flex-1 flex-col p-3">
        <h3 className="line-clamp-2 min-h-10 text-sm font-medium text-slate-800"><Link href={`/product/${product.slug}`} className="hover:text-brand">{name}</Link></h3>
        {product.ratingCount ? <div className="mt-1"><Stars value={product.ratingAvg ?? 0} count={product.ratingCount} size={12} /></div> : null}
        <div className="mt-1 flex items-baseline gap-2">
          {from && <span className="text-xs text-slate-500">{t("From", "শুরু")}</span>}
          <span className="font-semibold text-brand">{price(product.price)}</span>
          {product.compareAtPrice && product.compareAtPrice > product.price && <span className="text-xs text-slate-400 line-through">{price(product.compareAtPrice)}</span>}
        </div>
        <div className="mt-auto pt-3">
          {out ? (
            <button disabled className="w-full rounded-full bg-slate-200 py-2 text-sm font-semibold text-slate-500">{t("Sold out", "স্টক শেষ")}</button>
          ) : n > 0 ? (
            <button type="button" onClick={() => setQuick(true)} className="w-full rounded-full border border-brand py-2 text-sm font-semibold text-brand hover:bg-brand hover:text-white">{t("Select options", "অপশন বাছাই করুন")}</button>
          ) : (
            <button type="button" onClick={add} className="w-full rounded-full bg-brand py-2 text-sm font-semibold text-white hover:bg-brand-600">{added ? t("Added ✓", "যোগ হয়েছে ✓") : t("Add to cart", "কার্টে যোগ করুন")}</button>
          )}
        </div>
      </div>
      {quick && <QuickView product={product} onClose={() => setQuick(false)} />}
    </div>
  );
}
