import { desc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { json, requireAdmin } from "@/lib/server/auth";
import { refreshCatalog } from "@/lib/server/publish";
import { slugify } from "@/lib/format";
import { firstIssue, productSchema } from "@/lib/server/validation";
import { saveVariants } from "@/lib/server/variants";

const { products } = schema;

export async function GET(req: Request) {
  const a = await requireAdmin(req, "products.manage");
  if (a instanceof Response) return a;
  const rows = await getDb().select().from(products).orderBy(desc(products.createdAt));
  return json({ products: rows });
}

export async function POST(req: Request) {
  const a = await requireAdmin(req, "products.manage");
  if (a instanceof Response) return a;
  const parsed = productSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: firstIssue(parsed.error) }, 400);
  const d = parsed.data;
  const slug = d.slug || slugify(d.name);
  if (!slug) return json({ error: "Could not build a URL slug from the name" }, 400);

  const db = getDb();
  const [dupe] = await db.select({ id: products.id }).from(products).where(eq(products.slug, slug)).limit(1);
  if (dupe) return json({ error: "Another product already uses this URL slug" }, 409);

  const { variants, ...fields } = d;
  const [row] = await db.insert(products).values({ ...fields, slug, compareAtPrice: d.compareAtPrice ?? null }).returning();
  await saveVariants(row.id, variants);
  const catalog = await refreshCatalog();
  return json({ product: row, catalog, needsPublish: true }, 201);
}
