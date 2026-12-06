"use client";

import Link from "next/link";
import { site } from "@/config/site";
import { useLang } from "@/lib/i18n";
import { Logo } from "./Logo";

export function HomeLink() {
  const { t } = useLang();
  return <Link href="/" aria-label={t(`${site.name} home`, `${site.name} হোম`)} className="shrink-0"><Logo size={38} /></Link>;
}
