import { json, requireAdmin } from "@/lib/server/auth";
import { refreshCatalog } from "@/lib/server/publish";

// Refreshes the live catalog and, if NETLIFY_BUILD_HOOK_URL is set, triggers one site rebuild
// so new products, names and descriptions get their own static pages.
export async function POST(req: Request) {
  const a = await requireAdmin(req, ["products.manage", "categories.manage", "settings.manage"]);
  if (a instanceof Response) return a;
  const catalog = await refreshCatalog();
  const hook = process.env.NETLIFY_BUILD_HOOK_URL;
  if (!hook) return json({ catalog, rebuild: "not-configured" });
  const r = await fetch(hook, { method: "POST" }).catch(() => null);
  return json({ catalog, rebuild: r?.ok ? "triggered" : "failed" }, r?.ok ? 200 : 502);
}
