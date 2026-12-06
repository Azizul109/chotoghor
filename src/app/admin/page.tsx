"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { PublishBar } from "@/components/PublishBar";
import { api } from "@/lib/client/api";

type P = { id: string; stock: number; isActive: boolean };

export default function AdminHome() {
  const [products, setProducts] = useState<P[] | null>(null);
  useEffect(() => { api<{ products: P[] }>("/api/v1/admin/products").then((d) => setProducts(d.products)).catch(() => setProducts([])); }, []);
  const low = products?.filter((p) => p.stock <= 5 && p.isActive).length ?? 0;
  const card = "rounded-xl border border-slate-200 p-5";
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-brand">Dashboard</h1>
      <PublishBar />
      <div className="grid gap-4 sm:grid-cols-3">
        <div className={card}><p className="text-sm text-slate-500">Products</p><p className="text-3xl font-bold">{products?.length ?? "-"}</p></div>
        <div className={card}><p className="text-sm text-slate-500">Active</p><p className="text-3xl font-bold">{products?.filter((p) => p.isActive).length ?? "-"}</p></div>
        <div className={card}><p className="text-sm text-slate-500">Low / out of stock</p><p className="text-3xl font-bold text-red-600">{products ? low : "-"}</p></div>
      </div>
      <Link href="/admin/products/new" className="inline-block rounded-full bg-brand px-5 py-2 font-semibold text-white">Add product</Link>
      <p className="text-sm text-slate-500">Orders, customers and reports arrive in the next phases.</p>
    </div>
  );
}
