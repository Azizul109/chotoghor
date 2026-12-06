"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { signOut, useUser } from "@/lib/client/user";
import { Avatar } from "./Avatar";

const tabs = [
  { href: "/account", label: "Overview" },
  { href: "/account/orders", label: "My orders" },
  { href: "/account/wishlist", label: "Wishlist" },
  { href: "/order", label: "Track an order" },
];

export function AccountShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const user = useUser();

  useEffect(() => { if (user === null) router.replace(`/login?next=${encodeURIComponent(path)}`); }, [user, router, path]);
  // Admins only have a profile page here; the customer pages (orders, wishlist) are not for them.
  useEffect(() => { if (user?.role === "admin" && path !== "/account") router.replace("/account"); }, [user, router, path]);
  if (!user) return <p className="p-10 text-center text-slate-500">Loading your account...</p>;

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-8 md:flex-row">
      <aside className="md:w-56 md:shrink-0">
        <div className="mb-4 flex items-center gap-3">
          <Avatar name={user.name} email={user.email} size={48} />
          <div className="min-w-0"><p className="truncate font-semibold">{user.name}</p><p className="truncate text-xs text-slate-500">{user.email}</p></div>
        </div>
        <nav aria-label="Account" className="flex gap-2 overflow-x-auto md:flex-col">
          {user.role === "admin" && <Link href="/admin" className="whitespace-nowrap rounded-lg bg-brand px-3 py-2 text-sm font-medium text-white">Back to admin panel</Link>}
          {(user.role === "admin" ? tabs.slice(0, 1) : tabs).map((t) => (
            <Link key={t.href} href={t.href} aria-current={path === t.href ? "page" : undefined}
              className={`whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium ${path === t.href ? "bg-brand text-white" : "bg-soft text-slate-700 hover:bg-slate-200"}`}>{t.label}</Link>
          ))}
          <button onClick={async () => { await signOut(); router.push("/"); }} className="whitespace-nowrap rounded-lg px-3 py-2 text-left text-sm font-medium text-red-600 hover:bg-red-50">Sign out</button>
        </nav>
      </aside>
      <section className="min-w-0 flex-1">{children}</section>
    </div>
  );
}
