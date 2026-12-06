"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { ProductCard } from "@/components/ProductCard";
import { site } from "@/config/site";
import type { CatalogSnapshot } from "@/lib/catalog-types";

type Sort = "new" | "price-asc" | "price-desc";

export function ShopClient({ initial }: { initial: CatalogSnapshot }) {
  const params = useSearchParams();
  const [snap, setSnap] = useState(initial);
  const [q, setQ] = useState(params.get("q") ?? "");
  const [cat, setCat] = useState(params.get("category") ?? "");
  const [sort, setSort] = useState<Sort>("new");
  const [inStock, setInStock] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch(site.catalogUrl)
      .then((r) => (r.ok ? (r.json() as Promise<CatalogSnapshot>) : null))
      .then((s) => { if (!cancelled && s) setSnap(s); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    let out = snap.products.filter((p) => {
      if (cat && p.categorySlug !== cat) return false;
      if (inStock && p.stock <= 0) return false;
      if (!term) return true;
      return [p.name, p.shortDescription ?? "", ...p.tags].join(" ").toLowerCase().includes(term);
    });
    out = [...out];
    if (sort === "price-asc") out.sort((a, b) => a.price - b.price);
    else if (sort === "price-desc") out.sort((a, b) => b.price - a.price);
    else out.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return out;
  }, [snap, q, cat, sort, inStock]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <nav className="text-sm text-slate-500"><Link href="/" className="hover:text-brand">Home</Link> / Shop</nav>
      <h1 className="mt-2 text-2xl font-bold text-brand">All products</h1>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products" aria-label="Search" className="min-w-52 flex-1 rounded-full border border-slate-300 px-4 py-2 text-sm outline-none focus:border-brand" />
        <select value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Category" className="rounded-full border border-slate-300 px-3 py-2 text-sm">
          <option value="">All categories</option>
          {snap.categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
        </select>
        <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Sort" className="rounded-full border border-slate-300 px-3 py-2 text-sm">
          <option value="new">Newest</option>
          <option value="price-asc">Price: low to high</option>
          <option value="price-desc">Price: high to low</option>
        </select>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={inStock} onChange={(e) => setInStock(e.target.checked)} /> In stock only</label>
      </div>

      <p className="mt-4 text-sm text-slate-500">{list.length} product{list.length === 1 ? "" : "s"}</p>
      {list.length === 0 ? (
        <p className="mt-8 text-slate-500">Nothing matches your search.</p>
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-4">{list.map((p) => <ProductCard key={p.id} product={p} />)}</div>
      )}
    </div>
  );
}
