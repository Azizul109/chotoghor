import { getStoreSettings } from "@/lib/catalog";
import { ADMIN_SHOPPING_ERROR, clientIp, isAdminSession, json, rateLimit, readSession } from "@/lib/server/auth";
import { OrderError, createOrder } from "@/lib/server/orders";
import { refreshCatalog } from "@/lib/server/publish";
import { firstIssue, orderSchema } from "@/lib/server/validation";

export async function POST(req: Request) {
  if (!(await rateLimit(`order:${clientIp(req)}`, 10, 3600))) return json({ error: "Too many orders from this connection. Please try again later." }, 429);
  const parsed = orderSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: firstIssue(parsed.error) }, 400);
  const d = parsed.data;
  // SSLCommerz is wired up in the next phase; COD only for now.
  if (d.paymentMethod !== "cod") return json({ error: "Online payment is not available yet" }, 400);

  const store = await getStoreSettings();
  if (store.ordersPaused) return json({ error: store.message }, 503);

  const session = await readSession(req);
  if (isAdminSession(session)) return json({ error: ADMIN_SHOPPING_ERROR }, 403);
  try {
    const { order, items } = await createOrder({ ...d, userId: session?.sub ?? null });
    await refreshCatalog(); // stock changed
    return json({ order: { number: order.number, total: order.total, discount: order.discount, subtotal: order.subtotal, deliveryFee: order.deliveryFee, status: order.status, paymentMethod: order.paymentMethod }, items }, 201);
  } catch (e) {
    if (e instanceof OrderError) return json({ error: e.message }, e.status);
    console.error("createOrder failed", e);
    return json({ error: "Could not place your order. Please try again." }, 500);
  }
}
