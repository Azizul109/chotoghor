"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api, type ApiUser } from "@/lib/client/api";
import { setUser } from "@/lib/client/user";
import { formatPrice } from "@/lib/format";

type Profile = ApiUser & { phone: string | null; createdAt: string };
type Order = { number: string; status: string; total: number; createdAt: string; items: { name: string; quantity: number }[] };
const input = "mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand";

function ChangePassword() {
  const [cur, setCur] = useState(""); const [next, setNext] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null); const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMsg(null);
    try { await api("/api/v1/account/password", { method: "PATCH", json: { currentPassword: cur, newPassword: next } }); setCur(""); setNext(""); setMsg({ ok: true, text: "Password changed." }); }
    catch (err) { setMsg({ ok: false, text: err instanceof Error ? err.message : "Could not change password" }); }
    setBusy(false);
  }
  return (
    <section className="rounded-xl border border-slate-200 p-5">
      <h2 className="font-semibold">Change password</h2>
      <form onSubmit={submit} className="mt-3 grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium">Current password<input type="password" value={cur} onChange={(e) => setCur(e.target.value)} required autoComplete="current-password" className={input} /></label>
        <label className="block text-sm font-medium">New password (8+ characters)<input type="password" value={next} onChange={(e) => setNext(e.target.value)} required minLength={8} autoComplete="new-password" className={input} /></label>
        {msg && <p role="status" className={`rounded px-3 py-2 text-sm sm:col-span-2 ${msg.ok ? "bg-green-50 text-green-800" : "bg-red-50 text-red-700"}`}>{msg.text}</p>}
        <div className="sm:col-span-2"><button disabled={busy} className="rounded-full bg-brand px-6 py-2.5 text-sm font-semibold text-white disabled:opacity-60">{busy ? "Saving..." : "Change password"}</button></div>
      </form>
    </section>
  );
}

export default function AccountOverview() {
  const [p, setP] = useState<Profile | null>(null);
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api<{ user: Profile }>("/api/v1/account").then(({ user }) => { setP(user); setName(user.name); setPhone(user.phone ?? ""); }).catch(() => {});
    api<{ orders: Order[] }>("/api/v1/orders/mine").then((d) => setOrders(d.orders)).catch(() => setOrders([]));
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMsg(null);
    try {
      const { user } = await api<{ user: Profile }>("/api/v1/account", { method: "PATCH", json: { name, phone } });
      setP(user); setPhone(user.phone ?? ""); setUser({ id: user.id, name: user.name, email: user.email, role: user.role });
      setMsg({ ok: true, text: "Profile saved." });
    } catch (err) { setMsg({ ok: false, text: err instanceof Error ? err.message : "Could not save" }); }
    setBusy(false);
  }

  if (!p) return <p className="text-slate-500">Loading...</p>;
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-brand">Hello, {p.name.split(" ")[0]}</h1>
        <p className="text-sm text-slate-500">Member since {new Date(p.createdAt).toLocaleDateString("en-GB", { month: "long", year: "numeric" })}</p>
      </div>

      {p.role !== "admin" && <section className="rounded-xl border border-slate-200 p-5">
        <div className="flex items-center justify-between"><h2 className="font-semibold">Recent orders</h2><Link href="/account/orders" className="text-sm text-accent hover:underline">View all</Link></div>
        {orders === null ? <p className="mt-3 text-sm text-slate-500">Loading...</p> : orders.length === 0 ? (
          <p className="mt-3 text-sm text-slate-600">No orders yet. <Link href="/shop" className="font-semibold text-accent hover:underline">Start shopping</Link>, or add a guest order from <Link href="/account/orders" className="underline">My orders</Link>.</p>
        ) : (
          <ul className="mt-3 divide-y divide-slate-100">
            {orders.slice(0, 3).map((o) => (
              <li key={o.number}>
                <Link href={`/order?n=${encodeURIComponent(o.number)}`} className="flex items-center justify-between gap-3 py-3 text-sm hover:text-brand">
                  <span className="min-w-0"><b className="font-mono">{o.number}</b><span className="block truncate text-xs text-slate-500">{o.items.map((i) => `${i.name} x ${i.quantity}`).join(", ")}</span></span>
                  <span className="text-right"><b className="text-brand">{formatPrice(o.total)}</b><span className="block text-xs capitalize text-slate-500">{o.status}</span></span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>}

      <section className="rounded-xl border border-slate-200 p-5">
        <h2 className="font-semibold">Profile</h2>
        <form onSubmit={save} className="mt-3 grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-medium">Full name<input value={name} onChange={(e) => setName(e.target.value)} required minLength={2} className={input} /></label>
          <label className="block text-sm font-medium">Email<input value={p.email} disabled className={`${input} bg-soft text-slate-500`} /></label>
          <label className="block text-sm font-medium sm:col-span-2">Mobile number (used to pre-fill checkout)<input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" placeholder="01XXXXXXXXX" className={input} /></label>
          {msg && <p role="status" className={`rounded px-3 py-2 text-sm sm:col-span-2 ${msg.ok ? "bg-green-50 text-green-800" : "bg-red-50 text-red-700"}`}>{msg.text}</p>}
          <div className="sm:col-span-2"><button disabled={busy} className="rounded-full bg-brand px-6 py-2.5 text-sm font-semibold text-white disabled:opacity-60">{busy ? "Saving..." : "Save changes"}</button></div>
        </form>
      </section>
      <ChangePassword />
    </div>
  );
}
