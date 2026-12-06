import { desc, eq, inArray } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { json, readSession } from "@/lib/server/auth";

export async function GET(req: Request) {
  const s = await readSession(req);
  if (!s) return json({ error: "Please sign in to see your orders" }, 401);
  if (s.role === "admin") return json({ orders: [] });
  const db = getDb();
  const rows = await db.select().from(schema.orders).where(eq(schema.orders.userId, s.sub)).orderBy(desc(schema.orders.createdAt)).limit(100);
  const items = rows.length ? await db.select().from(schema.orderItems).where(inArray(schema.orderItems.orderId, rows.map((r) => r.id))) : [];
  return json({
    orders: rows.map((o) => ({
      number: o.number, status: o.status, paymentMethod: o.paymentMethod, paymentStatus: o.paymentStatus, total: o.total, createdAt: o.createdAt,
      items: items.filter((i) => i.orderId === o.id).map((i) => ({ name: i.name, quantity: i.quantity, image: i.image })),
    })),
  });
}
