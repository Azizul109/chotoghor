"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function CategoryNav({ categories }: { categories: { slug: string; name: string }[] }) {
  const path = usePathname();
  const link = (href: string, label: string, exact = false) => {
    const active = exact ? path === href : path === href || path.startsWith(`${href}/`);
    return (
      <Link key={href} href={href} aria-current={active ? "page" : undefined}
        className={`whitespace-nowrap border-b-2 px-1 py-3 text-sm font-medium transition ${active ? "border-accent text-brand" : "border-transparent text-slate-600 hover:text-brand"}`}>
        {label}
      </Link>
    );
  };
  return (
    <nav aria-label="Product categories" className="mx-auto hidden max-w-6xl items-center gap-6 overflow-x-auto px-4 lg:flex">
      {link("/shop", "All products", true)}
      {categories.map((c) => link(`/category/${c.slug}`, c.name))}
    </nav>
  );
}
