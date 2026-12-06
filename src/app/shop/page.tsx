import type { Metadata } from "next";
import { Suspense } from "react";
import { ShopClient } from "@/components/ShopClient";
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
      <ShopClient initial={initial} />
    </Suspense>
  );
}
