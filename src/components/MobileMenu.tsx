"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { signOut, useUser } from "@/lib/client/user";
import { Avatar } from "./Avatar";
import { LangSwitch, useLang } from "@/lib/i18n";
import { CloseIcon, MenuIcon } from "./Icons";

export function MobileMenu({ categories }: { categories: { slug: string; name: string; nameBn?: string | null }[] }) {
  const { t, pick } = useLang();
  const [open, setOpen] = useState(false);
  const path = usePathname();
  const router = useRouter();
  const user = useUser();
  useEffect(() => setOpen(false), [path]);

  const row = "block rounded-lg px-3 py-3 text-base font-medium text-slate-700 hover:bg-soft";
  return (
    <div className="lg:hidden">
      <button onClick={() => setOpen((o) => !o)} aria-label={open ? t("Close menu", "মেনু বন্ধ করুন") : t("Open menu", "মেনু খুলুন")} aria-expanded={open} className="rounded-full p-2 text-slate-700 hover:bg-soft">
        {open ? <CloseIcon /> : <MenuIcon />}
      </button>
      {open && (
        <div className="absolute inset-x-0 top-full z-40 max-h-[80vh] overflow-y-auto border-b border-slate-200 bg-white p-4 shadow-lg">
          <div className="mb-3"><LangSwitch /></div>
          {user && (
            <div className="mb-3 flex items-center gap-3 rounded-xl bg-soft p-3">
              <Avatar name={user.name} email={user.email} size={44} />
              <div className="min-w-0"><p className="truncate font-semibold">{user.name}</p><p className="truncate text-xs text-slate-500">{user.email}</p></div>
            </div>
          )}
          <p className="px-3 text-xs font-semibold uppercase tracking-wide text-slate-400">{t("Shop", "শপ")}</p>
          <Link href="/shop" className={row}>{t("All products", "সব পণ্য")}</Link>
          {categories.map((c) => <Link key={c.slug} href={`/category/${c.slug}`} className={row}>{pick(c.name, c.nameBn)}</Link>)}
          <p className="mt-3 px-3 text-xs font-semibold uppercase tracking-wide text-slate-400">{t("Orders & account", "অর্ডার ও অ্যাকাউন্ট")}</p>
          <Link href="/order" className={row}>{t("Track an order", "অর্ডার ট্র্যাক করুন")}</Link>
          {user ? (
            <>
              {user.role === "admin" ? (
                <>
                  <Link href="/admin" className={`${row} text-accent`}>{t("Admin panel", "অ্যাডমিন প্যানেল")}</Link>
                  <Link href="/admin/orders" className={row}>{t("Manage orders", "অর্ডার ম্যানেজ করুন")}</Link>
                  <Link href="/account" className={row}>{t("Profile & password", "প্রোফাইল ও পাসওয়ার্ড")}</Link>
                </>
              ) : (
                <>
                  <Link href="/account" className={row}>{t("My account", "আমার অ্যাকাউন্ট")}</Link>
                  <Link href="/account/orders" className={row}>{t("My orders", "আমার অর্ডার")}</Link>
                  <Link href="/account/wishlist" className={row}>{t("Wishlist", "উইশলিস্ট")}</Link>
                </>
              )}
              <button onClick={async () => { await signOut(); router.push("/"); }} className={`${row} w-full text-left text-red-600`}>{t("Sign out", "সাইন আউট")}</button>
            </>
          ) : (
            <>
              <Link href="/login" className={row}>{t("Sign in", "সাইন ইন")}</Link>
              <Link href="/register" className={row}>{t("Create account", "অ্যাকাউন্ট খুলুন")}</Link>
            </>
          )}
        </div>
      )}
    </div>
  );
}
