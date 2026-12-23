import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { normalizePhone } from "@/lib/delivery";
import { clientIp, findUserByEmail, hashPassword, json, rateLimit } from "@/lib/server/auth";
import { answersMatch } from "@/lib/server/security";
import { firstIssue, resetSchema } from "@/lib/server/validation";

// Step 2: the answers and a new password. Guessing is limited to 5 tries a day for each account.
export async function POST(req: Request) {
  if (!(await rateLimit(`reset:${clientIp(req)}`, 30, 3600))) return json({ error: "Too many attempts. Try again later." }, 429);
  const parsed = resetSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: firstIssue(parsed.error) }, 400);
  const d = parsed.data;
  if (!(await rateLimit(`reset-account:${d.email}`, 5, 86_400))) return json({ error: "Too many wrong answers. Try again tomorrow or call us." }, 429);
  const user = await findUserByEmail(d.email);
  const known = user?.security && user.role === "customer" && normalizePhone(user.phone ?? "") === d.phone;
  if (!known || !(await answersMatch(user.security!, d.answers))) return json({ error: "Those answers do not match. Check the spelling and try again." }, 400);
  await getDb().update(schema.users).set({ passwordHash: await hashPassword(d.password) }).where(eq(schema.users.id, user.id));
  return json({ ok: true });
}
