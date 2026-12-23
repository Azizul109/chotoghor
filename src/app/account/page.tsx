"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { SecurityFields } from "@/components/SecurityFields";
import { api, type ApiUser } from "@/lib/client/api";
import { setUser } from "@/lib/client/user";
import { useLang } from "@/lib/i18n";
import { statusLabelBn } from "@/lib/order-status";

type Profile = ApiUser & { phone: string | null; createdAt: string; securityQuestions: string[] | null };
type Order = { number: string; status: string; total: number; createdAt: string; items: { name: string; quantity: number }[] };
const input = "mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand";

function ChangePassword() {
  const { t } = useLang();
  const [cur, setCur] = useState(""); const [next, setNext] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null); const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMsg(null);
    try { await api("/api/v1/account/password", { method: "PATCH", json: { currentPassword: cur, newPassword: next } }); setCur(""); setNext(""); setMsg({ ok: true, text: t("Password changed.", "পাসওয়ার্ড পরিবর্তন হয়েছে।") }); }
    catch (err) { setMsg({ ok: false, text: err instanceof Error ? err.message : t("Could not change password", "পাসওয়ার্ড পরিবর্তন করা যায়নি") }); }
    setBusy(false);
  }
  return (
    <section className="rounded-xl border border-slate-200 p-5">
      <h2 className="font-semibold">{t("Change password", "পাসওয়ার্ড পরিবর্তন")}</h2>
      <form onSubmit={submit} className="mt-3 grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium">{t("Current password", "বর্তমান পাসওয়ার্ড")}<input type="password" value={cur} onChange={(e) => setCur(e.target.value)} required autoComplete="current-password" className={input} /></label>
        <label className="block text-sm font-medium">{t("New password (8+ characters)", "নতুন পাসওয়ার্ড (কমপক্ষে ৮ অক্ষর)")}<input type="password" value={next} onChange={(e) => setNext(e.target.value)} required minLength={8} autoComplete="new-password" className={input} /></label>
        {msg && <p role="status" className={`rounded px-3 py-2 text-sm sm:col-span-2 ${msg.ok ? "bg-green-50 text-green-800" : "bg-red-50 text-red-700"}`}>{msg.text}</p>}
        <div className="sm:col-span-2"><button disabled={busy} className="rounded-full bg-brand px-6 py-2.5 text-sm font-semibold text-white disabled:opacity-60">{busy ? t("Saving...", "সেভ হচ্ছে...") : t("Change password", "পাসওয়ার্ড পরিবর্তন")}</button></div>
      </form>
    </section>
  );
}

function SecurityQuestions({ phone, questions }: { phone: string | null; questions: string[] | null }) {
  const { t } = useLang();
  const [set, setSet] = useState(!!questions);
  const [open, setOpen] = useState(!questions);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null); const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setMsg(null);
    try {
      await api("/api/v1/account/security", { method: "PUT", json: Object.fromEntries(new FormData(e.currentTarget)) });
      setSet(true); setOpen(false); setMsg({ ok: true, text: t("Security questions saved.", "নিরাপত্তা প্রশ্ন সেভ হয়েছে।") });
    } catch (err) { setMsg({ ok: false, text: err instanceof Error ? err.message : t("Could not save", "সেভ করা যায়নি") }); }
    setBusy(false);
  }
  return (
    <section id="security" className={`rounded-xl border p-5 ${set ? "border-slate-200" : "border-amber-300 bg-amber-50"}`}>
      <h2 className="font-semibold">{t("Password recovery", "পাসওয়ার্ড পুনরুদ্ধার")}</h2>
      {!set && <p className="mt-1 text-sm text-amber-900">{t("Set your security questions now. Without them you cannot reset a forgotten password yourself.", "এখনই নিরাপত্তা প্রশ্ন সেট করুন। না করলে পাসওয়ার্ড ভুলে গেলে নিজে রিসেট করতে পারবেন না।")}</p>}
      {open ? (
        <form onSubmit={submit} className="mt-3 space-y-3">
          <label className="block text-sm font-medium">{t("Mobile number", "মোবাইল নম্বর")}<input name="phone" defaultValue={phone ?? ""} required inputMode="tel" placeholder="01XXXXXXXXX" className={input} /></label>
          <SecurityFields initial={questions} />
          <label className="block text-sm font-medium">{t("Current password", "বর্তমান পাসওয়ার্ড")}<input name="currentPassword" type="password" required autoComplete="current-password" className={input} /></label>
          <button disabled={busy} className="rounded-full bg-brand px-6 py-2.5 text-sm font-semibold text-white disabled:opacity-60">{busy ? t("Saving...", "সেভ হচ্ছে...") : t("Save questions", "প্রশ্ন সেভ করুন")}</button>
        </form>
      ) : <button type="button" onClick={() => setOpen(true)} className="mt-2 text-sm text-accent hover:underline">{t("Change security questions", "নিরাপত্তা প্রশ্ন পরিবর্তন করুন")}</button>}
      {msg && <p role="status" className={`mt-3 rounded px-3 py-2 text-sm ${msg.ok ? "bg-green-50 text-green-800" : "bg-red-50 text-red-700"}`}>{msg.text}</p>}
    </section>
  );
}

