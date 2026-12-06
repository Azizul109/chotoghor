import { asc, eq, inArray, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";

const { productVariants, products } = schema;

type Input = { id?: string; label: string; sku?: string | null; price?: number | null; stock: number; isActive: boolean };

export const variantsOf = (productId: string) =>
  getDb().select().from(productVariants).where(eq(productVariants.productId, productId)).orderBy(asc(productVariants.sortOrder), asc(productVariants.label));

/**
 * Replaces a product's options with the submitted list (keeps ids so old orders still link),
 * then makes products.stock equal the total of the active options.
 */
export async function saveVariants(productId: string, list: Input[]) {
  const db = getDb();
  const existing = await db.select({ id: productVariants.id }).from(productVariants).where(eq(productVariants.productId, productId));
  const known = new Set(existing.map((e) => e.id));
  const keep: string[] = [];
  let order = 0;
  for (const v of list) {
    const values = { label: v.label, sku: v.sku ?? null, price: v.price ?? null, stock: v.stock, isActive: v.isActive, sortOrder: order++ };
    if (v.id && known.has(v.id)) {
      await db.update(productVariants).set(values).where(eq(productVariants.id, v.id));
      keep.push(v.id);
    } else {
      const [row] = await db.insert(productVariants).values({ ...values, productId }).returning({ id: productVariants.id });
      keep.push(row.id);
    }
  }
  const gone = existing.map((e) => e.id).filter((id) => !keep.includes(id));
  if (gone.length) await db.delete(productVariants).where(inArray(productVariants.id, gone));
  if (keep.length) {
    await db.update(products).set({ stock: sql`(select coalesce(sum(stock), 0)::int from product_variants where product_id = ${productId} and is_active)` }).where(eq(products.id, productId));
  }
}
