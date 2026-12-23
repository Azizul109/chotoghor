import { getDb, schema } from "@/db";
import { clientIp, findUserByEmail, hashPassword, json, rateLimit, sessionCookie, signSession } from "@/lib/server/auth";
import { makeSecurity } from "@/lib/server/security";
import { firstIssue, registerSchema } from "@/lib/server/validation";

export async function POST(req: Request) {
  if (!(await rateLimit(`register:${clientIp(req)}`, 40, 3600))) return json({ error: "Too many attempts. Try again later." }, 429);
  const parsed = registerSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: firstIssue(parsed.error) }, 400);
  const { name, email, phone, password } = parsed.data;

  if (await findUserByEmail(email)) return json({ error: "An account with this email already exists" }, 409);
  const [user] = await getDb()
    .insert(schema.users)
    .values({ name, email, phone, passwordHash: await hashPassword(password), security: await makeSecurity(parsed.data) })
    .returning();
  const token = await signSession({ sub: user.id, role: user.role, name: user.name, email: user.email });
  return json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } }, 201, sessionCookie(token));
}