export default function AccountOverview() {
  const { t, num, price, date, lang } = useLang();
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
      setMsg({ ok: true, text: t("Profile saved.", "প্রোফাইল সেভ হয়েছে।") });
    } catch (err) { setMsg({ ok: false, text: err instanceof Error ? err.message : t("Could not save", "সেভ করা যায়নি") }); }
    setBusy(false);
  }

  if (!p) return <p className="text-slate-500">{t("Loading...", "লোড হচ্ছে...")}</p>;
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-brand">{t("Hello", "হ্যালো")}, {p.name.split(" ")[0]}</h1>
        <p className="text-sm text-slate-500">{t("Member since", "সদস্য হয়েছেন")} {date(p.createdAt, { month: "long", year: "numeric" })}</p>
      </div>

      {p.role !== "admin" && <section className="rounded-xl border border-slate-200 p-5">
        <div className="flex items-center justify-between"><h2 className="font-semibold">{t("Recent orders", "সাম্প্রতিক অর্ডার")}</h2><Link href="/account/orders" className="text-sm text-accent hover:underline">{t("View all", "সব দেখুন")}</Link></div>
        {orders === null ? <p className="mt-3 text-sm text-slate-500">{t("Loading...", "লোড হচ্ছে...")}</p> : orders.length === 0 ? (
          <p className="mt-3 text-sm text-slate-600">{t("No orders yet.", "এখনও কোনো অর্ডার নেই।")} <Link href="/shop" className="font-semibold text-accent hover:underline">{t("Start shopping", "কেনাকাটা শুরু করুন")}</Link>{t(", or add a guest order from ", " অথবা গেস্ট অর্ডার যোগ করুন ")}<Link href="/account/orders" className="underline">{t("My orders", "আমার অর্ডার")}</Link>{t(".", " থেকে।")}</p>
        ) : (
          <ul className="mt-3 divide-y divide-slate-100">
            {orders.slice(0, 3).map((o) => (
              <li key={o.number}>
                <Link href={`/order?n=${encodeURIComponent(o.number)}`} className="flex items-center justify-between gap-3 py-3 text-sm hover:text-brand">
                  <span className="min-w-0"><b className="font-mono">{o.number}</b><span className="block truncate text-xs text-slate-500">{o.items.map((i) => `${i.name} x ${num(i.quantity)}`).join(", ")}</span></span>
                  <span className="text-right"><b className="text-brand">{price(o.total)}</b><span className="block text-xs capitalize text-slate-500">{lang === "bn" ? (statusLabelBn[o.status as keyof typeof statusLabelBn] ?? o.status) : o.status}</span></span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>}

      <section className="rounded-xl border border-slate-200 p-5">
        <h2 className="font-semibold">{t("Profile", "প্রোফাইল")}</h2>
        <form onSubmit={save} className="mt-3 grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-medium">{t("Full name", "পুরো নাম")}<input value={name} onChange={(e) => setName(e.target.value)} required minLength={2} className={input} /></label>
          <label className="block text-sm font-medium">{t("Email", "ইমেইল")}<input value={p.email} disabled className={`${input} bg-soft text-slate-500`} /></label>
          <label className="block text-sm font-medium sm:col-span-2">{t("Mobile number (used to pre-fill checkout)", "মোবাইল নম্বর (চেকআউটে স্বয়ংক্রিয়ভাবে বসবে)")}<input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" placeholder="01XXXXXXXXX" className={input} /></label>
          {msg && <p role="status" className={`rounded px-3 py-2 text-sm sm:col-span-2 ${msg.ok ? "bg-green-50 text-green-800" : "bg-red-50 text-red-700"}`}>{msg.text}</p>}
          <div className="sm:col-span-2"><button disabled={busy} className="rounded-full bg-brand px-6 py-2.5 text-sm font-semibold text-white disabled:opacity-60">{busy ? t("Saving...", "সেভ হচ্ছে...") : t("Save changes", "পরিবর্তন সেভ করুন")}</button></div>
        </form>
      </section>
      {p.role !== "admin" && <SecurityQuestions phone={p.phone} questions={p.securityQuestions} />}
      <ChangePassword />
    </div>
  );
}
