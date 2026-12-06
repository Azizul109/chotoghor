"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client/api";

function StoreStatus() {
  const [paused, setPaused] = useState(false);
  const [message, setMessage] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  useEffect(() => {
    api<{ store: { ordersPaused: boolean; message: string } }>("/api/v1/admin/settings/store").then(({ store }) => { setPaused(store.ordersPaused); setMessage(store.message); }).catch((e) => setErr(e.message));
  }, []);
  async function save(e: React.FormEvent) {
    e.preventDefault(); setMsg(""); setErr("");
    try { await api("/api/v1/admin/settings/store", { method: "PUT", json: { ordersPaused: paused, message } }); setMsg(paused ? "Orders are paused. Checkout now shows your message." : "Orders are open."); }
    catch (e2) { setErr(e2 instanceof Error ? e2.message : "Save failed"); }
  }
  return (
    <form onSubmit={save} className="max-w-sm space-y-4 rounded-xl border border-slate-200 p-4">
      <h2 className="text-lg font-bold text-brand">Store status</h2>
      <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={paused} onChange={(e) => setPaused(e.target.checked)} /> Pause new orders (holiday, out of stock, emergency)</label>
      <label className="block text-sm font-medium">Message shown to customers<input value={message} onChange={(e) => setMessage(e.target.value)} maxLength={200} required className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" /></label>
      {err && <p className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{err}</p>}
      {msg && <p role="status" className="rounded bg-green-50 px-3 py-2 text-sm text-green-800">{msg}</p>}
      <button className="rounded-full bg-brand px-6 py-2.5 text-sm font-semibold text-white">Save</button>
    </form>
  );
}

export default function SettingsAdmin() {
  const [v, setV] = useState({ insideDhaka: "", outsideDhaka: "", freeOver: "" });
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  useEffect(() => {
    api<{ delivery: { insideDhaka: number; outsideDhaka: number; freeOver: number | null } }>("/api/v1/admin/settings/delivery")
      .then(({ delivery: d }) => setV({ insideDhaka: String(d.insideDhaka), outsideDhaka: String(d.outsideDhaka), freeOver: d.freeOver === null ? "" : String(d.freeOver) }))
      .catch((e) => setErr(e.message));
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault(); setMsg(""); setErr("");
    try {
      await api("/api/v1/admin/settings/delivery", { method: "PUT", json: { insideDhaka: Number(v.insideDhaka), outsideDhaka: Number(v.outsideDhaka), freeOver: v.freeOver === "" ? null : Number(v.freeOver) } });
      setMsg("Saved. New delivery charges are live at checkout.");
    } catch (e2) { setErr(e2 instanceof Error ? e2.message : "Save failed"); }
  }
  const input = "mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm";
  return (
    <div className="space-y-8">
    <form onSubmit={save} className="max-w-sm space-y-4">
      <h1 className="text-2xl font-bold text-brand">Delivery charges</h1>
      <label className="block text-sm font-medium">Inside Dhaka (৳)<input type="number" min={0} required className={input} value={v.insideDhaka} onChange={(e) => setV({ ...v, insideDhaka: e.target.value })} /></label>
      <label className="block text-sm font-medium">Outside Dhaka (৳)<input type="number" min={0} required className={input} value={v.outsideDhaka} onChange={(e) => setV({ ...v, outsideDhaka: e.target.value })} /></label>
      <label className="block text-sm font-medium">Free delivery when subtotal is at least (৳, optional)<input type="number" min={0} className={input} value={v.freeOver} onChange={(e) => setV({ ...v, freeOver: e.target.value })} placeholder="leave empty for never" /></label>
      {err && <p className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{err}</p>}
      {msg && <p className="rounded bg-green-50 px-3 py-2 text-sm text-green-800">{msg}</p>}
      <button className="rounded-full bg-brand px-6 py-3 font-semibold text-white">Save</button>
    </form>
    <StoreStatus />
    </div>
  );
}
