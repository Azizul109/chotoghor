// Downloads every product image and the catalog snapshot from Supabase Storage to ./backups/storage/.
// Read-only on Supabase. Files already downloaded with the same size are skipped.
//   npm run backup:images
import { existsSync, mkdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { createClient } from "@supabase/supabase-js";

if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SECRET_KEY) throw new Error("SUPABASE_URL / SUPABASE_SECRET_KEY not set");
const sb = createClient(new URL(process.env.SUPABASE_URL).origin, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
const buckets = [process.env.SUPABASE_BUCKET ?? "product-images", process.env.SUPABASE_CATALOG_BUCKET ?? "catalog"];
let downloaded = 0, skipped = 0, failed = 0;

async function copy(bucket: string, folder: string) {
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await sb.storage.from(bucket).list(folder, { limit: 1000, offset, sortBy: { column: "name", order: "asc" } });
    if (error) throw new Error(`Cannot list ${bucket}/${folder}: ${error.message}`);
    for (const entry of data) {
      const path = folder ? `${folder}/${entry.name}` : entry.name;
      if (entry.id === null) { await copy(bucket, path); continue; } // a folder
      const file = join("backups", "storage", bucket, path);
      // The catalog snapshot is overwritten in place, so always fetch it again.
      if (path !== "catalog.json" && existsSync(file) && statSync(file).size === entry.metadata?.size) { skipped++; continue; }
      const dl = await sb.storage.from(bucket).download(path);
      if (dl.error) { console.error(`Failed: ${bucket}/${path}: ${dl.error.message}`); failed++; continue; }
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, Buffer.from(await dl.data.arrayBuffer()));
      downloaded++;
    }
    if (data.length < 1000) break;
  }
}

for (const bucket of buckets) await copy(bucket, "");
console.log(`backups/storage: ${downloaded} downloaded, ${skipped} already there, ${failed} failed`);
if (failed) process.exit(1);
