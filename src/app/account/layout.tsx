import type { Metadata } from "next";
import { AccountShell } from "@/components/AccountNav";

export const metadata: Metadata = { title: "My account", robots: { index: false, follow: false } };

export default function Layout({ children }: { children: React.ReactNode }) {
  return <AccountShell>{children}</AccountShell>;
}
