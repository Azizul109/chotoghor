import { and, eq, isNull } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { normalizePhone } from "@/lib/delivery";
import { ADMIN_SHOPPING_ERROR, clientIp, json, rateLimit, readSession } from "@/lib/server/auth";

// Adds a guest order to the signed-in customer's account (needs order number + phone).
export async function POST(req: Request) {
  const s = await readSession(req);
  if (!s) return json({ error: "Please sign in first" }, 401);
  if (s.role === "admin") return json({ error: ADMIN_SHOPPING_ERROR }, 403);
  if (!(await rateLimit(`claim:${clientIp(req)}`, 15, 900))) return json({ error: "Too many attempts. Try again later." }, 429);
  const body = (await req.json().catch(() => null)) as { number?: string; phone?: string } | null;
  const number = (body?.number ?? "").trim().toUpperCase();
  const phone = normalizePhone(body?.phone ?? "");
  const notFound = json({ error: "No order found with that number and phone" }, 404);
  if (!number || !phone) return notFound;

  const db = getDb();
  const [order] = await db.select().from(schema.orders).where(eq(schema.orders.number, number)).limit(1);
  if (!order || order.phone !== phone) return notFound;
  if (order.userId === s.sub) return json({ ok: true, alreadyYours: true });
  if (order.userId) return json({ error: "This order already belongs to another account" }, 409);
  await db.update(schema.orders).set({ userId: s.sub }).where(and(eq(schema.orders.id, order.id), isNull(schema.orders.userId)));
  return json({ ok: true });
}
