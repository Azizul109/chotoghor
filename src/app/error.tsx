"use client";

import Link from "next/link";
import { useLang } from "@/lib/i18n";

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const { t } = useLang();
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="text-2xl font-bold text-brand">{t("Something went wrong", "কিছু একটা ভুল হয়েছে")}</h1>
      <p className="mt-3 text-slate-600">{t("Please try again. If it keeps happening, come back in a few minutes.", "অনুগ্রহ করে আবার চেষ্টা করুন। সমস্যা চলতে থাকলে কয়েক মিনিট পরে আবার আসুন।")}</p>
      <div className="mt-6 flex justify-center gap-3">
        <button onClick={reset} className="rounded-full bg-brand px-6 py-3 font-semibold text-white">{t("Try again", "আবার চেষ্টা করুন")}</button>
        <Link href="/" className="rounded-full border border-slate-300 px-6 py-3 font-semibold">{t("Home", "হোম")}</Link>
      </div>
    </div>
  );
}
