import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { json, requireAdmin } from "@/lib/server/auth";
import { firstIssue } from "@/lib/server/validation";

const { coupons } = schema;
const patch = z.object({ isActive: z.boolean() });

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const a = await requireAdmin(req, "coupons.manage");
  if (a instanceof Response) return a;
  const { id } = await params;
  const parsed = patch.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: firstIssue(parsed.error) }, 400);
  const [row] = await getDb().update(coupons).set({ isActive: parsed.data.isActive }).where(eq(coupons.id, id)).returning();
  return row ? json({ coupon: row }) : json({ error: "Coupon not found" }, 404);
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const a = await requireAdmin(req, "coupons.manage");
  if (a instanceof Response) return a;
  const { id } = await params;
  const [row] = await getDb().delete(coupons).where(eq(coupons.id, id)).returning({ id: coupons.id });
  return row ? json({ ok: true }) : json({ error: "Coupon not found" }, 404);
}
