import { NextResponse, type NextRequest } from "next/server";

// CSRF defence for the cookie-based session: a browser always sends an Origin header on
// cross-site POST/PATCH/PUT/DELETE, so if it names a different site we refuse. Requests with a
// Bearer token (the future mobile app) or no cookie are not CSRF-able and pass through.
export function proxy(req: NextRequest) {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return NextResponse.next();
  if (req.headers.get("authorization")?.toLowerCase().startsWith("bearer ")) return NextResponse.next();
  const origin = req.headers.get("origin");
  if (!origin) return NextResponse.next(); // non-browser client (curl, server-to-server)
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  try {
    if (new URL(origin).host === host) return NextResponse.next();
  } catch {}
  return NextResponse.json({ error: "Cross-site request blocked" }, { status: 403 });
}

export const config = { matcher: "/api/:path*" };
