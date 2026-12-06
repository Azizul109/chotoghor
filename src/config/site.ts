// Single place to change the shop identity.
export const site = {
  name: "Chotoghor",
  tagline: "Home decor, lifestyle and baby essentials delivered across Bangladesh",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  currency: "BDT",
  currencySymbol: "৳",
  locale: "en-BD",
  whatsapp: "", // e.g. "8801XXXXXXXXX"
  catalogUrl: process.env.NEXT_PUBLIC_CATALOG_URL ?? "/catalog.json",
};
