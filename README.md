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
