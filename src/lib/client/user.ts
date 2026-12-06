"use client";

import { useEffect, useSyncExternalStore } from "react";
import { api, type ApiUser } from "./api";

// One shared copy of "who is signed in" for the header, menus and pages.
// undefined = not known yet, null = signed out.
let user: ApiUser | null | undefined;
let loading = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export function setUser(u: ApiUser | null) { user = u; emit(); }

function ensureUser() {
  if (user !== undefined || loading) return;
  // The session cookie is httpOnly; this readable flag lets anonymous visitors skip the API call.
  if (!document.cookie.split("; ").includes("has_session=1")) { setUser(null); return; }
  loading = true;
  api<{ user: ApiUser }>("/api/v1/auth/me").then((d) => setUser(d.user)).catch(() => setUser(null)).finally(() => { loading = false; });
}

export function useUser() {
  const u = useSyncExternalStore((cb) => { listeners.add(cb); return () => { listeners.delete(cb); }; }, () => user, () => undefined);
  useEffect(ensureUser, []);
  return u;
}

export async function signOut() {
  await api("/api/v1/auth/logout", { method: "POST" }).catch(() => {});
  setUser(null);
}

export function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "?") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}
