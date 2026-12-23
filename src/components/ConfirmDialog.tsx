"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { useLang } from "@/lib/i18n";

export type ConfirmOptions = { title: string; message: string; confirmLabel: string; danger?: boolean };
type Pending = ConfirmOptions & { resolve: (ok: boolean) => void };

let pending: Pending | null = null;
const listeners = new Set<() => void>();
const set = (next: Pending | null) => { pending = next; listeners.forEach((l) => l()); };
const answer = (ok: boolean) => { const p = pending; set(null); p?.resolve(ok); };

/** The app's yes/no question, used instead of the browser's confirm(). Resolves true only on "yes". */
export function askConfirm(options: ConfirmOptions) {
  answer(false); // only one question at a time
  return new Promise<boolean>((resolve) => set({ ...options, resolve }));
}

export function ConfirmDialog() {
  const q = useSyncExternalStore((cb) => { listeners.add(cb); return () => { listeners.delete(cb); }; }, () => pending, () => null);
  const path = usePathname();
  const [asked, setAsked] = useState(path);
  // Leaving the page counts as "no".
  useEffect(() => { if (path !== asked) { setAsked(path); answer(false); } }, [path, asked]);
  return q ? <Box q={q} /> : null;
}

function Box({ q }: { q: Pending }) {
  const { t } = useLang();
  const ref = useRef<HTMLDialogElement>(null);
  const no = useRef<HTMLButtonElement>(null);
  useEffect(() => { if (!ref.current?.open) ref.current?.showModal(); no.current?.focus(); }, [q]);
  return (
    <dialog
      ref={ref}
      role="alertdialog"
      aria-labelledby="confirm-title"
      aria-describedby="confirm-message"
      onCancel={(e) => { e.preventDefault(); answer(false); }} // Esc key
      onClick={(e) => { if (e.target === ref.current) answer(false); }} // click outside
      className="m-auto w-[min(92vw,420px)] rounded-2xl p-0 shadow-xl backdrop:bg-black/50"
    >
      <div className="p-6">
        <div className="flex gap-4">
          <span aria-hidden className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-lg font-bold ${q.danger ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-700"}`}>!</span>
          <div className="min-w-0">
            <h2 id="confirm-title" className="text-lg font-bold text-slate-900">{q.title}</h2>
            <p id="confirm-message" className="mt-1 break-words text-sm text-slate-600">{q.message}</p>
          </div>
        </div>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button ref={no} type="button" onClick={() => answer(false)} className="rounded-full border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-soft">{t("No, go back", "না, ফিরে যান")}</button>
          <button type="button" onClick={() => answer(true)} className={`rounded-full px-5 py-2.5 text-sm font-semibold text-white ${q.danger ? "bg-red-600 hover:bg-red-700" : "bg-brand hover:bg-brand-600"}`}>{q.confirmLabel}</button>
        </div>
      </div>
    </dialog>
  );
}
