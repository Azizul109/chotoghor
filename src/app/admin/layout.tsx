"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api, type ApiUser } from "@/lib/client/api";

const links = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/products", label: "Products" },
  { href: "/admin/orders", label: "Orders" },
  { href: "/admin/categories", label: "Categories" },
  { href: "/admin/customers", label: "Customers" },
  { href: "/admin/coupons", label: "Coupons" },
  { href: "/admin/reviews", label: "Reviews" },
  { href: "/admin/settings", label: "Settings" },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const path = usePathname();
  const [user, setUser] = useState<ApiUser | null>(null);

  useEffect(() => {
    api<{ user: ApiUser }>("/api/v1/auth/me")
      .then(({ user }) => (user.role === "admin" ? setUser(user) : router.replace("/")))
      .catch(() => router.replace("/login"));
  }, [router]);

  if (!user) return <p className="p-10 text-center text-slate-500">Checking access...</p>;
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-6 md:flex-row">
      <aside className="md:w-48 print:hidden">
        <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">Admin</p>
        <nav className="flex gap-2 md:flex-col">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className={`rounded-lg px-3 py-2 text-sm font-medium ${path === l.href || (l.href !== "/admin" && path.startsWith(l.href)) ? "bg-brand text-white" : "bg-soft hover:bg-slate-200"}`}>{l.label}</Link>
          ))}
        </nav>
      </aside>
      <section className="min-w-0 flex-1">{children}</section>
    </div>
  );
}
