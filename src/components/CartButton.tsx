"use client";

import Link from "next/link";
import { useCart } from "@/lib/client/cart";
import { CartIcon } from "./Icons";

export function CartButton() {
  const { count } = useCart();
  return (
    <Link href="/cart" className="relative flex items-center gap-2 rounded-full px-2 py-2 text-slate-700 hover:bg-soft hover:text-brand" aria-label={`Cart, ${count} items`}>
      <CartIcon />
      <span className="hidden text-sm font-medium lg:inline">Cart</span>
      {count > 0 && <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1 text-xs font-bold text-white">{count}</span>}
    </Link>
  );
}
