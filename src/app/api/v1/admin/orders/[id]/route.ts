import { asc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { json, requireAdmin } from "@/lib/server/auth";
import { changeOrderStatus } from "@/lib/server/order-actions";
import { OrderError } from "@/lib/server/orders";
import { statuses } from "@/lib/order-status";
import { firstIssue } from "@/lib/server/validation";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(req: Request, { params }: Ctx) {
  const a = await requireAdmin(req, "orders.view");
  if (a instanceof Response) return a;
  const { id } = await params;
  const db = getDb();
  const [order] = await db.select().from(schema.orders).where(eq(schema.orders.id, id)).limit(1);
  if (!order) return json({ error: "Not found" }, 404);
  const [items, events] = await Promise.all([
    db.select().from(schema.orderItems).where(eq(schema.orderItems.orderId, id)),
    db.select().from(schema.orderEvents).where(eq(schema.orderEvents.orderId, id)).orderBy(asc(schema.orderEvents.createdAt)),
  ]);
  return json({ order, items, events });
}

const patchSchema = z.object({
  status: z.enum(statuses),
  note: z.string().trim().max(300).optional().or(z.literal("")),
  courierName: z.string().trim().max(60).optional().or(z.literal("")),
  trackingCode: z.string().trim().max(60).optional().or(z.literal("")),
  restock: z.boolean().optional(),
});

export async function PATCH(req: Request, { params }: Ctx) {
  const a = await requireAdmin(req, "orders.manage");
  if (a instanceof Response) return a;
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) return json({ error: "Not found" }, 404);
  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: firstIssue(parsed.error) }, 400);
  const d = parsed.data;
  try {
    const order = await changeOrderStatus({ orderId: id, to: d.status, note: d.note || null, courierName: d.courierName || null, trackingCode: d.trackingCode || null, restock: d.restock });
    return json({ order });
  } catch (e) {
    if (e instanceof OrderError) return json({ error: e.message }, e.status);
    console.error("order status change failed", e);
    return json({ error: "Could not update the order" }, 500);
  }
}
