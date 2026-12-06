"use client";

import Link from "next/link";

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="text-2xl font-bold text-brand">Something went wrong</h1>
      <p className="mt-3 text-slate-600">Please try again. If it keeps happening, come back in a few minutes.</p>
      <div className="mt-6 flex justify-center gap-3">
        <button onClick={reset} className="rounded-full bg-brand px-6 py-3 font-semibold text-white">Try again</button>
        <Link href="/" className="rounded-full border border-slate-300 px-6 py-3 font-semibold">Home</Link>
      </div>
    </div>
  );
}
