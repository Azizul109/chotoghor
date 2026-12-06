import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { CatalogSnapshot } from "@/lib/catalog-types";

let client: SupabaseClient | null = null;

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
    client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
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

/** Creates a one-time upload URL so the browser can upload directly to storage. */
export async function createImageUpload(contentType: string) {
  const ext = ALLOWED.get(contentType);
  if (!ext) throw new Error("Only WebP, JPEG or PNG images are allowed");
  const { bucket } = env();
  const path = `products/${new Date().getUTCFullYear()}/${crypto.randomUUID()}.${ext}`;
  const { data, error } = await supabase().storage.from(bucket).createSignedUploadUrl(path);
  if (error || !data) throw new Error(error?.message ?? "Could not create upload URL");
  return { path, uploadUrl: data.signedUrl, token: data.token, publicUrl: publicUrl(path) };
}

export async function deleteImages(urlsOrPaths: string[]) {
  const { bucket, url } = env();
  const prefix = `${url.replace(/\/$/, "")}/storage/v1/object/public/${bucket}/`;
  const paths = urlsOrPaths.filter((u) => u.startsWith(prefix)).map((u) => u.slice(prefix.length));
  if (paths.length) await supabase().storage.from(bucket).remove(paths);
}

// The image bucket only accepts images, so the JSON snapshot lives in its own small public bucket.
const CATALOG_BUCKET = process.env.SUPABASE_CATALOG_BUCKET ?? "catalog";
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
