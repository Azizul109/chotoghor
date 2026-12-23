import type { Metadata } from "next";
import localFont from "next/font/local";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { LangProvider } from "@/lib/i18n";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import { site } from "@/config/site";
import "./globals.css";

// Tiny subset (1 KB) of Noto Sans Bengali Bold (SIL OFL) that only contains the letters of the brand name.
const brandBn = localFont({ src: "./fonts/brand-bn.woff2", variable: "--font-brand-bn", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: `${site.name} - ${site.tagline}`, template: `%s | ${site.name}` },
  description: site.tagline,
  openGraph: { siteName: site.name, type: "website", locale: "en_BD" },
};

// Pages built ahead of time pick up new products and categories within 5 minutes, without a redeploy.
export const revalidate = 300;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={brandBn.variable}>
      <body className="flex min-h-screen flex-col">
        <LangProvider>
          <Header />
          <main className="flex-1">{children}</main>
          <Footer />
          <WhatsAppButton />
          <ConfirmDialog />
        </LangProvider>
      </body>
    </html>
  );
}
