"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/client/api";
import { useUser } from "@/lib/client/user";
import { Stars } from "./Stars";

type Data = { reviews: { id: string; rating: number; body: string; createdAt: string; name: string }[]; mine: { status: string; rating: number; body: string } | null; canReview: boolean };

export function Reviews({ productId }: { productId: string }) {
  const user = useUser();
  const [data, setData] = useState<Data | null>(null);
  const [rating, setRating] = useState(5);
  const [body, setBody] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => api<Data>(`/api/v1/reviews?productId=${productId}`).then(setData).catch(() => setData({ reviews: [], mine: null, canReview: false })), [productId]);
  useEffect(() => { if (user !== undefined) load(); }, [load, user]);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMsg(null);
    try {
      const r = await api<{ message: string }>("/api/v1/reviews", { method: "POST", json: { productId, rating, body } });
      setMsg({ ok: true, text: r.message }); setBody(""); await load();
    } catch (err) { setMsg({ ok: false, text: err instanceof Error ? err.message : "Could not submit" }); }
    setBusy(false);
  }

  const list = data?.reviews ?? [];
  const avg = list.length ? list.reduce((n, r) => n + r.rating, 0) / list.length : 0;
  return (
    <section className="mt-14" aria-labelledby="reviews-h">
      <div className="flex flex-wrap items-center gap-3">
        <h2 id="reviews-h" className="text-xl font-bold text-brand">Customer reviews</h2>
        {list.length > 0 && <Stars value={Math.round(avg * 10) / 10} count={list.length} size={16} />}
      </div>
      {data === null ? <p className="mt-3 text-sm text-slate-500">Loading...</p> : list.length === 0 ? (
        <p className="mt-3 text-sm text-slate-600">No reviews yet.</p>
      ) : (
        <ul className="mt-4 space-y-4">
          {list.map((r) => (
            <li key={r.id} className="rounded-lg border border-slate-200 p-4 text-sm">
              <div className="flex items-center justify-between gap-3"><Stars value={r.rating} size={14} /><span className="text-xs text-slate-400">{new Date(r.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</span></div>
              <p className="mt-2 whitespace-pre-line text-slate-700">{r.body}</p>
              <p className="mt-2 text-xs text-slate-500">{r.name} <span className="ml-1 rounded bg-green-50 px-1.5 py-0.5 text-green-700">Verified purchase</span></p>
            </li>
          ))}
        </ul>
      )}

      {user === null && <p className="mt-5 text-sm text-slate-600"><Link href="/login" className="font-semibold text-accent hover:underline">Sign in</Link> to review products you have received.</p>}
      {msg?.ok && <p role="status" className="mt-5 rounded bg-green-50 px-3 py-2 text-sm text-green-800">{msg.text}</p>}
      {data?.mine && <p className="mt-5 rounded bg-soft px-3 py-2 text-sm text-slate-700">Your review is {data.mine.status === "approved" ? "published" : data.mine.status === "pending" ? "waiting for approval" : "not published"}.</p>}
      {data?.canReview && (
        <form onSubmit={submit} className="mt-5 max-w-lg space-y-3 rounded-lg border border-slate-200 p-4">
          <h3 className="font-semibold">Write a review</h3>
          <div role="radiogroup" aria-label="Rating" className="flex gap-1">
            {[1, 2, 3, 4, 5].map((n) => (
              <button type="button" key={n} role="radio" aria-checked={rating === n} aria-label={`${n} star${n > 1 ? "s" : ""}`} onClick={() => setRating(n)} className="p-0.5">
                <svg width="26" height="26" viewBox="0 0 20 20" fill={n <= rating ? "#f59e0b" : "#e2e8f0"}><path d="M10 1.5l2.6 5.5 6 .8-4.4 4.1 1.1 6L10 15l-5.3 2.9 1.1-6L1.4 7.8l6-.8z" /></svg>
              </button>
            ))}
          </div>
          <textarea value={body} onChange={(e) => setBody(e.target.value)} required minLength={10} maxLength={1000} rows={4} placeholder="How was the product? (at least 10 characters)" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand" />
          {msg && !msg.ok && <p role="alert" className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{msg.text}</p>}
          <button disabled={busy} className="rounded-full bg-brand px-6 py-2.5 text-sm font-semibold text-white disabled:opacity-60">{busy ? "Sending..." : "Submit review"}</button>
        </form>
      )}
    </section>
  );
}
