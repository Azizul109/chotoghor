import { json, requireAdmin } from "@/lib/server/auth";

export async function GET(req: Request) {
  const a = await requireAdmin(req, "any");
  if (a instanceof Response) return a;
  return json({ id: a.sub, isSuper: a.isSuper, roleName: a.roleName, permissions: a.permissions });
}
