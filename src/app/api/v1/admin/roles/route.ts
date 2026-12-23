import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { within } from "@/lib/permissions";
import { json, requireAdmin } from "@/lib/server/auth";
import { roleSchema } from "@/lib/server/team";
import { firstIssue } from "@/lib/server/validation";

export async function POST(req: Request) {
  const a = await requireAdmin(req, "admins.manage");
  if (a instanceof Response) return a;
  const parsed = roleSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: firstIssue(parsed.error) }, 400);
  if (!within(a, parsed.data.permissions)) return json({ error: "You cannot give more access than you have" }, 403);
  const db = getDb();
  const [same] = await db.select({ id: schema.adminRoles.id }).from(schema.adminRoles).where(eq(schema.adminRoles.name, parsed.data.name)).limit(1);
  if (same) return json({ error: "A role with this name already exists" }, 409);
  const [role] = await db.insert(schema.adminRoles).values(parsed.data).returning();
  return json({ role }, 201);
}
