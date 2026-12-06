import { eq, sql } from "drizzle-orm";
import { getTxDb, schema } from "@/db";
import { canTransition, statusLabel, type OrderStatus } from "@/lib/order-status";
import { OrderError } from "./orders";

const { orders, orderItems, orderEvents, products, productVariants, coupons } = schema;

export type StatusChange = {
  orderId: string;
  to: OrderStatus;
  note?: string | null;
  courierName?: string | null;
  trackingCode?: string | null;
  restock?: boolean; // for "returned": put the items back into stock
  guard?: (order: typeof orders.$inferSelect) => boolean; // extra permission check inside the transaction
};

/**
 * Moves an order to a new status inside one transaction: validates the step, puts stock back on
 * cancel (and on return if asked), marks cash-on-delivery as paid when delivered, and records a
 * timeline event so the customer sees it.
 */
export async function changeOrderStatus(c: StatusChange) {
  const { db, close } = getTxDb();
  try {
    return await db.transaction(async (tx) => {
      const [order] = await tx.select().from(orders).where(eq(orders.id, c.orderId)).for("update").limit(1);
      if (!order) throw new OrderError("Order not found", 404);
      if (c.guard && !c.guard(order)) throw new OrderError("You cannot change this order", 403);
      const from = order.status as OrderStatus;
      if (!canTransition(from, c.to)) throw new OrderError(`An order that is "${from}" cannot be changed to "${c.to}"`, 409);

      if (c.to === "cancelled" || (c.to === "returned" && c.restock)) {
        const items = await tx.select().from(orderItems).where(eq(orderItems.orderId, order.id));
        for (const it of items) {
          if (!it.productId) continue; // product was deleted
          await tx.update(products).set({ stock: sql`${products.stock} + ${it.quantity}`, updatedAt: new Date() }).where(eq(products.id, it.productId));
          if (it.variantId) await tx.update(productVariants).set({ stock: sql`${productVariants.stock} + ${it.quantity}` }).where(eq(productVariants.id, it.variantId));
        }
      }

      if (c.to === "cancelled" && order.couponCode) {
        await tx.update(coupons).set({ usedCount: sql`GREATEST(${coupons.usedCount} - 1, 0)` }).where(eq(coupons.code, order.couponCode));
      }

      let paymentStatus = order.paymentStatus;
      if (c.to === "delivered" && order.paymentMethod === "cod") paymentStatus = "paid"; // cash collected
      if (c.to === "returned" && paymentStatus === "paid") paymentStatus = "refunded";

      const [updated] = await tx
        .update(orders)
        .set({
          status: c.to,
          paymentStatus,
          courierName: c.courierName?.trim() || order.courierName,
          trackingCode: c.trackingCode?.trim() || order.trackingCode,
          updatedAt: new Date(),
        })
        .where(eq(orders.id, order.id))
        .returning();

      const bits = [c.note?.trim(), c.to === "shipped" && updated.courierName ? `Courier: ${updated.courierName}${updated.trackingCode ? ` (${updated.trackingCode})` : ""}` : null].filter(Boolean);
      await tx.insert(orderEvents).values({ orderId: order.id, status: c.to, note: bits.join(". ") || statusLabel[c.to] });
      return updated;
    });
  } finally {
    await close();
  }
}
