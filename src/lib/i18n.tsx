"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { site } from "@/config/site";
import { formatPrice } from "@/lib/format";

export type Lang = "en" | "bn";
const KEY = "lang";
const BN_DIGITS = "০১২৩৪৫৬৭৮৯";

/** Converts the digits in a string to Bangla digits. */
export const toBnDigits = (s: string) => s.replace(/\d/g, (d) => BN_DIGITS[Number(d)]);

type Ctx = {
  lang: Lang;
  setLang: (l: Lang) => void;
  /** Pick the text for the current language: t("Add to cart", "কার্টে যোগ করুন"). */
  t: (en: string, bn: string) => string;
  /** Pick a database field in the current language, falling back to English when no Bangla text was entered. */
  pick: (en: string | null | undefined, bn: string | null | undefined) => string;
  /** Number with Bangla digits when the language is Bangla. */
  num: (n: number | string) => string;
  price: (amount: number) => string;
  date: (d: string | number | Date, opts?: Intl.DateTimeFormatOptions) => string;
};

const LangContext = createContext<Ctx | null>(null);

export function LangProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");

  // Read the saved choice after hydration (pages are statically generated in English).
  useEffect(() => {
    const saved = localStorage.getItem(KEY);
    if (saved === "bn" || saved === "en") setLangState(saved);
  }, []);

  useEffect(() => { document.documentElement.lang = lang; }, [lang]);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    localStorage.setItem(KEY, l);
  }, []);

  const value = useMemo<Ctx>(() => {
    const bn = lang === "bn";
    const num = (n: number | string) => (bn ? toBnDigits(String(n)) : String(n));
    return {
      lang,
      setLang,
      t: (en, b) => (bn ? b : en),
      pick: (en, b) => (bn && b ? b : en ?? ""),
      num,
      price: (a) => (bn ? toBnDigits(formatPrice(a)) : formatPrice(a)),
      date: (d, opts = { day: "numeric", month: "short", year: "numeric" }) => new Date(d).toLocaleDateString(bn ? "bn-BD" : "en-GB", opts),
    };
  }, [lang, setLang]);

  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}

export function useLang(): Ctx {
  const c = useContext(LangContext);
  if (!c) throw new Error("useLang must be used inside <LangProvider>");
  return c;
}

/** Inline translation for server components: <T en="Shop" bn="দোকান" />. */
export function T({ en, bn }: { en: React.ReactNode; bn: React.ReactNode }) {
  return <>{useLang().lang === "bn" ? bn : en}</>;
}

export function Price({ amount }: { amount: number }) {
  return <>{useLang().price(amount)}</>;
}

/** English / বাংলা toggle. */
export function LangSwitch({ className = "" }: { className?: string }) {
  const { lang, setLang } = useLang();
  const btn = (l: Lang, label: string, aria: string) => (
    <button type="button" lang={l} aria-label={aria} aria-pressed={lang === l} onClick={() => setLang(l)}
      className={`rounded-full px-2.5 py-1 text-xs font-semibold transition ${lang === l ? "bg-brand text-white" : "text-slate-600 hover:text-brand"}`}>
      {label}
    </button>
  );
  return (
    <div role="group" aria-label={`${site.name} language`} className={`inline-flex items-center rounded-full border border-slate-200 bg-white p-0.5 ${className}`}>
      {btn("en", "EN", "English")}
      {btn("bn", "বাং", "বাংলা")}
    </div>
  );
}

/** A database field in the current language: <Pick en={p.name} bn={p.nameBn} />. */
export function Pick({ en, bn }: { en: string | null | undefined; bn: string | null | undefined }) {
  return <>{useLang().pick(en, bn)}</>;
}
