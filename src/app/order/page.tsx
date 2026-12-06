"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { api } from "@/lib/client/api";
import { formatPrice } from "@/lib/format";

type Lookup = {
  order: { number: string; status: string; paymentMethod: string; paymentStatus: string; customerName: string; address: string; district: string; subtotal: number; deliveryFee: number; total: number; createdAt: string };
  items: { name: string; price: number; quantity: number }[];
  events: { status: string; note: string | null; createdAt: string }[];
};

const label: Record<string, string> = { pending: "Order placed", confirmed: "Confirmed", packed: "Packed", shipped: "Shipped", delivered: "Delivered", cancelled: "Cancelled", returned: "Returned" };

function OrderInner() {
  const params = useSearchParams();
  const [number, setNumber] = useState(params.get("n") ?? "");
  const [phone, setPhone] = useState("");
  const [data, setData] = useState<Lookup | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [justPlaced, setJustPlaced] = useState(false);

  async function load(n: string, p: string) {
    setBusy(true); setError("");
    try { setData(await api<Lookup>(`/api/v1/orders/lookup?number=${encodeURIComponent(n)}&phone=${encodeURIComponent(p)}`)); }
    catch (e) { setError(e instanceof Error ? e.message : "Lookup failed"); setData(null); }
    setBusy(false);
  }

  useEffect(() => {
    // Right after checkout we remember number + phone for this browser tab only.
    try {
      const last = JSON.parse(sessionStorage.getItem("lastOrder") ?? "null") as { number: string; phone: string } | null;
      if (last && last.number === params.get("n")) { setPhone(last.phone); setJustPlaced(true); load(last.number, last.phone); }
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const input = "mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand";
  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      {data ? (
        <div>
          {justPlaced && (
            <div className="mb-6 rounded-xl bg-green-50 p-5 text-green-900">
              <h1 className="text-xl font-bold">Thank you, {data.order.customerName.split(" ")[0]}! Your order is placed.</h1>
              <p className="mt-1 text-sm">Keep your order number <b>{data.order.number}</b>. We will call you to confirm. Pay cash when it arrives.</p>
            </div>
          )}
          {!justPlaced && <h1 className="text-2xl font-bold text-brand">Order {data.order.number}</h1>}
          <p className="mt-2 text-sm text-slate-600">Status: <b className="text-brand">{label[data.order.status] ?? data.order.status}</b> · Payment: {data.order.paymentMethod === "cod" ? "Cash on delivery" : "Online"} ({data.order.paymentStatus})</p>

          <ol className="mt-5 space-y-3 border-l-2 border-slate-200 pl-4">
            {data.events.map((e, i) => (
              <li key={i} className="relative text-sm">
                <span className="absolute -left-[22px] top-1 h-3 w-3 rounded-full bg-brand" />
                <b>{label[e.status] ?? e.status}</b>{e.note ? <> - {e.note}</> : null}
                <div className="text-xs text-slate-500">{new Date(e.createdAt).toLocaleString("en-GB")}</div>
              </li>
            ))}
          </ol>

          <div className="mt-6 rounded-xl border border-slate-200 p-4 text-sm">
            <ul className="space-y-1">{data.items.map((i, k) => <li key={k} className="flex justify-between gap-3"><span>{i.name} x {i.quantity}</span><span>{formatPrice(i.price * i.quantity)}</span></li>)}</ul>
            <dl className="mt-3 space-y-1 border-t border-slate-200 pt-3">
              <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatPrice(data.order.subtotal)}</dd></div>
              <div className="flex justify-between"><dt>Delivery</dt><dd>{data.order.deliveryFee === 0 ? "Free" : formatPrice(data.order.deliveryFee)}</dd></div>
              <div className="flex justify-between text-base font-bold text-brand"><dt>Total</dt><dd>{formatPrice(data.order.total)}</dd></div>
            </dl>
            <p className="mt-3 text-slate-600">Deliver to: {data.order.address}, {data.order.district}</p>
          </div>
          <Link href="/shop" className="mt-6 inline-block rounded-full bg-brand px-6 py-3 font-semibold text-white">Continue shopping</Link>
        </div>
      ) : (
        <div>
          <h1 className="text-2xl font-bold text-brand">Track your order</h1>
          <p className="mt-1 text-sm text-slate-600">Enter your order number and the mobile number you used.</p>
          <form onSubmit={(e) => { e.preventDefault(); load(number, phone); }} className="mt-5 space-y-4">
            <label className="block text-sm font-medium">Order number<input value={number} onChange={(e) => setNumber(e.target.value)} required placeholder="CH-261206-ABCDE" className={input} /></label>
            <label className="block text-sm font-medium">Mobile number<input value={phone} onChange={(e) => setPhone(e.target.value)} required inputMode="tel" placeholder="01XXXXXXXXX" className={input} /></label>
            {error && <p role="alert" className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
            <button disabled={busy} className="rounded-full bg-brand px-6 py-3 font-semibold text-white disabled:opacity-60">{busy ? "Searching..." : "Track order"}</button>
          </form>
        </div>
      )}
    </div>
  );
}

export default function OrderPage() {
  return <Suspense><OrderInner /></Suspense>;
}
