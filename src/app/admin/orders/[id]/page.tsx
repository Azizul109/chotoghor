"use client";

import Link from "next/link";
import { use, useCallback, useEffect, useState } from "react";
import { StatusBadge } from "@/components/StatusBadge";
import { useCan } from "@/lib/client/adminAccess";
import { api } from "@/lib/client/api";
import { formatPrice } from "@/lib/format";
import { statusLabel, transitions, type OrderStatus } from "@/lib/order-status";
import { askConfirm } from "@/components/ConfirmDialog";

type Order = {
  id: string; number: string; status: OrderStatus; paymentMethod: string; paymentStatus: string; customerName: string; phone: string; email: string | null;
  address: string; district: string; note: string | null; courierName: string | null; trackingCode: string | null;
  subtotal: number; deliveryFee: number; discount: number; total: number; createdAt: string;
};
type Detail = { order: Order; items: { id: string; name: string; price: number; quantity: number }[]; events: { status: string; note: string | null; createdAt: string }[] };

const actionStyle: Partial<Record<OrderStatus, string>> = { cancelled: "border-red-300 text-red-700 hover:bg-red-50", returned: "border-red-300 text-red-700 hover:bg-red-50" };
const verb: Record<OrderStatus, string> = { pending: "Pending", confirmed: "Confirm order", packed: "Mark packed", shipped: "Mark shipped", delivered: "Mark delivered", cancelled: "Cancel order", returned: "Mark returned" };
const input = "mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand";

