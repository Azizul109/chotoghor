import type { Metadata } from "next";
import { Suspense } from "react";
import { ProductBrowser } from "@/components/ProductBrowser";
import { T } from "@/lib/i18n";
import { buildSnapshot } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Shop all products",
  description: "Browse home decor, lifestyle and baby products.",
  alternates: { canonical: "/shop" },
};

export default async function ShopPage() {
  const initial = await buildSnapshot();
  return (
    <Suspense>
      <ProductBrowser initial={initial} title={<T en="All products" bn="সব পণ্য" />} />
    </Suspense>
  );
}
