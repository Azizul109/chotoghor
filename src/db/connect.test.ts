import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchWithRetry, neverConnected } from "./connect";

const failed = (cause: object) => Object.assign(new TypeError("fetch failed"), { cause });
const unreachable = failed({ code: "ETIMEDOUT", errors: [{ syscall: "connect" }, { syscall: "connect" }] });
const cutOff = failed({ code: "ECONNRESET", syscall: "read" });

afterEach(() => vi.unstubAllGlobals());

describe("database connection", () => {
  it("retries only when nothing reached the server", () => {
    expect(neverConnected(unreachable)).toBe(true);
    expect(neverConnected(cutOff)).toBe(false);
    expect(neverConnected(new Error("other"))).toBe(false);
  });
  it("succeeds on a later attempt after a failed connection", async () => {
    const fetch = vi.fn().mockRejectedValueOnce(unreachable).mockResolvedValue(new Response("ok"));
    vi.stubGlobal("fetch", fetch);
    expect(await (await fetchWithRetry("https://db.example")).text()).toBe("ok");
    expect(fetch).toHaveBeenCalledTimes(2);
  });
  it("repeats a read after a dropped connection", async () => {
    const fetch = vi.fn().mockRejectedValueOnce(cutOff).mockResolvedValue(new Response("ok"));
    vi.stubGlobal("fetch", fetch);
    await fetchWithRetry("https://db.example", { body: JSON.stringify({ query: 'select "id" from "users"' }) });
    expect(fetch).toHaveBeenCalledTimes(2);
  });
  it("never repeats a write that may have run", async () => {
    const fetch = vi.fn().mockRejectedValue(cutOff);
    vi.stubGlobal("fetch", fetch);
    await expect(fetchWithRetry("https://db.example", { body: JSON.stringify({ query: 'update "products" set "stock" = 1' }) })).rejects.toThrow("fetch failed");
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});
