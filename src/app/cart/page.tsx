"use client";

import Link from "next/link";
import { useEffect } from "react";
import { ProductImage } from "@/components/ProductImage";
import { cart, itemKey, useCart } from "@/lib/client/cart";
import { useCatalog } from "@/lib/client/useCatalog";
import { formatPrice } from "@/lib/format";

export default function CartPage() {
  const { items, subtotal } = useCart();
  const snap = useCatalog();

  // Keep prices current and flag stock problems.
  useEffect(() => { if (snap) cart.refresh(snap.products); }, [snap]);
  const stockOf = (i: { productId: string; variantId?: string | null }) => {
    const p = snap?.products.find((x) => x.id === i.productId);
    if (!p) return undefined;
    return i.variantId ? p.variants?.find((v) => v.id === i.variantId)?.stock : p.stock;
  };

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <h1 className="text-2xl font-bold text-brand">Your cart is empty</h1>
        <Link href="/shop" className="mt-6 inline-block rounded-full bg-brand px-6 py-3 font-semibold text-white">Start shopping</Link>
      </div>
    );
  }

  const problem = items.some((i) => (stockOf(i) ?? Infinity) < i.quantity);
  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="text-2xl font-bold text-brand">Your cart</h1>
      <ul className="mt-6 divide-y divide-slate-200 rounded-xl border border-slate-200">
        {items.map((i) => {
          const stock = stockOf(i);
          const short = stock !== undefined && stock < i.quantity;
          return (
            <li key={itemKey(i)} className="flex gap-4 p-4">
              <Link href={`/product/${i.slug}`} className="relative h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-soft"><ProductImage src={i.image} name={i.name} sizes="80px" /></Link>
              <div className="min-w-0 flex-1">
                <Link href={`/product/${i.slug}`} className="font-medium hover:text-brand">{i.name}</Link>
                {i.variantLabel && <p className="text-sm text-slate-600">{i.variantLabel}</p>}
                <p className="text-sm text-slate-500">{formatPrice(i.price)}</p>
                {short && <p className="mt-1 text-sm font-medium text-red-600">{stock === 0 ? "Sold out - please remove" : `Only ${stock} left - reduce the quantity`}</p>}
                <div className="mt-2 flex items-center gap-4">
                  <div className="flex items-center rounded-full border border-slate-300 text-sm">
                    <button aria-label="Decrease" onClick={() => cart.setQuantity(itemKey(i), i.quantity - 1)} className="px-3 py-1">-</button>
                    <span className="w-6 text-center">{i.quantity}</span>
                    <button aria-label="Increase" onClick={() => cart.setQuantity(itemKey(i), Math.min(i.quantity + 1, stock ?? 20))} className="px-3 py-1">+</button>
                  </div>
                  <button onClick={() => cart.remove(itemKey(i))} className="text-sm text-red-600 hover:underline">Remove</button>
                </div>
              </div>
              <p className="font-semibold">{formatPrice(i.price * i.quantity)}</p>
            </li>
          );
        })}
      </ul>
      <div className="mt-6 flex flex-col items-end gap-2">
        <p className="text-lg">Subtotal: <b className="text-brand">{formatPrice(subtotal)}</b></p>
        <p className="text-sm text-slate-500">Delivery charge is calculated at checkout.</p>
        {problem ? (
          <p className="text-sm font-medium text-red-600">Fix the items above to continue.</p>
        ) : (
          <Link href="/checkout" className="rounded-full bg-accent px-8 py-3 font-semibold text-white hover:opacity-90">Checkout</Link>
        )}
      </div>
    </div>
  );
}
