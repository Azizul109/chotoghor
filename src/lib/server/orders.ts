import { and, eq, gte, sql } from "drizzle-orm";
import { getTxDb, schema } from "@/db";
import { getDeliverySettings } from "@/lib/catalog";
import { deliveryFee, zoneFor } from "@/lib/delivery";
import { couponDiscount, couponProblem } from "@/lib/coupon";

const { products, orders, orderItems, orderEvents, coupons } = schema;

export class OrderError extends Error {
  constructor(message: string, public status = 400) {
    super(message);
  }
}

export type NewOrder = {
  userId: string | null;
  items: { productId: string; quantity: number }[];
  customerName: string;
  phone: string;
  email: string | null;
  address: string;
  district: string;
  note: string | null;
  paymentMethod: "cod" | "sslcommerz";
  couponCode?: string | null;
};

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function orderNumber() {
  const d = new Date();
  const ymd = `${String(d.getUTCFullYear()).slice(2)}${String(d.getUTCMonth() + 1).padStart(2, "0")}${String(d.getUTCDate()).padStart(2, "0")}`;
  const bytes = crypto.getRandomValues(new Uint8Array(5));
  return `CH-${ymd}-${Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join("")}`;
}

/**
 * Places an order in ONE database transaction: each product's stock is decremented only if
 * enough is left, so two shoppers can never buy the last unit. Prices always come from the
 * database, never from the browser.
 */
export async function createOrder(input: NewOrder) {
  const delivery = await getDeliverySettings();
  const { db, close } = getTxDb();
  try {
    for (let attempt = 0; ; attempt++) {
      try {
        return await db.transaction(async (tx) => {
          const lines: { productId: string; name: string; price: number; quantity: number; image: string | null }[] = [];
          for (const it of input.items) {
            const [row] = await tx
              .update(products)
              .set({ stock: sql`${products.stock} - ${it.quantity}`, updatedAt: new Date() })
              .where(and(eq(products.id, it.productId), eq(products.isActive, true), gte(products.stock, it.quantity)))
              .returning({ id: products.id, name: products.name, price: products.price, images: products.images });
            if (!row) {
              const [p] = await tx.select({ name: products.name, stock: products.stock, isActive: products.isActive }).from(products).where(eq(products.id, it.productId)).limit(1);
              if (!p || !p.isActive) throw new OrderError("An item in your cart is no longer available", 409);
              throw new OrderError(p.stock <= 0 ? `"${p.name}" is sold out` : `Only ${p.stock} of "${p.name}" left`, 409);
            }
            lines.push({ productId: row.id, name: row.name, price: row.price, quantity: it.quantity, image: row.images[0] ?? null });
          }
          const subtotal = lines.reduce((n, l) => n + l.price * l.quantity, 0);
          const fee = deliveryFee(input.district, subtotal, delivery);
          let discount = 0;
          let couponCode: string | null = null;
          if (input.couponCode) {
            // Row lock + conditional increment: a coupon with 1 use left can't be spent twice.
            const [c] = await tx.select().from(coupons).where(eq(coupons.code, input.couponCode)).for("update").limit(1);
            if (!c) throw new OrderError("That coupon code is not valid", 400);
            const problem = couponProblem(c, subtotal);
            if (problem) throw new OrderError(problem, 400);
            await tx.update(coupons).set({ usedCount: sql`${coupons.usedCount} + 1` }).where(eq(coupons.id, c.id));
            discount = couponDiscount(c, subtotal);
            couponCode = c.code;
          }
          const [order] = await tx
            .insert(orders)
            .values({
              number: orderNumber(),
              userId: input.userId,
              paymentMethod: input.paymentMethod,
              customerName: input.customerName,
              phone: input.phone,
              email: input.email,
              address: input.address,
              district: input.district,
              zone: zoneFor(input.district),
              note: input.note,
              subtotal,
              deliveryFee: fee,
              couponCode,
              discount,
              total: subtotal + fee - discount,
            })
            .returning();
          await tx.insert(orderItems).values(lines.map((l) => ({ ...l, orderId: order.id })));
          await tx.insert(orderEvents).values({ orderId: order.id, status: "pending", note: "Order placed" });
          return { order, items: lines };
        });
      } catch (e) {
        // Order-number collision (extremely rare): retry with a new number.
        const code = (e as { code?: string; cause?: { code?: string } }).code ?? (e as { cause?: { code?: string } }).cause?.code;
        if (code === "23505" && attempt < 3) continue;
        throw e;
      }
    }
  } finally {
    await close();
  }
}
