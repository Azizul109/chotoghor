import { and, eq, ne } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { within } from "@/lib/permissions";
import { json, requireAdmin, type AdminSession } from "@/lib/server/auth";
import { findRole, roleSchema } from "@/lib/server/team";
import { firstIssue } from "@/lib/server/validation";

type Ctx = { params: Promise<{ id: string }> };

async function editable(actor: AdminSession, id: string) {
  if (!z.string().uuid().safeParse(id).success) return json({ error: "Role not found" }, 404);
  const role = await findRole(id);
  if (!role) return json({ error: "Role not found" }, 404);
  if (!within(actor, role.permissions)) return json({ error: "This role has more access than you" }, 403);
  if (!actor.isSuper) {
    const [me] = await getDb().select({ roleId: schema.users.roleId }).from(schema.users).where(eq(schema.users.id, actor.sub)).limit(1);
    if (me?.roleId === id) return json({ error: "You cannot change your own role" }, 403);
  }
  return role;
}

export async function PUT(req: Request, { params }: Ctx) {
  const a = await requireAdmin(req, "admins.manage");
  if (a instanceof Response) return a;
  const role = await editable(a, (await params).id);
  if (role instanceof Response) return role;
  const parsed = roleSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: firstIssue(parsed.error) }, 400);
  if (!within(a, parsed.data.permissions)) return json({ error: "You cannot give more access than you have" }, 403);
  const db = getDb();
  const [same] = await db.select({ id: schema.adminRoles.id }).from(schema.adminRoles).where(and(eq(schema.adminRoles.name, parsed.data.name), ne(schema.adminRoles.id, role.id))).limit(1);
  if (same) return json({ error: "A role with this name already exists" }, 409);
  await db.update(schema.adminRoles).set(parsed.data).where(eq(schema.adminRoles.id, role.id));
  return json({ ok: true });
}

export async function DELETE(req: Request, { params }: Ctx) {
  const a = await requireAdmin(req, "admins.manage");
  if (a instanceof Response) return a;
  const role = await editable(a, (await params).id);
  if (role instanceof Response) return role;
  const db = getDb();
  const [used] = await db.select({ id: schema.users.id }).from(schema.users).where(eq(schema.users.roleId, role.id)).limit(1);
  if (used) return json({ error: "Some admins have this role. Give them another role first." }, 409);
  await db.delete(schema.adminRoles).where(eq(schema.adminRoles.id, role.id));
  return json({ ok: true });
}
