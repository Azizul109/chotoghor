import Link from "next/link";
import { ProductCard } from "@/components/ProductCard";
import { TrustStrip } from "@/components/TrustStrip";
import { site } from "@/config/site";
import { getCategories, getProducts } from "@/lib/catalog";
import { Pick, T } from "@/lib/i18n";

export default async function Home() {
  const [categories, products] = await Promise.all([getCategories(), getProducts()]);
  const featured = products.filter((p) => p.isFeatured).slice(0, 8);
  const latest = products.slice(0, 8);

  return (
    <>
      <section className="bg-gradient-to-br from-brand to-brand-600 text-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:py-24">
          <h1 className="max-w-2xl text-3xl font-bold leading-tight sm:text-5xl"><T en={site.tagline} bn="বাংলাদেশজুড়ে হোম ডেকর, লাইফস্টাইল ও বাচ্চার প্রয়োজনীয় সব পণ্য, হোম ডেলিভারিতে" /></h1>
          <p className="mt-4 max-w-xl text-white/80"><T en="Pretty things for your home and everything your baby needs, at honest prices." bn="ঘর সাজানোর সুন্দর জিনিস আর আপনার বাচ্চার সব দরকারি পণ্য, ন্যায্য দামে।" /></p>
          <Link href="/shop" className="mt-8 inline-block rounded-full bg-accent px-6 py-3 font-semibold text-white hover:opacity-90"><T en="Shop now" bn="এখনই কিনুন" /></Link>
        </div>
      </section>

      <TrustStrip />

      <section className="mx-auto max-w-6xl px-4 py-10">
        <h2 className="mb-4 text-xl font-bold text-brand"><T en="Shop by category" bn="ক্যাটাগরি অনুযায়ী কিনুন" /></h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {categories.map((c) => (
            <Link key={c.slug} href={`/category/${c.slug}`} className="rounded-xl border border-slate-200 bg-soft p-5 text-center font-medium hover:border-brand hover:text-brand">
              <Pick en={c.name} bn={c.nameBn} />
            </Link>
          ))}
        </div>
      </section>

      {featured.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 py-6">
          <h2 className="mb-4 text-xl font-bold text-brand"><T en="Featured" bn="বাছাই করা পণ্য" /></h2>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">{featured.map((p) => <ProductCard key={p.id} product={p} />)}</div>
        </section>
      )}

      <section className="mx-auto max-w-6xl px-4 py-6">
        <div className="mb-4 flex items-end justify-between">
          <h2 className="text-xl font-bold text-brand"><T en="New arrivals" bn="নতুন পণ্য" /></h2>
          <Link href="/shop" className="text-sm font-medium text-accent hover:underline"><T en="View all" bn="সব দেখুন" /></Link>
        </div>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">{latest.map((p) => <ProductCard key={p.id} product={p} />)}</div>
      </section>
    </>
  );
}
