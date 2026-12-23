import { asc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { json, requireAdmin } from "@/lib/server/auth";
import { refreshCatalog } from "@/lib/server/publish";
import { slugify } from "@/lib/format";
import { categorySchema, firstIssue } from "@/lib/server/validation";

const { categories } = schema;

export async function GET(req: Request) {
  const a = await requireAdmin(req, ["categories.manage", "products.manage"]);
  if (a instanceof Response) return a;
  return json({ categories: await getDb().select().from(categories).orderBy(asc(categories.sortOrder), asc(categories.name)) });
}

export async function POST(req: Request) {
  const a = await requireAdmin(req, "categories.manage");
  if (a instanceof Response) return a;
  const parsed = categorySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: firstIssue(parsed.error) }, 400);
  const d = parsed.data;
  const slug = d.slug || slugify(d.name);
  const db = getDb();
  const [dupe] = await db.select({ id: categories.id }).from(categories).where(eq(categories.slug, slug)).limit(1);
  if (dupe) return json({ error: "Another category already uses this URL slug" }, 409);
  const [row] = await db.insert(categories).values({ ...d, slug }).returning();
  return json({ category: row, catalog: await refreshCatalog(), needsPublish: true }, 201);
}
