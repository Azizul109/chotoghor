"use client";

const KEY = "checkout:v1";

/**
 * The same order details give the same id, even after a reload, so pressing "Place order" again
 * after a lost reply returns the first order instead of making a second one.
 */
export function checkoutId(details: unknown): string {
  const print = JSON.stringify(details);
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (saved?.print === print && Date.now() - saved.at < 86_400_000) return saved.id;
  } catch {}
  const id = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
  try { localStorage.setItem(KEY, JSON.stringify({ id, print, at: Date.now() })); } catch {}
  return id;
}

export function clearCheckoutId() {
  try { localStorage.removeItem(KEY); } catch {}
}
