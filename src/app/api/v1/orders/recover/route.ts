import { desc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { normalizePhone } from "@/lib/delivery";
import { clientIp, json, rateLimit } from "@/lib/server/auth";
import { normalizeName } from "@/lib/server/order-views";

// "I lost my order number": phone + the name used when ordering returns a short list of
// order numbers (number, date, total, status only - no address or items). Opening an order
// still needs number + phone. Heavily rate limited.
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { phone?: string; name?: string } | null;
  const phone = normalizePhone(body?.phone ?? "");
  const name = normalizeName(body?.name ?? "");
  if (!phone || name.length < 2) return json({ error: "Enter the mobile number and the name you used when ordering" }, 400);

  const okIp = await rateLimit(`recover-ip:${clientIp(req)}`, 8, 900);
  const okPhone = await rateLimit(`recover-phone:${phone}`, 5, 3600);
  if (!okIp || !okPhone) return json({ error: "Too many attempts. Please try again later." }, 429);

  const rows = await getDb().select().from(schema.orders).where(eq(schema.orders.phone, phone)).orderBy(desc(schema.orders.createdAt)).limit(30);
  const matches = rows.filter((o) => normalizeName(o.customerName) === name);
  return json({ orders: matches.map((o) => ({ number: o.number, total: o.total, status: o.status, createdAt: o.createdAt })) });
}
