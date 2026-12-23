"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api, type ApiError } from "@/lib/client/api";
import { checkoutId, clearCheckoutId } from "@/lib/client/checkoutId";
import { useUser } from "@/lib/client/user";
import { cart, itemKey, useCart } from "@/lib/client/cart";
import { saveRecentOrder } from "@/lib/client/recentOrders";
import { useCatalog } from "@/lib/client/useCatalog";
import { defaultDelivery, deliveryFee, districts } from "@/lib/delivery";
import { useLang } from "@/lib/i18n";

export default function CheckoutPage() {
  const router = useRouter();
  const { items, subtotal } = useCart();
  const { t, pick, num, price } = useLang();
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
      setCoupon(r); setCouponMsg(t(`Coupon ${r.code} applied`, `${r.code} কুপন প্রয়োগ হয়েছে`));
    } catch (e) { setCoupon(null); setCouponMsg(e instanceof Error ? e.message : t("Could not apply coupon", "কুপন প্রয়োগ করা যায়নি")); }
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true); setError("");
    const f = new FormData(e.currentTarget);
    const phone = String(f.get("phone"));
    const lines = items.map((i) => ({ productId: i.productId, variantId: i.variantId ?? null, quantity: i.quantity }));
    const requestId = checkoutId([lines, f.get("name"), phone, f.get("address"), district, coupon?.code ?? ""]);
    try {
      const res = await api<{ order: { number: string; total: number } }>("/api/v1/orders", {
        method: "POST",
        json: {
          items: lines, requestId,
          customerName: f.get("name"), phone, email: f.get("email") || "", address: f.get("address"),
          district, note: f.get("note") || "", paymentMethod: "cod", couponCode: coupon?.code ?? "",
        },
      });
      saveRecentOrder({ number: res.order.number, phone, total: res.order.total, placedAt: new Date().toISOString() });
      clearCheckoutId();
      cart.clear();
      router.push(`/order?n=${encodeURIComponent(res.order.number)}&placed=1`);
    } catch (err) {
      const message = err instanceof Error ? err.message : t("Could not place your order", "অর্ডার করা যায়নি");
      const safe = (err as ApiError).retryable ? t(" It is safe to press Place order again: you will not be ordered twice.", " আবার \"অর্ডার করুন\" চাপলে সমস্যা নেই: অর্ডার দুইবার হবে না।") : "";
      setError(message + safe);
      setBusy(false);
    }
  }

  if (user?.role === "admin") {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <h1 className="text-2xl font-bold text-brand">{t("Admins cannot place orders", "অ্যাডমিন অর্ডার করতে পারবেন না")}</h1>
        <p className="mt-3 text-slate-600">{t("You are signed in as an admin. To test the shop as a customer, sign out and check out as a guest, or use a separate customer account.", "আপনি অ্যাডমিন হিসেবে সাইন ইন করা আছেন। ক্রেতা হিসেবে দোকান পরীক্ষা করতে সাইন আউট করে গেস্ট হিসেবে চেকআউট করুন, অথবা আলাদা ক্রেতা অ্যাকাউন্ট ব্যবহার করুন।")}</p>
        <Link href="/admin/orders" className="mt-6 inline-block rounded-full bg-brand px-6 py-3 font-semibold text-white">{t("Go to orders", "অর্ডারগুলোতে যান")}</Link>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <h1 className="text-2xl font-bold text-brand">{t("Your cart is empty", "আপনার কার্ট খালি")}</h1>
        <Link href="/shop" className="mt-6 inline-block rounded-full bg-brand px-6 py-3 font-semibold text-white">{t("Continue shopping", "কেনাকাটা চালিয়ে যান")}</Link>
      </div>
    );
  }

  const input = "mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand";
  return (
    <div className="mx-auto grid max-w-5xl gap-8 px-4 py-8 md:grid-cols-5">
      <form onSubmit={submit} className="space-y-4 md:col-span-3">
        <h1 className="text-2xl font-bold text-brand">{t("Checkout", "চেকআউট")}</h1>
        {!user && <p className="rounded bg-soft px-3 py-2 text-sm text-slate-600">{t("Checking out as a guest.", "আপনি গেস্ট হিসেবে চেকআউট করছেন।")} <Link href="/login" className="font-semibold text-accent hover:underline">{t("Sign in", "সাইন ইন করুন")}</Link> {t("to save your orders in your account.", "করলে আপনার অর্ডার অ্যাকাউন্টে সেভ থাকবে।")}</p>}
        <label className="block text-sm font-medium">{t("Full name", "পুরো নাম")}<input name="name" required minLength={2} defaultValue={user?.name} key={`n-${user?.id}`} className={input} autoComplete="name" /></label>
        <label className="block text-sm font-medium">{t("Mobile number", "মোবাইল নম্বর")}<input name="phone" required inputMode="tel" placeholder="01XXXXXXXXX" defaultValue={savedPhone} key={`p-${savedPhone}`} className={input} autoComplete="tel" /></label>
        <label className="block text-sm font-medium">{t("Email (optional)", "ইমেইল (ঐচ্ছিক)")}<input name="email" type="email" defaultValue={user?.email} key={`e-${user?.id}`} className={input} autoComplete="email" /></label>
        <label className="block text-sm font-medium">{t("District", "জেলা")}
          <select value={district} onChange={(e) => setDistrict(e.target.value)} className={input}>{districts.map((d) => <option key={d}>{d}</option>)}</select>
        </label>
        <label className="block text-sm font-medium">{t("Full address", "পূর্ণ ঠিকানা")}<textarea name="address" required minLength={8} rows={3} placeholder={t("House, road, area, thana", "বাড়ি, রোড, এলাকা, থানা")} className={input} autoComplete="street-address" /></label>
        <label className="block text-sm font-medium">{t("Order note (optional)", "অর্ডার নোট (ঐচ্ছিক)")}<input name="note" maxLength={300} className={input} /></label>

        <fieldset className="rounded-lg border border-slate-200 p-3 text-sm">
          <legend className="px-1 font-medium">{t("Payment", "পেমেন্ট")}</legend>
          <label className="flex items-center gap-2"><input type="radio" checked readOnly /> {t("Cash on delivery", "ক্যাশ অন ডেলিভারি")}</label>
          <label className="mt-2 flex items-center gap-2 text-slate-400"><input type="radio" disabled /> {t("Card / bKash / Nagad (coming soon)", "কার্ড / বিকাশ / নগদ (শীঘ্রই আসছে)")}</label>
        </fieldset>

        {paused && <p role="alert" className="rounded bg-amber-50 px-3 py-2 text-sm text-amber-900">{snap?.store?.message}</p>}
        {error && <p role="alert" className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        <button disabled={busy || paused} className="w-full rounded-full bg-accent px-6 py-3 font-semibold text-white disabled:opacity-60">{busy ? t("Placing order...", "অর্ডার হচ্ছে...") : `${t("Place order", "অর্ডার করুন")} - ${price(total)}`}</button>
      </form>

      <aside className="md:col-span-2">
        <div className="rounded-xl border border-slate-200 p-4 text-sm">
          <h2 className="font-semibold text-brand">{t("Order summary", "অর্ডারের সারসংক্ষেপ")}</h2>
          <ul className="mt-3 space-y-2">
            {items.map((i) => <li key={itemKey(i)} className="flex justify-between gap-3"><span className="min-w-0 truncate">{pick(i.name, snap?.products.find((x) => x.id === i.productId)?.nameBn)}{i.variantLabel ? ` (${i.variantLabel})` : ""} x {num(i.quantity)}</span><span>{price(i.price * i.quantity)}</span></li>)}
          </ul>
          <div className="mt-4 border-t border-slate-200 pt-3">
            <label htmlFor="coupon" className="text-xs font-medium text-slate-600">{t("Coupon code", "কুপন কোড")}</label>
            <div className="mt-1 flex gap-2">
              <input id="coupon" value={couponInput} onChange={(e) => setCouponInput(e.target.value)} placeholder={t("e.g. WELCOME10", "যেমন WELCOME10")} className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm uppercase outline-none focus:border-brand" />
              <button type="button" onClick={applyCoupon} disabled={!couponInput.trim()} className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{t("Apply", "প্রয়োগ করুন")}</button>
            </div>
            {couponMsg && <p role="status" className={`mt-1 text-xs ${coupon ? "text-green-700" : "text-red-600"}`}>{couponMsg}</p>}
          </div>
          <dl className="mt-3 space-y-1 border-t border-slate-200 pt-3">
            <div className="flex justify-between"><dt>{t("Subtotal", "সাবটোটাল")}</dt><dd>{price(subtotal)}</dd></div>
            {discount > 0 && <div className="flex justify-between text-green-700"><dt>{t("Discount", "ছাড়")} ({coupon?.code})</dt><dd>-{price(discount)}</dd></div>}
            <div className="flex justify-between"><dt>{t("Delivery", "ডেলিভারি")} ({district === "Dhaka" ? t("inside Dhaka", "ঢাকার ভিতরে") : t("outside Dhaka", "ঢাকার বাইরে")})</dt><dd>{fee === 0 ? t("Free", "ফ্রি") : price(fee)}</dd></div>
            <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-bold text-brand"><dt>{t("Total", "সর্বমোট")}</dt><dd>{price(total)}</dd></div>
          </dl>
          <p className="mt-3 text-xs text-slate-500">{t("The final price is confirmed by the server when you place the order.", "অর্ডার করার সময় চূড়ান্ত মূল্য সার্ভার নিশ্চিত করবে।")}</p>
        </div>
      </aside>
    </div>
  );
}
