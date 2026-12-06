import Link from "next/link";
import type { CatalogProduct } from "@/lib/catalog-types";
import { discountPercent, formatPrice } from "@/lib/format";
import { ProductImage } from "./ProductImage";
import { Stars } from "./Stars";

export function ProductCard({ product }: { product: CatalogProduct }) {
  const off = discountPercent(product.price, product.compareAtPrice);
  const out = product.stock <= 0;
  return (
    <Link href={`/product/${product.slug}`} className="group block overflow-hidden rounded-xl border border-slate-200 bg-white transition hover:shadow-md">
      <div className="relative aspect-square overflow-hidden bg-soft">
        <ProductImage src={product.image} name={product.name} />
        {off > 0 && <span className="absolute left-2 top-2 rounded bg-accent px-2 py-0.5 text-xs font-semibold text-white">-{off}%</span>}
        {out && <span className="absolute right-2 top-2 rounded bg-slate-800 px-2 py-0.5 text-xs font-semibold text-white">Sold out</span>}
      </div>
      <div className="p-3">
        <h3 className="line-clamp-2 min-h-10 text-sm font-medium text-slate-800 group-hover:text-brand">{product.name}</h3>
        {product.ratingCount ? <div className="mt-1"><Stars value={product.ratingAvg ?? 0} count={product.ratingCount} size={12} /></div> : null}
        <div className="mt-1 flex items-baseline gap-2">
          <span className="font-semibold text-brand">{formatPrice(product.price)}</span>
          {product.compareAtPrice && product.compareAtPrice > product.price && (
            <span className="text-xs text-slate-400 line-through">{formatPrice(product.compareAtPrice)}</span>
          )}
        </div>
      </div>
    </Link>
  );
}
