import { site } from "@/config/site";

export function formatPrice(amount: number): string {
  return `${site.currencySymbol}${new Intl.NumberFormat("en-IN").format(amount)}`;
}

export function discountPercent(price: number, compareAt?: number | null): number {
  if (!compareAt || compareAt <= price) return 0;
  return Math.round(((compareAt - price) / compareAt) * 100);
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
