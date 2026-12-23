import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { hashPassword, json, requireAdmin, temporaryPassword } from "@/lib/server/auth";
import { assignableRole, manageableAdmin } from "@/lib/server/team";

type Ctx = { params: Promise<{ id: string }> };

async function target(req: Request, { params }: Ctx) {
  const actor = await requireAdmin(req, "admins.manage");
  if (actor instanceof Response) return actor;
  const found = await manageableAdmin(actor, (await params).id);
  return found instanceof Response ? found : { actor, id: found.id };
}

export async function PATCH(req: Request, ctx: Ctx) {
  const t = await target(req, ctx);
  if (t instanceof Response) return t;
  const parsed = z.object({ roleId: z.string().uuid() }).safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "Choose a role" }, 400);
  const role = await assignableRole(t.actor, parsed.data.roleId);
  if (role instanceof Response) return role;
  await getDb().update(schema.users).set({ roleId: role.id }).where(eq(schema.users.id, t.id));
  return json({ ok: true });
}

/** New temporary password for an admin who is locked out. */
export async function POST(req: Request, ctx: Ctx) {
  const t = await target(req, ctx);
  if (t instanceof Response) return t;
  const temp = temporaryPassword();
  await getDb().update(schema.users).set({ passwordHash: await hashPassword(temp) }).where(eq(schema.users.id, t.id));
  return json({ temporaryPassword: temp });
}

export async function DELETE(req: Request, ctx: Ctx) {
  const t = await target(req, ctx);
  if (t instanceof Response) return t;
  await getDb().delete(schema.users).where(eq(schema.users.id, t.id));
  return json({ ok: true });
}
