import { randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { hashPassword, json, requireAdmin } from "@/lib/server/auth";

const ALPHABET = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";

// Admin sets a new temporary password for a customer who is locked out (no email service on the free tier).
// The password is shown once to the admin, who passes it on; the customer then changes it in My account.
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const a = await requireAdmin(req);
  if (a instanceof Response) return a;
  const { id } = await params;
  const db = getDb();
  const [u] = await db.select().from(schema.users).where(eq(schema.users.id, id)).limit(1);
  if (!u) return json({ error: "Customer not found" }, 404);
  if (u.role === "admin") return json({ error: "Admin passwords cannot be reset here" }, 403);
  const temp = Array.from(randomBytes(10), (b) => ALPHABET[b % ALPHABET.length]).join("");
  await db.update(schema.users).set({ passwordHash: await hashPassword(temp) }).where(eq(schema.users.id, id));
  return json({ temporaryPassword: temp });
}
