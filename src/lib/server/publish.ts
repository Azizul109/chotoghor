import { buildSnapshot } from "@/lib/catalog";
import { uploadCatalogSnapshot } from "./storage";

/** Rebuilds catalog.json in storage so price/stock/search update without a site rebuild. */
export async function refreshCatalog(): Promise<{ ok: boolean; error?: string }> {
  try {
    await uploadCatalogSnapshot(await buildSnapshot());
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Unknown error" };
  }
}
