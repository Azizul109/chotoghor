import Link from "next/link";
import { site } from "@/config/site";
import { getCategories } from "@/lib/catalog";
import { AccountMenu } from "./AccountMenu";
import { Logo } from "./Logo";
import { CartButton } from "./CartButton";
import { CategoryNav } from "./CategoryNav";
import { TruckIcon } from "./Icons";
import { MobileMenu } from "./MobileMenu";
import { SearchBox } from "./SearchBox";

let memo: Promise<{ slug: string; name: string }[]> | null = null;
// Categories come from the database; in production builds fetch them once instead of once per page.
function categories() {
  const load = () => getCategories().then((c) => c.map(({ slug, name }) => ({ slug, name }))).catch(() => []);
  if (process.env.NODE_ENV !== "production") return load();
  return (memo ??= load());
}

export async function Header() {
  const cats = await categories();
  return (
    <header className="sticky top-0 z-40 bg-white shadow-sm print:hidden">
      <div className="bg-brand text-xs text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-center gap-2 px-4 py-1.5 sm:justify-start">
          <TruckIcon /> <span>Delivery across Bangladesh<span className="hidden sm:inline"> · Cash on delivery available</span></span>
          {site.phone && <a href={`tel:${site.phone}`} className="ml-auto hidden font-medium hover:underline sm:inline">Hotline {site.phone}{site.hours ? ` · ${site.hours}` : ""}</a>}
        </div>
      </div>

      <div className="relative border-b border-slate-200">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
          <MobileMenu categories={cats} />
          <Link href="/" aria-label={`${site.name} home`} className="shrink-0"><Logo size={38} /></Link>
          <SearchBox className="mx-4 hidden flex-1 md:block" />
          <div className="ml-auto flex items-center gap-1 md:ml-0">
            <Link href="/order" className="hidden rounded-full px-3 py-2 text-sm font-medium text-slate-700 hover:bg-soft hover:text-brand sm:block">Track order</Link>
            <AccountMenu />
            <CartButton />
          </div>
        </div>
        <div className="px-4 pb-3 md:hidden"><SearchBox /></div>
      </div>

      <div className="border-b border-slate-200 bg-white"><CategoryNav categories={cats} /></div>
    </header>
  );
}
