"use client";

import { Suspense, use, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { site } from "@/config/site";
import { api } from "@/lib/client/api";
import { formatPrice } from "@/lib/format";

type Detail = {
  order: { number: string; paymentMethod: string; paymentStatus: string; customerName: string; phone: string; email: string | null; address: string; district: string; note: string | null; subtotal: number; deliveryFee: number; discount: number; total: number; createdAt: string; courierName: string | null; trackingCode: string | null };
  items: { id: string; name: string; price: number; quantity: number }[];
};

function Print({ id }: { id: string }) {
  const packing = useSearchParams().get("type") === "packing";
  const [d, setD] = useState<Detail | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => { api<Detail>(`/api/v1/admin/orders/${id}`).then(setD).catch((e) => setErr(e.message)); }, [id]);
  if (err) return <p className="p-10 text-red-600">{err}</p>;
  if (!d) return <p className="p-10 text-slate-500">Loading...</p>;
  const { order: o, items } = d;
  const toCollect = o.paymentMethod === "cod" && o.paymentStatus !== "paid" ? o.total : 0;

  return (
    <div className="mx-auto max-w-3xl bg-white p-8 text-sm text-slate-900">
      <div className="mb-6 flex items-start justify-between print:hidden">
        <p className="text-slate-500">Print preview</p>
        <button onClick={() => window.print()} className="rounded-full bg-brand px-5 py-2 font-semibold text-white">Print</button>
      </div>
      <div className="flex items-start justify-between border-b border-slate-300 pb-4">
        <div><p className="text-2xl font-bold text-brand">{site.name}</p><p className="text-slate-500">{packing ? "Packing slip" : "Invoice"}</p></div>
        <div className="text-right"><p className="font-mono text-lg font-semibold">{o.number}</p><p className="text-slate-500">{new Date(o.createdAt).toLocaleDateString("en-GB", { dateStyle: "long" })}</p></div>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-6">
        <div><p className="font-semibold">Ship to</p><p>{o.customerName}</p><p>{o.address}, {o.district}</p><p>{o.phone}</p>{o.email && <p>{o.email}</p>}</div>
        <div className="text-right">
          <p><b>Payment:</b> {o.paymentMethod === "cod" ? "Cash on delivery" : "Online"} ({o.paymentStatus})</p>
          {o.courierName && <p><b>Courier:</b> {o.courierName}{o.trackingCode ? ` · ${o.trackingCode}` : ""}</p>}
        </div>
      </div>
      <table className="mt-6 w-full border-collapse text-left">
        <thead><tr className="border-b-2 border-slate-400"><th className="py-2">{packing ? "Packed" : "#"}</th><th>Item</th><th className="text-right">Qty</th>{!packing && <><th className="text-right">Price</th><th className="text-right">Amount</th></>}</tr></thead>
        <tbody>
          {items.map((i, k) => (
            <tr key={i.id} className="border-b border-slate-200">
              <td className="py-2">{packing ? <span className="inline-block h-4 w-4 border border-slate-500" /> : k + 1}</td>
              <td>{i.name}</td><td className="text-right">{i.quantity}</td>
              {!packing && <><td className="text-right">{formatPrice(i.price)}</td><td className="text-right">{formatPrice(i.price * i.quantity)}</td></>}
            </tr>
          ))}
        </tbody>
      </table>
      {packing ? (
        <div className="mt-6 rounded border-2 border-slate-800 p-3 text-lg font-bold">{toCollect > 0 ? `COLLECT CASH: ${formatPrice(toCollect)}` : "PAID - nothing to collect"}</div>
      ) : (
        <dl className="ml-auto mt-6 w-64 space-y-1">
          <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatPrice(o.subtotal)}</dd></div>
          {o.discount > 0 && <div className="flex justify-between"><dt>Discount</dt><dd>-{formatPrice(o.discount)}</dd></div>}
          <div className="flex justify-between"><dt>Delivery</dt><dd>{formatPrice(o.deliveryFee)}</dd></div>
          <div className="flex justify-between border-t-2 border-slate-400 pt-1 text-base font-bold"><dt>Total</dt><dd>{formatPrice(o.total)}</dd></div>
        </dl>
      )}
      {o.note && <p className="mt-6"><b>Customer note:</b> {o.note}</p>}
      <p className="mt-10 text-center text-xs text-slate-500">Thank you for shopping with {site.name}.</p>
    </div>
  );
}

export default function PrintPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <Suspense><Print id={id} /></Suspense>;
}
