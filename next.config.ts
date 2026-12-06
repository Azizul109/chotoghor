import type { NextConfig } from "next";

const storage = process.env.SUPABASE_URL ? new URL(process.env.SUPABASE_URL) : null;
const isDev = process.env.NODE_ENV !== "production";

// Static CSP (no nonces) so pages can stay statically generated on the free tier. 'unsafe-inline'
// is required by Next's inline bootstrap scripts; everything else is locked to our own origin
// plus the Supabase storage host for images, the catalog snapshot and signed uploads.
const storageOrigin = storage ? storage.origin : "";
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: ${storageOrigin}`.trim(),
  `connect-src 'self' ${storageOrigin}`.trim(),
  "font-src 'self' data:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];

const nextConfig: NextConfig = {
  images: {
    // Images are pre-resized in the admin and served from Supabase Storage,
    // so we skip Netlify's image optimiser (saves free-tier credits).
    unoptimized: true,
    remotePatterns: storage ? [{ protocol: storage.protocol.replace(":", "") as "https" | "http", hostname: storage.hostname }] : [],
  },
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
