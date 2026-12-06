"use client";

import { useLang } from "@/lib/i18n";
import { SearchIcon } from "./Icons";

export function SearchBox({ className = "" }: { className?: string }) {
  const { t } = useLang();
  return (
    <form action="/shop" role="search" className={`relative ${className}`}>
      <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"><SearchIcon /></span>
      <input name="q" placeholder={t("Search for products", "পণ্য খুঁজুন")} aria-label={t("Search products", "পণ্য সার্চ করুন")}
        className="w-full rounded-full border border-slate-300 bg-soft py-2.5 pl-11 pr-4 text-sm outline-none focus:border-brand focus:bg-white" />
    </form>
  );
}
