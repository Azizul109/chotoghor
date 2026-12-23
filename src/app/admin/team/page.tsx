"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/client/api";
import { PERMISSIONS, within } from "@/lib/permissions";
import { askConfirm } from "@/components/ConfirmDialog";

type Role = { id: string; name: string; description: string | null; permissions: string[] };
type Admin = { id: string; name: string; email: string; isSuper: boolean; roleId: string | null };
type Team = { admins: Admin[]; roles: Role[]; me: { id: string; isSuper: boolean; permissions: string[] } };
type Draft = { id?: string; name: string; description: string; permissions: string[] };

const input = "mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand";
const card = "rounded-xl border border-slate-200 p-5";
const primary = "rounded-full bg-brand px-5 py-2 text-sm font-semibold text-white disabled:opacity-60";
const groups = [...new Set(PERMISSIONS.map((p) => p.group))];

export default function TeamPage() {
  const [team, setTeam] = useState<Team | null>(null);
  const [err, setErr] = useState("");
  const [shown, setShown] = useState<{ email: string; password: string } | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => api<Team>("/api/v1/admin/team").then(setTeam).catch((e) => setErr(e.message)), []);
  useEffect(() => { load(); }, [load]);

  async function run(work: () => Promise<unknown>) {
    setBusy(true); setErr("");
    try { await work(); } catch (e) { setErr(e instanceof Error ? e.message : "Something went wrong"); }
    await load(); setBusy(false);
  }

  function addAdmin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form)) as { email: string };
    run(async () => {
      const r = await api<{ temporaryPassword: string }>("/api/v1/admin/team", { method: "POST", json: data });
      setShown({ email: data.email, password: r.temporaryPassword }); form.reset();
    });
  }

  function saveRole(e: React.FormEvent) {
    e.preventDefault();
    if (!draft) return;
    const { id, ...json } = draft;
    run(async () => { await api(id ? `/api/v1/admin/roles/${id}` : "/api/v1/admin/roles", { method: id ? "PUT" : "POST", json }); setDraft(null); });
  }

  if (!team) return err ? <p className="text-red-600">{err}</p> : <p className="text-slate-500">Loading...</p>;
  const { admins, roles, me } = team;
  const usable = roles.filter((r) => within(me, r.permissions));
  const myRole = admins.find((a) => a.id === me.id)?.roleId;
  const changeable = (a: Admin) => !a.isSuper && a.id !== me.id && within(me, roles.find((r) => r.id === a.roleId)?.permissions ?? []);

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold text-brand">Admins & roles</h1>
      {err && <p role="alert" className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{err}</p>}
      {shown && (
        <div role="status" className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm">
          <p>Temporary password for <b>{shown.email}</b> (shown once, copy it now):</p>
          <p className="mt-2 select-all font-mono text-lg font-bold">{shown.password}</p>
          <p className="mt-2 text-xs text-slate-600">They sign in with it and change it under My account.</p>
          <button onClick={() => setShown(null)} className="mt-2 text-xs text-accent underline">Dismiss</button>
        </div>
      )}

      <section className={card}>
        <h2 className="font-semibold">Admins</h2>
        <ul className="mt-2 divide-y divide-slate-100 text-sm">
          {admins.map((a) => (
            <li key={a.id} className="flex flex-wrap items-center gap-3 py-3">
              <span className="min-w-0 flex-1"><b>{a.name}</b>{a.id === me.id && " (you)"}<span className="block text-xs text-slate-500">{a.email}</span></span>
              {a.isSuper ? <span className="rounded bg-accent px-2 py-0.5 text-xs font-semibold text-white">Super admin</span> : (
                <select aria-label={`Role of ${a.email}`} value={a.roleId ?? ""} disabled={busy || !changeable(a)} onChange={(e) => run(() => api(`/api/v1/admin/team/${a.id}`, { method: "PATCH", json: { roleId: e.target.value } }))} className="rounded-lg border border-slate-300 px-2 py-1.5">
                  {!a.roleId && <option value="">No role (no access)</option>}
                  {(changeable(a) ? usable : roles).map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                </select>
              )}
              {changeable(a) && (
                <span className="space-x-3">
                  <button disabled={busy} onClick={async () => { if (await askConfirm({ title: "Reset password?", message: `A new temporary password will be set for ${a.email}. The old password stops working.`, confirmLabel: "Reset password" })) run(async () => setShown({ email: a.email, password: (await api<{ temporaryPassword: string }>(`/api/v1/admin/team/${a.id}`, { method: "POST" })).temporaryPassword })); }} className="text-accent hover:underline">Reset password</button>
                  <button disabled={busy} onClick={async () => { if (await askConfirm({ title: "Remove admin?", message: `The account ${a.email} will be deleted and loses access at once.`, confirmLabel: "Remove admin", danger: true })) run(() => api(`/api/v1/admin/team/${a.id}`, { method: "DELETE" })); }} className="text-red-600 hover:underline">Remove</button>
                </span>
              )}
            </li>
          ))}
        </ul>
        <form onSubmit={addAdmin} className="mt-4 grid gap-3 border-t border-slate-200 pt-4 sm:grid-cols-4">
          <label className="block text-sm font-medium">Name<input name="name" required minLength={2} className={input} /></label>
          <label className="block text-sm font-medium">Email<input name="email" type="email" required className={input} /></label>
          <label className="block text-sm font-medium">Role<select name="roleId" required className={input}>{usable.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select></label>
          <button disabled={busy || usable.length === 0} className={`${primary} self-end`}>Create admin</button>
        </form>
      </section>

      <section className={card}>
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">Roles</h2>
          <button onClick={() => setDraft({ name: "", description: "", permissions: [] })} className={primary}>New role</button>
        </div>
        <ul className="mt-2 divide-y divide-slate-100 text-sm">
          {roles.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center gap-3 py-3">
              <span className="min-w-0 flex-1"><b>{r.name}</b><span className="block text-xs text-slate-500">{r.description ? `${r.description} · ` : ""}{r.permissions.length} of {PERMISSIONS.length} permissions · {admins.filter((a) => !a.isSuper && a.roleId === r.id).length} admin(s)</span></span>
              {within(me, r.permissions) && (me.isSuper || r.id !== myRole) && (
                <span className="space-x-3">
                  <button onClick={() => setDraft({ id: r.id, name: r.name, description: r.description ?? "", permissions: r.permissions })} className="text-accent hover:underline">Edit</button>
                  <button disabled={busy} onClick={async () => { if (await askConfirm({ title: "Delete role?", message: `The role "${r.name}" will be deleted.`, confirmLabel: "Delete role", danger: true })) run(() => api(`/api/v1/admin/roles/${r.id}`, { method: "DELETE" })); }} className="text-red-600 hover:underline">Delete</button>
                </span>
              )}
            </li>
          ))}
        </ul>

        {draft && (
          <form onSubmit={saveRole} className="mt-4 space-y-4 border-t border-slate-200 pt-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-sm font-medium">Role name<input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} required minLength={2} maxLength={40} className={input} /></label>
              <label className="block text-sm font-medium">Description (optional)<input value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} maxLength={200} className={input} /></label>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {groups.map((g) => (
                <fieldset key={g} className="rounded-lg border border-slate-200 p-3 text-sm">
                  <legend className="px-1 font-medium">{g}</legend>
                  {PERMISSIONS.filter((p) => p.group === g).map((p) => (
                    <label key={p.id} className="flex items-start gap-2 py-1">
                      <input type="checkbox" checked={draft.permissions.includes(p.id)} disabled={!within(me, [p.id])} onChange={(e) => setDraft({ ...draft, permissions: e.target.checked ? [...draft.permissions, p.id] : draft.permissions.filter((x) => x !== p.id) })} />
                      <span>{p.label}</span>
                    </label>
                  ))}
                </fieldset>
              ))}
            </div>
            <div className="flex flex-wrap gap-3">
              <button disabled={busy} className={primary}>Save role</button>
              <button type="button" onClick={() => setDraft({ ...draft, permissions: PERMISSIONS.map((p) => p.id).filter((p) => within(me, [p])) })} className="text-sm text-accent hover:underline">Select all</button>
              <button type="button" onClick={() => setDraft(null)} className="text-sm text-slate-600 hover:underline">Cancel</button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
