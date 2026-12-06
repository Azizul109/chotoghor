import { describe, expect, it } from "vitest";
import { defaultDelivery, deliveryFee, normalizePhone, zoneFor } from "./delivery";

describe("delivery", () => {
  it("charges by zone", () => {
    expect(zoneFor("Dhaka")).toBe("inside_dhaka");
    expect(deliveryFee("Dhaka", 500, defaultDelivery)).toBe(70);
    expect(deliveryFee("Sylhet", 500, defaultDelivery)).toBe(130);
  });
  it("applies free delivery threshold", () => {
    const s = { ...defaultDelivery, freeOver: 2000 };
    expect(deliveryFee("Sylhet", 1999, s)).toBe(130);
    expect(deliveryFee("Sylhet", 2000, s)).toBe(0);
  });
  it("normalises phone numbers", () => {
    expect(normalizePhone("+8801712345678")).toBe("01712345678");
    expect(normalizePhone("017-1234 5678")).toBe("01712345678");
    expect(normalizePhone("8801912345678")).toBe("01912345678");
    expect(normalizePhone("0212345678")).toBeNull();
    expect(normalizePhone("01212345678")).toBeNull();
  });
});
