import { normalizePhone } from "@/lib/delivery";
import { clientIp, findUserByEmail, json, rateLimit } from "@/lib/server/auth";
import { firstIssue, forgotSchema } from "@/lib/server/validation";

const NO_MATCH = "We could not match that email and mobile number to an account with security questions. If you never set them, call us: we will give you a temporary password, and you can set the questions after signing in.";

// Step 1 of "forgot password": email + mobile -> which two questions to ask.
export async function POST(req: Request) {
  if (!(await rateLimit(`forgot:${clientIp(req)}`, 30, 3600))) return json({ error: "Too many attempts. Try again later." }, 429);
  const parsed = forgotSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: firstIssue(parsed.error) }, 400);
  const user = await findUserByEmail(parsed.data.email);
  if (!user?.security || user.role !== "customer" || normalizePhone(user.phone ?? "") !== parsed.data.phone) return json({ error: NO_MATCH }, 404);
  return json({ questions: user.security.q });
}
