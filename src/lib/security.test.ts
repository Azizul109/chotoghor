import { describe, expect, it } from "vitest";
import { normalizeAnswer } from "./security";

describe("security answers", () => {
  it("ignores capitals and extra spaces", () => {
    expect(normalizeAnswer("  Dhaka   Model  School ")).toBe(normalizeAnswer("dhaka model school"));
  });
});
