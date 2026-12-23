import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LiveOffer } from "@/components/LiveOffer";
import { ProductCard } from "@/components/ProductCard";
import { ProductImage } from "@/components/ProductImage";
import { Reviews } from "@/components/Reviews";
import { Stars } from "@/components/Stars";
import { WishlistButton } from "@/components/WishlistButton";
import { site } from "@/config/site";
import { getProductBySlug, getProducts } from "@/lib/catalog";
import { Pick, T } from "@/lib/i18n";

// Pages added after the last build are created on first visit, and refreshed every 5 minutes.
export const revalidate = 300;

export async function generateStaticParams() {
  return (await getProducts()).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = await getProductBySlug(slug);
  if (!p) return {};
  const description = p.seoDescription ?? p.shortDescription ?? undefined;
  return {
    title: p.seoTitle ?? p.name,
    description,
    alternates: { canonical: `/product/${p.slug}` },
    openGraph: { title: p.name, description, images: p.image ? [p.image] : undefined, type: "website" },
  };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = await getProductBySlug(slug);
  if (!p) notFound();
  const related = (await getProducts()).filter((x) => x.categorySlug === p.categorySlug && x.id !== p.id).slice(0, 4);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    description: p.shortDescription ?? p.description ?? undefined,
    sku: p.sku ?? undefined,
    image: p.images.length ? p.images : undefined,
    ...(p.ratingCount ? { aggregateRating: { "@type": "AggregateRating", ratingValue: p.ratingAvg, reviewCount: p.ratingCount } } : {}),
    offers: {
      "@type": "Offer",
      url: `${site.url}/product/${p.slug}`,
      priceCurrency: site.currency,
      price: p.price,
      availability: p.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    },
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <nav className="text-sm text-slate-500">
        <Link href="/" className="hover:text-brand"><T en="Home" bn="হোম" /></Link>
        {p.categorySlug && <> / <Link href={`/category/${p.categorySlug}`} className="hover:text-brand"><Pick en={p.categoryName} bn={p.categoryNameBn} /></Link></>} / <Pick en={p.name} bn={p.nameBn} />
      </nav>
      <div className="mt-4 grid gap-8 md:grid-cols-2">
        <div>
          <div className="relative aspect-square overflow-hidden rounded-xl border border-slate-200 bg-soft">
            <ProductImage src={p.image} name={p.name} nameBn={p.nameBn} priority sizes="(min-width:768px) 50vw, 100vw" />
          </div>
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-900"><Pick en={p.name} bn={p.nameBn} /></h1>
          {p.ratingCount ? <div className="mt-2"><Stars value={p.ratingAvg ?? 0} count={p.ratingCount} size={16} /></div> : null}
          {p.shortDescription && <p className="mt-2 text-slate-600"><Pick en={p.shortDescription} bn={p.shortDescriptionBn} /></p>}
          <div className="mt-5"><LiveOffer initial={{ id: p.id, slug: p.slug, name: p.name, nameBn: p.nameBn, image: p.image, price: p.price, compareAtPrice: p.compareAtPrice, stock: p.stock, variantLabel: p.variantLabel, variantLabelBn: p.variantLabelBn, variants: p.variants }} /></div>
          <div className="mt-4"><WishlistButton productId={p.id} /></div>
          {p.description && (
            <div className="mt-8">
              <h2 className="font-semibold text-brand"><T en="Description" bn="বিবরণ" /></h2>
              <p className="mt-2 whitespace-pre-line text-slate-700"><Pick en={p.description} bn={p.descriptionBn} /></p>
            </div>
          )}
        </div>
      </div>
      <Reviews productId={p.id} />
      {related.length > 0 && (
        <section className="mt-14">
          <h2 className="mb-4 text-xl font-bold text-brand"><T en="You may also like" bn="আপনার পছন্দ হতে পারে" /></h2>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">{related.map((r) => <ProductCard key={r.id} product={r} />)}</div>
        </section>
      )}
    </div>
  );
}
