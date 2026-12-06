import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductCard } from "@/components/ProductCard";
import { getCategories, getProducts } from "@/lib/catalog";

export const dynamicParams = false;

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
  const [cats, products] = await Promise.all([getCategories(), getProducts()]);
  const cat = cats.find((c) => c.slug === slug);
  if (!cat) notFound();
  const list = products.filter((p) => p.categorySlug === slug);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <nav className="text-sm text-slate-500"><Link href="/" className="hover:text-brand">Home</Link> / {cat.name}</nav>
      <h1 className="mt-2 text-2xl font-bold text-brand">{cat.name}</h1>
      {cat.description && <p className="mt-1 text-slate-600">{cat.description}</p>}
      {list.length === 0 ? (
        <p className="mt-8 text-slate-500">No products in this category yet.</p>
      ) : (
        <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">{list.map((p) => <ProductCard key={p.id} product={p} />)}</div>
      )}
    </div>
  );
}
