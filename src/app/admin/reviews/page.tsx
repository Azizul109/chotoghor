"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Stars } from "@/components/Stars";
import { api } from "@/lib/client/api";
import { askConfirm } from "@/components/ConfirmDialog";

type R = { id: string; rating: number; body: string; status: "pending" | "approved" | "rejected"; createdAt: string; customer: string; productName: string; productSlug: string };
const tabs = ["pending", "approved", "rejected"] as const;

export default function AdminReviews() {
  const [status, setStatus] = useState<(typeof tabs)[number]>("pending");
  const [list, setList] = useState<R[] | null>(null);
  const [err, setErr] = useState("");
  const load = useCallback(() => { setList(null); api<{ reviews: R[] }>(`/api/v1/admin/reviews?status=${status}`).then((d) => setList(d.reviews)).catch((e) => setErr(e.message)); }, [status]);
  useEffect(() => { load(); }, [load]);

  const set = (r: R, s: R["status"]) => api(`/api/v1/admin/reviews/${r.id}`, { method: "PATCH", json: { status: s } }).then(load).catch((e) => setErr(e.message));
  const del = async (r: R) => { if (await askConfirm({ title: "Delete review?", message: "This review will be deleted. This cannot be undone.", confirmLabel: "Delete review", danger: true })) api(`/api/v1/admin/reviews/${r.id}`, { method: "DELETE" }).then(load).catch((e) => setErr(e.message)); };

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-brand">Reviews</h1>
      <div className="flex gap-2">{tabs.map((t) => <button key={t} onClick={() => setStatus(t)} aria-pressed={status === t} className={`rounded-full px-4 py-1.5 text-sm font-medium capitalize ${status === t ? "bg-brand text-white" : "bg-soft hover:bg-slate-200"}`}>{t}</button>)}</div>
      <p className="text-xs text-slate-500">Approving or removing a review updates the star ratings shown on the storefront within a minute.</p>
      {err && <p role="alert" className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{err}</p>}
      {list === null ? <p className="text-slate-500">Loading...</p> : list.length === 0 ? <p className="text-slate-600">No {status} reviews.</p> : (
        <ul className="space-y-3">
          {list.map((r) => (
            <li key={r.id} className="rounded-xl border border-slate-200 p-4 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2"><Link href={`/product/${r.productSlug}`} className="font-semibold text-brand hover:underline">{r.productName}</Link><Stars value={r.rating} /></div>
              <p className="mt-2 whitespace-pre-line text-slate-700">{r.body}</p>
              <p className="mt-2 text-xs text-slate-500">{r.customer} · {new Date(r.createdAt).toLocaleDateString("en-GB")}</p>
              <div className="mt-3 space-x-3">
                {r.status !== "approved" && <button onClick={() => set(r, "approved")} className="font-medium text-green-700 hover:underline">Approve</button>}
                {r.status !== "rejected" && <button onClick={() => set(r, "rejected")} className="font-medium text-amber-700 hover:underline">Reject</button>}
                <button onClick={() => del(r)} className="font-medium text-red-600 hover:underline">Delete</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
