import { asc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { findUserByEmail, hashPassword, json, requireAdmin, temporaryPassword } from "@/lib/server/auth";
import { assignableRole } from "@/lib/server/team";
import { firstIssue } from "@/lib/server/validation";

export async function GET(req: Request) {
  const a = await requireAdmin(req, "admins.manage");
  if (a instanceof Response) return a;
  const db = getDb();
  const [admins, roles] = await Promise.all([
    db.select({ id: schema.users.id, name: schema.users.name, email: schema.users.email, isSuper: schema.users.isSuperAdmin, roleId: schema.users.roleId, createdAt: schema.users.createdAt })
      .from(schema.users).where(eq(schema.users.role, "admin")).orderBy(asc(schema.users.createdAt)),
    db.select().from(schema.adminRoles).orderBy(asc(schema.adminRoles.name)),
  ]);
  return json({ admins, roles, me: { id: a.sub, isSuper: a.isSuper, permissions: a.permissions } });
}

const body = z.object({
  name: z.string().trim().min(2, "Enter a name").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email").max(200),
  roleId: z.string().uuid("Choose a role"),
});

// A new admin gets a temporary password, shown once, and changes it under My account.
export async function POST(req: Request) {
  const a = await requireAdmin(req, "admins.manage");
  if (a instanceof Response) return a;
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: firstIssue(parsed.error) }, 400);
  const role = await assignableRole(a, parsed.data.roleId);
  if (role instanceof Response) return role;
  if (await findUserByEmail(parsed.data.email)) return json({ error: "An account with this email already exists. Use another email for the admin." }, 409);
  const temp = temporaryPassword();
  await getDb().insert(schema.users).values({ name: parsed.data.name, email: parsed.data.email, role: "admin", roleId: role.id, passwordHash: await hashPassword(temp) });
  return json({ temporaryPassword: temp }, 201);
}
