import { desc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { json, requireAdmin } from "@/lib/server/auth";
import { couponSchema, firstIssue } from "@/lib/server/validation";

const { coupons } = schema;

export async function GET(req: Request) {
  const a = await requireAdmin(req, "coupons.manage");
  if (a instanceof Response) return a;
  return json({ coupons: await getDb().select().from(coupons).orderBy(desc(coupons.createdAt)) });
}

export async function POST(req: Request) {
  const a = await requireAdmin(req, "coupons.manage");
  if (a instanceof Response) return a;
  const parsed = couponSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: firstIssue(parsed.error) }, 400);
  const d = parsed.data;
  const db = getDb();
  const [dupe] = await db.select({ id: coupons.id }).from(coupons).where(eq(coupons.code, d.code)).limit(1);
  if (dupe) return json({ error: "A coupon with this code already exists" }, 409);
  const [row] = await db.insert(coupons).values({ ...d, maxDiscount: d.maxDiscount ?? null, maxUses: d.maxUses ?? null, expiresAt: d.expiresAt ? new Date(d.expiresAt) : null }).returning();
  return json({ coupon: row }, 201);
}
