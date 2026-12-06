"use client";

import { Fragment, useEffect, useState } from "react";
import { api } from "@/lib/client/api";
import { formatPrice } from "@/lib/format";

type O = {
  id: string; number: string; status: string; paymentMethod: string; paymentStatus: string; customerName: string; phone: string; email: string | null;
  address: string; district: string; note: string | null; subtotal: number; deliveryFee: number; total: number; createdAt: string;
  items: { id: string; name: string; price: number; quantity: number }[];
};

export default function OrdersAdmin() {
  const [rows, setRows] = useState<O[] | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => { api<{ orders: O[] }>("/api/v1/admin/orders").then((d) => setRows(d.orders)).catch((e) => setErr(e.message)); }, []);

  return (
    <div>
      <h1 className="text-2xl font-bold text-brand">Orders</h1>
      <p className="mt-1 text-sm text-slate-500">Read-only for now. Status changes, invoices and courier tracking arrive in the order-management phase.</p>
      {err && <p className="mt-3 rounded bg-red-50 px-3 py-2 text-sm text-red-700">{err}</p>}
      <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200">
        <table className="w-full text-left text-sm">
          <thead className="bg-soft text-slate-600"><tr><th className="p-3">Order</th><th className="p-3">Customer</th><th className="p-3">Total</th><th className="p-3">Status</th><th className="p-3">Date</th></tr></thead>
          <tbody>
            {rows === null && !err && <tr><td className="p-4 text-slate-500" colSpan={5}>Loading...</td></tr>}
            {rows?.length === 0 && <tr><td className="p-4 text-slate-500" colSpan={5}>No orders yet.</td></tr>}
            {rows?.map((o) => (
              <Fragment key={o.id}>
                <tr onClick={() => setOpen(open === o.id ? null : o.id)} className="cursor-pointer border-t border-slate-100 hover:bg-soft">
                  <td className="p-3 font-mono font-medium">{o.number}</td>
                  <td className="p-3">{o.customerName}<div className="text-xs text-slate-500">{o.phone}</div></td>
                  <td className="p-3">{formatPrice(o.total)}<div className="text-xs text-slate-500">{o.paymentMethod === "cod" ? "COD" : "Online"} · {o.paymentStatus}</div></td>
                  <td className="p-3 capitalize">{o.status}</td>
                  <td className="p-3 text-slate-500">{new Date(o.createdAt).toLocaleString("en-GB")}</td>
                </tr>
                {open === o.id && (
                  <tr className="bg-soft/60"><td colSpan={5} className="p-4">
                    <p><b>Deliver to:</b> {o.address}, {o.district}</p>
                    {o.email && <p><b>Email:</b> {o.email}</p>}
                    {o.note && <p><b>Note:</b> {o.note}</p>}
                    <ul className="mt-2 list-disc pl-5">{o.items.map((i) => <li key={i.id}>{i.name} x {i.quantity} = {formatPrice(i.price * i.quantity)}</li>)}</ul>
                    <p className="mt-2">Subtotal {formatPrice(o.subtotal)} + delivery {formatPrice(o.deliveryFee)} = <b>{formatPrice(o.total)}</b></p>
                  </td></tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
