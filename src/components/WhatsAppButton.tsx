"use client";

import { site } from "@/config/site";
import { useLang } from "@/lib/i18n";

/** Floating chat button; only rendered when a WhatsApp number is configured. */
export function WhatsAppButton() {
  const { t } = useLang();
  const n = site.whatsapp.replace(/\D/g, "");
  if (!n) return null;
  return (
    <a href={`https://wa.me/${n}?text=${encodeURIComponent(t(`Hello ${site.name}, I have a question.`, `হ্যালো ${site.name}, আমার একটি প্রশ্ন আছে।`))}`} target="_blank" rel="noopener noreferrer" aria-label={t("Chat on WhatsApp", "হোয়াটসঅ্যাপে চ্যাট করুন")}
      className="fixed bottom-5 right-5 z-30 flex items-center gap-2 rounded-full bg-[#25D366] px-4 py-3 text-sm font-semibold text-white shadow-lg hover:brightness-95 print:hidden">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M20.5 3.5A11 11 0 0 0 3.2 17.3L2 22l4.8-1.2A11 11 0 1 0 20.5 3.5zM12 20a8.9 8.9 0 0 1-4.5-1.2l-.3-.2-2.8.7.8-2.7-.2-.3A8.9 8.9 0 1 1 12 20zm4.9-6.6c-.3-.1-1.6-.8-1.8-.9s-.4-.1-.6.1-.7.9-.8 1-.3.2-.6.1a7.3 7.3 0 0 1-3.6-3.1c-.3-.5.3-.5.8-1.5.1-.2 0-.3 0-.5l-.8-1.9c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8c.1.2 2 3.1 4.9 4.300.7.3 1.200.5 1.600.6.7.2 1.300.2 1.800.1.5-.1 1.600-.7 1.800-1.300s.2-1.200.2-1.300-.2-.2-.5-.3z" /></svg>
      <span className="hidden sm:inline">{t("Chat", "চ্যাট")}</span>
    </a>
  );
}
