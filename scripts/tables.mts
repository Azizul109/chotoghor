import * as schema from "../src/db/schema.ts";

// Parents before children, so a restore satisfies foreign keys.
export const TABLES = [
  ["users", schema.users], ["categories", schema.categories], ["products", schema.products], ["site_settings", schema.siteSettings],
  ["coupons", schema.coupons], ["orders", schema.orders], ["order_items", schema.orderItems], ["order_events", schema.orderEvents],
  ["reviews", schema.reviews], ["wishlist_items", schema.wishlistItems],
] as const;
