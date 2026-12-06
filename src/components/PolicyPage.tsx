import Link from "next/link";

/** Shared layout for the information pages (About, Shipping, Returns, ...). */
export function PolicyPage({ title, updated, children }: { title: string; updated?: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <nav className="text-sm text-slate-500"><Link href="/" className="hover:text-brand">Home</Link> / {title}</nav>
      <h1 className="mt-2 text-3xl font-bold text-brand">{title}</h1>
      {updated && <p className="mt-1 text-xs text-slate-500">Last updated {updated}</p>}
      <div className="mt-6 space-y-4 leading-relaxed text-slate-700 [&_h2]:mt-8 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-brand [&_li]:ml-5 [&_li]:list-disc [&_a]:font-medium [&_a]:text-accent [&_a:hover]:underline">{children}</div>
    </div>
  );
}

export const POLICY_DATE = "December 2026";
