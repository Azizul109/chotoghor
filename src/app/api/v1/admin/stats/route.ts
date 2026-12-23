import { and, count, desc, eq, inArray, lte, ne, sql, sum } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { json, requireAdmin } from "@/lib/server/auth";

const { orders, products } = schema;

export async function GET(req: Request) {
  const a = await requireAdmin(req);
  if (a instanceof Response) return a;
  const db = getDb();
  const dayDhaka = sql`(date_trunc('day', ${orders.createdAt} at time zone 'Asia/Dhaka'))`;
  const [perStatus, today, daily, lowStock, totals] = await Promise.all([
    db.select({ status: orders.status, n: count() }).from(orders).groupBy(orders.status),
    db.select({ n: count(), total: sum(orders.total) }).from(orders)
      .where(and(ne(orders.status, "cancelled"), sql`${dayDhaka} = date_trunc('day', now() at time zone 'Asia/Dhaka')`)),
    db.select({ day: sql<string>`to_char(${dayDhaka}, 'YYYY-MM-DD')`, n: count(), total: sum(orders.total) }).from(orders)
      .where(and(ne(orders.status, "cancelled"), sql`${orders.createdAt} >= now() - interval '7 days'`))
      .groupBy(dayDhaka).orderBy(dayDhaka),
    db.select({ id: products.id, name: products.name, stock: products.stock }).from(products)
      .where(and(eq(products.isActive, true), lte(products.stock, 5))).orderBy(products.stock).limit(10),
    db.select({ delivered: sum(orders.total) }).from(orders).where(eq(orders.status, "delivered")),
  ]);
  const pending = await db.select().from(orders).where(eq(orders.status, "pending")).orderBy(desc(orders.createdAt)).limit(10);
  const items = pending.length ? await db.select().from(schema.orderItems).where(inArray(schema.orderItems.orderId, pending.map((o) => o.id))) : [];
  return json({
    newOrders: pending.map((o) => ({
      id: o.id, number: o.number, createdAt: o.createdAt, customerName: o.customerName, phone: o.phone, address: o.address, district: o.district, note: o.note, total: o.total,
      items: items.filter((i) => i.orderId === o.id).map((i) => ({ name: i.name, quantity: i.quantity })),
    })),
    counts: Object.fromEntries(perStatus.map((s) => [s.status, s.n])),
    today: { orders: today[0].n, sales: Number(today[0].total ?? 0) },
    daily: daily.map((d) => ({ day: d.day, orders: d.n, sales: Number(d.total ?? 0) })),
    lowStock,
    deliveredRevenue: Number(totals[0].delivered ?? 0),
  });
}
