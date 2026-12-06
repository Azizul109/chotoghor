import { describe, expect, it } from "vitest";
import { discountPercent, formatPrice, slugify } from "./format";

describe("format helpers", () => {
  it("formats taka with Indian grouping", () => {
    expect(formatPrice(1290)).toBe("৳1,290");
    expect(formatPrice(125000)).toBe("৳1,25,000");
  });
  it("computes discount percent", () => {
    expect(discountPercent(450, 650)).toBe(31);
    expect(discountPercent(500, null)).toBe(0);
    expect(discountPercent(700, 600)).toBe(0);
  });
  it("slugifies names", () => {
    expect(slugify("  LED Fairy Lights (10m)! ")).toBe("led-fairy-lights-10m");
  });
});
