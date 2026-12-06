"use client";

import Image from "next/image";
import { useLang } from "@/lib/i18n";

const palette = ["#dbeafe", "#fde68a", "#fbcfe8", "#bbf7d0", "#e9d5ff", "#fed7aa"];

function hue(name: string) {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return palette[h % palette.length];
}

export function ProductImage({ src, name: enName, nameBn, priority = false, sizes }: { src: string | null; name: string; nameBn?: string | null; priority?: boolean; sizes?: string }) {
  const name = useLang().pick(enName, nameBn);
  if (src) {
    return <Image src={src} alt={name} fill sizes={sizes ?? "(min-width:1024px) 25vw, 50vw"} priority={priority} className="object-cover" />;
  }
  return (
    <div className="absolute inset-0 flex items-center justify-center" style={{ background: hue(name) }} role="img" aria-label={name}>
      <span className="select-none text-5xl font-bold text-black/20">{name.charAt(0)}</span>
    </div>
  );
}
