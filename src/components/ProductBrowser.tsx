"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { ProductCard } from "@/components/ProductCard";
import { site } from "@/config/site";
import type { CatalogProduct, CatalogSnapshot } from "@/lib/catalog-types";
import { formatPrice } from "@/lib/format";

type Sort = "recommended" | "new" | "price-asc" | "price-desc" | "rating";
const PAGE = 24;

const SORTS: [Sort, string][] = [["recommended", "Recommended"], ["new", "Newest"], ["price-asc", "Price: low to high"], ["price-desc", "Price: high to low"], ["rating", "Top rated"]];
const PRICE_PRESETS: [string, number | null, number | null][] = [["Under ৳500", null, 499], ["৳500 - ৳1,000", 500, 1000], ["৳1,000 - ৳3,000", 1000, 3000], ["Over ৳3,000", 3001, null]];

function sorter(sort: Sort) {
  return (a: CatalogProduct, b: CatalogProduct) => {
    if (sort === "price-asc") return a.price - b.price;
    if (sort === "price-desc") return b.price - a.price;
    if (sort === "rating") return (b.ratingAvg ?? 0) - (a.ratingAvg ?? 0) || (b.ratingCount ?? 0) - (a.ratingCount ?? 0);
    if (sort === "recommended") return Number(b.isFeatured) - Number(a.isFeatured) || b.createdAt.localeCompare(a.createdAt);
    return b.createdAt.localeCompare(a.createdAt);
  };
}

