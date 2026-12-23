import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { PERMISSION_IDS, within, withImplied } from "@/lib/permissions";
import { adminAccess, json, type AdminSession } from "./auth";

export const roleSchema = z.object({
  name: z.string().trim().min(2, "Give the role a name").max(40),
  description: z.string().trim().max(200).transform((v) => v || null).nullable().optional(),
  permissions: z.array(z.enum(PERMISSION_IDS)).transform(withImplied),
});

export async function findRole(id: string) {
  const [role] = await getDb().select().from(schema.adminRoles).where(eq(schema.adminRoles.id, id)).limit(1);
  return role ?? null;
}

/** The admin that `actor` wants to change, or the refusal. Nobody changes themself or the super admin here. */
export async function manageableAdmin(actor: AdminSession, id: string) {
  if (!z.string().uuid().safeParse(id).success) return json({ error: "Admin not found" }, 404);
  if (id === actor.sub) return json({ error: "You cannot change your own access" }, 403);
  const access = await adminAccess(id);
  if (!access) return json({ error: "Admin not found" }, 404);
  if (access.isSuper) return json({ error: "The super admin cannot be changed" }, 403);
  if (!within(actor, access.permissions)) return json({ error: "This admin has more access than you" }, 403);
  return { id };
}

/** A role that `actor` may give out, or the refusal. */
export async function assignableRole(actor: AdminSession, roleId: string) {
  const role = await findRole(roleId);
  if (!role) return json({ error: "Choose a role" }, 400);
  if (!within(actor, role.permissions)) return json({ error: "You cannot give more access than you have" }, 403);
  return role;
}
