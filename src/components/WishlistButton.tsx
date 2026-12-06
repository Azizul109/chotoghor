"use client";

import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { useUser } from "@/lib/client/user";
import { useLang } from "@/lib/i18n";
import { useWishlist } from "@/lib/client/wishlist";

export function WishlistButton({ productId }: { productId: string }) {
  const { t } = useLang();
  const { ids, signedIn, toggle } = useWishlist();
  const user = useUser();
  const router = useRouter();
  const path = usePathname();
  const [err, setErr] = useState("");
  const saved = ids?.has(productId) ?? false;

  async function click() {
    if (signedIn === undefined) return;
    if (!signedIn) { router.push(`/login?next=${encodeURIComponent(path)}`); return; }
    setErr("");
    try { await toggle(productId); } catch { setErr(t("Could not update your wishlist", "উইশলিস্ট আপডেট করা যায়নি")); }
  }
  if (user?.role === "admin") return null; // admins run the shop, they do not shop
  return (
    <div>
      <button type="button" onClick={click} aria-pressed={saved} disabled={signedIn === undefined} className="inline-flex items-center gap-2 rounded-full border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-soft disabled:opacity-60">
        <svg width="18" height="18" viewBox="0 0 24 24" fill={saved ? "#e11d48" : "none"} stroke={saved ? "#e11d48" : "currentColor"} strokeWidth="2" aria-hidden><path d="M12 21s-8-5.2-8-11a4.6 4.6 0 0 1 8-3 4.6 4.6 0 0 1 8 3c0 5.800-8 11-8 11z" /></svg>
        {saved ? t("Saved to wishlist", "উইশলিস্টে সংরক্ষিত") : t("Save to wishlist", "উইশলিস্টে রাখুন")}
      </button>
      {err && <p role="alert" className="mt-1 text-xs text-red-600">{err}</p>}
    </div>
  );
}
