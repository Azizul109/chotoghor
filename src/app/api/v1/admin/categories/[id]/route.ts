import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { json, requireAdmin } from "@/lib/server/auth";
import { refreshCatalog } from "@/lib/server/publish";
import { slugify } from "@/lib/format";
import { categorySchema, firstIssue } from "@/lib/server/validation";

const { categories } = schema;
type Ctx = { params: Promise<{ id: string }> };

export async function PUT(req: Request, { params }: Ctx) {
  const a = await requireAdmin(req, "categories.manage");
  if (a instanceof Response) return a;
  const { id } = await params;
  const parsed = categorySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: firstIssue(parsed.error) }, 400);
  const d = parsed.data;
  const db = getDb();
  const [existing] = await db.select().from(categories).where(eq(categories.id, id)).limit(1);
  if (!existing) return json({ error: "Not found" }, 404);
  const slug = d.slug || existing.slug || slugify(d.name);
  if (slug !== existing.slug) {
    const [dupe] = await db.select({ id: categories.id }).from(categories).where(eq(categories.slug, slug)).limit(1);
    if (dupe) return json({ error: "Another category already uses this URL slug" }, 409);
  }
  const [row] = await db.update(categories).set({ ...d, slug }).where(eq(categories.id, id)).returning();
  return json({ category: row, catalog: await refreshCatalog(), needsPublish: true });
}

export async function DELETE(req: Request, { params }: Ctx) {
  const a = await requireAdmin(req, "categories.manage");
  if (a instanceof Response) return a;
  const { id } = await params;
  const db = getDb();
  const [row] = await db.delete(categories).where(eq(categories.id, id)).returning({ id: categories.id });
  if (!row) return json({ error: "Not found" }, 404);
  return json({ ok: true, catalog: await refreshCatalog(), needsPublish: true });
}
