import { describe, expect, it } from "vitest";
import { couponDiscount, couponProblem, normalizeCode } from "./coupon";

const base = { type: "percent" as const, value: 10, minSubtotal: 500, maxDiscount: null, maxUses: null, usedCount: 0, expiresAt: null, isActive: true };

describe("coupons", () => {
  it("computes percent and fixed discounts, capped at the subtotal", () => {
    expect(couponDiscount(base, 1000)).toBe(100);
    expect(couponDiscount({ ...base, maxDiscount: 60 }, 1000)).toBe(60);
    expect(couponDiscount({ ...base, type: "fixed", value: 200 }, 150)).toBe(150);
  });
  it("explains why a coupon cannot be used", () => {
    expect(couponProblem(base, 1000)).toBeNull();
    expect(couponProblem(base, 400)).toMatch(/at least/);
    expect(couponProblem({ ...base, isActive: false }, 1000)).toMatch(/not active/);
    expect(couponProblem({ ...base, expiresAt: new Date(Date.now() - 1000) }, 1000)).toMatch(/expired/);
    expect(couponProblem({ ...base, maxUses: 5, usedCount: 5 }, 1000)).toMatch(/fully used/);
  });
  it("normalises codes", () => { expect(normalizeCode(" eid 10 ")).toBe("EID10"); });
});
