import { desc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { json, requireAdmin } from "@/lib/server/auth";

const { reviews, users, products } = schema;

export async function GET(req: Request) {
  const a = await requireAdmin(req, "reviews.manage");
  if (a instanceof Response) return a;
  const status = new URL(req.url).searchParams.get("status");
  const q = getDb()
    .select({ id: reviews.id, rating: reviews.rating, body: reviews.body, status: reviews.status, createdAt: reviews.createdAt, customer: users.name, productName: products.name, productSlug: products.slug })
    .from(reviews)
    .innerJoin(users, eq(users.id, reviews.userId))
    .innerJoin(products, eq(products.id, reviews.productId));
  const rows = await (status && ["pending", "approved", "rejected"].includes(status) ? q.where(eq(reviews.status, status as "pending")) : q).orderBy(desc(reviews.createdAt)).limit(200);
  return json({ reviews: rows });
}
