import { describe, expect, it } from "vitest";
import { canTransition, statuses, transitions } from "./order-status";

describe("order status machine", () => {
  it("allows the normal flow", () => {
    expect(canTransition("pending", "confirmed")).toBe(true);
    expect(canTransition("confirmed", "packed")).toBe(true);
    expect(canTransition("packed", "shipped")).toBe(true);
    expect(canTransition("shipped", "delivered")).toBe(true);
  });
  it("blocks skipping steps and going backwards", () => {
    expect(canTransition("pending", "shipped")).toBe(false);
    expect(canTransition("delivered", "pending")).toBe(false);
    expect(canTransition("confirmed", "pending")).toBe(false);
  });
  it("cannot cancel once shipped, and final states are final", () => {
    expect(canTransition("shipped", "cancelled")).toBe(false);
    expect(canTransition("delivered", "cancelled")).toBe(false);
    expect(transitions.cancelled).toEqual([]);
    expect(transitions.returned).toEqual([]);
  });
  it("every status is covered", () => {
    expect(Object.keys(transitions).sort()).toEqual([...statuses].sort());
  });
});
