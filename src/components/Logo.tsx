import { site } from "@/config/site";

/** The Chotoghor mark: a small house with a warm door. Used on its own for icons. */
export function LogoMark({ size = 36, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" className={className} aria-hidden="true">
      <rect width="48" height="48" rx="12" fill="#1f3a5f" />
      <path d="M9 25.5 24 11.5l15 14" fill="none" stroke="#fff" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M13.5 24.5 24 15l10.5 9.500V36a2 2 0 0 1-2 2h-17a2 2 0 0 1-2-2z" fill="#fff" />
      <path d="M20.200 38v-6.300a3.800 3.800 0 0 1 7.600 0V38z" fill="#e07b2e" />
      <circle cx="35" cy="14" r="2" fill="#e07b2e" />
    </svg>
  );
}

/** Mark + "Chotoghor" with the Bangla name "ছোটঘর" beneath. `tone="light"` is for dark backgrounds. */
export function Logo({ size = 36, tone = "dark", showBangla = true }: { size?: number; tone?: "dark" | "light"; showBangla?: boolean }) {
  const main = tone === "dark" ? "text-brand" : "text-white";
  return (
    <span className="inline-flex items-center gap-2.5" aria-label={`${site.name} (ছোটঘর)`}>
      <LogoMark size={size} />
      <span className="flex flex-col leading-none">
        <span className={`text-xl font-extrabold tracking-tight ${main}`}>{site.name}</span>
        {showBangla && (
          <span lang="bn" className="mt-1 text-[0.8rem] font-bold text-accent" style={{ fontFamily: "var(--font-brand-bn), 'Noto Sans Bengali', 'Hind Siliguri', sans-serif" }}>ছোটঘর</span>
        )}
      </span>
    </span>
  );
}
