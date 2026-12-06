import Link from "next/link";
import { site } from "@/config/site";
import { getCategories } from "@/lib/catalog";
import { AccountMenu } from "./AccountMenu";
import { CartButton } from "./CartButton";
import { CategoryNav } from "./CategoryNav";
import { T, LangSwitch } from "@/lib/i18n";
import { HomeLink } from "./HomeLink";
import { TruckIcon } from "./Icons";
import { MobileMenu } from "./MobileMenu";
import { SearchBox } from "./SearchBox";

let memo: Promise<{ slug: string; name: string; nameBn?: string | null }[]> | null = null;
// Categories come from the database; in production builds fetch them once instead of once per page.
function categories() {
  const load = () => getCategories().then((c) => c.map(({ slug, name, nameBn }) => ({ slug, name, nameBn }))).catch(() => []);
  if (process.env.NODE_ENV !== "production") return load();
  return (memo ??= load());
}

export async function Header() {
  const cats = await categories();
  return (
    <header className="sticky top-0 z-40 bg-white shadow-sm print:hidden">
      <div className="bg-brand text-xs text-white">
        <div className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-1.5">
          <TruckIcon /> <span><T en="Delivery across Bangladesh" bn="সারা বাংলাদেশে ডেলিভারি" /><span className="hidden sm:inline"> · <T en="Cash on delivery available" bn="ক্যাশ অন ডেলিভারি আছে" /></span></span>
          <div className="ml-auto flex items-center gap-3">
            {site.phone && <a href={`tel:${site.phone}`} className="hidden font-medium hover:underline sm:inline"><T en="Hotline" bn="হটলাইন" /> {site.phone}{site.hours ? ` · ${site.hours}` : ""}</a>}
            <LangSwitch />
          </div>
        </div>
      </div>

      <div className="relative border-b border-slate-200">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
          <MobileMenu categories={cats} />
          <HomeLink />
          <SearchBox className="mx-4 hidden flex-1 md:block" />
          <div className="ml-auto flex items-center gap-1 md:ml-0">
            <Link href="/order" className="hidden rounded-full px-3 py-2 text-sm font-medium text-slate-700 hover:bg-soft hover:text-brand sm:block"><T en="Track order" bn="অর্ডার ট্র্যাক করুন" /></Link>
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
