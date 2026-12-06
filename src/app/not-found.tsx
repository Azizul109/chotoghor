import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="text-3xl font-bold text-brand">Page not found</h1>
      <p className="mt-2 text-slate-600">The page you are looking for does not exist.</p>
      <Link href="/shop" className="mt-6 inline-block rounded-full bg-brand px-6 py-3 font-semibold text-white">Continue shopping</Link>
    </div>
  );
}
