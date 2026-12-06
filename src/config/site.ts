// Single place to change the shop identity.
export const site = {
  name: "Chotoghor",
  tagline: "Home decor, lifestyle and baby essentials delivered across Bangladesh",
  taglineBn: "বাংলাদেশজুড়ে হোম ডেকর, লাইফস্টাইল ও বাচ্চার প্রয়োজনীয় পণ্য, হোম ডেলিভারিতে",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  currency: "BDT",
  currencySymbol: "৳",
  locale: "en-BD",
  // Contact details are optional: anything left empty is simply not shown on the site.
  phone: process.env.NEXT_PUBLIC_SHOP_PHONE ?? "", // e.g. "01XXXXXXXXX"
  whatsapp: process.env.NEXT_PUBLIC_SHOP_WHATSAPP ?? "", // international format, e.g. "8801XXXXXXXXX"
  email: process.env.NEXT_PUBLIC_SHOP_EMAIL ?? "",
  address: process.env.NEXT_PUBLIC_SHOP_ADDRESS ?? "",
  hours: process.env.NEXT_PUBLIC_SHOP_HOURS ?? "10am - 9pm, every day",
  returnDays: 7,
  catalogUrl: process.env.NEXT_PUBLIC_CATALOG_URL ?? "/catalog.json",
};
