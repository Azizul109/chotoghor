"use client";

import { useState } from "react";
import { useLang } from "@/lib/i18n";
import { QUESTIONS } from "@/lib/security";

const input = "mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand";

/** Two "pick a question, type the answer" pairs, submitted as q1, a1, q2, a2. */
export function SecurityFields({ initial }: { initial?: string[] | null }) {
  const { t, pick } = useLang();
  const [chosen, setChosen] = useState<string[]>(initial ?? [QUESTIONS[0].id, QUESTIONS[1].id]);
  return (
    <fieldset className="space-y-3 rounded-lg border border-slate-200 p-3">
      <legend className="px-1 text-sm font-medium">{t("Security questions", "নিরাপত্তা প্রশ্ন")}</legend>
      <p className="text-xs text-slate-500">{t("We ask these if you forget your password. Choose answers that others do not know.", "পাসওয়ার্ড ভুলে গেলে এগুলো জিজ্ঞেস করা হবে। এমন উত্তর দিন যা অন্যরা জানে না।")}</p>
      {[0, 1].map((i) => (
        <div key={i}>
          <select name={`q${i + 1}`} aria-label={t(`Question ${i + 1}`, `প্রশ্ন ${i + 1}`)} value={chosen[i]} onChange={(e) => setChosen((c) => c.map((v, k) => (k === i ? e.target.value : v)))} className={input}>
            {QUESTIONS.filter((q) => q.id !== chosen[1 - i]).map((q) => <option key={q.id} value={q.id}>{pick(q.en, q.bn)}</option>)}
          </select>
          <input name={`a${i + 1}`} aria-label={t(`Answer ${i + 1}`, `উত্তর ${i + 1}`)} placeholder={t("Your answer", "আপনার উত্তর")} required minLength={2} maxLength={60} autoComplete="off" className={input} />
        </div>
      ))}
    </fieldset>
  );
}
