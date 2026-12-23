import { and, eq, gte, sql } from "drizzle-orm";
import { getTxDb, schema } from "@/db";
import { getDeliverySettings } from "@/lib/catalog";
import { deliveryFee, zoneFor } from "@/lib/delivery";
import { couponDiscount, couponProblem } from "@/lib/coupon";

const { products, productVariants, orders, orderItems, orderEvents, coupons } = schema;

export class OrderError extends Error {
  constructor(message: string, public status = 400) {
    super(message);
  }
}

export type NewOrder = {
  userId: string | null;
  items: { productId: string; variantId?: string | null; quantity: number }[];
  customerName: string;
  phone: string;
  email: string | null;
  address: string;
  district: string;
  note: string | null;
  paymentMethod: "cod" | "sslcommerz";
  couponCode?: string | null;
  requestId?: string | null;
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
  // The order already saved for this checkout attempt, if any.
  const alreadyPlaced = async () => {
    if (!input.requestId) return null;
    const [order] = await db.select().from(orders).where(eq(orders.requestId, input.requestId)).limit(1);
    if (!order || order.phone !== input.phone) return null;
    return { order, items: await db.select().from(orderItems).where(eq(orderItems.orderId, order.id)) };
  };
  try {
    const placed = await alreadyPlaced();
    if (placed) return placed;
    for (let attempt = 0; ; attempt++) {
      try {
        return await db.transaction(async (tx) => {
          const lines: { productId: string; variantId: string | null; variantLabel: string | null; name: string; price: number; quantity: number; image: string | null }[] = [];
          for (const it of input.items) {
            const [prod] = await tx.select({ id: products.id, name: products.name, price: products.price, images: products.images, isActive: products.isActive, stock: products.stock }).from(products).where(eq(products.id, it.productId)).limit(1);
            if (!prod || !prod.isActive) throw new OrderError("An item in your cart is no longer available", 409);
            const [anyVariant] = await tx.select({ id: productVariants.id }).from(productVariants).where(and(eq(productVariants.productId, prod.id), eq(productVariants.isActive, true))).limit(1);

            if (anyVariant || it.variantId) {
              if (!it.variantId) throw new OrderError(`Please choose an option for "${prod.name}"`, 409);
              // Atomic: only decrements when enough stock is left for THIS option.
              const [v] = await tx
                .update(productVariants)
                .set({ stock: sql`${productVariants.stock} - ${it.quantity}` })
                .where(and(eq(productVariants.id, it.variantId), eq(productVariants.productId, prod.id), eq(productVariants.isActive, true), gte(productVariants.stock, it.quantity)))
                .returning({ id: productVariants.id, label: productVariants.label, price: productVariants.price });
              if (!v) {
                const [cur] = await tx.select({ label: productVariants.label, stock: productVariants.stock }).from(productVariants).where(eq(productVariants.id, it.variantId)).limit(1);
                if (!cur) throw new OrderError("An option in your cart is no longer available", 409);
                throw new OrderError(cur.stock <= 0 ? `"${prod.name}" (${cur.label}) is sold out` : `Only ${cur.stock} of "${prod.name}" (${cur.label}) left`, 409);
              }
              await tx.update(products).set({ stock: sql`GREATEST(${products.stock} - ${it.quantity}, 0)`, updatedAt: new Date() }).where(eq(products.id, prod.id));
              lines.push({ productId: prod.id, variantId: v.id, variantLabel: v.label, name: `${prod.name} (${v.label})`, price: v.price ?? prod.price, quantity: it.quantity, image: prod.images[0] ?? null });
              continue;
            }

            const [row] = await tx
              .update(products)
              .set({ stock: sql`${products.stock} - ${it.quantity}`, updatedAt: new Date() })
              .where(and(eq(products.id, it.productId), eq(products.isActive, true), gte(products.stock, it.quantity)))
              .returning({ id: products.id, name: products.name, price: products.price, images: products.images });
            if (!row) throw new OrderError(prod.stock <= 0 ? `"${prod.name}" is sold out` : `Only ${prod.stock} of "${prod.name}" left`, 409);
            lines.push({ productId: row.id, variantId: null, variantLabel: null, name: row.name, price: row.price, quantity: it.quantity, image: row.images[0] ?? null });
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
              requestId: input.requestId ?? null,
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
        // Two copies of the same submission at once: the other one won, so answer with its order.
        const twin = await alreadyPlaced();
        if (twin) return twin;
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
