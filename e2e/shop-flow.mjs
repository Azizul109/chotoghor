// Browser smoke test: add to cart -> checkout (COD) -> confirmation -> tracking -> admin sees order.
// Usage: BASE_URL=http://localhost:3000 ADMIN_EMAIL=... ADMIN_PASSWORD=... node e2e/shop-flow.mjs
import { chromium } from "playwright-core";

const base = process.env.BASE_URL ?? "http://localhost:3000";
const chrome = process.env.CHROME_PATH ?? "/usr/bin/google-chrome";
let fails = 0;
const ck = (name, ok, extra = "") => { console.log(`${ok ? "PASS" : "FAIL"} ${name} ${extra}`); if (!ok) fails++; };

const browser = await chromium.launch({ executablePath: chrome, headless: true, args: ["--no-sandbox"] });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => m.type() === "error" && !/favicon|Failed to load resource/.test(m.text()) && errors.push(m.text()));

await page.goto(`${base}/product/led-fairy-string-lights-10m`);
await page.getByRole("button", { name: "Add to cart" }).first().click();
await page.getByText("Added to cart").waitFor();
ck("add to cart shows confirmation", true);
ck("header cart badge = 1", (await page.getByRole("link", { name: /Cart, 1 items/ }).count()) === 1);

await page.getByRole("button", { name: "Increase" }).click();
await page.getByRole("button", { name: "Add to cart" }).first().click();
await page.goto(`${base}/cart`);
await page.getByText("LED Fairy String Lights (10m)").first().waitFor();
ck("cart persists after navigation (qty 3)", (await page.getByRole("link", { name: /Cart, 3 items/ }).count()) === 1);
await page.getByRole("button", { name: "Decrease" }).click();
ck("cart quantity decrease works (qty 2)", (await page.getByRole("link", { name: /Cart, 2 items/ }).count()) === 1);

await page.getByRole("link", { name: "Checkout" }).click();
await page.waitForURL("**/checkout");
await page.getByLabel("Full name").fill("ZZ Browser Test");
await page.getByLabel("Mobile number").fill("01712345678");
await page.getByLabel("Full address").fill("House 5, Road 7, Test Area");
await page.getByLabel("District").selectOption("Sylhet");
await page.getByText("outside Dhaka").first().waitFor();
const summary = await page.locator("aside").innerText();
ck("summary shows outside-Dhaka delivery fee", /130/.test(summary), summary.replace(/\s+/g, " ").slice(-80));
await page.getByRole("button", { name: /Place order/ }).click();
await page.waitForURL("**/order?n=*");
await page.getByText("Your order is placed").waitFor({ timeout: 15000 });
const number = (await page.locator("h1").first().innerText()) && new URL(page.url()).searchParams.get("n");
ck("confirmation page with order number", /^CH-\d{6}-[A-Z0-9]{5}$/.test(number ?? ""), number);
const stored = await page.evaluate(() => localStorage.getItem("cart:v1"));
ck("cart emptied after order", stored === "[]", String(stored));

// "Track order" in the header must show this order again (remembered on this device)
await page.getByRole("link", { name: "Track order" }).first().click();
await page.waitForURL("**/order");
await page.getByText("Your orders on this device").waitFor();
ck("Track order lists the order placed on this device", (await page.getByText(number).count()) >= 1);
await page.getByText(number).first().click();
await page.getByText("Order placed").first().waitFor({ timeout: 15000 });
ck("clicking it opens the order without retyping anything", (await page.getByRole("heading", { name: `Order ${number}` }).count()) === 1);
await page.reload();
await page.getByRole("heading", { name: `Order ${number}` }).waitFor({ timeout: 15000 });
ck("order still there after page reload", true);

// tracking from a fresh session using number + phone
const p2 = await (await browser.newContext()).newPage();
await p2.goto(`${base}/order`);
await p2.getByLabel("Order number").fill(number);
await p2.getByLabel("Mobile number").first().fill("+8801712345678");
await p2.getByRole("button", { name: "Track order" }).click();
await p2.getByText("Order placed").first().waitFor({ timeout: 15000 });
ck("tracking lookup works from a new browser", true);
await p2.goto(`${base}/order`);
await p2.getByLabel("Order number").fill(number);
await p2.getByLabel("Mobile number").first().fill("01999999999");
await p2.getByRole("button", { name: "Track order" }).click();
ck("tracking with wrong phone shows error", await p2.getByRole("alert").isVisible());

if (process.env.ADMIN_EMAIL) {
  await page.goto(`${base}/login`);
  await page.getByLabel("Email").fill(process.env.ADMIN_EMAIL);
  await page.getByLabel("Password").fill(process.env.ADMIN_PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL("**/admin");
  await page.getByRole("link", { name: "Orders" }).click();
  await page.getByText(number).waitFor({ timeout: 15000 });
  ck("admin orders page lists the new order", true);
}
ck("no browser console/page errors", errors.length === 0, errors.slice(0, 3).join(" | "));
await browser.close();
console.log("FAILS:", fails);
process.exit(fails ? 1 : 0);
