"use client";

import type { OrderStatus } from "@/lib/order-status";
import { statusLabel, statusLabelBn } from "@/lib/order-status";
import { usePathname } from "next/navigation";
import { useLang } from "@/lib/i18n";

const color: Record<OrderStatus, string> = {
  pending: "bg-amber-100 text-amber-800", confirmed: "bg-blue-100 text-blue-800", packed: "bg-sky-100 text-sky-800",
  shipped: "bg-indigo-100 text-indigo-800", delivered: "bg-green-100 text-green-800", cancelled: "bg-slate-200 text-slate-700", returned: "bg-rose-100 text-rose-800",
};

export function StatusBadge({ status }: { status: string }) {
  const { lang } = useLang();
  const admin = usePathname()?.startsWith("/admin"); // the admin panel stays English
  const s = status as OrderStatus;
  const text = lang === "bn" && !admin ? (statusLabelBn[s] ?? status) : statusLabel[s] === "Order placed" ? "Pending" : (statusLabel[s] ?? status);
  return <span className={`inline-block rounded-full px-3 py-0.5 text-xs font-semibold ${color[s] ?? "bg-slate-100"}`}>{text}</span>;
}
