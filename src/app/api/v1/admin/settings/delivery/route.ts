import { getDb, schema } from "@/db";
import { getDeliverySettings } from "@/lib/catalog";
import { json, requireAdmin } from "@/lib/server/auth";
import { refreshCatalog } from "@/lib/server/publish";
import { deliverySettingsSchema, firstIssue } from "@/lib/server/validation";

export async function GET(req: Request) {
  const a = await requireAdmin(req, "settings.manage");
  if (a instanceof Response) return a;
  return json({ delivery: await getDeliverySettings() });
}

export async function PUT(req: Request) {
  const a = await requireAdmin(req, "settings.manage");
  if (a instanceof Response) return a;
  const parsed = deliverySettingsSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: firstIssue(parsed.error) }, 400);
  await getDb()
    .insert(schema.siteSettings)
    .values({ key: "delivery", value: parsed.data })
    .onConflictDoUpdate({ target: schema.siteSettings.key, set: { value: parsed.data, updatedAt: new Date() } });
  return json({ delivery: parsed.data, catalog: await refreshCatalog() });
}
