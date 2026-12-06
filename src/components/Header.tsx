import Link from "next/link";
import { site } from "@/config/site";
import { AccountLinks } from "./AccountLinks";
import { CartButton } from "./CartButton";

export function Header() {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3">
        <Link href="/" className="text-xl font-bold tracking-tight text-brand">{site.name}</Link>
        <form action="/shop" className="ml-auto hidden flex-1 max-w-md sm:block">
          <input name="q" placeholder="Search products" aria-label="Search products" className="w-full rounded-full border border-slate-300 bg-soft px-4 py-2 text-sm outline-none focus:border-brand" />
        </form>
        <nav className="ml-auto flex items-center gap-4 text-sm font-medium sm:ml-0">
          <Link href="/shop" className="hover:text-brand">Shop</Link>
          <Link href="/order" className="hidden hover:text-brand sm:inline">Track order</Link>
          <Link href="/category/baby-kids" className="hidden hover:text-brand md:inline">Baby</Link>
          <Link href="/category/home-decor" className="hidden hover:text-brand md:inline">Decor</Link>
          <AccountLinks />
          <CartButton />
        </nav>
      </div>
    </header>
  );
}
