"use client";

import { useCallback, useEffect, useState } from "react";
import { useCan } from "@/lib/client/adminAccess";
import { api } from "@/lib/client/api";
import { formatPrice } from "@/lib/format";
import { askConfirm } from "@/components/ConfirmDialog";

type C = { id: string; name: string; email: string; phone: string | null; role: "customer" | "admin"; createdAt: string; orderCount: number; spent: number };

export default function AdminCustomers() {
  const can = useCan();
  const [q, setQ] = useState("");
  const [list, setList] = useState<C[] | null>(null);
  const [err, setErr] = useState("");
  const [reset, setReset] = useState<{ email: string; password: string } | null>(null);
  const load = useCallback((term: string) => api<{ customers: C[] }>(`/api/v1/admin/customers?q=${encodeURIComponent(term)}`).then((d) => setList(d.customers)).catch((e) => setErr(e.message)), []);
  useEffect(() => { load(""); }, [load]);

  async function resetPw(c: C) {
    if (!(await askConfirm({ title: "Reset password?", message: `A new temporary password will be set for ${c.email}. The old password stops working.`, confirmLabel: "Reset password" }))) return;
    setErr("");
    try { const r = await api<{ temporaryPassword: string }>(`/api/v1/admin/customers/${c.id}`, { method: "POST" }); setReset({ email: c.email, password: r.temporaryPassword }); }
    catch (e) { setErr(e instanceof Error ? e.message : "Could not reset"); }
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-brand">Customers</h1>
      <form onSubmit={(e) => { e.preventDefault(); load(q); }} className="flex gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, email or phone" className="w-64 rounded-full border border-slate-300 px-4 py-2 text-sm" />
        <button className="rounded-full bg-brand px-5 py-2 text-sm font-semibold text-white">Search</button>
      </form>
      {reset && (
        <div role="status" className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm">
          <p>Temporary password for <b>{reset.email}</b> (shown once - copy it now and send it to the customer):</p>
          <p className="mt-2 select-all font-mono text-lg font-bold">{reset.password}</p>
          <p className="mt-2 text-xs text-slate-600">Ask them to sign in and change it under My account &rarr; Change password.</p>
          <button onClick={() => setReset(null)} className="mt-2 text-xs text-accent underline">Dismiss</button>
        </div>
      )}
      {err && <p role="alert" className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{err}</p>}
      {list === null ? <p className="text-slate-500">Loading...</p> : list.length === 0 ? <p className="text-slate-600">No customers found.</p> : (
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full text-left text-sm">
            <thead className="bg-soft text-xs uppercase text-slate-500"><tr><th className="px-3 py-2">Customer</th><th className="px-3 py-2">Phone</th><th className="px-3 py-2">Orders</th><th className="px-3 py-2">Delivered value</th><th className="px-3 py-2">Joined</th><th className="px-3 py-2"></th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {list.map((c) => (
                <tr key={c.id}>
                  <td className="px-3 py-2"><b>{c.name}</b>{c.role === "admin" && <span className="ml-2 rounded bg-brand px-1.5 py-0.5 text-xs text-white">admin</span>}<span className="block text-xs text-slate-500">{c.email}</span></td>
                  <td className="px-3 py-2">{c.phone ?? "-"}</td>
                  <td className="px-3 py-2">{c.orderCount}</td>
                  <td className="px-3 py-2">{formatPrice(c.spent)}</td>
                  <td className="px-3 py-2 text-xs">{new Date(c.createdAt).toLocaleDateString("en-GB")}</td>
                  <td className="px-3 py-2 text-right">{c.role === "customer" && can("customers.reset") && <button onClick={() => resetPw(c)} className="text-accent hover:underline">Reset password</button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
