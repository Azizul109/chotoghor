import { asc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { normalizePhone } from "@/lib/delivery";
import { clientIp, json, rateLimit } from "@/lib/server/auth";

// Public order lookup: needs the order number AND the phone used when ordering.
export async function GET(req: Request) {
  if (!(await rateLimit(`lookup:${clientIp(req)}`, 30, 900))) return json({ error: "Too many lookups. Try again in a few minutes." }, 429);
  const url = new URL(req.url);
  const number = (url.searchParams.get("number") ?? "").trim().toUpperCase();
  const phone = normalizePhone(url.searchParams.get("phone") ?? "");
  const notFound = json({ error: "No order found with that number and phone" }, 404);
  if (!number || !phone) return notFound;

  const db = getDb();
  const [order] = await db.select().from(schema.orders).where(eq(schema.orders.number, number)).limit(1);
  if (!order || order.phone !== phone) return notFound;
  const [items, events] = await Promise.all([
    db.select().from(schema.orderItems).where(eq(schema.orderItems.orderId, order.id)),
    db.select().from(schema.orderEvents).where(eq(schema.orderEvents.orderId, order.id)).orderBy(asc(schema.orderEvents.createdAt)),
  ]);
  return json({
    order: {
      number: order.number, status: order.status, paymentMethod: order.paymentMethod, paymentStatus: order.paymentStatus,
      customerName: order.customerName, address: order.address, district: order.district,
      subtotal: order.subtotal, deliveryFee: order.deliveryFee, discount: order.discount, total: order.total, createdAt: order.createdAt,
    },
    items: items.map((i) => ({ name: i.name, price: i.price, quantity: i.quantity, image: i.image })),
    events: events.map((e) => ({ status: e.status, note: e.note, createdAt: e.createdAt })),
  });
}
