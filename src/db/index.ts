import { neon, neonConfig } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { fetchWithRetry } from "./connect";
import * as schema from "./schema";

neonConfig.fetchFunction = (url: string, init?: RequestInit) => fetchWithRetry(url, init);

export function getDb() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  return drizzle(neon(url), { schema });
}

export { schema };

// Real transactions (used for placing orders so stock is decremented atomically).
// Opens a short-lived WebSocket pool; always call `close()` when done.
import { Pool } from "@neondatabase/serverless";
import { drizzle as drizzlePool } from "drizzle-orm/neon-serverless";

export function getTxDb() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  const pool = new Pool({ connectionString: url, connectionTimeoutMillis: 10_000, query_timeout: 15_000 });
  return { db: drizzlePool(pool, { schema }), close: () => pool.end() };
}
