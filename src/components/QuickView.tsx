"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import type { CatalogProduct } from "@/lib/catalog-types";
import { useLang } from "@/lib/i18n";
import { LiveOffer } from "./LiveOffer";
import { ProductImage } from "./ProductImage";

/** Modal with the essentials of a product (photo, options, price, add to cart) without leaving the list. */
export function QuickView({ product, onClose }: { product: CatalogProduct; onClose: () => void }) {
  const { t, pick } = useLang();
  const name = pick(product.name, product.nameBn);
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }} // click on the backdrop
      aria-label={t(`Quick view: ${name}`, `দ্রুত দেখুন: ${name}`)}
      className="m-auto w-[min(92vw,820px)] rounded-2xl p-0 backdrop:bg-black/50"
    >
      <div className="relative grid gap-6 p-5 sm:grid-cols-2 sm:p-6">
        <button type="button" onClick={() => ref.current?.close()} aria-label={t("Close", "বন্ধ করুন")} className="absolute right-3 top-3 z-10 rounded-full bg-white/90 px-3 py-1 text-lg leading-none shadow hover:bg-soft">&times;</button>
        <div className="relative aspect-square overflow-hidden rounded-xl bg-soft"><ProductImage src={product.image} name={name} sizes="(min-width:640px) 400px, 90vw" /></div>
        <div>
          <h2 className="pr-8 text-xl font-bold text-slate-900">{name}</h2>
          {product.shortDescription && <p className="mt-2 text-sm text-slate-600">{pick(product.shortDescription, product.shortDescriptionBn)}</p>}
          <div className="mt-4">
            <LiveOffer initial={{ id: product.id, slug: product.slug, name: product.name, nameBn: product.nameBn, image: product.image, price: product.price, compareAtPrice: product.compareAtPrice, stock: product.stock, variantLabel: product.variantLabel, variantLabelBn: product.variantLabelBn, variants: product.variants }} />
          </div>
          <Link href={`/product/${product.slug}`} className="mt-5 inline-block text-sm font-semibold text-accent hover:underline">{t("View full details", "পুরো বিবরণ দেখুন")} &rarr;</Link>
        </div>
      </div>
    </dialog>
  );
}
