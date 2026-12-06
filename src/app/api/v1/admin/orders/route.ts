import { desc, inArray } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { json, requireAdmin } from "@/lib/server/auth";

export async function GET(req: Request) {
  const a = await requireAdmin(req);
  if (a instanceof Response) return a;
  const db = getDb();
  const rows = await db.select().from(schema.orders).orderBy(desc(schema.orders.createdAt)).limit(200);
  const items = rows.length ? await db.select().from(schema.orderItems).where(inArray(schema.orderItems.orderId, rows.map((r) => r.id))) : [];
  return json({ orders: rows.map((o) => ({ ...o, items: items.filter((i) => i.orderId === o.id) })) });
}
