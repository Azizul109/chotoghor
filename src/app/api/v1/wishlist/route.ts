import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { ADMIN_SHOPPING_ERROR, json, readSession } from "@/lib/server/auth";

const { wishlistItems, products } = schema;
const body = z.object({ productId: z.string().uuid() });

// Returns product ids only; the page joins them with catalog.json so prices stay live.
export async function GET(req: Request) {
  const s = await readSession(req);
  if (!s) return json({ error: "Not signed in" }, 401);
  if (s.role === "admin") return json({ productIds: [] });
  const rows = await getDb().select({ productId: wishlistItems.productId }).from(wishlistItems).where(eq(wishlistItems.userId, s.sub)).orderBy(desc(wishlistItems.createdAt));
  return json({ productIds: rows.map((r) => r.productId) });
}

export async function POST(req: Request) {
  const s = await readSession(req);
  if (!s) return json({ error: "Sign in to save items" }, 401);
  if (s.role === "admin") return json({ error: ADMIN_SHOPPING_ERROR }, 403);
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "productId required" }, 400);
  const db = getDb();
  const [p] = await db.select({ id: products.id }).from(products).where(eq(products.id, parsed.data.productId)).limit(1);
  if (!p) return json({ error: "Product not found" }, 404);
  await db.insert(wishlistItems).values({ userId: s.sub, productId: p.id }).onConflictDoNothing();
  return json({ ok: true }, 201);
}

export async function DELETE(req: Request) {
  const s = await readSession(req);
  if (!s) return json({ error: "Not signed in" }, 401);
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "productId required" }, 400);
  await getDb().delete(wishlistItems).where(and(eq(wishlistItems.userId, s.sub), eq(wishlistItems.productId, parsed.data.productId)));
  return json({ ok: true });
}
