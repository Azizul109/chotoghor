"use client";

import { useLang } from "@/lib/i18n";

export function Stars({ value, count, size = 14 }: { value: number; count?: number; size?: number }) {
  const { t, num } = useLang();
  const full = Math.round(value);
  return (
    <span className="inline-flex items-center gap-1" aria-label={t(`${value} out of 5 stars`, `৫ এর মধ্যে ${num(value)} তারা`)}>
      <span className="flex" aria-hidden>
        {[1, 2, 3, 4, 5].map((i) => (
          <svg key={i} width={size} height={size} viewBox="0 0 20 20" fill={i <= full ? "#f59e0b" : "#e2e8f0"}><path d="M10 1.5l2.6 5.5 6 .8-4.4 4.1 1.1 6L10 15l-5.3 2.9 1.1-6L1.4 7.8l6-.8z" /></svg>
        ))}
      </span>
      {count !== undefined && <span className="text-xs text-slate-500">({num(count)})</span>}
    </span>
  );
}
