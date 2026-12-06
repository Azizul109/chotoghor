import type { NextConfig } from "next";

const storage = process.env.SUPABASE_URL ? new URL(process.env.SUPABASE_URL) : null;

const nextConfig: NextConfig = {
  images: {
    // Images are pre-resized in the admin and served from Supabase Storage,
    // so we skip Netlify's image optimiser (saves free-tier credits).
    unoptimized: true,
    remotePatterns: storage ? [{ protocol: storage.protocol.replace(":", "") as "https" | "http", hostname: storage.hostname }] : [],
  },
  poweredByHeader: false,
};

export default nextConfig;
