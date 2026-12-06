"use client";

import Link from "next/link";
import { useCart } from "@/lib/client/cart";

export function CartButton() {
  const { count } = useCart();
  return (
    <Link href="/cart" className="relative hover:text-brand" aria-label={`Cart, ${count} items`}>
      Cart
      {count > 0 && <span className="ml-1 rounded-full bg-accent px-1.5 py-0.5 text-xs font-semibold text-white">{count}</span>}
    </Link>
  );
}
