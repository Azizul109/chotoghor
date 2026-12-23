import { json, requireAdmin } from "@/lib/server/auth";
import { getStorageUsage } from "@/lib/server/storage";

export async function GET(req: Request) {
  const a = await requireAdmin(req, "products.manage");
  if (a instanceof Response) return a;
  try {
    return json(await getStorageUsage(new URL(req.url).searchParams.has("fresh")));
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : "Could not read storage usage" }, 500);
  }
}
