import { and, count, desc, eq, ilike, inArray, or, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { json, requireAdmin } from "@/lib/server/auth";
import { statuses, type OrderStatus } from "@/lib/order-status";

const { orders, orderItems } = schema;
const PAGE_SIZE = 20;

export async function GET(req: Request) {
  const a = await requireAdmin(req, "orders.view");
  if (a instanceof Response) return a;
  const url = new URL(req.url);
  const status = url.searchParams.get("status") as OrderStatus | null;
  const q = (url.searchParams.get("q") ?? "").trim().slice(0, 60);
  const page = Math.max(1, Number(url.searchParams.get("page")) || 1);

  const filters = [];
  if (status && (statuses as readonly string[]).includes(status)) filters.push(eq(orders.status, status));
  if (q) {
    const like = `%${q.replace(/[%_]/g, "\\$&")}%`;
    filters.push(or(ilike(orders.number, like), ilike(orders.phone, like), ilike(orders.customerName, like))!);
  }
  const where = filters.length ? and(...filters) : undefined;

  const db = getDb();
  const [rows, [total], perStatus] = await Promise.all([
    db.select().from(orders).where(where).orderBy(desc(orders.createdAt)).limit(PAGE_SIZE).offset((page - 1) * PAGE_SIZE),
    db.select({ n: count() }).from(orders).where(where),
    db.select({ status: orders.status, n: count() }).from(orders).groupBy(orders.status),
  ]);
  const items = rows.length ? await db.select().from(orderItems).where(inArray(orderItems.orderId, rows.map((r) => r.id))) : [];
  return json({
    orders: rows.map((o) => ({ ...o, items: items.filter((i) => i.orderId === o.id) })),
    total: total.n,
    page,
    pageSize: PAGE_SIZE,
    counts: Object.fromEntries(perStatus.map((s) => [s.status, s.n])),
  });
}
