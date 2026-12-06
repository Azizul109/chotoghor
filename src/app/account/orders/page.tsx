"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ProductImage } from "@/components/ProductImage";
import { api } from "@/lib/client/api";
import { formatPrice } from "@/lib/format";

type O = {
  number: string; status: string; paymentMethod: string; paymentStatus: string; total: number; createdAt: string;
  items: { name: string; quantity: number; image: string | null }[];
};

const badge: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800", confirmed: "bg-blue-100 text-blue-800", packed: "bg-blue-100 text-blue-800",
  shipped: "bg-indigo-100 text-indigo-800", delivered: "bg-green-100 text-green-800", cancelled: "bg-slate-200 text-slate-700", returned: "bg-slate-200 text-slate-700",
};
const input = "mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand";

export default function MyOrders() {
  const router = useRouter();
  const [orders, setOrders] = useState<O[] | null>(null);
  const [err, setErr] = useState("");
  const [number, setNumber] = useState("");
  const [phone, setPhone] = useState("");
  const [claimMsg, setClaimMsg] = useState("");
  const [claimBusy, setClaimBusy] = useState(false);

  const load = () =>
    api<{ orders: O[] }>("/api/v1/orders/mine")
      .then((d) => setOrders(d.orders))
      .catch((e: Error & { status?: number }) => { if (e.status === 401) router.replace("/login?next=/account/orders"); else setErr(e.message); });
  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);

  async function claim(e: React.FormEvent) {
    e.preventDefault(); setClaimBusy(true); setClaimMsg("");
    try {
      await api("/api/v1/orders/claim", { method: "POST", json: { number, phone } });
      setClaimMsg("Added to your account."); setNumber(""); setPhone(""); await load();
    } catch (e2) { setClaimMsg(e2 instanceof Error ? e2.message : "Could not add the order"); }
    setClaimBusy(false);
  }

  if (orders === null && !err) return <p className="p-10 text-center text-slate-500">Loading your orders...</p>;
  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="text-2xl font-bold text-brand">My orders</h1>
      {err && <p className="mt-3 rounded bg-red-50 px-3 py-2 text-sm text-red-700">{err}</p>}
      {orders?.length === 0 && (
        <div className="mt-6 rounded-xl border border-slate-200 p-6 text-center">
          <p className="text-slate-600">No orders in this account yet.</p>
          <Link href="/shop" className="mt-4 inline-block rounded-full bg-brand px-6 py-2 font-semibold text-white">Start shopping</Link>
        </div>
      )}
      <ul className="mt-5 space-y-3">
        {orders?.map((o) => (
          <li key={o.number}>
            <Link href={`/order?n=${encodeURIComponent(o.number)}`} className="block rounded-xl border border-slate-200 p-4 hover:border-brand">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono font-semibold">{o.number}</span>
                <span className={`rounded-full px-3 py-0.5 text-xs font-semibold capitalize ${badge[o.status] ?? "bg-slate-100"}`}>{o.status}</span>
              </div>
              <div className="mt-3 flex items-center gap-3">
                <div className="flex -space-x-2">
                  {o.items.slice(0, 4).map((i, k) => (
                    <span key={k} className="relative h-12 w-12 overflow-hidden rounded-lg border-2 border-white bg-soft"><ProductImage src={i.image} name={i.name} sizes="48px" /></span>
                  ))}
                </div>
                <p className="min-w-0 flex-1 truncate text-sm text-slate-600">{o.items.map((i) => `${i.name} x ${i.quantity}`).join(", ")}</p>
                <div className="text-right"><p className="font-semibold text-brand">{formatPrice(o.total)}</p><p className="text-xs text-slate-500">{new Date(o.createdAt).toLocaleDateString("en-GB")}</p></div>
              </div>
            </Link>
          </li>
        ))}
      </ul>

      <section className="mt-10 rounded-xl border border-slate-200 bg-soft p-5">
        <h2 className="font-semibold">Ordered as a guest?</h2>
        <p className="text-sm text-slate-600">Add that order to this account with its order number and the mobile number you used.</p>
        <form onSubmit={claim} className="mt-3 grid gap-3 sm:grid-cols-3">
          <label className="block text-sm font-medium">Order number<input value={number} onChange={(e) => setNumber(e.target.value)} required placeholder="CH-261206-ABCDE" className={input} /></label>
          <label className="block text-sm font-medium">Mobile number<input value={phone} onChange={(e) => setPhone(e.target.value)} required inputMode="tel" placeholder="01XXXXXXXXX" className={input} /></label>
          <button disabled={claimBusy} className="self-end rounded-full bg-brand px-5 py-2 text-sm font-semibold text-white disabled:opacity-60">{claimBusy ? "Adding..." : "Add order"}</button>
        </form>
        {claimMsg && <p role="status" className="mt-3 text-sm text-slate-700">{claimMsg}</p>}
        <p className="mt-3 text-xs text-slate-500">Lost the number? Use <Link href="/order" className="underline">Track order</Link> and choose &quot;Lost your order number?&quot;.</p>
      </section>
    </div>
  );
}
