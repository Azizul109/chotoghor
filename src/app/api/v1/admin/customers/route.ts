import { desc, ilike, or, sql, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { json, requireAdmin } from "@/lib/server/auth";

const { users, orders } = schema;

export async function GET(req: Request) {
  const a = await requireAdmin(req, "customers.view");
  if (a instanceof Response) return a;
  const q = new URL(req.url).searchParams.get("q")?.trim().slice(0, 80);
  const like = q ? `%${q.replace(/[%_\\]/g, "\\$&")}%` : null;
  const rows = await getDb()
    .select({
      id: users.id, name: users.name, email: users.email, phone: users.phone, role: users.role, createdAt: users.createdAt,
      orderCount: sql<number>`count(${orders.id})::int`,
      spent: sql<number>`coalesce(sum(${orders.total}) filter (where ${orders.status} = 'delivered'), 0)::int`,
    })
    .from(users)
    .leftJoin(orders, eq(orders.userId, users.id))
    .where(like ? or(ilike(users.name, like), ilike(users.email, like), ilike(users.phone, like)) : undefined)
    .groupBy(users.id)
    .orderBy(desc(users.createdAt))
    .limit(200);
  return json({ customers: rows });
}
