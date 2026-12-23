"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { SecurityFields } from "@/components/SecurityFields";
import { api, type ApiUser } from "@/lib/client/api";
import { setUser } from "@/lib/client/user";
import { useLang } from "@/lib/i18n";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const { t } = useLang();
  const router = useRouter();
  const params = useSearchParams();
  // Only allow same-site relative paths as the post-login destination.
  const next = params.get("next");
  const safeNext = next && next.startsWith("/") && !next.startsWith("//") ? next : null;
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const f = new FormData(e.currentTarget);
    try {
      const body = mode === "login"
        ? { email: f.get("email"), password: f.get("password") }
        : { name: f.get("name"), email: f.get("email"), phone: f.get("phone"), password: f.get("password"), q1: f.get("q1"), a1: f.get("a1"), q2: f.get("q2"), a2: f.get("a2") };
      const { user, needsSecurity } = await api<{ user: ApiUser; needsSecurity?: boolean }>(`/api/v1/auth/${mode}`, { method: "POST", json: body });
      setUser(user);
      router.push(safeNext ?? (user.role === "admin" ? "/admin" : needsSecurity ? "/account#security" : "/"));
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("Something went wrong", "কিছু একটা সমস্যা হয়েছে"));
      setBusy(false);
    }
  }

  const input = "mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-brand";
  return (
    <div className="mx-auto max-w-sm px-4 py-12">
      <h1 className="text-2xl font-bold text-brand">{mode === "login" ? t("Sign in", "সাইন ইন") : t("Create account", "অ্যাকাউন্ট খুলুন")}</h1>
      <form onSubmit={submit} className="mt-6 space-y-4">
        {mode === "register" && (
          <label className="block text-sm font-medium">{t("Full name", "পুরো নাম")}<input name="name" required minLength={2} className={input} autoComplete="name" /></label>
        )}
        <label className="block text-sm font-medium">{t("Email", "ইমেইল")}<input name="email" type="email" required className={input} autoComplete="email" /></label>
        {mode === "register" && (
          <label className="block text-sm font-medium">{t("Mobile number", "মোবাইল নম্বর")}<input name="phone" required inputMode="tel" placeholder="01XXXXXXXXX" className={input} autoComplete="tel" /></label>
        )}
        <label className="block text-sm font-medium">{t("Password", "পাসওয়ার্ড")}<input name="password" type="password" required minLength={mode === "register" ? 8 : 1} className={input} autoComplete={mode === "login" ? "current-password" : "new-password"} /></label>
        {mode === "register" && <SecurityFields />}
        {mode === "login" && <p className="text-right text-sm"><Link href="/forgot-password" className="text-accent hover:underline">{t("Forgot password?", "পাসওয়ার্ড ভুলে গেছেন?")}</Link></p>}
        {error && <p role="alert" className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        <button disabled={busy} className="w-full rounded-full bg-brand px-6 py-3 font-semibold text-white disabled:opacity-60">{busy ? t("Please wait...", "অপেক্ষা করুন...") : mode === "login" ? t("Sign in", "সাইন ইন") : t("Create account", "অ্যাকাউন্ট খুলুন")}</button>
      </form>
      <p className="mt-4 text-sm text-slate-600">
        {mode === "login" ? <>{t("New here?", "নতুন এসেছেন?")} <Link href={safeNext ? `/register?next=${encodeURIComponent(safeNext)}` : "/register"} className="text-accent hover:underline">{t("Create an account", "অ্যাকাউন্ট খুলুন")}</Link></> : <>{t("Already registered?", "আগেই অ্যাকাউন্ট আছে?")} <Link href={safeNext ? `/login?next=${encodeURIComponent(safeNext)}` : "/login"} className="text-accent hover:underline">{t("Sign in", "সাইন ইন")}</Link></>}
      </p>
    </div>
  );
}
