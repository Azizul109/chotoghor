"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/client/api";
import { formatPrice } from "@/lib/format";
import { askConfirm } from "@/components/ConfirmDialog";

type Coupon = { id: string; code: string; type: "percent" | "fixed"; value: number; minSubtotal: number; maxDiscount: number | null; maxUses: number | null; usedCount: number; expiresAt: string | null; isActive: boolean };
const input = "mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand";
const num = (v: FormDataEntryValue | null) => (v === null || v === "" ? null : Number(v));

export default function AdminCoupons() {
  const [list, setList] = useState<Coupon[] | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => api<{ coupons: Coupon[] }>("/api/v1/admin/coupons").then((d) => setList(d.coupons)).catch((e) => setErr(e.message)), []);
  useEffect(() => { load(); }, [load]);

  async function create(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setErr(""); setBusy(true);
    const form = e.currentTarget;
    const f = new FormData(form);
    const expires = String(f.get("expiresAt") || "");
    try {
      await api("/api/v1/admin/coupons", { method: "POST", json: {
        code: f.get("code"), type: f.get("type"), value: Number(f.get("value")), minSubtotal: Number(f.get("minSubtotal") || 0),
        maxDiscount: num(f.get("maxDiscount")), maxUses: num(f.get("maxUses")),
        expiresAt: expires ? new Date(`${expires}T23:59:59`).toISOString() : null, isActive: true,
      } });
      form.reset(); await load();
    } catch (e2) { setErr(e2 instanceof Error ? e2.message : "Could not create"); }
    setBusy(false);
  }
  const toggle = (c: Coupon) => api(`/api/v1/admin/coupons/${c.id}`, { method: "PATCH", json: { isActive: !c.isActive } }).then(load).catch((e) => setErr(e.message));
  const remove = async (c: Coupon) => { if (await askConfirm({ title: "Delete coupon?", message: `${c.code} will be deleted. Past orders keep their discount.`, confirmLabel: "Delete coupon", danger: true })) api(`/api/v1/admin/coupons/${c.id}`, { method: "DELETE" }).then(load).catch((e) => setErr(e.message)); };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-brand">Coupons</h1>
      <form onSubmit={create} className="grid gap-3 rounded-xl border border-slate-200 p-4 sm:grid-cols-3">
        <label className="text-sm font-medium">Code<input name="code" required minLength={3} maxLength={40} placeholder="WELCOME10" className={`${input} uppercase`} /></label>
        <label className="text-sm font-medium">Type<select name="type" className={input}><option value="percent">Percent off</option><option value="fixed">Fixed amount (Tk)</option></select></label>
        <label className="text-sm font-medium">Value<input name="value" type="number" required min={1} className={input} placeholder="10" /></label>
        <label className="text-sm font-medium">Minimum order (Tk)<input name="minSubtotal" type="number" min={0} className={input} placeholder="0" /></label>
        <label className="text-sm font-medium">Max discount, percent only (Tk)<input name="maxDiscount" type="number" min={1} className={input} placeholder="no cap" /></label>
        <label className="text-sm font-medium">Total uses allowed<input name="maxUses" type="number" min={1} className={input} placeholder="unlimited" /></label>
        <label className="text-sm font-medium">Expires on<input name="expiresAt" type="date" className={input} /></label>
        <div className="flex items-end sm:col-span-2"><button disabled={busy} className="rounded-full bg-brand px-6 py-2.5 text-sm font-semibold text-white disabled:opacity-60">{busy ? "Saving..." : "Create coupon"}</button></div>
      </form>
      {err && <p role="alert" className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{err}</p>}
      {list === null ? <p className="text-slate-500">Loading...</p> : list.length === 0 ? <p className="text-slate-600">No coupons yet.</p> : (
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full text-left text-sm">
            <thead className="bg-soft text-xs uppercase text-slate-500"><tr><th className="px-3 py-2">Code</th><th className="px-3 py-2">Discount</th><th className="px-3 py-2">Rules</th><th className="px-3 py-2">Used</th><th className="px-3 py-2"></th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {list.map((c) => (
                <tr key={c.id} className={c.isActive ? "" : "text-slate-400"}>
                  <td className="px-3 py-2 font-mono font-semibold">{c.code}</td>
                  <td className="px-3 py-2">{c.type === "percent" ? `${c.value}%${c.maxDiscount ? ` (max ${formatPrice(c.maxDiscount)})` : ""}` : formatPrice(c.value)}</td>
                  <td className="px-3 py-2 text-xs">{c.minSubtotal > 0 ? `Min ${formatPrice(c.minSubtotal)}` : "No minimum"}{c.expiresAt ? `, until ${new Date(c.expiresAt).toLocaleDateString("en-GB")}` : ""}</td>
                  <td className="px-3 py-2">{c.usedCount}{c.maxUses ? ` / ${c.maxUses}` : ""}</td>
                  <td className="space-x-3 px-3 py-2 text-right"><button onClick={() => toggle(c)} className="text-accent hover:underline">{c.isActive ? "Disable" : "Enable"}</button><button onClick={() => remove(c)} className="text-red-600 hover:underline">Delete</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
