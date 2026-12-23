import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { normalizePhone } from "@/lib/delivery";
import { clientIp, json, rateLimit, readSession } from "@/lib/server/auth";
import { orderDetail } from "@/lib/server/order-views";

// Order lookup. Allowed when you are signed in as the order's owner, otherwise it needs
// the order number AND the phone used when ordering.
export async function GET(req: Request) {
  if (!(await rateLimit(`lookup:${clientIp(req)}`, 150, 900))) return json({ error: "Too many lookups. Try again in a few minutes." }, 429);
  const url = new URL(req.url);
  const number = (url.searchParams.get("number") ?? "").trim().toUpperCase();
  const phone = normalizePhone(url.searchParams.get("phone") ?? "");
  const notFound = json({ error: "No order found with that number and phone" }, 404);
  if (!number) return notFound;

  const [order] = await getDb().select().from(schema.orders).where(eq(schema.orders.number, number)).limit(1);
  if (!order) return notFound;
  const session = await readSession(req);
  const isOwner = !!session && order.userId === session.sub;
  if (!isOwner && (!phone || order.phone !== phone)) return notFound;
  return json(await orderDetail(order));
}
