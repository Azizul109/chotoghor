"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { signOut, useUser } from "@/lib/client/user";
import { Avatar } from "./Avatar";
import { ChevronIcon, UserIcon } from "./Icons";

export function AccountMenu() {
  const user = useUser();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open]);

  if (user === undefined) return <div className="h-10 w-24" aria-hidden="true" />; // reserve space, no layout jump

  if (!user) {
    return (
      <Link href="/login" className="flex items-center gap-2 rounded-full border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:border-brand hover:text-brand">
        <UserIcon /> Sign in
      </Link>
    );
  }

  const item = "block rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-soft hover:text-brand";
  return (
    <div ref={box} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Account menu"
        className="flex items-center gap-2 rounded-full py-1 pl-1 pr-3 hover:bg-soft"
      >
        <Avatar name={user.name} email={user.email} />
        <span className="hidden max-w-24 truncate text-sm font-medium text-slate-700 md:inline">{user.name.split(" ")[0]}</span>
        <span className={`text-slate-500 transition ${open ? "rotate-180" : ""}`}><ChevronIcon /></span>
      </button>

      {open && (
        <div role="menu" className="absolute right-0 z-50 mt-2 w-64 rounded-xl border border-slate-200 bg-white p-2 shadow-lg">
          <div className="flex items-center gap-3 border-b border-slate-100 p-3">
            <Avatar name={user.name} email={user.email} size={44} />
            <div className="min-w-0">
              <p className="truncate font-semibold text-slate-900">{user.name}</p>
              <p className="truncate text-xs text-slate-500">{user.email}</p>
            </div>
          </div>
          <nav className="mt-2" onClick={() => setOpen(false)}>
            {user.role === "admin" ? (
              <>
                <Link role="menuitem" href="/admin" className={`${item} font-medium text-accent`}>Admin panel</Link>
                <Link role="menuitem" href="/admin/orders" className={item}>Manage orders</Link>
                <Link role="menuitem" href="/account" className={item}>Profile &amp; password</Link>
              </>
            ) : (
              <>
                <Link role="menuitem" href="/account" className={item}>My account</Link>
                <Link role="menuitem" href="/account/orders" className={item}>My orders</Link>
                <Link role="menuitem" href="/account/wishlist" className={item}>Wishlist</Link>
                <Link role="menuitem" href="/order" className={item}>Track an order</Link>
              </>
            )}
          </nav>
          <button
            role="menuitem"
            onClick={async () => { setOpen(false); await signOut(); router.push("/"); }}
            className="mt-1 w-full rounded-lg border-t border-slate-100 px-3 py-2 pt-3 text-left text-sm text-red-600 hover:bg-red-50"
          >
            Sign out
          </button>
        </div>
      )}
    </div>
  );
}
