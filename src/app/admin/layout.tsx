"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AdminAccessContext, type AdminMe } from "@/lib/client/adminAccess";
import { api } from "@/lib/client/api";
import { can, type Permission } from "@/lib/permissions";

const links: { href: string; label: string; need?: Permission[] }[] = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/products", label: "Products", need: ["products.manage"] },
  { href: "/admin/orders", label: "Orders", need: ["orders.view"] },
  { href: "/admin/categories", label: "Categories", need: ["categories.manage"] },
  { href: "/admin/customers", label: "Customers", need: ["customers.view"] },
  { href: "/admin/coupons", label: "Coupons", need: ["coupons.manage"] },
  { href: "/admin/reviews", label: "Reviews", need: ["reviews.manage"] },
  { href: "/admin/settings", label: "Settings", need: ["settings.manage"] },
  { href: "/admin/team", label: "Admins & roles", need: ["admins.manage"] },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const path = usePathname();
  const [me, setMe] = useState<AdminMe | null>(null);

  // Re-read on every admin page, so a role change shows without signing in again.
  useEffect(() => {
    api<AdminMe>("/api/v1/admin/me")
      .then(setMe)
      .catch((e: Error & { status?: number }) => router.replace(e.status === 403 ? "/" : "/login"));
  }, [router, path]);

  if (!me) return <p className="p-10 text-center text-slate-500">Checking access...</p>;
  const here = links.find((l) => l.href !== "/admin" && path.startsWith(l.href));
  const allowed = !here?.need || can(me, ...here.need);
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-6 md:flex-row">
      <aside className="md:w-48 print:hidden">
        <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">{me.isSuper ? "Super admin" : me.roleName ?? "Admin"}</p>
        <nav className="flex gap-2 md:flex-col">
          {links.filter((l) => !l.need || can(me, ...l.need)).map((l) => (
            <Link key={l.href} href={l.href} className={`rounded-lg px-3 py-2 text-sm font-medium ${path === l.href || (l.href !== "/admin" && path.startsWith(l.href)) ? "bg-brand text-white" : "bg-soft hover:bg-slate-200"}`}>{l.label}</Link>
          ))}
        </nav>
      </aside>
      <section className="min-w-0 flex-1">
        <AdminAccessContext.Provider value={me}>
          {allowed ? children : <p className="rounded-xl border border-slate-200 p-6 text-slate-600">Your role does not give access to this page. Ask the super admin if you need it.</p>}
        </AdminAccessContext.Provider>
      </section>
    </div>
  );
}
