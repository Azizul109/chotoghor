import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { json, requireAdmin } from "@/lib/server/auth";
import { refreshCatalog } from "@/lib/server/publish";
import { deleteImages } from "@/lib/server/storage";
import { slugify } from "@/lib/format";
import { firstIssue, productSchema } from "@/lib/server/validation";

const { products } = schema;
type Ctx = { params: Promise<{ id: string }> };

export async function GET(req: Request, { params }: Ctx) {
  const a = await requireAdmin(req);
  if (a instanceof Response) return a;
  const { id } = await params;
  const [row] = await getDb().select().from(products).where(eq(products.id, id)).limit(1);
  return row ? json({ product: row }) : json({ error: "Not found" }, 404);
}

export async function PUT(req: Request, { params }: Ctx) {
  const a = await requireAdmin(req);
  if (a instanceof Response) return a;
  const { id } = await params;
  const parsed = productSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: firstIssue(parsed.error) }, 400);
  const d = parsed.data;

  const db = getDb();
  const [existing] = await db.select().from(products).where(eq(products.id, id)).limit(1);
  if (!existing) return json({ error: "Not found" }, 404);

  const slug = d.slug || existing.slug || slugify(d.name);
  if (slug !== existing.slug) {
    const [dupe] = await db.select({ id: products.id }).from(products).where(eq(products.slug, slug)).limit(1);
    if (dupe) return json({ error: "Another product already uses this URL slug" }, 409);
  }
  const [row] = await db.update(products).set({ ...d, slug, compareAtPrice: d.compareAtPrice ?? null, updatedAt: new Date() }).where(eq(products.id, id)).returning();

  const removed = existing.images.filter((u) => !d.images.includes(u));
  if (removed.length) await deleteImages(removed).catch(() => {});
  const catalog = await refreshCatalog();
  // A new/changed slug, name or description needs a site rebuild; price and stock do not.
  const needsPublish = slug !== existing.slug || d.name !== existing.name || d.isActive !== existing.isActive || d.description !== existing.description;
  return json({ product: row, catalog, needsPublish });
}

export async function DELETE(req: Request, { params }: Ctx) {
  const a = await requireAdmin(req);
  if (a instanceof Response) return a;
  const { id } = await params;
  const db = getDb();
  const [existing] = await db.select().from(products).where(eq(products.id, id)).limit(1);
  if (!existing) return json({ error: "Not found" }, 404);
  await db.delete(products).where(eq(products.id, id));
  if (existing.images.length) await deleteImages(existing.images).catch(() => {});
  const catalog = await refreshCatalog();
  return json({ ok: true, catalog, needsPublish: true });
}
