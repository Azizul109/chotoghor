import { getDb, schema } from "@/db";
import { getStoreSettings } from "@/lib/catalog";
import { json, requireAdmin } from "@/lib/server/auth";
import { refreshCatalog } from "@/lib/server/publish";
import { firstIssue, storeSettingsSchema } from "@/lib/server/validation";

export async function GET(req: Request) {
  const a = await requireAdmin(req, "settings.manage");
  if (a instanceof Response) return a;
  return json({ store: await getStoreSettings() });
}

// "Pause orders" kill switch: checkout shows the message and the API refuses new orders.
export async function PUT(req: Request) {
  const a = await requireAdmin(req, "settings.manage");
  if (a instanceof Response) return a;
  const parsed = storeSettingsSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: firstIssue(parsed.error) }, 400);
  await getDb()
    .insert(schema.siteSettings)
    .values({ key: "store", value: parsed.data })
    .onConflictDoUpdate({ target: schema.siteSettings.key, set: { value: parsed.data, updatedAt: new Date() } });
  return json({ store: parsed.data, catalog: await refreshCatalog() });
}
