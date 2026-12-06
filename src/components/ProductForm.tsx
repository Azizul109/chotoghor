"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api, IMAGE_RULES, uploadImage } from "@/lib/client/api";

type Cat = { id: string; name: string };
export type ProductInput = {
  id?: string; name: string; nameBn: string; shortDescriptionBn: string; descriptionBn: string; variantLabelBn: string; slug: string; shortDescription: string; description: string; categoryId: string;
  price: string; compareAtPrice: string; sku: string; stock: string; images: string[]; tags: string; isActive: boolean; isFeatured: boolean;
  seoTitle: string; seoDescription: string; variantLabel: string;
  variants: { id?: string; label: string; sku: string; price: string; stock: string; isActive: boolean }[];
};

export const emptyProduct: ProductInput = {
  name: "", nameBn: "", shortDescriptionBn: "", descriptionBn: "", variantLabelBn: "", slug: "", shortDescription: "", description: "", categoryId: "", price: "", compareAtPrice: "", sku: "", stock: "0",
  images: [], tags: "", isActive: true, isFeatured: false, seoTitle: "", seoDescription: "", variantLabel: "", variants: [],
};

export function ProductForm({ initial }: { initial: ProductInput }) {
  const router = useRouter();
  const [f, setF] = useState(initial);
  const [cats, setCats] = useState<Cat[]>([]);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");

  useEffect(() => { api<{ categories: Cat[] }>("/api/v1/admin/categories").then((d) => setCats(d.categories)).catch(() => {}); }, []);
  const hasVariants = f.variants.length > 0;
  const setVariant = (i: number, patch: Partial<ProductInput["variants"][number]>) => setF((p) => ({ ...p, variants: p.variants.map((v, j) => (j === i ? { ...v, ...patch } : v)) }));
  const set = <K extends keyof ProductInput>(k: K, v: ProductInput[K]) => setF((p) => ({ ...p, [k]: v }));

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    setUploading(true); setError(""); setNote("");
    const urls: string[] = [];
    const notes: string[] = [];
    const errors: string[] = [];
    const room = 8 - f.images.length;
    const picked = Array.from(files);
    if (picked.length > room) errors.push(`Only ${room} more image${room === 1 ? "" : "s"} allowed (max 8 per product)`);
    for (const file of picked.slice(0, room)) {
      try { const r = await uploadImage(file); urls.push(r.url); notes.push(r.note); }
      catch (e) { errors.push(e instanceof Error ? e.message : "Upload failed"); }
    }
    if (urls.length) setF((p) => ({ ...p, images: [...p.images, ...urls] }));
    if (notes.length) setNote(`Uploaded: ${notes.join("; ")}`);
    if (errors.length) setError(errors.join(". "));
    setUploading(false);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError(""); setNote("");
    const body = {
      name: f.name, nameBn: f.nameBn, shortDescriptionBn: f.shortDescriptionBn, descriptionBn: f.descriptionBn, variantLabelBn: f.variantLabelBn, slug: f.slug, shortDescription: f.shortDescription, description: f.description,
      categoryId: f.categoryId || null, price: Number(f.price), compareAtPrice: f.compareAtPrice ? Number(f.compareAtPrice) : null,
      sku: f.sku, stock: Number(f.stock), images: f.images,
      tags: f.tags.split(",").map((t) => t.trim()).filter(Boolean), isActive: f.isActive, isFeatured: f.isFeatured,
      seoTitle: f.seoTitle, seoDescription: f.seoDescription, variantLabel: f.variantLabel,
      variants: f.variants.map((v) => ({ id: v.id, label: v.label, sku: v.sku, price: v.price === "" ? null : Number(v.price), stock: Number(v.stock || 0), isActive: v.isActive })),
    };
    try {
      const res = await api<{ product: { id: string }; needsPublish: boolean }>(f.id ? `/api/v1/admin/products/${f.id}` : "/api/v1/admin/products", { method: f.id ? "PUT" : "POST", json: body });
      if (!f.id) router.replace(`/admin/products/${res.product.id}`);
      setNote(res.needsPublish ? "Saved. Use \"Publish site\" on the dashboard so the change appears on the storefront pages." : "Saved. Price and stock are live now.");
    } catch (err) { setError(err instanceof Error ? err.message : "Save failed"); }
    setBusy(false);
  }

  const input = "mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand";
  const label = "block text-sm font-medium";
  return (
    <form onSubmit={save} className="space-y-5">
      <h1 className="text-2xl font-bold text-brand">{f.id ? "Edit product" : "New product"}</h1>
      <label className={label}>Name<input required className={input} value={f.name} onChange={(e) => set("name", e.target.value)} /></label>
      <label className={label}>Name in Bangla (বাংলা, optional)<input lang="bn" className={input} value={f.nameBn} onChange={(e) => set("nameBn", e.target.value)} placeholder="বাংলা নাম" /></label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={label}>Category
          <select className={input} value={f.categoryId} onChange={(e) => set("categoryId", e.target.value)}>
            <option value="">No category</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        <label className={label}>URL slug (optional)<input className={input} value={f.slug} onChange={(e) => set("slug", e.target.value)} placeholder="auto from name" /></label>
        <label className={label}>Price (৳)<input required type="number" min={0} className={input} value={f.price} onChange={(e) => set("price", e.target.value)} /></label>
        <label className={label}>Old price (৳, optional)<input type="number" min={0} className={input} value={f.compareAtPrice} onChange={(e) => set("compareAtPrice", e.target.value)} /></label>
        <label className={label}>Stock{hasVariants && <span className="font-normal text-slate-500"> (total of the options below)</span>}<input required={!hasVariants} disabled={hasVariants} type="number" min={0} className={`${input} disabled:bg-soft`} value={hasVariants ? f.variants.filter((v) => v.isActive).reduce((n, v) => n + Number(v.stock || 0), 0) : f.stock} onChange={(e) => set("stock", e.target.value)} /></label>
        <label className={label}>SKU (optional)<input className={input} value={f.sku} onChange={(e) => set("sku", e.target.value)} /></label>
      </div>
      <label className={label}>Short description<input className={input} value={f.shortDescription} onChange={(e) => set("shortDescription", e.target.value)} /></label>
      <label className={label}>Description<textarea rows={6} className={input} value={f.description} onChange={(e) => set("description", e.target.value)} /></label>
      <details className="rounded-lg border border-slate-200 p-3" open={Boolean(f.shortDescriptionBn || f.descriptionBn)}>
        <summary className="cursor-pointer text-sm font-medium">Bangla text (বাংলা, optional)</summary>
        <p className="mt-1 text-xs text-slate-500">Shown to customers who pick বাংলা. Anything left empty falls back to the English text.</p>
        <label className={`${label} mt-3`}>Short description in Bangla<input lang="bn" className={input} value={f.shortDescriptionBn} onChange={(e) => set("shortDescriptionBn", e.target.value)} /></label>
        <label className={`${label} mt-3`}>Description in Bangla<textarea lang="bn" rows={6} className={input} value={f.descriptionBn} onChange={(e) => set("descriptionBn", e.target.value)} /></label>
      </details>
      <div className="rounded-lg border border-slate-200 p-3">
        <div className="flex items-center justify-between gap-3">
          <p className={label}>Sizes / colours (optional)</p>
          <button type="button" onClick={() => set("variants", [...f.variants, { label: "", sku: "", price: "", stock: "0", isActive: true }])} className="rounded-full border border-slate-300 px-3 py-1 text-sm hover:bg-soft">+ Add option</button>
        </div>
        {hasVariants ? (
          <>
            <label className={`${label} mt-3 max-w-xs`}>Heading shown to customers<input className={input} value={f.variantLabel} onChange={(e) => set("variantLabel", e.target.value)} placeholder="Size, Colour, Age..." /></label>
            <label className={`${label} mt-3 max-w-xs`}>Heading in Bangla (optional)<input lang="bn" className={input} value={f.variantLabelBn} onChange={(e) => set("variantLabelBn", e.target.value)} placeholder="সাইজ, রং, বয়স..." /></label>
            <div className="mt-3 space-y-2">
              {f.variants.map((v, i) => (
                <div key={v.id ?? i} className="grid grid-cols-12 items-end gap-2 text-sm">
                  <label className="col-span-12 sm:col-span-4">Name<input required className={input} value={v.label} onChange={(e) => setVariant(i, { label: e.target.value })} placeholder="e.g. 0-6M or Red" /></label>
                  <label className="col-span-4 sm:col-span-2">Price (৳)<input type="number" min={0} className={input} value={v.price} onChange={(e) => setVariant(i, { price: e.target.value })} placeholder="same" /></label>
                  <label className="col-span-4 sm:col-span-2">Stock<input required type="number" min={0} className={input} value={v.stock} onChange={(e) => setVariant(i, { stock: e.target.value })} /></label>
                  <label className="col-span-4 sm:col-span-2">SKU<input className={input} value={v.sku} onChange={(e) => setVariant(i, { sku: e.target.value })} /></label>
                  <div className="col-span-12 flex items-center gap-3 pb-2 sm:col-span-2">
                    <label className="flex items-center gap-1"><input type="checkbox" checked={v.isActive} onChange={(e) => setVariant(i, { isActive: e.target.checked })} /> On sale</label>
                    <button type="button" onClick={() => set("variants", f.variants.filter((_, j) => j !== i))} className="text-red-600 hover:underline">Remove</button>
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-2 text-xs text-slate-500">Leave an option&apos;s price empty to use the product price above. Customers must choose an option before adding to cart.</p>
          </>
        ) : <p className="mt-1 text-xs text-slate-500">Add options if this product comes in sizes, colours or ages. Each option has its own stock.</p>}
      </div>
      <label className={label}>Tags (comma separated)<input className={input} value={f.tags} onChange={(e) => set("tags", e.target.value)} /></label>

      <div>
        <p className={label}>Images (up to 8, first is the main image)</p>
        <div className="mt-2 flex flex-wrap gap-3">
          {f.images.map((u, i) => (
            <div key={u} className="relative h-24 w-24 overflow-hidden rounded-lg border border-slate-200">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={u} alt="" className="h-full w-full object-cover" />
              <button type="button" onClick={() => set("images", f.images.filter((x) => x !== u))} className="absolute right-1 top-1 rounded bg-black/60 px-1.5 text-xs text-white" aria-label="Remove image">x</button>
              {i === 0 && <span className="absolute bottom-0 left-0 bg-brand px-1.5 text-[10px] text-white">Main</span>}
            </div>
          ))}
          {f.images.length < 8 && (
            <label className="flex h-24 w-24 cursor-pointer items-center justify-center rounded-lg border-2 border-dashed border-slate-300 text-center text-xs text-slate-500 hover:border-brand">
              {uploading ? "Uploading..." : "+ Add"}
              <input type="file" accept="image/*" multiple hidden onChange={(e) => { onFiles(e.target.files); e.target.value = ""; }} />
            </label>
          )}
        </div>
        <p className="mt-1 text-xs text-slate-500">JPG, PNG or WebP, at least {IMAGE_RULES.minSide}px on the short side. Photos are resized to {IMAGE_RULES.maxSide}px and compressed to about {Math.round(IMAGE_RULES.targetBytes / 1024)} KB automatically to save storage.</p>
      </div>

      <div className="flex gap-6 text-sm">
        <label className="flex items-center gap-2"><input type="checkbox" checked={f.isActive} onChange={(e) => set("isActive", e.target.checked)} /> Visible in shop</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={f.isFeatured} onChange={(e) => set("isFeatured", e.target.checked)} /> Featured on home page</label>
      </div>

      <details className="rounded-lg border border-slate-200 p-3">
        <summary className="cursor-pointer text-sm font-medium">SEO (optional)</summary>
        <label className={`${label} mt-3`}>SEO title<input className={input} value={f.seoTitle} onChange={(e) => set("seoTitle", e.target.value)} /></label>
        <label className={`${label} mt-3`}>SEO description<textarea rows={2} className={input} value={f.seoDescription} onChange={(e) => set("seoDescription", e.target.value)} /></label>
      </details>

      {error && <p role="alert" className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      {note && <p className="rounded bg-green-50 px-3 py-2 text-sm text-green-800">{note}</p>}
      <button disabled={busy || uploading} className="rounded-full bg-brand px-6 py-3 font-semibold text-white disabled:opacity-60">{busy ? "Saving..." : "Save product"}</button>
    </form>
  );
}
