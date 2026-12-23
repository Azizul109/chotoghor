export type ApiUser = { id: string; name: string; email: string; role: "customer" | "admin" };

const TIMEOUT_MS = 30_000;

function say(en: string, bn: string) {
  try { return localStorage.getItem("lang") === "bn" ? bn : en; } catch { return en; }
}

/** `retryable` marks failures where we cannot tell whether the server did the work. */
export type ApiError = Error & { status?: number; retryable?: boolean };

const offline = (): ApiError => Object.assign(new Error(say("Could not reach the shop. Check your internet connection and try again.", "দোকানের সাথে যোগাযোগ করা যায়নি। ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।")), { retryable: true });

export async function api<T = unknown>(path: string, init?: RequestInit & { json?: unknown }): Promise<T> {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), TIMEOUT_MS);
  let res: Response;
  let data: unknown;
  try {
    res = await fetch(path, {
      ...init,
      headers: { ...(init?.json !== undefined ? { "Content-Type": "application/json" } : {}), ...init?.headers },
      body: init?.json !== undefined ? JSON.stringify(init.json) : init?.body,
      credentials: "same-origin",
      signal: stop.signal,
    });
    data = await res.json().catch(() => null);
  } catch {
    throw offline();
  } finally {
    clearTimeout(timer);
  }
  if (!res.ok) {
    const message = (data as { error?: string } | null)?.error ?? say("The shop is having trouble right now. Please try again in a minute.", "দোকানে এই মুহূর্তে সমস্যা হচ্ছে। এক মিনিট পরে আবার চেষ্টা করুন।");
    throw Object.assign(new Error(message), { status: res.status, retryable: res.status >= 500 });
  }
  if (data === null) throw offline(); // the reply was cut off
  return data as T;
}

export const IMAGE_RULES = {
  accept: ["image/jpeg", "image/png", "image/webp"],
  maxOriginalBytes: 15 * 1024 * 1024, // what the admin may pick from disk
  minSide: 500, // px, shorter side - smaller photos look blurry on the product page
  maxSide: 1200, // px, longer side after resizing
  targetBytes: 200 * 1024, // we aim for this after compression
  hardMaxBytes: 400 * 1024, // never upload more than this (also enforced by the server and bucket)
};

const kb = (n: number) => (n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.round(n / 1024)} KB`);

export type PreparedImage = { blob: Blob; width: number; height: number; originalBytes: number };

/**
 * Validates the picked file, then resizes it and re-encodes it as WebP, lowering quality/size
 * until it is small. Throws a human-readable Error if the image is not acceptable.
 */
export async function prepareImage(file: File): Promise<PreparedImage> {
  const R = IMAGE_RULES;
  if (!R.accept.includes(file.type)) throw new Error(`"${file.name}": only JPG, PNG or WebP images are allowed`);
  if (file.size > R.maxOriginalBytes) throw new Error(`"${file.name}" is ${kb(file.size)}. Maximum is ${kb(R.maxOriginalBytes)}`);

  let bitmap: ImageBitmap;
  try { bitmap = await createImageBitmap(file); } catch { throw new Error(`"${file.name}" is not a valid image`); }
  if (Math.min(bitmap.width, bitmap.height) < R.minSide) {
    throw new Error(`"${file.name}" is too small (${bitmap.width}x${bitmap.height}). Use a photo at least ${R.minSide}px on its shorter side`);
  }

  let scale = Math.min(1, R.maxSide / Math.max(bitmap.width, bitmap.height));
  let quality = 0.82;
  for (let attempt = 0; attempt < 8; attempt++) {
    const w = Math.max(R.minSide, Math.round(bitmap.width * scale));
    const h = Math.max(1, Math.round(bitmap.height * (w / bitmap.width)));
    const canvas = document.createElement("canvas");
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, w, h); // flatten transparency
    ctx.drawImage(bitmap, 0, 0, w, h);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/webp", quality));
    if (!blob) throw new Error("Your browser could not process this image");
    if (blob.size <= R.targetBytes || (attempt >= 5 && blob.size <= R.hardMaxBytes)) {
      return { blob, width: w, height: h, originalBytes: file.size };
    }
    // Too big: first lower quality, then shrink dimensions slightly.
    if (quality > 0.6) quality -= 0.1; else scale *= 0.85;
  }
  throw new Error(`"${file.name}" cannot be compressed under ${kb(R.hardMaxBytes)}. Try a simpler or smaller photo`);
}

export async function uploadImage(file: File): Promise<{ url: string; note: string }> {
  const img = await prepareImage(file);
  const { uploadUrl, publicUrl } = await api<{ uploadUrl: string; publicUrl: string }>("/api/v1/admin/uploads", {
    method: "POST",
    json: { contentType: "image/webp", size: img.blob.size },
  });
  const form = new FormData();
  form.append("cacheControl", "31536000");
  form.append("", img.blob);
  const res = await fetch(uploadUrl, { method: "PUT", body: form, headers: { "x-upsert": "false" } });
  if (!res.ok) throw new Error(`Upload of "${file.name}" failed`);
  return { url: publicUrl, note: `${file.name}: ${kb(img.originalBytes)} -> ${kb(img.blob.size)} (${img.width}x${img.height})` };
}
