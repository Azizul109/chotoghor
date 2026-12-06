import { json, readSession } from "@/lib/server/auth";

export async function GET(req: Request) {
  const s = await readSession(req);
  if (!s) return json({ user: null }, 401);
  return json({ user: { id: s.sub, name: s.name, email: s.email, role: s.role } });
}
