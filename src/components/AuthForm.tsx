"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { api, type ApiUser } from "@/lib/client/api";
import { setUser } from "@/lib/client/user";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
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
        : { name: f.get("name"), email: f.get("email"), phone: f.get("phone") || undefined, password: f.get("password") };
      const { user } = await api<{ user: ApiUser }>(`/api/v1/auth/${mode}`, { method: "POST", json: body });
      setUser(user);
      router.push(safeNext ?? (user.role === "admin" ? "/admin" : "/"));
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setBusy(false);
    }
  }

  const input = "mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-brand";
  return (
    <div className="mx-auto max-w-sm px-4 py-12">
      <h1 className="text-2xl font-bold text-brand">{mode === "login" ? "Sign in" : "Create account"}</h1>
      <form onSubmit={submit} className="mt-6 space-y-4">
        {mode === "register" && (
          <label className="block text-sm font-medium">Full name<input name="name" required minLength={2} className={input} autoComplete="name" /></label>
        )}
        <label className="block text-sm font-medium">Email<input name="email" type="email" required className={input} autoComplete="email" /></label>
        {mode === "register" && (
          <label className="block text-sm font-medium">Mobile (optional)<input name="phone" inputMode="tel" placeholder="01XXXXXXXXX" className={input} autoComplete="tel" /></label>
        )}
        <label className="block text-sm font-medium">Password<input name="password" type="password" required minLength={mode === "register" ? 8 : 1} className={input} autoComplete={mode === "login" ? "current-password" : "new-password"} /></label>
        {error && <p role="alert" className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        <button disabled={busy} className="w-full rounded-full bg-brand px-6 py-3 font-semibold text-white disabled:opacity-60">{busy ? "Please wait..." : mode === "login" ? "Sign in" : "Create account"}</button>
      </form>
      <p className="mt-4 text-sm text-slate-600">
        {mode === "login" ? <>New here? <Link href={safeNext ? `/register?next=${encodeURIComponent(safeNext)}` : "/register"} className="text-accent hover:underline">Create an account</Link></> : <>Already registered? <Link href={safeNext ? `/login?next=${encodeURIComponent(safeNext)}` : "/login"} className="text-accent hover:underline">Sign in</Link></>}
      </p>
    </div>
  );
}
