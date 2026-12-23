// Restores a backup made by scripts/backup.mts into an EMPTY database (run migrations first).
//   npm run restore -- backups/backup-2026-12-06.json.gz
//   npm run restore -- backups/<file> --dry-run   (only checks the file, writes nothing)
//   npm run restore -- latest          (newest file from the private "backups" bucket)
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { createClient } from "@supabase/supabase-js";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { sql } from "drizzle-orm";
import { TABLES } from "./tables.mts";

const arg = process.argv[2];
if (!arg) throw new Error("Usage: npm run restore -- <file.json.gz | latest>");
const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL not set");

let raw: Buffer;
if (arg === "latest") {
  const sb = createClient(new URL(process.env.SUPABASE_URL!).origin, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });
  const { data } = await sb.storage.from(process.env.SUPABASE_BACKUP_BUCKET ?? "backups").list("", { limit: 200 });
  const newest = (data ?? []).map((f) => f.name).filter((n) => n.startsWith("backup-")).sort().pop();
  if (!newest) throw new Error("No backups found in the bucket");
  console.log("Using", newest);
  const dl = await sb.storage.from(process.env.SUPABASE_BACKUP_BUCKET ?? "backups").download(newest);
  if (dl.error) throw new Error(dl.error.message);
  raw = Buffer.from(await dl.data.arrayBuffer());
} else raw = readFileSync(arg);

const backup = JSON.parse(gunzipSync(raw).toString()) as { version: number; tables: Record<string, Record<string, unknown>[]> };
if (backup.version !== 1) throw new Error("Unknown backup version");

const dry = process.argv.includes("--dry-run");
if (dry) {
  // Read-only check: the file is intact and every table is present. Nothing is written.
  for (const [name] of TABLES) console.log(`${name}: ${backup.tables[name] ? `${backup.tables[name].length} rows` : "NOT IN THIS FILE"}`);
  console.log("Dry run OK - backup file is readable.");
  process.exit(0);
}

const db = drizzle(neon(url));
for (const [name] of TABLES) {
  const [{ n }] = (await db.execute(sql.raw(`select count(*)::int as n from ${name}`))).rows as { n: number }[];
  if (n > 0 && name !== "site_settings" && name !== "admin_roles") throw new Error(`Table "${name}" is not empty (${n} rows). Restore only into a fresh database.`);
}
await db.execute(sql`delete from site_settings`);
await db.execute(sql`delete from admin_roles`); // the migration adds starter roles; the backup has the real ones

const DATES = new Set(["createdAt", "updatedAt", "expiresAt"]);
const revive = (row: Record<string, unknown>) => Object.fromEntries(Object.entries(row).map(([k, v]) => [k, DATES.has(k) && typeof v === "string" ? new Date(v) : v]));
for (const [name, table] of TABLES) {
  const rows = (backup.tables[name] ?? []).map(revive);
  for (let i = 0; i < rows.length; i += 200) await db.insert(table).values(rows.slice(i, i + 200) as never);
  console.log(`${name}: ${rows.length}`);
}
console.log("Restore complete. Remember to publish the catalog (admin > Publish) or run: npm run catalog");
