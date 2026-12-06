// Pushes the current catalog snapshot to storage (same thing the admin does after each edit).
import { refreshCatalog } from "../src/lib/server/publish.ts";
console.log(await refreshCatalog());
