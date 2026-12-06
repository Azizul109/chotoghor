"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/client/api";
import { useUser } from "@/lib/client/user";
import { cart, itemKey, useCart } from "@/lib/client/cart";
import { saveRecentOrder } from "@/lib/client/recentOrders";
import { useCatalog } from "@/lib/client/useCatalog";
import { defaultDelivery, deliveryFee, districts } from "@/lib/delivery";
import { formatPrice } from "@/lib/format";

export default function CheckoutPage() {
  const router = useRouter();
  const { items, subtotal } = useCart();
  const snap = useCatalog();
  const delivery = snap?.delivery ?? defaultDelivery;
  const [district, setDistrict] = useState("Dhaka");
  const user = useUser();
  const [savedPhone, setSavedPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [couponInput, setCouponInput] = useState("");
  const [coupon, setCoupon] = useState<{ code: string; discount: number } | null>(null);
  const [couponMsg, setCouponMsg] = useState("");

  useEffect(() => { if (snap) cart.refresh(snap.products); }, [snap]);
  useEffect(() => {
    if (!user) return;
    api<{ user: { phone: string | null } }>("/api/v1/account").then((d) => setSavedPhone(d.user.phone ?? "")).catch(() => {});
  }, [user]);

  const paused = snap?.store?.ordersPaused ?? false;
  const fee = deliveryFee(district, subtotal, delivery);
  // The coupon is re-checked against the current subtotal; the server re-validates when the order is placed.
  const discount = coupon ? Math.min(coupon.discount, subtotal) : 0;
  const total = subtotal + fee - discount;

  async function applyCoupon() {
    setCouponMsg("");
    try {
      const r = await api<{ code: string; discount: number }>("/api/v1/coupons/validate", { method: "POST", json: { code: couponInput, subtotal } });
      setCoupon(r); setCouponMsg(`Coupon ${r.code} applied`);
    } catch (e) { setCoupon(null); setCouponMsg(e instanceof Error ? e.message : "Could not apply coupon"); }
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true); setError("");
    const f = new FormData(e.currentTarget);
    const phone = String(f.get("phone"));
    try {
      const res = await api<{ order: { number: string; total: number } }>("/api/v1/orders", {
        method: "POST",
        json: {
          items: items.map((i) => ({ productId: i.productId, variantId: i.variantId ?? null, quantity: i.quantity })),
          customerName: f.get("name"), phone, email: f.get("email") || "", address: f.get("address"),
          district, note: f.get("note") || "", paymentMethod: "cod", couponCode: coupon?.code ?? "",
        },
      });
      saveRecentOrder({ number: res.order.number, phone, total: res.order.total, placedAt: new Date().toISOString() });
      cart.clear();
      router.push(`/order?n=${encodeURIComponent(res.order.number)}&placed=1`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not place your order");
      setBusy(false);
    }
  }

  if (user?.role === "admin") {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <h1 className="text-2xl font-bold text-brand">Admins cannot place orders</h1>
        <p className="mt-3 text-slate-600">You are signed in as an admin. To test the shop as a customer, sign out and check out as a guest, or use a separate customer account.</p>
        <Link href="/admin/orders" className="mt-6 inline-block rounded-full bg-brand px-6 py-3 font-semibold text-white">Go to orders</Link>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <h1 className="text-2xl font-bold text-brand">Your cart is empty</h1>
        <Link href="/shop" className="mt-6 inline-block rounded-full bg-brand px-6 py-3 font-semibold text-white">Continue shopping</Link>
      </div>
    );
  }

  const input = "mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand";
  return (
    <div className="mx-auto grid max-w-5xl gap-8 px-4 py-8 md:grid-cols-5">
      <form onSubmit={submit} className="space-y-4 md:col-span-3">
        <h1 className="text-2xl font-bold text-brand">Checkout</h1>
        {!user && <p className="rounded bg-soft px-3 py-2 text-sm text-slate-600">Checking out as a guest. <Link href="/login" className="font-semibold text-accent hover:underline">Sign in</Link> to save your orders in your account.</p>}
        <label className="block text-sm font-medium">Full name<input name="name" required minLength={2} defaultValue={user?.name} key={`n-${user?.id}`} className={input} autoComplete="name" /></label>
        <label className="block text-sm font-medium">Mobile number<input name="phone" required inputMode="tel" placeholder="01XXXXXXXXX" defaultValue={savedPhone} key={`p-${savedPhone}`} className={input} autoComplete="tel" /></label>
        <label className="block text-sm font-medium">Email (optional)<input name="email" type="email" defaultValue={user?.email} key={`e-${user?.id}`} className={input} autoComplete="email" /></label>
        <label className="block text-sm font-medium">District
          <select value={district} onChange={(e) => setDistrict(e.target.value)} className={input}>{districts.map((d) => <option key={d}>{d}</option>)}</select>
        </label>
        <label className="block text-sm font-medium">Full address<textarea name="address" required minLength={8} rows={3} placeholder="House, road, area, thana" className={input} autoComplete="street-address" /></label>
        <label className="block text-sm font-medium">Order note (optional)<input name="note" maxLength={300} className={input} /></label>

        <fieldset className="rounded-lg border border-slate-200 p-3 text-sm">
          <legend className="px-1 font-medium">Payment</legend>
          <label className="flex items-center gap-2"><input type="radio" checked readOnly /> Cash on delivery</label>
          <label className="mt-2 flex items-center gap-2 text-slate-400"><input type="radio" disabled /> Card / bKash / Nagad (coming soon)</label>
        </fieldset>

        {paused && <p role="alert" className="rounded bg-amber-50 px-3 py-2 text-sm text-amber-900">{snap?.store?.message}</p>}
        {error && <p role="alert" className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        <button disabled={busy || paused} className="w-full rounded-full bg-accent px-6 py-3 font-semibold text-white disabled:opacity-60">{busy ? "Placing order..." : `Place order - ${formatPrice(total)}`}</button>
      </form>

      <aside className="md:col-span-2">
        <div className="rounded-xl border border-slate-200 p-4 text-sm">
          <h2 className="font-semibold text-brand">Order summary</h2>
          <ul className="mt-3 space-y-2">
            {items.map((i) => <li key={itemKey(i)} className="flex justify-between gap-3"><span className="min-w-0 truncate">{i.name}{i.variantLabel ? ` (${i.variantLabel})` : ""} x {i.quantity}</span><span>{formatPrice(i.price * i.quantity)}</span></li>)}
          </ul>
          <div className="mt-4 border-t border-slate-200 pt-3">
            <label htmlFor="coupon" className="text-xs font-medium text-slate-600">Coupon code</label>
            <div className="mt-1 flex gap-2">
              <input id="coupon" value={couponInput} onChange={(e) => setCouponInput(e.target.value)} placeholder="e.g. WELCOME10" className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm uppercase outline-none focus:border-brand" />
              <button type="button" onClick={applyCoupon} disabled={!couponInput.trim()} className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Apply</button>
            </div>
            {couponMsg && <p role="status" className={`mt-1 text-xs ${coupon ? "text-green-700" : "text-red-600"}`}>{couponMsg}</p>}
          </div>
          <dl className="mt-3 space-y-1 border-t border-slate-200 pt-3">
            <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatPrice(subtotal)}</dd></div>
            {discount > 0 && <div className="flex justify-between text-green-700"><dt>Discount ({coupon?.code})</dt><dd>-{formatPrice(discount)}</dd></div>}
            <div className="flex justify-between"><dt>Delivery ({district === "Dhaka" ? "inside Dhaka" : "outside Dhaka"})</dt><dd>{fee === 0 ? "Free" : formatPrice(fee)}</dd></div>
            <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-bold text-brand"><dt>Total</dt><dd>{formatPrice(total)}</dd></div>
          </dl>
          <p className="mt-3 text-xs text-slate-500">The final price is confirmed by the server when you place the order.</p>
        </div>
      </aside>
    </div>
  );
}
