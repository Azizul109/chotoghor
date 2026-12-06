import { and, asc, desc, eq, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { defaultDelivery, type DeliverySettings } from "./delivery";
import type { CatalogCategory, CatalogProduct, CatalogSnapshot, CatalogVariant } from "./catalog-types";

const { products, categories, siteSettings, reviews, productVariants } = schema;

async function variantMap(): Promise<Map<string, CatalogVariant[]>> {
  const rows = await getDb().select().from(productVariants).where(eq(productVariants.isActive, true)).orderBy(asc(productVariants.sortOrder), asc(productVariants.label));
  const m = new Map<string, CatalogVariant[]>();
  for (const v of rows) m.set(v.productId, [...(m.get(v.productId) ?? []), { id: v.id, label: v.label, price: v.price ?? -1, stock: v.stock }]);
  return m;
}

/** Variants priced "same as product" get the product price filled in. */
function withPrices(vs: CatalogVariant[] | undefined, productPrice: number): CatalogVariant[] | undefined {
  return vs?.map((v) => ({ ...v, price: v.price < 0 ? productPrice : v.price }));
}

async function ratingMap(): Promise<Map<string, { avg: number; count: number }>> {
  const rows = await getDb()
    .select({ productId: reviews.productId, avg: sql<number>`round(avg(${reviews.rating})::numeric, 1)::float`, count: sql<number>`count(*)::int` })
    .from(reviews)
    .where(eq(reviews.status, "approved"))
    .groupBy(reviews.productId);
  return new Map(rows.map((r) => [r.productId, { avg: r.avg, count: r.count }]));
}

export type ProductDetail = CatalogProduct & {
  description: string | null;
  images: string[];
  sku: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  categoryName: string | null;
  categoryNameBn: string | null;
  descriptionBn: string | null;
};

export async function getCategories(): Promise<CatalogCategory[]> {
  const rows = await getDb()
    .select()
    .from(categories)
    .where(eq(categories.isActive, true))
    .orderBy(asc(categories.sortOrder), asc(categories.name));
  return rows.map((c) => ({ slug: c.slug, name: c.name, nameBn: c.nameBn, description: c.description, descriptionBn: c.descriptionBn, imageUrl: c.imageUrl }));
}

export async function getProducts(): Promise<CatalogProduct[]> {
  const rows = await getDb()
    .select({ p: products, categorySlug: categories.slug })
    .from(products)
    .leftJoin(categories, eq(products.categoryId, categories.id))
    .where(eq(products.isActive, true))
    .orderBy(desc(products.createdAt));
  const [ratings, variants] = await Promise.all([ratingMap(), variantMap()]);
  return rows.map(({ p, categorySlug }) => {
    const vs = withPrices(variants.get(p.id), p.price);
    return {
    variantLabel: vs ? p.variantLabel : undefined,
    variantLabelBn: vs ? p.variantLabelBn : undefined,
    variants: vs,
    ratingAvg: ratings.get(p.id)?.avg,
    ratingCount: ratings.get(p.id)?.count,
    id: p.id,
    slug: p.slug,
    name: p.name,
    nameBn: p.nameBn,
    shortDescription: p.shortDescription,
    shortDescriptionBn: p.shortDescriptionBn,
    categorySlug,
    price: vs ? Math.min(...vs.map((v) => v.price)) : p.price,
    compareAtPrice: p.compareAtPrice,
    stock: vs ? vs.reduce((n, v) => n + v.stock, 0) : p.stock,
    image: p.images[0] ?? null,
    isFeatured: p.isFeatured,
    tags: p.tags,
    createdAt: p.createdAt.toISOString(),
    };
  });
}

export async function getProductBySlug(slug: string): Promise<ProductDetail | null> {
  const [row] = await getDb()
    .select({ p: products, categorySlug: categories.slug, categoryName: categories.name, categoryNameBn: categories.nameBn })
    .from(products)
    .leftJoin(categories, eq(products.categoryId, categories.id))
    .where(and(eq(products.slug, slug), eq(products.isActive, true)))
    .limit(1);
  if (!row) return null;
  const { p } = row;
  const rating = (await ratingMap()).get(p.id);
  const vs = withPrices((await variantMap()).get(p.id), p.price);
  return {
    variantLabel: vs ? p.variantLabel : undefined,
    variantLabelBn: vs ? p.variantLabelBn : undefined,
    variants: vs,
    ratingAvg: rating?.avg,
    ratingCount: rating?.count,
    id: p.id,
    slug: p.slug,
    name: p.name,
    nameBn: p.nameBn,
    shortDescription: p.shortDescription,
    shortDescriptionBn: p.shortDescriptionBn,
    description: p.description,
    descriptionBn: p.descriptionBn,
    categorySlug: row.categorySlug,
    categoryName: row.categoryName,
    categoryNameBn: row.categoryNameBn,
    price: vs ? Math.min(...vs.map((v) => v.price)) : p.price,
    compareAtPrice: p.compareAtPrice,
    stock: vs ? vs.reduce((n, v) => n + v.stock, 0) : p.stock,
    image: p.images[0] ?? null,
    images: p.images,
    sku: p.sku,
    isFeatured: p.isFeatured,
    tags: p.tags,
    seoTitle: p.seoTitle,
    seoDescription: p.seoDescription,
    createdAt: p.createdAt.toISOString(),
  };
}

export async function getDeliverySettings(): Promise<DeliverySettings> {
  const [row] = await getDb().select().from(siteSettings).where(eq(siteSettings.key, "delivery")).limit(1);
  return { ...defaultDelivery, ...((row?.value as Partial<DeliverySettings>) ?? {}) };
}

export type StoreSettings = { ordersPaused: boolean; message: string };
export const defaultStore: StoreSettings = { ordersPaused: false, message: "We are not taking new orders right now. Please check back soon." };

export async function getStoreSettings(): Promise<StoreSettings> {
  const [row] = await getDb().select().from(siteSettings).where(eq(siteSettings.key, "store")).limit(1);
  return { ...defaultStore, ...((row?.value as Partial<StoreSettings>) ?? {}) };
}

export async function buildSnapshot(): Promise<CatalogSnapshot> {
  const [cats, prods, delivery, store] = await Promise.all([getCategories(), getProducts(), getDeliverySettings(), getStoreSettings()]);
  return { generatedAt: new Date().toISOString(), delivery, store, categories: cats, products: prods };
}
