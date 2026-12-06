import { and, desc, eq, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { ADMIN_SHOPPING_ERROR, json, rateLimit, readSession } from "@/lib/server/auth";
import { firstIssue, reviewSchema } from "@/lib/server/validation";

const { reviews, users, orders, orderItems } = schema;

// Public: approved reviews for a product (first name only).
export async function GET(req: Request) {
  const productId = new URL(req.url).searchParams.get("productId") ?? "";
  if (!/^[0-9a-f-]{36}$/i.test(productId)) return json({ error: "productId required" }, 400);
  const db = getDb();
  const rows = await db
    .select({ id: reviews.id, rating: reviews.rating, body: reviews.body, createdAt: reviews.createdAt, name: users.name })
    .from(reviews)
    .innerJoin(users, eq(users.id, reviews.userId))
    .where(and(eq(reviews.productId, productId), eq(reviews.status, "approved")))
    .orderBy(desc(reviews.createdAt))
    .limit(50);
  const session = await readSession(req);
  let mine: { status: string; rating: number; body: string } | null = null;
  let canReview = false;
  if (session && session.role !== "admin") {
    const [m] = await db.select({ status: reviews.status, rating: reviews.rating, body: reviews.body }).from(reviews).where(and(eq(reviews.productId, productId), eq(reviews.userId, session.sub))).limit(1);
    mine = m ?? null;
    if (!m) {
      const [o] = await db
        .select({ n: sql<number>`count(*)::int` })
        .from(orders)
        .innerJoin(orderItems, eq(orderItems.orderId, orders.id))
        .where(and(eq(orders.userId, session.sub), eq(orders.status, "delivered"), eq(orderItems.productId, productId)));
      canReview = (o?.n ?? 0) > 0;
    }
  }
  return json({ reviews: rows.map((r) => ({ ...r, name: r.name.trim().split(/\s+/)[0] })), mine, canReview });
}

// Signed-in customers who received this product. Goes to moderation first.
export async function POST(req: Request) {
  const session = await readSession(req);
  if (!session) return json({ error: "Sign in to write a review" }, 401);
  if (session.role === "admin") return json({ error: ADMIN_SHOPPING_ERROR }, 403);
  if (!(await rateLimit(`review:${session.sub}`, 10, 3600))) return json({ error: "Too many reviews. Try again later." }, 429);
  const parsed = reviewSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: firstIssue(parsed.error) }, 400);
  const d = parsed.data;
  const db = getDb();
  const [o] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(orders)
    .innerJoin(orderItems, eq(orderItems.orderId, orders.id))
    .where(and(eq(orders.userId, session.sub), eq(orders.status, "delivered"), eq(orderItems.productId, d.productId)));
  if (!o?.n) return json({ error: "Only customers who received this product can review it" }, 403);
  const [row] = await db
    .insert(reviews)
    .values({ productId: d.productId, userId: session.sub, rating: d.rating, body: d.body })
    .onConflictDoUpdate({ target: [reviews.productId, reviews.userId], set: { rating: d.rating, body: d.body, status: "pending", createdAt: new Date() } })
    .returning({ id: reviews.id });
  return json({ ok: true, id: row.id, message: "Thanks! Your review will appear after it is approved." }, 201);
}
