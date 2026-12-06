"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { signOut, useUser } from "@/lib/client/user";
import { Avatar } from "./Avatar";
import { CloseIcon, MenuIcon } from "./Icons";

export function MobileMenu({ categories }: { categories: { slug: string; name: string }[] }) {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  const router = useRouter();
  const user = useUser();
  useEffect(() => setOpen(false), [path]);

  const row = "block rounded-lg px-3 py-3 text-base font-medium text-slate-700 hover:bg-soft";
  return (
    <div className="lg:hidden">
      <button onClick={() => setOpen((o) => !o)} aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} className="rounded-full p-2 text-slate-700 hover:bg-soft">
        {open ? <CloseIcon /> : <MenuIcon />}
      </button>
      {open && (
        <div className="absolute inset-x-0 top-full z-40 max-h-[80vh] overflow-y-auto border-b border-slate-200 bg-white p-4 shadow-lg">
          {user && (
            <div className="mb-3 flex items-center gap-3 rounded-xl bg-soft p-3">
              <Avatar name={user.name} email={user.email} size={44} />
              <div className="min-w-0"><p className="truncate font-semibold">{user.name}</p><p className="truncate text-xs text-slate-500">{user.email}</p></div>
            </div>
          )}
          <p className="px-3 text-xs font-semibold uppercase tracking-wide text-slate-400">Shop</p>
          <Link href="/shop" className={row}>All products</Link>
          {categories.map((c) => <Link key={c.slug} href={`/category/${c.slug}`} className={row}>{c.name}</Link>)}
          <p className="mt-3 px-3 text-xs font-semibold uppercase tracking-wide text-slate-400">Orders &amp; account</p>
          <Link href="/order" className={row}>Track an order</Link>
          {user ? (
            <>
              {user.role === "admin" ? (
                <>
                  <Link href="/admin" className={`${row} text-accent`}>Admin panel</Link>
                  <Link href="/admin/orders" className={row}>Manage orders</Link>
                  <Link href="/account" className={row}>Profile &amp; password</Link>
                </>
              ) : (
                <>
                  <Link href="/account" className={row}>My account</Link>
                  <Link href="/account/orders" className={row}>My orders</Link>
                  <Link href="/account/wishlist" className={row}>Wishlist</Link>
                </>
              )}
              <button onClick={async () => { await signOut(); router.push("/"); }} className={`${row} w-full text-left text-red-600`}>Sign out</button>
            </>
          ) : (
            <>
              <Link href="/login" className={row}>Sign in</Link>
              <Link href="/register" className={row}>Create account</Link>
            </>
          )}
        </div>
      )}
    </div>
  );
}
