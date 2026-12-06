"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { api } from "@/lib/client/api";
import { getRecentOrders, saveRecentOrder, type RecentOrder } from "@/lib/client/recentOrders";
import { formatPrice } from "@/lib/format";

type Lookup = {
  order: { number: string; status: string; paymentMethod: string; paymentStatus: string; customerName: string; address: string; district: string; courierName: string | null; trackingCode: string | null; subtotal: number; deliveryFee: number; discount: number; total: number; createdAt: string };
  items: { name: string; price: number; quantity: number }[];
  events: { status: string; note: string | null; createdAt: string }[];
};

const label: Record<string, string> = { pending: "Order placed", confirmed: "Confirmed", packed: "Packed", shipped: "Shipped", delivered: "Delivered", cancelled: "Cancelled", returned: "Returned" };
const input = "mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand";

function OrderInner() {
  const params = useSearchParams();
  const router = useRouter();
  const n = params.get("n") ?? "";
  const placed = params.get("placed") === "1";
  const [number, setNumber] = useState(n);
  const [phone, setPhone] = useState("");
  const [recent, setRecent] = useState<RecentOrder[]>([]);
  const [data, setData] = useState<Lookup | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [cancelMsg, setCancelMsg] = useState("");
  const [cancelBusy, setCancelBusy] = useState(false);

  const [recName, setRecName] = useState("");
  const [recPhone, setRecPhone] = useState("");
  const [recFound, setRecFound] = useState<{ number: string; total: number; status: string; createdAt: string }[] | null>(null);
  const [recError, setRecError] = useState("");
  const [recBusy, setRecBusy] = useState(false);

  async function load(num: string, ph: string, quiet = false) {
    setBusy(true); if (!quiet) setError("");
    try { setData(await api<Lookup>(`/api/v1/orders/lookup?number=${encodeURIComponent(num)}&phone=${encodeURIComponent(ph)}`)); }
    catch (e) { if (!quiet) setError(e instanceof Error ? e.message : "Lookup failed"); setData(null); }
    setBusy(false);
  }

  async function recover(e: React.FormEvent) {
    e.preventDefault();
    setRecBusy(true); setRecError(""); setRecFound(null);
    try {
      const r = await api<{ orders: { number: string; total: number; status: string; createdAt: string }[] }>("/api/v1/orders/recover", { method: "POST", json: { phone: recPhone, name: recName } });
      setRecFound(r.orders);
    } catch (err) { setRecError(err instanceof Error ? err.message : "Could not search"); }
    setRecBusy(false);
  }

  function openRecovered(o: { number: string; total: number; createdAt: string }) {
    saveRecentOrder({ number: o.number, phone: recPhone, total: o.total, placedAt: o.createdAt }); // remember it on this device
    setPhone(recPhone); setNumber(o.number);
    router.push(`/order?n=${encodeURIComponent(o.number)}`);
  }

  // Whenever the ?n= changes, load it if this device remembers the phone for it.
  useEffect(() => {
    const list = getRecentOrders();
    setRecent(list);
    setData(null);
    setError("");
    setNumber(n);
    const known = list.find((o) => o.number === n);
    if (known) { setPhone(known.phone); load(known.number, known.phone); }
    // Signed-in owners can open their own orders without the phone number.
    else if (n && document.cookie.split("; ").includes("has_session=1")) load(n, "", true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n]);

  async function cancelOrder() {
    if (!data || !confirm("Cancel this order? This cannot be undone.")) return;
    setCancelBusy(true); setCancelMsg("");
    try {
      await api("/api/v1/orders/cancel", { method: "POST", json: { number: data.order.number, phone } });
      await load(data.order.number, phone, true);
      setCancelMsg("Your order has been cancelled.");
    } catch (e) { setCancelMsg(e instanceof Error ? e.message : "Could not cancel the order"); }
    setCancelBusy(false);
  }

  function copy() {
    navigator.clipboard?.writeText(data!.order.number).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); });
  }

  if (data) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-10">
        {placed && (
          <div className="mb-6 rounded-xl bg-green-50 p-5 text-green-900">
            <h1 className="text-xl font-bold">Thank you, {data.order.customerName.split(" ")[0]}! Your order is placed.</h1>
            <p className="mt-1 text-sm">We will call you to confirm. Pay cash when it arrives. You can always find this order under <Link href="/order" className="font-semibold underline">Track order</Link> on this device.</p>
          </div>
        )}
        {!placed && <Link href="/order" className="text-sm text-accent hover:underline">&larr; All my orders</Link>}
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h2 className="text-2xl font-bold text-brand">Order {data.order.number}</h2>
          <button onClick={copy} className="rounded-full border border-slate-300 px-3 py-1 text-xs hover:bg-soft">{copied ? "Copied" : "Copy number"}</button>
        </div>
        <p className="mt-2 text-sm text-slate-600">Status: <b className="text-brand">{label[data.order.status] ?? data.order.status}</b> · Payment: {data.order.paymentMethod === "cod" ? "Cash on delivery" : "Online"} ({data.order.paymentStatus})</p>

        {(data.order.courierName || data.order.trackingCode) && (
          <p className="mt-3 rounded-lg bg-indigo-50 px-3 py-2 text-sm text-indigo-900">Courier: <b>{data.order.courierName ?? "-"}</b>{data.order.trackingCode && <> · Tracking code: <b className="font-mono">{data.order.trackingCode}</b></>}</p>
        )}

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
            {data.order.discount > 0 && <div className="flex justify-between text-green-700"><dt>Discount</dt><dd>-{formatPrice(data.order.discount)}</dd></div>}
            <div className="flex justify-between"><dt>Delivery</dt><dd>{data.order.deliveryFee === 0 ? "Free" : formatPrice(data.order.deliveryFee)}</dd></div>
            <div className="flex justify-between text-base font-bold text-brand"><dt>Total</dt><dd>{formatPrice(data.order.total)}</dd></div>
          </dl>
          <p className="mt-3 text-slate-600">Deliver to: {data.order.address}, {data.order.district}</p>
        </div>
        {data.order.status === "pending" && (
          <div className="mt-5">
            <button onClick={cancelOrder} disabled={cancelBusy} className="rounded-full border border-red-300 px-5 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60">{cancelBusy ? "Cancelling..." : "Cancel this order"}</button>
            <span className="ml-3 text-xs text-slate-500">Possible until we confirm it.</span>
          </div>
        )}
        {cancelMsg && <p role="status" className="mt-3 text-sm text-slate-700">{cancelMsg}</p>}
        <Link href="/shop" className="mt-6 inline-block rounded-full bg-brand px-6 py-3 font-semibold text-white">Continue shopping</Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="text-2xl font-bold text-brand">Track your order</h1>

      {recent.length > 0 && (
        <section className="mt-6">
          <h2 className="font-semibold">Your orders on this device</h2>
          <ul className="mt-2 divide-y divide-slate-100 rounded-xl border border-slate-200">
            {recent.map((o) => (
              <li key={o.number}>
                <button onClick={() => router.push(`/order?n=${encodeURIComponent(o.number)}`)} className="flex w-full items-center justify-between gap-3 p-3 text-left text-sm hover:bg-soft">
                  <span><b className="font-mono">{o.number}</b><span className="block text-xs text-slate-500">{new Date(o.placedAt).toLocaleDateString("en-GB")}</span></span>
                  <span className="font-semibold text-brand">{formatPrice(o.total)}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-8">
        <h2 className="font-semibold">{recent.length ? "Look up another order" : "Find your order"}</h2>
        <p className="text-sm text-slate-600">Enter your order number and the <b>mobile number</b> you gave at checkout. (Not your name. Lost the number? Use the box below.)</p>
        <form onSubmit={(e) => { e.preventDefault(); load(number, phone); }} className="mt-3 space-y-4">
          <label className="block text-sm font-medium">Order number<input value={number} onChange={(e) => setNumber(e.target.value)} required placeholder="CH-261206-ABCDE" className={input} /></label>
          <label className="block text-sm font-medium">Mobile number<input value={phone} onChange={(e) => setPhone(e.target.value)} required inputMode="tel" placeholder="01XXXXXXXXX" className={input} /></label>
          {error && <p role="alert" className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
          <button disabled={busy} className="rounded-full bg-brand px-6 py-3 font-semibold text-white disabled:opacity-60">{busy ? "Searching..." : "Track order"}</button>
        </form>
      </section>

      <section className="mt-10 rounded-xl border border-slate-200 bg-soft p-5">
        <h2 className="font-semibold">Lost your order number?</h2>
        <p className="text-sm text-slate-600">Enter the mobile number and the name you gave when ordering. We will list your order numbers.</p>
        <form onSubmit={recover} className="mt-3 space-y-3">
          <label className="block text-sm font-medium">Mobile number<input value={recPhone} onChange={(e) => setRecPhone(e.target.value)} required inputMode="tel" placeholder="01XXXXXXXXX" className={input} /></label>
          <label className="block text-sm font-medium">Name used on the order<input value={recName} onChange={(e) => setRecName(e.target.value)} required minLength={2} className={input} /><span className="mt-1 block text-xs font-normal text-slate-500">Exactly as you typed it in the checkout form, which may differ from your account name.</span></label>
          {recError && <p role="alert" className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{recError}</p>}
          <button disabled={recBusy} className="rounded-full border border-brand px-5 py-2 text-sm font-semibold text-brand hover:bg-white disabled:opacity-60">{recBusy ? "Searching..." : "Find my orders"}</button>
        </form>
        {recFound && (recFound.length === 0 ? (
          <p className="mt-3 text-sm text-slate-600">No orders matched. Check the mobile number and the name <b>exactly as typed at checkout</b> (not your account name), or <Link href="/login?next=/account/orders" className="font-semibold text-accent underline">sign in</Link> if you ordered while signed in.</p>
        ) : (
          <ul className="mt-3 divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
            {recFound.map((o) => (
              <li key={o.number}>
                <button onClick={() => openRecovered(o)} className="flex w-full items-center justify-between gap-3 p-3 text-left text-sm hover:bg-soft">
                  <span><b className="font-mono">{o.number}</b><span className="block text-xs text-slate-500">{new Date(o.createdAt).toLocaleDateString("en-GB")} · <span className="capitalize">{o.status}</span></span></span>
                  <span className="font-semibold text-brand">{formatPrice(o.total)}</span>
                </button>
              </li>
            ))}
          </ul>
        ))}
        <p className="mt-3 text-xs text-slate-500">Tip: <Link href="/login?next=/account/orders" className="underline">sign in</Link> to see all your orders on any device.</p>
      </section>
    </div>
  );
}

export default function OrderPage() {
  return <Suspense><OrderInner /></Suspense>;
}
