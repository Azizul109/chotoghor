"use client";

import { useEffect, useState } from "react";
import { site } from "@/config/site";
import type { CatalogSnapshot } from "@/lib/catalog-types";
import { defaultDelivery } from "@/lib/delivery";

/** Loads the live catalog snapshot (price, stock, delivery charges) from the CDN. */
export function useCatalog() {
  const [snap, setSnap] = useState<CatalogSnapshot | null>(null);
  useEffect(() => {
    let cancelled = false;
    fetch(site.catalogUrl)
      .then((r) => (r.ok ? (r.json() as Promise<CatalogSnapshot>) : null))
      .then((s) => { if (!cancelled && s) setSnap({ ...s, delivery: s.delivery ?? defaultDelivery }); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);
  return snap;
}
