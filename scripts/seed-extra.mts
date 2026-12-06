// Adds the extra sample products and uploads their photos to Supabase Storage.
//   IMAGE_DIR=<folder with <slug>_0.webp, <slug>_1.webp ...> npm run seed:extra
// Safe to re-run: products are upserted by slug and an existing image list is kept.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { createClient } from "@supabase/supabase-js";
import { eq } from "drizzle-orm";
import { getDb, schema } from "../src/db/index.ts";
import { saveVariants } from "../src/lib/server/variants.ts";
import { extraCategories, extraProducts } from "./data/extra-products.ts";

const dir = process.env.IMAGE_DIR;
const origin = new URL(process.env.SUPABASE_URL!).origin;
const bucket = process.env.SUPABASE_BUCKET ?? "product-images";
const sb = createClient(origin, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });
const db = getDb();
const { categories, products } = schema;

for (const c of extraCategories) {
  await db.insert(categories).values(c).onConflictDoUpdate({ target: categories.slug, set: { name: c.name, description: c.description, sortOrder: c.sortOrder } });
}
const idBySlug = new Map((await db.select().from(categories)).map((c) => [c.slug, c.id]));
const files = dir ? readdirSync(dir) : [];

for (const p of extraProducts) {
  const [existing] = await db.select({ images: products.images }).from(products).where(eq(products.slug, p.slug)).limit(1);
  let images = existing?.images ?? [];
  if (images.length === 0) {
    for (const f of files.filter((f) => f.startsWith(`${p.slug}_`) && f.endsWith(".webp")).sort()) {
      const path = `products/${new Date().getUTCFullYear()}/${crypto.randomUUID()}.webp`;
      const { error } = await sb.storage.from(bucket).upload(path, readFileSync(join(dir!, f)), { contentType: "image/webp" });
      if (error) throw new Error(`${f}: ${error.message}`);
      images.push(`${origin}/storage/v1/object/public/${bucket}/${path}`);
    }
  }
  const row = {
    slug: p.slug, name: p.name, categoryId: idBySlug.get(p.cat)!, price: p.price, compareAtPrice: p.compare, stock: p.stock,
    isFeatured: p.featured, shortDescription: p.short, description: p.desc, tags: p.tags, sku: p.slug.toUpperCase().slice(0, 24), images,
  };
  await db.insert(products).values(row).onConflictDoUpdate({ target: products.slug, set: { ...row, images, updatedAt: new Date() } });
  const [saved] = await db.select({ id: products.id }).from(products).where(eq(products.slug, p.slug)).limit(1);
  if (p.variants?.length) {
    const have = await db.select({ id: schema.productVariants.id }).from(schema.productVariants).where(eq(schema.productVariants.productId, saved.id)).limit(1);
    if (!have.length) {
      await db.update(products).set({ variantLabel: p.variantLabel ?? null }).where(eq(products.id, saved.id));
      await saveVariants(saved.id, p.variants.map((v) => ({ label: v.label, sku: null, price: v.price ?? null, stock: v.stock, isActive: true })));
    }
  }
  console.log(`${p.slug}: ${images.length} image(s)${p.variants?.length ? `, ${p.variants.length} options` : ""}`);
}
console.log("done - now run: npm run catalog (and Publish in admin)");
