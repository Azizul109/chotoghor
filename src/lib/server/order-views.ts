import { asc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";

type OrderRow = typeof schema.orders.$inferSelect;

/** The fields a customer may see about their own order. */
export async function orderDetail(order: OrderRow) {
  const db = getDb();
  const [items, events] = await Promise.all([
    db.select().from(schema.orderItems).where(eq(schema.orderItems.orderId, order.id)),
    db.select().from(schema.orderEvents).where(eq(schema.orderEvents.orderId, order.id)).orderBy(asc(schema.orderEvents.createdAt)),
  ]);
  return {
    order: {
      number: order.number, status: order.status, paymentMethod: order.paymentMethod, paymentStatus: order.paymentStatus,
      customerName: order.customerName, address: order.address, courierName: order.courierName, trackingCode: order.trackingCode, district: order.district,
      subtotal: order.subtotal, deliveryFee: order.deliveryFee, discount: order.discount, total: order.total, createdAt: order.createdAt,
    },
    items: items.map((i) => ({ name: i.name, price: i.price, quantity: i.quantity, image: i.image })),
    events: events.map((e) => ({ status: e.status, note: e.note, createdAt: e.createdAt })),
  };
}

export const normalizeName = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();
