"use client";

import { use, useEffect, useState } from "react";
import { ProductForm, type ProductInput } from "@/components/ProductForm";
import { api } from "@/lib/client/api";

type Row = {
  id: string; name: string; nameBn: string | null; shortDescriptionBn: string | null; descriptionBn: string | null; variantLabelBn: string | null; slug: string; shortDescription: string | null; description: string | null; categoryId: string | null;
  price: number; compareAtPrice: number | null; sku: string | null; stock: number; images: string[]; tags: string[];
  isActive: boolean; isFeatured: boolean; seoTitle: string | null; seoDescription: string | null; variantLabel: string | null;
};
type V = { id: string; label: string; sku: string | null; price: number | null; stock: number; isActive: boolean };

export default function EditProduct({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [init, setInit] = useState<ProductInput | null>(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    api<{ product: Row; variants: V[] }>(`/api/v1/admin/products/${id}`).then(({ product: p, variants }) =>
      setInit({
        id: p.id, name: p.name, nameBn: p.nameBn ?? "", shortDescriptionBn: p.shortDescriptionBn ?? "", descriptionBn: p.descriptionBn ?? "", variantLabelBn: p.variantLabelBn ?? "", slug: p.slug, shortDescription: p.shortDescription ?? "", description: p.description ?? "",
        categoryId: p.categoryId ?? "", price: String(p.price), compareAtPrice: p.compareAtPrice ? String(p.compareAtPrice) : "",
        sku: p.sku ?? "", stock: String(p.stock), images: p.images, tags: p.tags.join(", "), isActive: p.isActive,
        isFeatured: p.isFeatured, seoTitle: p.seoTitle ?? "", seoDescription: p.seoDescription ?? "", variantLabel: p.variantLabel ?? "",
        variants: variants.map((v) => ({ id: v.id, label: v.label, sku: v.sku ?? "", price: v.price === null ? "" : String(v.price), stock: String(v.stock), isActive: v.isActive })),
      }),
    ).catch((e) => setErr(e.message));
  }, [id]);

  if (err) return <p className="text-red-600">{err}</p>;
  if (!init) return <p className="text-slate-500">Loading...</p>;
  return <ProductForm initial={init} />;
}
