import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { eq, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { can, type Access, type Permission } from "@/lib/permissions";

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

export type AdminSession = Session & Access & { roleName: string | null };

/** The account's admin access as stored now, or null when it is not an admin. */
export async function adminAccess(userId: string) {
  const [u] = await getDb()
    .select({ role: schema.users.role, isSuper: schema.users.isSuperAdmin, roleName: schema.adminRoles.name, permissions: schema.adminRoles.permissions })
    .from(schema.users)
    .leftJoin(schema.adminRoles, eq(schema.users.roleId, schema.adminRoles.id))
    .where(eq(schema.users.id, userId))
    .limit(1);
  if (!u || u.role !== "admin") return null;
  return { isSuper: u.isSuper, roleName: u.roleName, permissions: u.permissions ?? [] };
}

/** Every admin request states what it needs. "any" means any admin may call it. */
export async function requireAdmin(req: Request, need: Permission | Permission[] | "any"): Promise<AdminSession | Response> {
  const s = await readSession(req);
  if (!s) return json({ error: "Not signed in" }, 401);
  // Read from the database each time, so removed access stops working immediately.
  const access = await adminAccess(s.sub);
  if (!access) return json({ error: "Admin access required" }, 403);
  if (need !== "any" && !can(access, ...[need].flat())) return json({ error: "Your role does not allow this" }, 403);
  return { ...s, ...access };
}

export function temporaryPassword() {
  const alphabet = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from(randomBytes(10), (b) => alphabet[b % alphabet.length]).join("");
}

/** Shopping features (orders, wishlist, reviews) belong to customer accounts only. */
export const ADMIN_SHOPPING_ERROR = "Admin accounts are for running the shop and cannot shop. Sign out (or use a separate customer account) to place or manage customer orders.";
export const isAdminSession = (s: Session | null) => s?.role === "admin";

export function json(data: unknown, status = 200, headers?: HeadersInit) {
  return Response.json(data, { status, headers });
}
