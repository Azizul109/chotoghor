"use client";

import { useState } from "react";
import { api } from "@/lib/client/api";

export function PublishBar() {
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  async function publish() {
    setBusy(true); setMsg("");
    try {
      const r = await api<{ rebuild: string }>("/api/v1/admin/publish", { method: "POST" });
      setMsg(r.rebuild === "triggered" ? "Live catalog updated. Site rebuild started (takes a few minutes)." : "Live catalog updated. Automatic rebuild is not configured yet (set NETLIFY_BUILD_HOOK_URL).");
    } catch (e) { setMsg(e instanceof Error ? e.message : "Publish failed"); }
    setBusy(false);
  }
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm">
      <span className="flex-1">Price and stock edits go live immediately. New products, names and descriptions need <b>Publish site</b>.</span>
      <button onClick={publish} disabled={busy} className="rounded-full bg-accent px-4 py-2 font-semibold text-white disabled:opacity-60">{busy ? "Publishing..." : "Publish site"}</button>
      {msg && <p className="w-full text-slate-700">{msg}</p>}
    </div>
  );
}
