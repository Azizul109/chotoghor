import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { clientIp, hashPassword, json, rateLimit, readSession, verifyPassword } from "@/lib/server/auth";
import { firstIssue, passwordSchema } from "@/lib/server/validation";

export async function PATCH(req: Request) {
  const s = await readSession(req);
  if (!s) return json({ error: "Not signed in" }, 401);
  if (!(await rateLimit(`pw:${s.sub}:${clientIp(req)}`, 8, 900))) return json({ error: "Too many attempts. Try again in a few minutes." }, 429);
  const parsed = passwordSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: firstIssue(parsed.error) }, 400);
  const db = getDb();
  const [u] = await db.select().from(schema.users).where(eq(schema.users.id, s.sub)).limit(1);
  if (!u) return json({ error: "Account not found" }, 404);
  if (!(await verifyPassword(parsed.data.currentPassword, u.passwordHash))) return json({ error: "Current password is incorrect" }, 400);
  if (parsed.data.currentPassword === parsed.data.newPassword) return json({ error: "Choose a different password" }, 400);
  await db.update(schema.users).set({ passwordHash: await hashPassword(parsed.data.newPassword) }).where(eq(schema.users.id, u.id));
  return json({ ok: true });
}
