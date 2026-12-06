import type { MetadataRoute } from "next";
import { site } from "@/config/site";
import { getCategories, getProducts } from "@/lib/catalog";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [cats, prods] = await Promise.all([getCategories(), getProducts()]);
  return [
    { url: site.url, changeFrequency: "daily", priority: 1 },
    { url: `${site.url}/shop`, changeFrequency: "daily", priority: 0.9 },
    ...["about", "contact", "shipping", "returns", "payment-methods", "terms", "privacy"].map((p) => ({ url: `${site.url}/${p}`, changeFrequency: "monthly" as const, priority: 0.3 })),
    ...cats.map((c) => ({ url: `${site.url}/category/${c.slug}`, changeFrequency: "weekly" as const, priority: 0.8 })),
    ...prods.map((p) => ({ url: `${site.url}/product/${p.slug}`, changeFrequency: "weekly" as const, priority: 0.7 })),
  ];
}
