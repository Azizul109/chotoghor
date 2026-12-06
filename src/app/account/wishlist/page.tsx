"use client";

import Link from "next/link";
import { ProductCard } from "@/components/ProductCard";
import { useCatalog } from "@/lib/client/useCatalog";
import { useLang } from "@/lib/i18n";
import { useWishlist } from "@/lib/client/wishlist";

export default function WishlistPage() {
  const snap = useCatalog();
  const { t } = useLang();
  const { ids, toggle } = useWishlist();
  const items = snap && ids ? snap.products.filter((p) => ids.has(p.id)) : null;
  return (
    <div>
      <h1 className="text-2xl font-bold text-brand">{t("Wishlist", "পছন্দের তালিকা")}</h1>
      {items === null ? <p className="mt-4 text-slate-500">{t("Loading...", "লোড হচ্ছে...")}</p> : items.length === 0 ? (
        <p className="mt-4 text-slate-600">{t("Nothing saved yet. Tap \"Save to wishlist\" on a product.", "এখনও কিছু সেভ করা হয়নি। কোনো পণ্যে \"পছন্দের তালিকায় রাখুন\" চাপুন।")} <Link href="/shop" className="font-semibold text-accent hover:underline">{t("Browse products", "পণ্য দেখুন")}</Link></p>
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-3">
          {items.map((p) => (
            <div key={p.id}>
              <ProductCard product={p} />
              <button onClick={() => toggle(p.id).catch(() => {})} className="mt-1 w-full text-center text-xs text-red-600 hover:underline">{t("Remove", "সরিয়ে ফেলুন")}</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
