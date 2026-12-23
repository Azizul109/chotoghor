"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/client/api";
import { formatPrice } from "@/lib/format";
import { askConfirm } from "@/components/ConfirmDialog";

type P = { id: string; name: string; slug: string; price: number; stock: number; isActive: boolean; images: string[] };

export default function ProductsAdmin() {
  const [rows, setRows] = useState<P[] | null>(null);
  const [q, setQ] = useState("");
  const [err, setErr] = useState("");

  useEffect(() => { api<{ products: P[] }>("/api/v1/admin/products").then((d) => setRows(d.products)).catch((e) => setErr(e.message)); }, []);

  async function remove(p: P) {
    if (!(await askConfirm({ title: "Delete product?", message: `"${p.name}" will be deleted. This cannot be undone.`, confirmLabel: "Delete product", danger: true }))) return;
    try { await api(`/api/v1/admin/products/${p.id}`, { method: "DELETE" }); setRows((r) => r?.filter((x) => x.id !== p.id) ?? null); }
    catch (e) { setErr(e instanceof Error ? e.message : "Delete failed"); }
  }

  const list = (rows ?? []).filter((p) => p.name.toLowerCase().includes(q.toLowerCase()));
  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold text-brand">Products</h1>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" className="ml-auto rounded-full border border-slate-300 px-4 py-2 text-sm" />
        <Link href="/admin/products/new" className="rounded-full bg-brand px-5 py-2 text-sm font-semibold text-white">Add product</Link>
      </div>
      {err && <p className="mt-3 rounded bg-red-50 px-3 py-2 text-sm text-red-700">{err}</p>}
      <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200">
        <table className="w-full text-left text-sm">
          <thead className="bg-soft text-slate-600"><tr><th className="p-3">Product</th><th className="p-3">Price</th><th className="p-3">Stock</th><th className="p-3">Status</th><th className="p-3" /></tr></thead>
          <tbody>
            {rows === null && <tr><td className="p-4 text-slate-500" colSpan={5}>Loading...</td></tr>}
            {list.map((p) => (
              <tr key={p.id} className="border-t border-slate-100">
                <td className="p-3 font-medium">{p.name}</td>
                <td className="p-3">{formatPrice(p.price)}</td>
                <td className={`p-3 ${p.stock <= 5 ? "font-semibold text-red-600" : ""}`}>{p.stock}</td>
                <td className="p-3">{p.isActive ? "Active" : "Hidden"}</td>
                <td className="space-x-3 p-3 text-right"><Link href={`/admin/products/${p.id}`} className="text-brand hover:underline">Edit</Link><button onClick={() => remove(p)} className="text-red-600 hover:underline">Delete</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
