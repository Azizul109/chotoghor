import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { json, requireAdmin } from "@/lib/server/auth";
import { refreshCatalog } from "@/lib/server/publish";

const { reviews } = schema;
const patch = z.object({ status: z.enum(["approved", "rejected", "pending"]) });

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const a = await requireAdmin(req, "reviews.manage");
  if (a instanceof Response) return a;
  const { id } = await params;
  const parsed = patch.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "Invalid status" }, 400);
  const [row] = await getDb().update(reviews).set({ status: parsed.data.status }).where(eq(reviews.id, id)).returning();
  if (!row) return json({ error: "Review not found" }, 404);
  await refreshCatalog(); // star ratings live in the catalog snapshot
  return json({ review: row });
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const a = await requireAdmin(req, "reviews.manage");
  if (a instanceof Response) return a;
  const { id } = await params;
  const [row] = await getDb().delete(reviews).where(eq(reviews.id, id)).returning({ id: reviews.id });
  if (!row) return json({ error: "Review not found" }, 404);
  await refreshCatalog();
  return json({ ok: true });
}