/** Shop / category listing with search, filters (price, option such as age or size, stock, sale) and sorting. */
export function ProductBrowser({ initial, fixedCategory, title, intro }: { initial: CatalogSnapshot; fixedCategory?: string; title: string; intro?: string | null }) {
  const params = useSearchParams();
  const [snap, setSnap] = useState(initial);
  const [q, setQ] = useState(params.get("q") ?? "");
  const [cat, setCat] = useState(fixedCategory ?? params.get("category") ?? "");
  const [sort, setSort] = useState<Sort>((params.get("sort") as Sort) || "recommended");
  const [inStock, setInStock] = useState(params.get("stock") === "1");
  const [onSale, setOnSale] = useState(params.get("sale") === "1");
  const [min, setMin] = useState(params.get("min") ?? "");
  const [max, setMax] = useState(params.get("max") ?? "");
  const [picked, setPicked] = useState<Record<string, string[]>>(() => {
    try { return JSON.parse(params.get("opt") ?? "{}"); } catch { return {}; }
  });
  const [shown, setShown] = useState(PAGE);
  const [filtersOpen, setFiltersOpen] = useState(false);
  useEffect(() => { if (window.matchMedia("(min-width: 768px)").matches) setFiltersOpen(true); }, []); // always open on desktop, collapsible on phones

  useEffect(() => {
    let cancelled = false;
    fetch(site.catalogUrl)
      .then((r) => (r.ok ? (r.json() as Promise<CatalogSnapshot>) : null))
      .then((s) => { if (!cancelled && s) setSnap(s); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  // Keep the filters in the address bar so a filtered view can be shared or bookmarked.
  useEffect(() => {
    const u = new URLSearchParams();
    if (q) u.set("q", q);
    if (!fixedCategory && cat) u.set("category", cat);
    if (sort !== "recommended") u.set("sort", sort);
    if (inStock) u.set("stock", "1");
    if (onSale) u.set("sale", "1");
    if (min) u.set("min", min);
    if (max) u.set("max", max);
    if (Object.values(picked).some((v) => v.length)) u.set("opt", JSON.stringify(picked));
    const qs = u.toString();
    window.history.replaceState(null, "", qs ? `?${qs}` : window.location.pathname);
  }, [q, cat, sort, inStock, onSale, min, max, picked, fixedCategory]);

  const inCategory = useMemo(() => snap.products.filter((p) => !cat || p.categorySlug === cat), [snap, cat]);

  // Option groups come from the products on screen: "Age" -> 0-3M, 3-6M ...; "Size" -> Size 18 ...
  const groups = useMemo(() => {
    const m = new Map<string, Set<string>>();
    for (const p of inCategory) for (const v of p.variants ?? []) {
      const g = p.variantLabel || "Option";
      m.set(g, (m.get(g) ?? new Set()).add(v.label));
    }
    return [...m].map(([name, vals]) => ({ name, values: [...vals].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })) }));
  }, [inCategory]);

  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    const lo = min ? Number(min) : null;
    const hi = max ? Number(max) : null;
    return inCategory
      .filter((p) => {
        if (inStock && p.stock <= 0) return false;
        if (onSale && !(p.compareAtPrice && p.compareAtPrice > p.price)) return false;
        if (lo !== null && p.price < lo) return false;
        if (hi !== null && p.price > hi) return false;
        for (const [g, vals] of Object.entries(picked)) {
          if (!vals.length) continue;
          if ((p.variantLabel || "Option") !== g) return false;
          if (!p.variants?.some((v) => vals.includes(v.label) && v.stock > 0)) return false;
        }
        return !term || [p.name, p.shortDescription ?? "", ...p.tags].join(" ").toLowerCase().includes(term);
      })
      .sort(sorter(sort));
  }, [inCategory, q, sort, inStock, onSale, min, max, picked]);

  const activeCount = [inStock, onSale, !!min || !!max, ...Object.values(picked).map((v) => v.length > 0)].filter(Boolean).length;
  const reset = () => { setInStock(false); setOnSale(false); setMin(""); setMax(""); setPicked({}); setQ(""); if (!fixedCategory) setCat(""); setShown(PAGE); };
  const toggle = (g: string, v: string) => { setShown(PAGE); setPicked((p) => { const cur = p[g] ?? []; return { ...p, [g]: cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v] }; }); };
  const preset = (lo: number | null, hi: number | null) => { setMin(lo === null ? "" : String(lo)); setMax(hi === null ? "" : String(hi)); setShown(PAGE); };

  const chip = (on: boolean) => `rounded-full border px-3 py-1 text-xs ${on ? "border-brand bg-brand text-white" : "border-slate-300 hover:border-brand"}`;
  const num = "w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm outline-none focus:border-brand";

  const panel = (
    <div className="space-y-5 text-sm">
      {!fixedCategory && (
        <div>
          <p className="font-semibold">Category</p>
          <select value={cat} onChange={(e) => { setCat(e.target.value); setPicked({}); setShown(PAGE); }} aria-label="Category" className="mt-2 w-full rounded-lg border border-slate-300 px-2 py-1.5">
            <option value="">All categories</option>
            {snap.categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
          </select>
        </div>
      )}
      <div>
        <p className="font-semibold">Price</p>
        <div className="mt-2 flex items-center gap-2">
          <input value={min} onChange={(e) => { setMin(e.target.value.replace(/\D/g, "")); setShown(PAGE); }} inputMode="numeric" placeholder="Min" aria-label="Minimum price" className={num} />
          <span>-</span>
          <input value={max} onChange={(e) => { setMax(e.target.value.replace(/\D/g, "")); setShown(PAGE); }} inputMode="numeric" placeholder="Max" aria-label="Maximum price" className={num} />
        </div>
        <div className="mt-2 flex flex-wrap gap-2">
          {PRICE_PRESETS.map(([label, lo, hi]) => <button type="button" key={label} onClick={() => preset(lo, hi)} className={chip(min === (lo === null ? "" : String(lo)) && max === (hi === null ? "" : String(hi)))}>{label}</button>)}
        </div>
      </div>
      {groups.map((g) => (
        <div key={g.name}>
          <p className="font-semibold">{g.name === "Age" ? "Baby's age" : g.name}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {g.values.map((v) => <button type="button" key={v} aria-pressed={(picked[g.name] ?? []).includes(v)} onClick={() => toggle(g.name, v)} className={chip((picked[g.name] ?? []).includes(v))}>{v}</button>)}
          </div>
        </div>
      ))}
      <div className="space-y-2">
        <label className="flex items-center gap-2"><input type="checkbox" checked={inStock} onChange={(e) => { setInStock(e.target.checked); setShown(PAGE); }} /> In stock only</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={onSale} onChange={(e) => { setOnSale(e.target.checked); setShown(PAGE); }} /> On sale</label>
      </div>
      {(activeCount > 0 || q) && <button type="button" onClick={reset} className="text-accent hover:underline">Clear all filters</button>}
    </div>
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <nav className="text-sm text-slate-500"><Link href="/" className="hover:text-brand">Home</Link> / {fixedCategory ? title : "Shop"}</nav>
      <h1 className="mt-2 text-2xl font-bold text-brand">{title}</h1>
      {intro && <p className="mt-1 text-slate-600">{intro}</p>}

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <input value={q} onChange={(e) => { setQ(e.target.value); setShown(PAGE); }} placeholder="Search products" aria-label="Search" className="min-w-52 flex-1 rounded-full border border-slate-300 px-4 py-2 text-sm outline-none focus:border-brand" />
        <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Sort" className="rounded-full border border-slate-300 px-3 py-2 text-sm">
          {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </div>

      <div className="mt-6 grid gap-8 md:grid-cols-[220px_1fr]">
        <aside>
          <details open={filtersOpen} onToggle={(e) => setFiltersOpen((e.target as HTMLDetailsElement).open)} className="rounded-xl border border-slate-200 p-4 md:border-0 md:p-0">
            <summary className="cursor-pointer font-semibold md:hidden">Filters{activeCount ? ` (${activeCount})` : ""}</summary>
            <div className="mt-4 md:mt-0">{panel}</div>
          </details>
        </aside>

        <div>
          <p className="text-sm text-slate-500" aria-live="polite">{list.length} product{list.length === 1 ? "" : "s"}{activeCount ? ` (filtered)` : ""}</p>
          {list.length === 0 ? (
            <div className="mt-8 text-slate-600">
              <p>Nothing matches these filters.</p>
              <button type="button" onClick={reset} className="mt-3 rounded-full border border-slate-300 px-5 py-2 text-sm font-medium hover:bg-soft">Clear filters</button>
            </div>
          ) : (
            <>
              <div className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-3">{list.slice(0, shown).map((p) => <ProductCard key={p.id} product={p} />)}</div>
              {list.length > shown && (
                <div className="mt-8 text-center">
                  <button type="button" onClick={() => setShown((n) => n + PAGE)} className="rounded-full border border-slate-300 px-8 py-3 text-sm font-semibold hover:bg-soft">Show more ({list.length - shown} left)</button>
                </div>
              )}
            </>
          )}
          {min || max ? <p className="mt-6 text-xs text-slate-400">Price filter: {min ? formatPrice(Number(min)) : "any"} to {max ? formatPrice(Number(max)) : "any"}</p> : null}
        </div>
      </div>
    </div>
  );
}
