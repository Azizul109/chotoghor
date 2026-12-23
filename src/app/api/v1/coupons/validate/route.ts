import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { couponDiscount, couponProblem, normalizeCode } from "@/lib/coupon";
import { clientIp, json, rateLimit } from "@/lib/server/auth";

const body = z.object({ code: z.string().trim().min(1).max(40), subtotal: z.number().int().min(0).max(100_000_000) });

// Preview only: the real check (and use count) happens again, atomically, when the order is placed.
export async function POST(req: Request) {
  if (!(await rateLimit(`coupon:${clientIp(req)}`, 150, 600))) return json({ error: "Too many tries. Please wait a few minutes." }, 429);
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "Enter a coupon code" }, 400);
  const code = normalizeCode(parsed.data.code);
  const [c] = await getDb().select().from(schema.coupons).where(eq(schema.coupons.code, code)).limit(1);
  if (!c) return json({ error: "That coupon code is not valid" }, 404);
  const problem = couponProblem(c, parsed.data.subtotal);
  if (problem) return json({ error: problem }, 400);
  return json({ code: c.code, discount: couponDiscount(c, parsed.data.subtotal) });
}
