import { and, asc, desc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { defaultDelivery, type DeliverySettings } from "./delivery";
import type { CatalogCategory, CatalogProduct, CatalogSnapshot } from "./catalog-types";

const { products, categories, siteSettings } = schema;

export type ProductDetail = CatalogProduct & {
  description: string | null;
  images: string[];
  sku: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  categoryName: string | null;
};

export async function getCategories(): Promise<CatalogCategory[]> {
  const rows = await getDb()
    .select()
    .from(categories)
    .where(eq(categories.isActive, true))
    .orderBy(asc(categories.sortOrder), asc(categories.name));
  return rows.map((c) => ({ slug: c.slug, name: c.name, description: c.description, imageUrl: c.imageUrl }));
}

export async function getProducts(): Promise<CatalogProduct[]> {
  const rows = await getDb()
    .select({ p: products, categorySlug: categories.slug })
    .from(products)
    .leftJoin(categories, eq(products.categoryId, categories.id))
    .where(eq(products.isActive, true))
    .orderBy(desc(products.createdAt));
  return rows.map(({ p, categorySlug }) => ({
    id: p.id,
    slug: p.slug,
    name: p.name,
    shortDescription: p.shortDescription,
    categorySlug,
    price: p.price,
    compareAtPrice: p.compareAtPrice,
    stock: p.stock,
    image: p.images[0] ?? null,
    isFeatured: p.isFeatured,
    tags: p.tags,
    createdAt: p.createdAt.toISOString(),
  }));
}

export async function getProductBySlug(slug: string): Promise<ProductDetail | null> {
  const [row] = await getDb()
    .select({ p: products, categorySlug: categories.slug, categoryName: categories.name })
    .from(products)
    .leftJoin(categories, eq(products.categoryId, categories.id))
    .where(and(eq(products.slug, slug), eq(products.isActive, true)))
    .limit(1);
  if (!row) return null;
  const { p } = row;
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    shortDescription: p.shortDescription,
    description: p.description,
    categorySlug: row.categorySlug,
    categoryName: row.categoryName,
    price: p.price,
    compareAtPrice: p.compareAtPrice,
    stock: p.stock,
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

export async function buildSnapshot(): Promise<CatalogSnapshot> {
  const [cats, prods, delivery] = await Promise.all([getCategories(), getProducts(), getDeliverySettings()]);
  return { generatedAt: new Date().toISOString(), delivery, categories: cats, products: prods };
}
