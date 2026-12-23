"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client/api";
import { askConfirm } from "@/components/ConfirmDialog";

type C = { id: string; name: string; nameBn: string | null; descriptionBn: string | null; slug: string; description: string | null; sortOrder: number; isActive: boolean };

export default function CategoriesAdmin() {
  const [rows, setRows] = useState<C[]>([]);
  const [name, setName] = useState("");
  const [err, setErr] = useState("");
  const load = () => api<{ categories: C[] }>("/api/v1/admin/categories").then((d) => setRows(d.categories)).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, []);

  async function add(e: React.FormEvent) {
    e.preventDefault(); setErr("");
    try { await api("/api/v1/admin/categories", { method: "POST", json: { name, sortOrder: rows.length + 1 } }); setName(""); await load(); }
    catch (e2) { setErr(e2 instanceof Error ? e2.message : "Failed"); }
  }
  async function toggle(c: C) {
    await api(`/api/v1/admin/categories/${c.id}`, { method: "PUT", json: { name: c.name, nameBn: c.nameBn, descriptionBn: c.descriptionBn, slug: c.slug, description: c.description, sortOrder: c.sortOrder, isActive: !c.isActive } }).catch((e) => setErr(e.message));
    load();
  }
  async function saveBn(c: C, nameBn: string) {
    if ((c.nameBn ?? "") === nameBn.trim()) return;
    await api(`/api/v1/admin/categories/${c.id}`, { method: "PUT", json: { name: c.name, nameBn, descriptionBn: c.descriptionBn, slug: c.slug, description: c.description, sortOrder: c.sortOrder, isActive: c.isActive } }).catch((e) => setErr(e.message));
    load();
  }
  async function remove(c: C) {
    if (!(await askConfirm({ title: "Delete category?", message: `"${c.name}" will be deleted. Its products stay but lose this category.`, confirmLabel: "Delete category", danger: true }))) return;
    await api(`/api/v1/admin/categories/${c.id}`, { method: "DELETE" }).catch((e) => setErr(e.message));
    load();
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-brand">Categories</h1>
      <form onSubmit={add} className="flex gap-2">
        <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="New category name" className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm" />
        <button className="rounded-full bg-brand px-5 py-2 text-sm font-semibold text-white">Add</button>
      </form>
      {err && <p className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{err}</p>}
      <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
        {rows.map((c) => (
          <li key={c.id} className="flex items-center gap-3 p-3 text-sm">
            <span className="flex-1"><b>{c.name}</b> <span className="text-slate-500">/{c.slug}</span></span>
            <input lang="bn" defaultValue={c.nameBn ?? ""} key={c.nameBn ?? ""} onBlur={(e) => saveBn(c, e.target.value)} placeholder="বাংলা নাম" aria-label={`Bangla name for ${c.name}`} className="w-40 rounded-lg border border-slate-300 px-2 py-1 text-sm" />
            <button onClick={() => toggle(c)} className="text-brand hover:underline">{c.isActive ? "Hide" : "Show"}</button>
            <button onClick={() => remove(c)} className="text-red-600 hover:underline">Delete</button>
          </li>
        ))}
      </ul>
    </div>
  );
}