export default function OrderDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const can = useCan();
  const [d, setD] = useState<Detail | null>(null);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [courier, setCourier] = useState("");
  const [tracking, setTracking] = useState("");
  const [restock, setRestock] = useState(true);

  const load = useCallback(() => api<Detail>(`/api/v1/admin/orders/${id}`).then(setD).catch((e) => setErr(e.message)), [id]);
  useEffect(() => { load(); }, [load]);

  async function move(to: OrderStatus) {
    if ((to === "cancelled" || to === "returned") && !(await askConfirm({ title: `${verb[to]}?`, message: `Order ${d?.order.number}. This cannot be undone.`, confirmLabel: verb[to], danger: true }))) return;
    setBusy(true); setErr(""); setMsg("");
    try {
      await api(`/api/v1/admin/orders/${id}`, { method: "PATCH", json: { status: to, note, courierName: courier, trackingCode: tracking, restock } });
      setNote(""); setMsg(`Order is now "${statusLabel[to]}".`); await load();
    } catch (e) { setErr(e instanceof Error ? e.message : "Update failed"); }
    setBusy(false);
  }

  if (err && !d) return <p className="text-red-600">{err}</p>;
  if (!d) return <p className="text-slate-500">Loading...</p>;
  const { order: o, items, events } = d;
  const next = transitions[o.status];

  return (
    <div className="space-y-6">
      <div>
        <Link href="/admin/orders" className="text-sm text-accent hover:underline">&larr; All orders</Link>
        <div className="mt-1 flex flex-wrap items-center gap-3">
          <h1 className="font-mono text-2xl font-bold text-brand">{o.number}</h1>
          <StatusBadge status={o.status} />
          <span className="text-sm text-slate-500">{new Date(o.createdAt).toLocaleString("en-GB")}</span>
          <span className="ml-auto flex gap-2">
            <Link href={`/admin/orders/${o.id}/print?type=invoice`} target="_blank" className="rounded-full border border-slate-300 px-4 py-1.5 text-sm font-medium hover:bg-soft">Invoice</Link>
            <Link href={`/admin/orders/${o.id}/print?type=packing`} target="_blank" className="rounded-full border border-slate-300 px-4 py-1.5 text-sm font-medium hover:bg-soft">Packing slip</Link>
          </span>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <section className="rounded-xl border border-slate-200 p-4 text-sm">
          <h2 className="font-semibold text-brand">Customer</h2>
          <p className="mt-2 font-medium">{o.customerName}</p>
          <p><a href={`tel:${o.phone}`} className="text-brand hover:underline">{o.phone}</a>{o.email && <> · {o.email}</>}</p>
          <p className="mt-2">{o.address}, {o.district}</p>
          {o.note && <p className="mt-2 rounded bg-amber-50 px-2 py-1">Note: {o.note}</p>}
          <p className="mt-3 text-slate-500">Payment: {o.paymentMethod === "cod" ? "Cash on delivery" : "Online"} · <b className="capitalize">{o.paymentStatus}</b></p>
          {(o.courierName || o.trackingCode) && <p className="mt-1 text-slate-500">Courier: <b>{o.courierName ?? "-"}</b> {o.trackingCode && <>· Tracking: <b>{o.trackingCode}</b></>}</p>}
        </section>

        <section className="rounded-xl border border-slate-200 p-4 text-sm">
          <h2 className="font-semibold text-brand">Items</h2>
          <ul className="mt-2 divide-y divide-slate-100">{items.map((i) => <li key={i.id} className="flex justify-between gap-3 py-1.5"><span>{i.name} x {i.quantity}</span><span>{formatPrice(i.price * i.quantity)}</span></li>)}</ul>
          <dl className="mt-3 space-y-1 border-t border-slate-200 pt-3">
            <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatPrice(o.subtotal)}</dd></div>
            {o.discount > 0 && <div className="flex justify-between text-green-700"><dt>Discount</dt><dd>-{formatPrice(o.discount)}</dd></div>}
            <div className="flex justify-between"><dt>Delivery</dt><dd>{formatPrice(o.deliveryFee)}</dd></div>
            <div className="flex justify-between text-base font-bold text-brand"><dt>Total</dt><dd>{formatPrice(o.total)}</dd></div>
          </dl>
        </section>
      </div>

      {can("orders.manage") && <section className="rounded-xl border border-slate-200 p-4">
        <h2 className="font-semibold text-brand">Update status</h2>
        {next.length === 0 ? <p className="mt-2 text-sm text-slate-500">This order is {o.status}; no further changes are possible.</p> : (
          <>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="block text-sm font-medium sm:col-span-2">Note shown to the customer (optional)<input value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} className={input} placeholder="e.g. Confirmed by phone" /></label>
              {next.includes("shipped") && (
                <>
                  <label className="block text-sm font-medium">Courier<input value={courier} onChange={(e) => setCourier(e.target.value)} className={input} placeholder="Steadfast, Pathao, RedX..." /></label>
                  <label className="block text-sm font-medium">Tracking code<input value={tracking} onChange={(e) => setTracking(e.target.value)} className={input} /></label>
                </>
              )}
              {next.includes("returned") && <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" checked={restock} onChange={(e) => setRestock(e.target.checked)} /> Put the items back into stock if returned</label>}
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {next.map((s) => (
                <button key={s} disabled={busy} onClick={() => move(s)} className={`rounded-full border px-5 py-2 text-sm font-semibold disabled:opacity-60 ${actionStyle[s] ?? "border-brand bg-brand text-white hover:bg-brand-600"}`}>{verb[s]}</button>
              ))}
            </div>
          </>
        )}
        {err && <p role="alert" className="mt-3 rounded bg-red-50 px-3 py-2 text-sm text-red-700">{err}</p>}
        {msg && <p role="status" className="mt-3 rounded bg-green-50 px-3 py-2 text-sm text-green-800">{msg}</p>}
      </section>}

      <section className="rounded-xl border border-slate-200 p-4">
        <h2 className="font-semibold text-brand">Timeline</h2>
        <ol className="mt-3 space-y-3 border-l-2 border-slate-200 pl-4">
          {events.map((e, i) => (
            <li key={i} className="relative text-sm"><span className="absolute -left-[22px] top-1 h-3 w-3 rounded-full bg-brand" /><b>{statusLabel[e.status as OrderStatus] ?? e.status}</b>{e.note && <> - {e.note}</>}<div className="text-xs text-slate-500">{new Date(e.createdAt).toLocaleString("en-GB")}</div></li>
          ))}
        </ol>
      </section>
    </div>
  );
}
