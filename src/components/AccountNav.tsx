"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { signOut, useUser } from "@/lib/client/user";
import { useLang } from "@/lib/i18n";
import { Avatar } from "./Avatar";

const tabs = [
  { href: "/account", label: "Overview", bn: "ওভারভিউ" },
  { href: "/account/orders", label: "My orders", bn: "আমার অর্ডার" },
  { href: "/account/wishlist", label: "Wishlist", bn: "পছন্দের তালিকা" },
  { href: "/order", label: "Track an order", bn: "অর্ডার ট্র্যাক করুন" },
];

export function AccountShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const user = useUser();
  const { t } = useLang();

  useEffect(() => { if (user === null) router.replace(`/login?next=${encodeURIComponent(path)}`); }, [user, router, path]);
  // Admins only have a profile page here; the customer pages (orders, wishlist) are not for them.
  useEffect(() => { if (user?.role === "admin" && path !== "/account") router.replace("/account"); }, [user, router, path]);
  if (!user) return <p className="p-10 text-center text-slate-500">{t("Loading your account...", "আপনার অ্যাকাউন্ট লোড হচ্ছে...")}</p>;

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-8 md:flex-row">
      <aside className="md:w-56 md:shrink-0">
        <div className="mb-4 flex items-center gap-3">
          <Avatar name={user.name} email={user.email} size={48} />
          <div className="min-w-0"><p className="truncate font-semibold">{user.name}</p><p className="truncate text-xs text-slate-500">{user.email}</p></div>
        </div>
        <nav aria-label={t("Account", "অ্যাকাউন্ট")} className="flex gap-2 overflow-x-auto md:flex-col">
          {user.role === "admin" && <Link href="/admin" className="whitespace-nowrap rounded-lg bg-brand px-3 py-2 text-sm font-medium text-white">{t("Back to admin panel", "অ্যাডমিন প্যানেলে ফিরুন")}</Link>}
          {(user.role === "admin" ? tabs.slice(0, 1) : tabs).map((tab) => (
            <Link key={tab.href} href={tab.href} aria-current={path === tab.href ? "page" : undefined}
              className={`whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium ${path === tab.href ? "bg-brand text-white" : "bg-soft text-slate-700 hover:bg-slate-200"}`}>{t(tab.label, tab.bn)}</Link>
          ))}
          <button onClick={async () => { await signOut(); router.push("/"); }} className="whitespace-nowrap rounded-lg px-3 py-2 text-left text-sm font-medium text-red-600 hover:bg-red-50">{t("Sign out", "সাইন আউট")}</button>
        </nav>
      </aside>
      <section className="min-w-0 flex-1">{children}</section>
    </div>
  );
}
