import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { normalizePhone } from "@/lib/delivery";
import { json, readSession, signSession, sessionCookie } from "@/lib/server/auth";
import { firstIssue } from "@/lib/server/validation";

const profile = (u: typeof schema.users.$inferSelect) => ({ id: u.id, name: u.name, email: u.email, phone: u.phone, role: u.role, createdAt: u.createdAt, securityQuestions: u.security?.q ?? null });

export async function GET(req: Request) {
  const s = await readSession(req);
  if (!s) return json({ error: "Not signed in" }, 401);
  const [u] = await getDb().select().from(schema.users).where(eq(schema.users.id, s.sub)).limit(1);
  return u ? json({ user: profile(u) }) : json({ error: "Account not found" }, 404);
}

const patchSchema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(80),
  phone: z.string().trim().max(20).optional().or(z.literal("")),
});

export async function PATCH(req: Request) {
  const s = await readSession(req);
  if (!s) return json({ error: "Not signed in" }, 401);
  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: firstIssue(parsed.error) }, 400);
  let phone: string | null = null;
  if (parsed.data.phone) {
    phone = normalizePhone(parsed.data.phone);
    if (!phone) return json({ error: "Enter a valid Bangladeshi mobile number (01XXXXXXXXX)" }, 400);
  }
  if (!phone) {
    const [cur] = await getDb().select({ security: schema.users.security }).from(schema.users).where(eq(schema.users.id, s.sub)).limit(1);
    if (cur?.security) return json({ error: "Keep a mobile number: it is needed to recover your password" }, 400);
  }
  const [u] = await getDb().update(schema.users).set({ name: parsed.data.name, phone }).where(eq(schema.users.id, s.sub)).returning();
  if (!u) return json({ error: "Account not found" }, 404);
  // refresh the session so the header shows the new name immediately
  const token = await signSession({ sub: u.id, role: u.role, name: u.name, email: u.email });
  return json({ user: profile(u) }, 200, sessionCookie(token));
}
