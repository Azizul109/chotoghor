// Writes public/catalog.json — the lightweight snapshot the browser uses for
// live price/stock, search and filtering. In production the admin will upload
// the same file to the R2 CDN whenever products change.
import { mkdirSync, writeFileSync } from "node:fs";
import { buildSnapshot } from "../src/lib/catalog.ts";

if (!process.env.DATABASE_URL) {
  console.warn("DATABASE_URL not set - skipping catalog snapshot");
  process.exit(0);
}
const snap = await buildSnapshot();
mkdirSync("public", { recursive: true });
writeFileSync("public/catalog.json", JSON.stringify(snap));
console.log(`catalog.json: ${snap.products.length} products, ${snap.categories.length} categories`);
