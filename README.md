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
