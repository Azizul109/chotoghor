import { normalizeAnswer } from "@/lib/security";
import { hashPassword, verifyPassword } from "./auth";

export type Security = { q: string[]; a: string[] };

/** Answers are stored hashed, like passwords. */
export async function makeSecurity(d: { q1: string; a1: string; q2: string; a2: string }): Promise<Security> {
  return { q: [d.q1, d.q2], a: await Promise.all([d.a1, d.a2].map((a) => hashPassword(normalizeAnswer(a)))) };
}

export async function answersMatch(security: Security, answers: string[]) {
  const ok = await Promise.all(security.a.map((hash, i) => verifyPassword(normalizeAnswer(answers[i] ?? ""), hash)));
  return ok.every(Boolean);
}
