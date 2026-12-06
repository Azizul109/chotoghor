import Link from "next/link";
import { T } from "@/lib/i18n";

/** Shared layout for the information pages (About, Shipping, Returns, ...). Pass `bn` text for the Bangla version. */
export function PolicyPage({ title, titleBn, updated, children }: { title: string; titleBn: string; updated?: boolean; children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <nav className="text-sm text-slate-500"><Link href="/" className="hover:text-brand"><T en="Home" bn="হোম" /></Link> / <T en={title} bn={titleBn} /></nav>
      <h1 className="mt-2 text-3xl font-bold text-brand"><T en={title} bn={titleBn} /></h1>
      {updated && <p className="mt-1 text-xs text-slate-500"><T en={`Last updated ${POLICY_DATE}`} bn={`সর্বশেষ হালনাগাদ: ${POLICY_DATE_BN}`} /></p>}
      <div className="mt-6 space-y-4 leading-relaxed text-slate-700 [&_h2]:mt-8 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-brand [&_li]:ml-5 [&_li]:list-disc [&_a]:font-medium [&_a]:text-accent [&_a:hover]:underline">{children}</div>
    </div>
  );
}

export const POLICY_DATE = "December 2026";
export const POLICY_DATE_BN = "ডিসেম্বর ২০২৬";

/** Bangla digits for server components (i18n.tsx is a client module). */
export const bnNum = (n: number | string) => String(n).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)]);
