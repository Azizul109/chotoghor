export type CouponRule = {
  type: "percent" | "fixed";
  value: number;
  minSubtotal: number;
  maxDiscount: number | null;
  maxUses: number | null;
  usedCount: number;
  expiresAt: Date | null;
  isActive: boolean;
};

export const normalizeCode = (s: string) => s.trim().toUpperCase().replace(/\s+/g, "");

/** Why a coupon can't be used right now, or null when it is fine. */
export function couponProblem(c: CouponRule, subtotal: number, now = new Date()): string | null {
  if (!c.isActive) return "This coupon is not active";
  if (c.expiresAt && c.expiresAt.getTime() <= now.getTime()) return "This coupon has expired";
  if (c.maxUses !== null && c.usedCount >= c.maxUses) return "This coupon has been fully used";
  if (subtotal < c.minSubtotal) return `Spend at least Tk ${c.minSubtotal} to use this coupon`;
  return null;
}

/** Taka taken off the subtotal. Never more than the subtotal. */
export function couponDiscount(c: Pick<CouponRule, "type" | "value" | "maxDiscount">, subtotal: number): number {
  let d = c.type === "percent" ? Math.floor((subtotal * c.value) / 100) : c.value;
  if (c.type === "percent" && c.maxDiscount !== null) d = Math.min(d, c.maxDiscount);
  return Math.max(0, Math.min(d, subtotal));
}
