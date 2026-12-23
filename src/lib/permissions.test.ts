import { describe, expect, it } from "vitest";
import { PERMISSION_IDS, can, within, withImplied } from "./permissions";

const boss = { isSuper: true, permissions: [] };
const clerk = { isSuper: false, permissions: ["orders.view"] };

describe("permissions", () => {
  it("gives the super admin everything", () => {
    for (const p of PERMISSION_IDS) expect(can(boss, p)).toBe(true);
  });
  it("limits others to what they were given", () => {
    expect(can(clerk, "orders.view")).toBe(true);
    expect(can(clerk, "orders.manage")).toBe(false);
    expect(within(clerk, ["orders.view", "admins.manage"])).toBe(false);
  });
  it("adds the matching view permission", () => {
    expect(withImplied(["orders.manage", "customers.reset"])).toEqual(["orders.view", "orders.manage", "customers.view", "customers.reset"]);
  });
});
