import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ProductBrowser } from "@/components/ProductBrowser";
import { buildSnapshot, getCategories } from "@/lib/catalog";
import { Pick } from "@/lib/i18n";

// Pages added after the last build are created on first visit, and refreshed every 5 minutes.
export const revalidate = 300;

export async function generateStaticParams() {
  return (await getCategories()).map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const cat = (await getCategories()).find((c) => c.slug === slug);
  if (!cat) return {};
  return { title: cat.name, description: cat.description ?? undefined, alternates: { canonical: `/category/${slug}` } };
}

export default async function CategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const snap = await buildSnapshot();
  const cat = snap.categories.find((c) => c.slug === slug);
  if (!cat) notFound();
  return (
    <Suspense>
      <ProductBrowser initial={snap} fixedCategory={slug} title={<Pick en={cat.name} bn={cat.nameBn} />} intro={cat.description ? <Pick en={cat.description} bn={cat.descriptionBn} /> : null} />
    </Suspense>
  );
}
