import { after } from "next/server";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { normalizePhone } from "@/lib/delivery";
import { clientIp, json, rateLimit, readSession } from "@/lib/server/auth";
import { changeOrderStatus } from "@/lib/server/order-actions";
import { OrderError } from "@/lib/server/orders";
import { refreshCatalog } from "@/lib/server/publish";

// A customer can cancel their own order while it is still "pending" (not yet confirmed).
export async function POST(req: Request) {
  if (!(await rateLimit(`cancel:${clientIp(req)}`, 10, 900))) return json({ error: "Too many attempts. Try again later." }, 429);
  const body = (await req.json().catch(() => null)) as { number?: string; phone?: string } | null;
  const number = (body?.number ?? "").trim().toUpperCase();
  const phone = normalizePhone(body?.phone ?? "");
  const notFound = json({ error: "No order found with that number and phone" }, 404);
  if (!number) return notFound;

  const [order] = await getDb().select().from(schema.orders).where(eq(schema.orders.number, number)).limit(1);
  if (!order) return notFound;
  const session = await readSession(req);
  const isOwner = !!session && order.userId === session.sub;
  if (!isOwner && (!phone || order.phone !== phone)) return notFound;
  if (order.status !== "pending") return json({ error: "This order has already been confirmed. Please call us to change it." }, 409);

  try {
    await changeOrderStatus({ orderId: order.id, to: "cancelled", note: "Cancelled by customer" });
    after(refreshCatalog); // stock came back
    return json({ ok: true });
  } catch (e) {
    if (e instanceof OrderError) return json({ error: e.message }, e.status);
    console.error("customer cancel failed", e);
    return json({ error: "Could not cancel the order" }, 500);
  }
}
