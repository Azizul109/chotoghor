"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api, type ApiUser } from "@/lib/client/api";

export function AccountLinks() {
  const [user, setUser] = useState<ApiUser | null | undefined>(undefined);
  useEffect(() => {
    // Anonymous visitors never hit the API (saves serverless usage on the free tier).
    if (!document.cookie.split("; ").includes("has_session=1")) { setUser(null); return; }
    api<{ user: ApiUser }>("/api/v1/auth/me").then((d) => setUser(d.user)).catch(() => setUser(null));
  }, []);
  async function logout() { await api("/api/v1/auth/logout", { method: "POST" }); setUser(null); window.location.href = "/"; }
  if (user === undefined) return null;
  if (!user) return <Link href="/login" className="hover:text-brand">Sign in</Link>;
  return (
    <>
      {user.role === "admin" && <Link href="/admin" className="text-accent hover:underline">Admin</Link>}
      <button onClick={logout} className="hover:text-brand">Sign out</button>
    </>
  );
}
