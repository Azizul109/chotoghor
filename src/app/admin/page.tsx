"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { PublishBar } from "@/components/PublishBar";
import { useCan } from "@/lib/client/adminAccess";
import { api } from "@/lib/client/api";
import { formatPrice } from "@/lib/format";
import { statuses } from "@/lib/order-status";

type Stats = {
  counts: Record<string, number> | null;
  today: { orders: number; sales: number } | null;
  daily: { day: string; orders: number; sales: number }[] | null;
  lowStock: { id: string; name: string; stock: number }[] | null;
  deliveredRevenue: number | null;
  newOrders: { id: string; number: string; createdAt: string; customerName: string; phone: string; address: string; district: string; note: string | null; total: number; items: { name: string; quantity: number }[] }[];
};
type Usage = { usedBytes: number; limitBytes: number; files: number };

export default function AdminHome() {
  const [s, setS] = useState<Stats | null>(null);
  const [usage, setUsage] = useState<Usage | null>(null);
  const [err, setErr] = useState("");
  const can = useCan();
  const canProducts = can("products.manage");
  useEffect(() => {
    const load = () => api<Stats>("/api/v1/admin/stats").then((d) => { setS(d); setErr(""); }).catch((e) => setErr(e.message));
    load();
    if (canProducts) api<Usage>("/api/v1/admin/storage").then(setUsage).catch(() => {});
    // New orders appear without a reload: when you return to the tab, and every 5 minutes while it is open.
    const refresh = () => { if (document.visibilityState === "visible") load(); };
    const timer = setInterval(refresh, 5 * 60_000);
    document.addEventListener("visibilitychange", refresh);
    return () => { clearInterval(timer); document.removeEventListener("visibilitychange", refresh); };
  }, [canProducts]);

  const pct = usage ? Math.min(100, (usage.usedBytes / usage.limitBytes) * 100) : 0;
  const mb = (n: number) => (n / 1024 / 1024).toFixed(1);
  const card = "rounded-xl border border-slate-200 p-5";
  const max = Math.max(1, ...(s?.daily?.map((d) => d.sales) ?? [1]));
  const pending = s?.counts?.pending ?? 0;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-brand">Dashboard</h1>
      {err && <p className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{err}</p>}
      {can("products.manage", "categories.manage", "settings.manage") && <PublishBar />}

      {pending > 0 && (
        <Link href="/admin/orders?status=pending" className="block rounded-xl border border-amber-300 bg-amber-50 p-4 text-amber-900 hover:bg-amber-100">
          <b>{pending} new order{pending === 1 ? "" : "s"}</b> waiting to be confirmed &rarr;
        </Link>
      )}

      {s && s.newOrders.length > 0 && (
        <section className={card}>
          <h2 className="font-semibold">New orders to confirm</h2>
          <ul className="mt-2 divide-y divide-slate-100 text-sm">
            {s.newOrders.map((o) => (
              <li key={o.id} className="py-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <Link href={`/admin/orders/${o.id}`} className="font-mono font-semibold text-accent hover:underline">{o.number}</Link>
                  <span className="text-slate-500">{new Date(o.createdAt).toLocaleString("en-GB", { timeZone: "Asia/Dhaka" })}</span>
                  <b className="text-brand">{formatPrice(o.total)}</b>
                </div>
                <p>{o.customerName} · <a href={`tel:${o.phone}`} className="text-accent hover:underline">{o.phone}</a></p>
                <p className="text-slate-600">{o.address}, {o.district}</p>
                <p className="text-slate-600">{o.items.map((i) => `${i.name} x ${i.quantity}`).join(", ")}</p>
                {o.note && <p className="text-amber-700">Note: {o.note}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}

      {s?.today && <div className="grid gap-4 sm:grid-cols-3">
        <div className={card}><p className="text-sm text-slate-500">Orders today</p><p className="text-3xl font-bold">{s.today.orders}</p></div>
        <div className={card}><p className="text-sm text-slate-500">Sales today</p><p className="text-3xl font-bold text-brand">{formatPrice(s.today.sales)}</p></div>
        <div className={card}><p className="text-sm text-slate-500">Delivered revenue (all time)</p><p className="text-3xl font-bold text-green-700">{formatPrice(s.deliveredRevenue ?? 0)}</p></div>
      </div>}

      <div className="grid gap-4 md:grid-cols-2">
        {s?.counts && <section className={card}>
          <h2 className="font-semibold">Orders by status</h2>
          <ul className="mt-3 grid grid-cols-2 gap-2 text-sm">
            {statuses.map((st) => (
              <li key={st}><Link href={`/admin/orders?status=${st}`} className="flex justify-between rounded-lg bg-soft px-3 py-2 hover:bg-slate-200"><span className="capitalize">{st}</span><b>{s.counts?.[st] ?? 0}</b></Link></li>
            ))}
          </ul>
        </section>}
        {s?.daily && <section className={card}>
          <h2 className="font-semibold">Sales, last 7 days</h2>
          {s.daily.length === 0 ? <p className="mt-3 text-sm text-slate-500">No sales yet.</p> : (
            <div className="mt-4 flex h-32 items-end gap-2">
              {s.daily.map((d) => (
                <div key={d.day} className="flex flex-1 flex-col items-center gap-1" title={`${d.day}: ${d.orders} orders, ${formatPrice(d.sales)}`}>
                  <div className="w-full rounded-t bg-brand" style={{ height: `${Math.max(4, (d.sales / max) * 100)}%` }} />
                  <span className="text-[10px] text-slate-500">{d.day.slice(5)}</span>
                </div>
              ))}
            </div>
          )}
        </section>}
      </div>

      {s?.lowStock && <section className={card}>
        <h2 className="font-semibold">Low or out of stock</h2>
        {s.lowStock.length === 0 ? <p className="mt-2 text-sm text-slate-500">Everything is well stocked.</p> : (
          <ul className="mt-2 divide-y divide-slate-100 text-sm">
            {s.lowStock.map((p) => <li key={p.id}><Link href={`/admin/products/${p.id}`} className="flex justify-between py-2 hover:text-brand"><span>{p.name}</span><b className={p.stock === 0 ? "text-red-600" : "text-amber-600"}>{p.stock === 0 ? "Sold out" : `${p.stock} left`}</b></Link></li>)}
          </ul>
        )}
      </section>}

      {usage && (
        <div className={card}>
          <div className="flex items-baseline justify-between text-sm"><span className="text-slate-500">Image storage (free plan: {mb(usage.limitBytes)} MB)</span><b>{mb(usage.usedBytes)} MB used · {usage.files} files</b></div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100"><div className={`h-full ${pct > 80 ? "bg-red-500" : pct > 60 ? "bg-amber-500" : "bg-green-500"}`} style={{ width: `${Math.max(1, pct)}%` }} /></div>
          {pct > 80 && <p className="mt-2 text-sm text-red-600">Storage is nearly full. Uploads stop at 90%. Delete unused images.</p>}
        </div>
      )}
      {canProducts && <Link href="/admin/products/new" className="inline-block rounded-full bg-brand px-5 py-2 font-semibold text-white">Add product</Link>}
    </div>
  );
}
