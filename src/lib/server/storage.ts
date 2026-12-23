import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { CatalogSnapshot } from "@/lib/catalog-types";

let client: SupabaseClient | null = null;
const CATALOG_BUCKET = process.env.SUPABASE_CATALOG_BUCKET ?? "catalog";

function env() {
  // Accept pasted values like https://xxx.supabase.co/rest/v1/ and keep only the origin.
  const raw = process.env.SUPABASE_URL;
  const url = raw ? new URL(raw).origin : undefined;
  const key = process.env.SUPABASE_SECRET_KEY;
  const bucket = process.env.SUPABASE_BUCKET ?? "product-images";
  if (!url || !key) throw new Error("SUPABASE_URL / SUPABASE_SECRET_KEY not set");
  return { url, key, bucket };
}

function supabase() {
  if (!client) {
    const { url, key } = env();
    client = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
      // Never let a slow storage service hold a request open.
      global: { fetch: (input, init) => fetch(input, { ...init, signal: AbortSignal.timeout(8000) }) },
    });
  }
  return client;
}

export function publicUrl(path: string): string {
  const { url, bucket } = env();
  return `${url.replace(/\/$/, "")}/storage/v1/object/public/${bucket}/${path}`;
}

const ALLOWED = new Map([
  ["image/webp", "webp"],
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
]);

export const IMAGE_MAX_BYTES = 400 * 1024; // hard cap per image (client aims for ~200 KB)
const STORAGE_LIMIT_BYTES = Number(process.env.STORAGE_LIMIT_MB ?? 1024) * 1024 * 1024; // Supabase free plan = 1 GB
const UPLOAD_BLOCK_AT = 0.9; // stop accepting uploads at 90% full

let rulesApplied = false;
/** Makes Supabase itself reject oversized or non-image uploads, even if the browser check is bypassed. */
async function ensureImageBucketRules() {
  if (rulesApplied) return;
  const { bucket } = env();
  const { error } = await supabase().storage.updateBucket(bucket, {
    public: true,
    fileSizeLimit: IMAGE_MAX_BYTES + 64 * 1024, // small allowance for multipart overhead
    allowedMimeTypes: [...ALLOWED.keys()],
  });
  if (error) throw new Error(`Could not apply bucket rules: ${error.message}`);
  rulesApplied = true;
}

type Entry = { id: string | null; name: string; metadata?: { size?: number } | null };

async function sizeOf(bucket: string, folder: string, depth = 0): Promise<{ bytes: number; files: number }> {
  let bytes = 0, files = 0;
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await supabase().storage.from(bucket).list(folder, { limit: 1000, offset });
    if (error || !data?.length) break;
    for (const e of data as Entry[]) {
      if (e.id === null) {
        if (depth < 4) { const r = await sizeOf(bucket, folder ? `${folder}/${e.name}` : e.name, depth + 1); bytes += r.bytes; files += r.files; }
      } else { bytes += e.metadata?.size ?? 0; files++; }
    }
    if (data.length < 1000) break;
  }
  return { bytes, files };
}

let usageCache: { at: number; value: { usedBytes: number; limitBytes: number; files: number } } | null = null;

/** Total bytes stored across the image and catalog buckets (cached for a minute). */
export async function getStorageUsage(force = false) {
  if (!force && usageCache && Date.now() - usageCache.at < 60_000) return usageCache.value;
  const [a, b] = await Promise.all([sizeOf(env().bucket, ""), sizeOf(CATALOG_BUCKET, "").catch(() => ({ bytes: 0, files: 0 }))]);
  const value = { usedBytes: a.bytes + b.bytes, limitBytes: STORAGE_LIMIT_BYTES, files: a.files + b.files };
  usageCache = { at: Date.now(), value };
  return value;
}

/** Creates a one-time upload URL so the browser can upload directly to storage. */
export async function createImageUpload(contentType: string, size: number) {
  const ext = ALLOWED.get(contentType);
  if (!ext) throw new Error("Only WebP, JPEG or PNG images are allowed");
  if (size > IMAGE_MAX_BYTES) throw new Error(`Image is too large (${Math.round(size / 1024)} KB). Maximum is ${IMAGE_MAX_BYTES / 1024} KB`);
  const usage = await getStorageUsage();
  if (usage.usedBytes + size > usage.limitBytes * UPLOAD_BLOCK_AT) {
    throw new Error(`Storage is ${Math.round((usage.usedBytes / usage.limitBytes) * 100)}% full. Delete unused images before uploading more`);
  }
  await ensureImageBucketRules();
  usageCache = null; // next read recounts
  const { bucket } = env();
  const path = `products/${new Date().getUTCFullYear()}/${crypto.randomUUID()}.${ext}`;
  const { data, error } = await supabase().storage.from(bucket).createSignedUploadUrl(path);
  if (error || !data) throw new Error(error?.message ?? "Could not create upload URL");
  return { path, uploadUrl: data.signedUrl, token: data.token, publicUrl: publicUrl(path) };
}

export async function deleteImages(urlsOrPaths: string[]) {
  // Set on a developer computer that shares storage with the live shop, so it never removes a live photo.
  if (process.env.KEEP_STORED_IMAGES === "true") return;
  const { bucket, url } = env();
  const prefix = `${url.replace(/\/$/, "")}/storage/v1/object/public/${bucket}/`;
  const paths = urlsOrPaths.filter((u) => u.startsWith(prefix)).map((u) => u.slice(prefix.length));
  if (paths.length) await supabase().storage.from(bucket).remove(paths);
}

// The image bucket only accepts images, so the JSON snapshot lives in its own small public bucket.
let catalogBucketReady = false;

async function ensureCatalogBucket() {
  if (catalogBucketReady) return;
  const { error } = await supabase().storage.createBucket(CATALOG_BUCKET, {
    public: true,
    allowedMimeTypes: ["application/json"],
    fileSizeLimit: 2 * 1024 * 1024,
  });
  if (error && !/already exists|duplicate/i.test(error.message)) throw new Error(error.message);
  catalogBucketReady = true;
}

export function catalogUrl(): string {
  return `${env().url}/storage/v1/object/public/${CATALOG_BUCKET}/catalog.json`;
}

/** Publishes the lightweight catalog snapshot the storefront fetches in the browser. */
export async function uploadCatalogSnapshot(snap: CatalogSnapshot) {
  await ensureCatalogBucket();
  const { error } = await supabase()
    .storage.from(CATALOG_BUCKET)
    .upload("catalog.json", JSON.stringify(snap), { contentType: "application/json", upsert: true, cacheControl: "30" });
  if (error) throw new Error(error.message);
  return catalogUrl();
}
