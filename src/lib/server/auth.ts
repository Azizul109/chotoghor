import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { eq, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";

export const SESSION_COOKIE = "session";
const MAX_AGE = 60 * 60 * 24 * 14; // 14 days

export type Session = { sub: string; role: "customer" | "admin"; name: string; email: string };

function key() {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 16) throw new Error("AUTH_SECRET is missing or too short");
  return new TextEncoder().encode(s);
}

export const hashPassword = (pw: string) => bcrypt.hash(pw, 10);
export const verifyPassword = (pw: string, hash: string) => bcrypt.compare(pw, hash);

export async function signSession(s: Session) {
  return new SignJWT({ role: s.role, name: s.name, email: s.email })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(s.sub)
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(key());
}

export async function readSession(req: Request): Promise<Session | null> {
  const bearer = req.headers.get("authorization")?.match(/^Bearer (.+)$/i)?.[1];
  const cookie = req.headers.get("cookie")?.split(/;\s*/).find((c) => c.startsWith(`${SESSION_COOKIE}=`))?.slice(SESSION_COOKIE.length + 1);
  const token = bearer ?? cookie;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key(), { algorithms: ["HS256"] });
    if (!payload.sub) return null;
    return { sub: payload.sub, role: payload.role as Session["role"], name: String(payload.name ?? ""), email: String(payload.email ?? "") };
  } catch {
    return null;
  }
}

// `has_session` is a harmless, JS-readable flag so anonymous visitors never trigger an API call.
export function sessionCookie(token: string): Headers {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  const h = new Headers();
  h.append("Set-Cookie", `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${MAX_AGE}${secure}`);
  h.append("Set-Cookie", `has_session=1; Path=/; SameSite=Lax; Max-Age=${MAX_AGE}${secure}`);
  return h;
}
export function clearCookies(): Headers {
  const h = new Headers();
  h.append("Set-Cookie", `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`);
  h.append("Set-Cookie", `has_session=; Path=/; SameSite=Lax; Max-Age=0`);
  return h;
}

/** Fixed-window limiter stored in Postgres. Returns true when the request is allowed. */
export async function rateLimit(bucket: string, limit: number, windowSec: number): Promise<boolean> {
  const db = getDb();
  const resetAt = new Date(Date.now() + windowSec * 1000);
  const [row] = await db
    .insert(schema.rateLimits)
    .values({ key: bucket, count: 1, resetAt })
    .onConflictDoUpdate({
      target: schema.rateLimits.key,
      set: {
        count: sql`CASE WHEN ${schema.rateLimits.resetAt} < now() THEN 1 ELSE ${schema.rateLimits.count} + 1 END`,
        resetAt: sql`CASE WHEN ${schema.rateLimits.resetAt} < now() THEN ${resetAt.toISOString()}::timestamptz ELSE ${schema.rateLimits.resetAt} END`,
      },
    })
    .returning({ count: schema.rateLimits.count });
  return row.count <= limit;
}

export function clientIp(req: Request) {
  return req.headers.get("x-nf-client-connection-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
}

export async function findUserByEmail(email: string) {
  const [u] = await getDb().select().from(schema.users).where(eq(schema.users.email, email.toLowerCase())).limit(1);
  return u ?? null;
}

export async function requireAdmin(req: Request): Promise<Session | Response> {
  const s = await readSession(req);
  if (!s) return json({ error: "Not signed in" }, 401);
  // Re-check the role in the database so a demoted admin loses access immediately.
  const [u] = await getDb().select({ role: schema.users.role }).from(schema.users).where(eq(schema.users.id, s.sub)).limit(1);
  if (!u || u.role !== "admin") return json({ error: "Admin access required" }, 403);
  return s;
}

/** Shopping features (orders, wishlist, reviews) belong to customer accounts only. */
export const ADMIN_SHOPPING_ERROR = "Admin accounts are for running the shop and cannot shop. Sign out (or use a separate customer account) to place or manage customer orders.";
export const isAdminSession = (s: Session | null) => s?.role === "admin";

export function json(data: unknown, status = 200, headers?: HeadersInit) {
  return Response.json(data, { status, headers });
}
