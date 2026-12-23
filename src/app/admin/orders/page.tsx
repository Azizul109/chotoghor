"use client";

import Link from "next/link";
import { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { StatusBadge } from "@/components/StatusBadge";
import { useCan } from "@/lib/client/adminAccess";
import { api } from "@/lib/client/api";
import { statuses } from "@/lib/order-status";
import { formatPrice } from "@/lib/format";

type O = {
  id: string; number: string; status: string; paymentMethod: string; paymentStatus: string; customerName: string; phone: string;
  district: string; total: number; createdAt: string; items: { id: string; name: string; quantity: number }[];
};
type Res = { orders: O[]; total: number; page: number; pageSize: number; counts: Record<string, number> };

function OrdersInner() {
  const initial = useSearchParams().get("status") ?? "";
  const can = useCan();
  const [status, setStatus] = useState(initial);
  const [q, setQ] = useState("");
  const [term, setTerm] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Res | null>(null);
  const [err, setErr] = useState("");

  const load = useCallback(() => {
    const p = new URLSearchParams({ page: String(page) });
    if (status) p.set("status", status);
    if (term) p.set("q", term);
    api<Res>(`/api/v1/admin/orders?${p}`).then(setData).catch((e) => setErr(e.message));
  }, [status, term, page]);
  useEffect(() => { load(); }, [load]);

  const total = data ? Object.values(data.counts).reduce((a, b) => a + b, 0) : 0;
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
  const tab = (value: string, label: string, n?: number) => (
    <button key={value} onClick={() => { setStatus(value); setPage(1); }}
      className={`whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-medium ${status === value ? "bg-brand text-white" : "bg-soft text-slate-700 hover:bg-slate-200"}`}>
      {label}{n !== undefined && <span className="ml-1 opacity-70">({n})</span>}
    </button>
  );

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold text-brand">Orders</h1>
        <form onSubmit={(e) => { e.preventDefault(); setTerm(q.trim()); setPage(1); }} className="ml-auto flex gap-2">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Order no., name or phone" className="w-56 rounded-full border border-slate-300 px-4 py-2 text-sm" />
          <button className="rounded-full bg-brand px-4 py-2 text-sm font-semibold text-white">Search</button>
        </form>
        {can("orders.export") && <a href={`/api/v1/admin/orders/export${status ? `?status=${status}` : ""}`} className="rounded-full border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-soft">Export CSV</a>}
      </div>

      <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
        {tab("", "All", total)}
        {statuses.map((s) => tab(s, s[0].toUpperCase() + s.slice(1), data?.counts[s] ?? 0))}
      </div>
      {err && <p className="mt-3 rounded bg-red-50 px-3 py-2 text-sm text-red-700">{err}</p>}

      <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200">
        <table className="w-full text-left text-sm">
          <thead className="bg-soft text-slate-600"><tr><th className="p-3">Order</th><th className="p-3">Customer</th><th className="p-3">Items</th><th className="p-3">Total</th><th className="p-3">Status</th><th className="p-3">Date</th></tr></thead>
          <tbody>
            {data === null && !err && <tr><td className="p-4 text-slate-500" colSpan={6}>Loading...</td></tr>}
            {data?.orders.length === 0 && <tr><td className="p-4 text-slate-500" colSpan={6}>No orders match.</td></tr>}
            {data?.orders.map((o) => (
              <tr key={o.id} className="border-t border-slate-100 hover:bg-soft">
                <td className="p-3"><Link href={`/admin/orders/${o.id}`} className="font-mono font-medium text-brand hover:underline">{o.number}</Link></td>
                <td className="p-3">{o.customerName}<div className="text-xs text-slate-500">{o.phone} · {o.district}</div></td>
                <td className="max-w-48 truncate p-3 text-slate-600">{o.items.map((i) => `${i.name} x${i.quantity}`).join(", ")}</td>
                <td className="p-3">{formatPrice(o.total)}<div className="text-xs text-slate-500">{o.paymentMethod === "cod" ? "COD" : "Online"} · {o.paymentStatus}</div></td>
                <td className="p-3"><StatusBadge status={o.status} /></td>
                <td className="p-3 text-slate-500">{new Date(o.createdAt).toLocaleString("en-GB", { dateStyle: "short", timeStyle: "short" })}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {data && pages > 1 && (
        <div className="mt-4 flex items-center justify-between text-sm">
          <span className="text-slate-500">{data.total} orders · page {data.page} of {pages}</span>
          <div className="flex gap-2">
            <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="rounded-full border border-slate-300 px-4 py-1.5 disabled:opacity-40">Previous</button>
            <button disabled={page >= pages} onClick={() => setPage(page + 1)} className="rounded-full border border-slate-300 px-4 py-1.5 disabled:opacity-40">Next</button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function OrdersAdmin() {
  return <Suspense><OrdersInner /></Suspense>;
}
