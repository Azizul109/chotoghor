import { clientIp, findUserByEmail, json, rateLimit, sessionCookie, signSession, verifyPassword } from "@/lib/server/auth";
import { firstIssue, loginSchema } from "@/lib/server/validation";

import bcrypt from "bcryptjs";

// A real hash, so the response time is similar when the email does not exist.
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 10);

export async function POST(req: Request) {
  const parsed = loginSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: firstIssue(parsed.error) }, 400);
  const { email, password } = parsed.data;

  const okIp = await rateLimit(`login-ip:${clientIp(req)}`, 100, 900);
  const okEmail = await rateLimit(`login-email:${email}`, 8, 900);
  if (!okIp || !okEmail) return json({ error: "Too many attempts. Try again in a few minutes." }, 429);

  const user = await findUserByEmail(email);
  const valid = await verifyPassword(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !valid) return json({ error: "Incorrect email or password" }, 401);

  const token = await signSession({ sub: user.id, role: user.role, name: user.name, email: user.email });
  return json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role }, needsSecurity: user.role === "customer" && !user.security }, 200, sessionCookie(token));
}
