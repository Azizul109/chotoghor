"use client";

import Link from "next/link";
import { useState } from "react";
import { api } from "@/lib/client/api";
import { useLang } from "@/lib/i18n";
import { QUESTIONS } from "@/lib/security";

const input = "mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-brand";
const button = "w-full rounded-full bg-brand px-6 py-3 font-semibold text-white disabled:opacity-60";

export default function ForgotPasswordPage() {
  const { t, pick } = useLang();
  const [who, setWho] = useState({ email: "", phone: "" });
  const [questions, setQuestions] = useState<string[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  async function run(work: () => Promise<void>) {
    setBusy(true); setError("");
    try { await work(); } catch (err) { setError(err instanceof Error ? err.message : t("Something went wrong", "কিছু একটা সমস্যা হয়েছে")); }
    setBusy(false);
  }

  function find(e: React.FormEvent) {
    e.preventDefault();
    run(async () => setQuestions((await api<{ questions: string[] }>("/api/v1/auth/forgot", { method: "POST", json: who })).questions));
  }

  function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    run(async () => {
      await api("/api/v1/auth/reset", { method: "POST", json: { ...who, answers: [f.get("a0"), f.get("a1")], password: f.get("password") } });
      setDone(true);
    });
  }

  const alert = error && <p role="alert" className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>;
  return (
    <div className="mx-auto max-w-sm px-4 py-12">
      <h1 className="text-2xl font-bold text-brand">{t("Forgot password", "পাসওয়ার্ড ভুলে গেছেন")}</h1>
      {done ? (
        <p role="status" className="mt-6 rounded bg-green-50 px-3 py-3 text-sm text-green-800">{t("Your password has been changed.", "আপনার পাসওয়ার্ড পরিবর্তন হয়েছে।")} <Link href="/login" className="font-semibold underline">{t("Sign in", "সাইন ইন")}</Link></p>
      ) : !questions ? (
        <form onSubmit={find} className="mt-6 space-y-4">
          <label className="block text-sm font-medium">{t("Email", "ইমেইল")}<input type="email" required value={who.email} onChange={(e) => setWho({ ...who, email: e.target.value })} className={input} autoComplete="email" /></label>
          <label className="block text-sm font-medium">{t("Mobile number", "মোবাইল নম্বর")}<input required inputMode="tel" placeholder="01XXXXXXXXX" value={who.phone} onChange={(e) => setWho({ ...who, phone: e.target.value })} className={input} autoComplete="tel" /></label>
          {alert}
          <button disabled={busy} className={button}>{busy ? t("Please wait...", "অপেক্ষা করুন...") : t("Continue", "এগিয়ে যান")}</button>
        </form>
      ) : (
        <form onSubmit={save} className="mt-6 space-y-4">
          {questions.map((id, i) => {
            const q = QUESTIONS.find((x) => x.id === id);
            return <label key={id} className="block text-sm font-medium">{q ? pick(q.en, q.bn) : id}<input name={`a${i}`} required maxLength={60} autoComplete="off" className={input} /></label>;
          })}
          <label className="block text-sm font-medium">{t("New password (8+ characters)", "নতুন পাসওয়ার্ড (কমপক্ষে ৮ অক্ষর)")}<input name="password" type="password" required minLength={8} autoComplete="new-password" className={input} /></label>
          {alert}
          <button disabled={busy} className={button}>{busy ? t("Please wait...", "অপেক্ষা করুন...") : t("Change password", "পাসওয়ার্ড পরিবর্তন")}</button>
        </form>
      )}
      <p className="mt-4 text-sm"><Link href="/login" className="text-accent hover:underline">{t("Back to sign in", "সাইন ইনে ফিরে যান")}</Link></p>
    </div>
  );
}
