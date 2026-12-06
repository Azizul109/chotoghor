import { sql } from "drizzle-orm";
import { getDb } from "@/db";
import { catalogUrl } from "@/lib/server/storage";

// Used by the nightly GitHub Action: touching the database and storage keeps the free Neon and
// Supabase projects awake. Returns only ok/fail, never any data.
export async function GET() {
  const out = { db: false, storage: false };
  try { await getDb().execute(sql`select 1`); out.db = true; } catch {}
  try { out.storage = (await fetch(catalogUrl(), { method: "HEAD", cache: "no-store" })).ok; } catch {}
  return Response.json({ ok: out.db && out.storage, ...out }, { status: out.db && out.storage ? 200 : 503, headers: { "Cache-Control": "no-store" } });
}
