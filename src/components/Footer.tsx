import Link from "next/link";
import { site } from "@/config/site";
import { ContactLines } from "./ContactLines";

const col = "mt-2 space-y-1";

export function Footer() {
  return (
    <footer className="mt-16 border-t border-slate-200 bg-soft print:hidden">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 text-sm text-slate-600 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="text-lg font-bold text-brand">{site.name}</p>
          <p className="mt-2 max-w-xs">{site.tagline}.</p>
          <div className="mt-4 text-slate-700 [&_a]:font-medium [&_a]:text-accent [&_a:hover]:underline"><ContactLines /></div>
        </div>
        <div>
          <p className="font-semibold text-slate-800">Shop</p>
          <ul className={col}>
            <li><Link href="/shop" className="hover:text-brand">All products</Link></li>
            <li><Link href="/category/baby-footwear" className="hover:text-brand">Baby Footwear</Link></li>
            <li><Link href="/category/baby-clothing" className="hover:text-brand">Baby Clothing</Link></li>
            <li><Link href="/category/baby-gear" className="hover:text-brand">Baby Gear</Link></li>
            <li><Link href="/category/home-decor" className="hover:text-brand">Home Decor</Link></li>
          </ul>
        </div>
        <div>
          <p className="font-semibold text-slate-800">Help</p>
          <ul className={col}>
            <li><Link href="/order" className="hover:text-brand">Track order</Link></li>
            <li><Link href="/shipping" className="hover:text-brand">Shipping &amp; delivery</Link></li>
            <li><Link href="/returns" className="hover:text-brand">Returns &amp; refunds</Link></li>
            <li><Link href="/payment-methods" className="hover:text-brand">Payment methods</Link></li>
            <li><Link href="/contact" className="hover:text-brand">Contact us</Link></li>
          </ul>
        </div>
        <div>
          <p className="font-semibold text-slate-800">Company</p>
          <ul className={col}>
            <li><Link href="/about" className="hover:text-brand">About us</Link></li>
            <li><Link href="/terms" className="hover:text-brand">Terms &amp; conditions</Link></li>
            <li><Link href="/privacy" className="hover:text-brand">Privacy policy</Link></li>
            <li><Link href="/account" className="hover:text-brand">My account</Link></li>
          </ul>
          <p className="mt-4 font-semibold text-slate-800">We accept</p>
          <p className="mt-1">Cash on delivery. Card and mobile banking coming soon.</p>
        </div>
      </div>
      <p className="border-t border-slate-200 py-4 text-center text-xs text-slate-500">&copy; {new Date().getFullYear()} {site.name}. All rights reserved.</p>
    </footer>
  );
}
