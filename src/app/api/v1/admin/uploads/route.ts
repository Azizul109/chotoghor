import { z } from "zod";
import { json, rateLimit, requireAdmin } from "@/lib/server/auth";
import { createImageUpload, IMAGE_MAX_BYTES } from "@/lib/server/storage";

const body = z.object({
  contentType: z.enum(["image/webp", "image/jpeg", "image/png"]),
  size: z.number().int().min(1).max(IMAGE_MAX_BYTES, "Image is too large"),
});

export async function POST(req: Request) {
  const a = await requireAdmin(req, ["products.manage", "categories.manage"]);
  if (a instanceof Response) return a;
  if (!(await rateLimit(`upload:${a.sub}`, 120, 3600))) return json({ error: "Upload limit reached, try again later" }, 429);
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: `Invalid upload: ${parsed.error.issues[0]?.message ?? "bad request"} (JPG/PNG/WebP, max ${IMAGE_MAX_BYTES / 1024} KB)` }, 400);
  try {
    return json(await createImageUpload(parsed.data.contentType, parsed.data.size));
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : "Upload failed" }, 400);
  }
}
