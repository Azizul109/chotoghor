import Link from "next/link";
import { ProductCard } from "@/components/ProductCard";
import { TrustStrip } from "@/components/TrustStrip";
import { site } from "@/config/site";
import { getCategories, getProducts } from "@/lib/catalog";

export default async function Home() {
  const [categories, products] = await Promise.all([getCategories(), getProducts()]);
  const featured = products.filter((p) => p.isFeatured).slice(0, 8);
  const latest = products.slice(0, 8);

  return (
    <>
      <section className="bg-gradient-to-br from-brand to-brand-600 text-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:py-24">
          <h1 className="max-w-2xl text-3xl font-bold leading-tight sm:text-5xl">{site.tagline}</h1>
          <p className="mt-4 max-w-xl text-white/80">Pretty things for your home and everything your baby needs, at honest prices.</p>
          <Link href="/shop" className="mt-8 inline-block rounded-full bg-accent px-6 py-3 font-semibold text-white hover:opacity-90">Shop now</Link>
        </div>
      </section>

      <TrustStrip />

      <section className="mx-auto max-w-6xl px-4 py-10">
        <h2 className="mb-4 text-xl font-bold text-brand">Shop by category</h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {categories.map((c) => (
            <Link key={c.slug} href={`/category/${c.slug}`} className="rounded-xl border border-slate-200 bg-soft p-5 text-center font-medium hover:border-brand hover:text-brand">
              {c.name}
            </Link>
          ))}
        </div>
      </section>

      {featured.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 py-6">
          <h2 className="mb-4 text-xl font-bold text-brand">Featured</h2>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">{featured.map((p) => <ProductCard key={p.id} product={p} />)}</div>
        </section>
      )}

      <section className="mx-auto max-w-6xl px-4 py-6">
        <div className="mb-4 flex items-end justify-between">
          <h2 className="text-xl font-bold text-brand">New arrivals</h2>
          <Link href="/shop" className="text-sm font-medium text-accent hover:underline">View all</Link>
        </div>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">{latest.map((p) => <ProductCard key={p.id} product={p} />)}</div>
      </section>
    </>
  );
}
