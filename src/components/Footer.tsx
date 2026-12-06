import Link from "next/link";
import { site } from "@/config/site";

export function Footer() {
  return (
    <footer className="mt-16 border-t border-slate-200 bg-soft print:hidden">
      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-10 text-sm text-slate-600 sm:grid-cols-3">
        <div>
          <p className="text-lg font-bold text-brand">{site.name}</p>
          <p className="mt-2 max-w-xs">{site.tagline}.</p>
        </div>
        <div>
          <p className="font-semibold text-slate-800">Shop</p>
          <ul className="mt-2 space-y-1">
            <li><Link href="/shop" className="hover:text-brand">All products</Link></li>
            <li><Link href="/category/home-decor" className="hover:text-brand">Home Decor</Link></li>
            <li><Link href="/category/baby-kids" className="hover:text-brand">Baby &amp; Kids</Link></li>
          </ul>
        </div>
        <div>
          <p className="font-semibold text-slate-800">Delivery</p>
          <p className="mt-2">Cash on delivery and online payment (coming soon). Delivery across Bangladesh.</p>
        </div>
      </div>
      <p className="border-t border-slate-200 py-4 text-center text-xs text-slate-500">&copy; {new Date().getFullYear()} {site.name}. All rights reserved.</p>
    </footer>
  );
}
