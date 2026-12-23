import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { clientIp, json, rateLimit, readSession, verifyPassword } from "@/lib/server/auth";
import { makeSecurity } from "@/lib/server/security";
import { firstIssue, securitySchema } from "@/lib/server/validation";

// Set or change the recovery questions. Needs the current password, so an open session alone is not enough.
export async function PUT(req: Request) {
  const s = await readSession(req);
  if (!s) return json({ error: "Not signed in" }, 401);
  if (!(await rateLimit(`security:${s.sub}:${clientIp(req)}`, 8, 900))) return json({ error: "Too many attempts. Try again in a few minutes." }, 429);
  const parsed = securitySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: firstIssue(parsed.error) }, 400);
  const db = getDb();
  const [u] = await db.select().from(schema.users).where(eq(schema.users.id, s.sub)).limit(1);
  if (!u) return json({ error: "Account not found" }, 404);
  if (!(await verifyPassword(parsed.data.currentPassword, u.passwordHash))) return json({ error: "Current password is incorrect" }, 400);
  await db.update(schema.users).set({ phone: parsed.data.phone, security: await makeSecurity(parsed.data) }).where(eq(schema.users.id, u.id));
  return json({ ok: true });
}
