// Dumps every table to one gzipped JSON file. Saved to ./backups/ and, when Supabase is
// configured, to a PRIVATE storage bucket ("backups", newest 14 kept). The file contains
// customer data and password hashes: never commit it and never put it in a public place.
//   npm run backup
import { mkdirSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { createClient } from "@supabase/supabase-js";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { TABLES } from "./tables.mts";

const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL not set");
const db = drizzle(neon(url));

const dump: Record<string, unknown[]> = {};
for (const [name, table] of TABLES) dump[name] = await db.select().from(table);
const counts = Object.fromEntries(Object.entries(dump).map(([k, v]) => [k, v.length]));
const file = gzipSync(JSON.stringify({ version: 1, createdAt: new Date().toISOString(), tables: dump }));
const name = `backup-${new Date().toISOString().slice(0, 10)}.json.gz`;

mkdirSync("backups", { recursive: true });
writeFileSync(`backups/${name}`, file);
console.log(`Saved backups/${name} (${Math.round(file.length / 1024)} KB)`, counts);

if (process.env.SUPABASE_URL && process.env.SUPABASE_SECRET_KEY) {
  const sb = createClient(new URL(process.env.SUPABASE_URL).origin, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
  const bucket = process.env.SUPABASE_BACKUP_BUCKET ?? "backups";
  await sb.storage.createBucket(bucket, { public: false }).catch(() => {}); // already exists is fine
  const up = await sb.storage.from(bucket).upload(name, file, { contentType: "application/gzip", upsert: true });
  if (up.error) throw new Error(`Upload failed: ${up.error.message}`);
  const { data: list } = await sb.storage.from(bucket).list("", { limit: 200 });
  const old = (list ?? []).map((f) => f.name).filter((n) => n.startsWith("backup-")).sort().reverse().slice(14);
  if (old.length) await sb.storage.from(bucket).remove(old);
  console.log(`Uploaded to private bucket "${bucket}"${old.length ? `, pruned ${old.length} old` : ""}`);
}
