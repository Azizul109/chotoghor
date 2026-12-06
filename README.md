# Chotoghor

Next.js store (Netlify free tier, Neon Postgres, Supabase Storage images).

## Commands
- `npm run dev` - local dev server
- `npm run db:migrate` - apply migrations (uses DATABASE_URL_UNPOOLED)
- `npm run db:seed` - load sample categories/products (idempotent)
- `npm run catalog` - regenerate `public/catalog.json` (also runs before `build`)
- `npm run build` / `npm start` - production build and server
- `npm run typecheck`, `npm test`

## Admin
Create an admin (password is typed at a hidden prompt, never put it in chat or shell history):
`npm run admin:create -- you@example.com "Your Name"` then sign in at `/login` and open `/admin`.

## How the catalog stays free-tier friendly
Pages are generated statically at build time. Live price/stock/search come from
`catalog.json`, which the browser fetches (`NEXT_PUBLIC_CATALOG_URL`). Browsing
therefore uses no serverless functions. Shop name and currency: `src/config/site.ts`.

## Env
Copy `.env.example` to `.env.local`. Next.js also loads `.env.production.local`
during `next build`, so do not use that file name for backups.

## Phases 5-7 additions
- **Orders:** status workflow with courier/tracking, cancel/return with restock, CSV export, invoice and packing slip, dashboard.
- **Customers:** coupons, verified-purchase reviews with moderation, wishlist, change password; admin can reset a customer's password.
- **Safety:** security headers + CSRF check, own-storage-only images, pause-orders switch, nightly backup (`npm run backup`, `npm run restore`), `/api/health`.
- **Tests:** `npm test`; browser/API checks `npm run e2e`, `e2e:admin`, `e2e:phase6` (see `e2e/`), best run against `next start`.

See `docs/GO_LIVE.md` before deploying.

## Storefront upgrade (options, filters, info pages)
- **Options:** products can have sizes/colours/ages, each with its own stock (and optional price). Admin: product editor > "Sizes / colours".
- **Browse:** shop and category pages share one browser with price, age/size, stock and sale filters, sorting, quick view and add-to-cart on the card.
- **Info pages:** about, contact, shipping, returns, terms, privacy, payment methods; footer, hotline bar and WhatsApp button come from `NEXT_PUBLIC_SHOP_*`.
- **Sample data:** `IMAGE_DIR=<folder> npm run seed:extra` adds extra products with photos; `npm run catalog:publish` pushes the catalog snapshot.
- **Build note:** `npm run build` clears Next's fetch cache first, because a stale cache once baked old categories into static pages.

## Bangla / English (বাংলা)
- `src/lib/i18n.tsx`: `LangProvider`, `useLang()` (`t`, `pick`, `num`, `price`, `date`), `<T en bn />`, `<Pick />`, `<Price />`, `<LangSwitch />`. The choice is saved in `localStorage` (`lang`). Pages stay static and render English first, then switch after load.
- Write new UI text with `t("English", "বাংলা")` in client components or `<T en=... bn=... />` in server components. English must stay unchanged.
- Product/category Bangla text lives in `name_bn`, `short_description_bn`, `description_bn`, `variant_label_bn` (migration 0006). Admin: product form "Bangla text" section and the Bangla name box on the Categories page. Empty means English is shown.
- `npm run e2e:bangla` checks the switch on 15 pages. `scripts/seed-bangla.mts` adds Bangla text to the sample products.
- Not translated: admin panel, server error messages, size/colour option names, order-item names saved on past orders, page titles and SEO text.

