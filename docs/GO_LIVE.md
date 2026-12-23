# Go-live checklist (free tier)

## 1. Accounts and environment
Set these in Netlify (Site settings > Environment variables). Never commit them.

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Neon **production** branch, pooled connection string |
| `DATABASE_URL_UNPOOLED` | Neon production, direct string (migrations) |
| `AUTH_SECRET` | 32+ random characters (`openssl rand -hex 32`). Use a NEW one, not the dev value |
| `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `SUPABASE_BUCKET` | Supabase storage |
| `NEXT_PUBLIC_CATALOG_URL` | public URL of `catalog/catalog.json` in Supabase |
| `NEXT_PUBLIC_SITE_URL` | your real https domain (used in SEO and JSON-LD) |
| `NETLIFY_BUILD_HOOK_URL` | optional, powers the admin "Publish site" button |
| `NEXT_PUBLIC_SHOP_PHONE`, `NEXT_PUBLIC_SHOP_WHATSAPP`, `NEXT_PUBLIC_SHOP_EMAIL`, `NEXT_PUBLIC_SHOP_ADDRESS`, `NEXT_PUBLIC_SHOP_HOURS` | your real contact details: shown in the header, footer, contact page and the floating WhatsApp button (anything left empty is hidden). WhatsApp number in international form, e.g. `8801XXXXXXXXX` |

## 2. First deploy
1. `npm run db:migrate` against the production database (includes 0006, the Bangla text columns, 0007, which stops duplicate orders, and 0008, security questions; run `node --env-file-if-exists=.env.local --import tsx scripts/seed-bangla.mts` only if you keep the sample products) (`.env.neon-production.backup` holds the strings; load them into the shell, do not rename it to `.env.production.local`).
2. `npm run admin:create -- you@example.com "Your Name"` for the first admin.
3. Add products and images in the admin, then press **Publish site** so product pages are rebuilt.
4. Place one test COD order, move it through confirm > pack > ship > deliver, then cancel a second one.

The first admin created this way is the **super admin**. Other admins and their roles are managed in Admin > Admins & roles.

## 2b. Review before launch
- **Policy pages** (`/shipping`, `/returns`, `/terms`, `/privacy`, `/payment-methods`, `/about`) contain sensible default wording, including a 7-day return window (`returnDays` in `src/config/site.ts`) and delivery times. Edit them to match what you will really do, and have a professional check the legal pages.
- **Photos:** sample products use Wikimedia Commons photos (credits in `docs/IMAGE_CREDITS.md`). They show generic items, not your stock. Replace them with your own photos and delete the sample products before launch.

## 3. Nightly backup and keep-alive
`.github/workflows/nightly.yml` runs twice a day once it is on the default branch (`main`). Add repository secrets `DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, and `SITE_URL` after deploying.
- Live backups go to the **private** `backups-live` bucket (14 newest kept); to restore one, set `SUPABASE_BACKUP_BUCKET=backups-live`. They contain customer data and password hashes.
- The backup's Supabase calls keep the free project active (Supabase pauses a free project after a week of low database activity).
- Images: run `npm run backup:images` after adding products. It copies them to `backups/storage/` on your computer. Do not rely on downloading from a paused project.
- Restore into an empty, migrated database: `npm run restore -- latest` (or a file path). `--dry-run` only checks the file.
- Note: restore into an empty database has not been exercised against a live database yet. Practise once on a throwaway Neon branch before you rely on it.

## 4. Security notes
- CSP and other headers are set in `next.config.ts`; `src/proxy.ts` blocks cross-site writes (CSRF).
- Product and category images must come from your own Supabase storage.
- Sessions last 14 days. Resetting a customer's password does not sign out existing sessions; change `AUTH_SECRET` to sign everyone out.
- Kill switch: Admin > Settings > Pause new orders. The storefront message can take about a minute to appear (CDN cache); the server refuses orders immediately.

## 5. Free-tier limits to watch
- Netlify: 300 credits/month; the site is suspended if exceeded. Static pages + a few API calls stay well inside it.
- Supabase: 1 GB storage (admin shows usage; uploads stop at 90%).
- Neon: compute sleeps when idle, so the first request after a pause is slower.

## 6. Not built yet
Online payment (SSLCommerz, Phase 4), order emails/SMS, mobile app.

## 7. Where we stopped (resume here)
Everything below is pushed to `dev` (last commit: Bangla/English switch).
- Done: Phases 0-3, 5-7, storefront upgrade, sample products, admin/customer separation, bilingual logo, Bangla/English storefront.
- Open, not started: Phase 4 SSLCommerz (deferred by the owner), order emails/SMS, mobile app, Netlify deploy, production migration `0006`.
- Ideas not built: subcategories, Offers page, free-delivery progress bar, recently viewed, size guide, bundles, blog.
- Translation gaps to consider: admin panel in Bangla, `/bn` URLs for Bangla SEO, Bangla option names and server error messages.
- Before testing: `e2e:phase6-ui` and `e2e:admin-separation` need `ADMIN_EMAIL`/`ADMIN_PASSWORD` in the environment.
