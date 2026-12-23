// Phase 6/7 in the browser: coupon at checkout, wishlist, review flow, admin pages, pause-orders switch, CSP errors.
import { chromium } from "playwright-core";
const base = process.env.BASE_URL ?? "http://localhost:3000";
const shots = process.env.SHOT_DIR;
let fails = 0;
const ck = (n, ok, x = "") => { console.log(`${ok ? "PASS" : "FAIL"} ${n} ${x}`); if (!ok) fails++; };
const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome", headless: true, args: ["--no-sandbox"] });
const errors = [];
let expected404 = 0; // the deliberate bad-coupon attempt logs one browser console error
const watch = (p) => { p.on("response", (r) => { if (r.status() === 404 && r.url().endsWith("/api/v1/coupons/validate")) expected404++; }); p.on("pageerror", (e) => errors.push(e.message)); p.on("console", (m) => m.type() === "error" && !/favicon/.test(m.text()) && errors.push(m.text())); };

async function api(method, path, body, cookie) {
  const r = await fetch(base + path, { method, headers: { ...(body ? { "Content-Type": "application/json" } : {}), ...(cookie ? { cookie } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, data: await r.json().catch(() => ({})), cookie: r.headers.getSetCookie?.().find((c) => c.startsWith("session="))?.split(";")[0] };
}
const stamp = Date.now().toString(36);
const A = (await api("POST", "/api/v1/auth/login", { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD })).cookie;
await api("PUT", "/api/v1/admin/settings/store", { ordersPaused: false, message: "We are not taking new orders right now. Please check back soon." }, A); // a failed earlier run may have left orders paused
for (const r of (await api("GET", "/api/v1/admin/reviews", null, A)).data.reviews ?? []) if (r.customer.startsWith("ZZ")) await api("DELETE", `/api/v1/admin/reviews/${r.id}`, null, A); // leftovers from earlier runs
const email = `zz-ui-${stamp}@test.local`;
const U = (await api("POST", "/api/v1/auth/register", { name: "ZZ Buyer", phone: "01712345678", q1: "school", a1: "Test School", q2: "pet", a2: "Tommy", email, password: "password-one" })).cookie;
const code = `ZZUI${stamp}`.toUpperCase();
await api("POST", "/api/v1/admin/coupons", { code, type: "fixed", value: 50, minSubtotal: 0, isActive: true }, A);
const prod = (await (await fetch(process.env.NEXT_PUBLIC_CATALOG_URL)).json()).products.find((p) => p.slug === "soft-plush-teddy-bear");

// a delivered order so this customer may review
const o = await api("POST", "/api/v1/orders", { items: [{ productId: prod.id, quantity: 1 }], customerName: "ZZ Buyer", phone: "01766600001", address: "House 3, Road 4, Test Area", district: "Dhaka", paymentMethod: "cod" }, U);
const oid = (await api("GET", "/api/v1/admin/orders?q=" + o.data.order.number, null, A)).data.orders[0].id;
for (const s of ["confirmed", "packed", "shipped", "delivered"]) await api("PATCH", `/api/v1/admin/orders/${oid}`, { status: s, courierName: "X", trackingCode: "Y" }, A);

// ---- customer in the browser
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await ctx.newPage(); watch(page);
await page.goto(`${base}/login`);
await page.getByLabel("Email").fill(email);
await page.getByLabel("Password").fill("password-one");
await page.getByRole("button", { name: "Sign in" }).click();
await page.waitForURL(/\/($|account)/);

await page.goto(`${base}/product/${prod.slug}`);
await page.getByRole("button", { name: /wishlist/ }).first().waitFor({ timeout: 15000 }).catch(async () => { if (shots) await page.screenshot({ path: `${shots}/fail.png` }); console.log("URL", page.url()); });
await Promise.all([page.waitForResponse((r) => r.url().endsWith("/api/v1/wishlist") && r.request().method() === "POST"), page.getByRole("button", { name: "Save to wishlist" }).click()]);
await page.getByRole("button", { name: "Saved to wishlist" }).waitFor();
await page.goto(`${base}/account/wishlist`);
await page.getByText("Soft Plush Teddy Bear").first().waitFor({ timeout: 15000 });
ck("wishlist page lists the saved product", true);
if (shots) await page.screenshot({ path: `${shots}/8-wishlist.png` });

await page.goto(`${base}/product/${prod.slug}`);
await page.getByRole("heading", { name: "Write a review" }).waitFor({ timeout: 15000 });
await page.getByRole("radio", { name: "4 stars" }).click();
await page.getByPlaceholder(/How was the product/).fill("Very soft and well made, arrived quickly.");
await page.getByRole("button", { name: "Submit review" }).click();
await page.getByText(/appear after it is approved/).waitFor({ timeout: 15000 });
await page.getByText("Your review is waiting for approval.").waitFor({ timeout: 15000 });
ck("customer submits a review and sees it is pending", true);

// admin approves via UI
const apage = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage(); watch(apage);
await apage.goto(`${base}/login`);
await apage.getByLabel("Email").fill(process.env.ADMIN_EMAIL);
await apage.getByLabel("Password").fill(process.env.ADMIN_PASSWORD);
await apage.getByRole("button", { name: "Sign in" }).click();
await apage.waitForURL("**/admin");
await apage.goto(`${base}/admin/reviews`);
await apage.getByText("Very soft and well made").waitFor({ timeout: 15000 });
if (shots) await apage.screenshot({ path: `${shots}/9-admin-reviews.png` });
const [resp] = await Promise.all([apage.waitForResponse((r) => r.url().includes("/api/v1/admin/reviews/") && r.request().method() === "PATCH", { timeout: 20000 }), apage.getByRole("button", { name: "Approve", exact: true }).first().click()]);
ck("admin approves review in UI", resp.ok());
await page.reload();
await page.getByText("Verified purchase").first().waitFor({ timeout: 15000 });
ck("approved review shows on the product page", (await page.getByText("Very soft and well made").count()) === 1);

await apage.goto(`${base}/admin/coupons`);
await apage.getByText(code).waitFor({ timeout: 15000 });
ck("admin coupons page lists coupon", true);
await apage.goto(`${base}/admin/customers`);
await apage.getByText(email).waitFor({ timeout: 15000 });
ck("admin customers page lists customer", true);

// ---- checkout with coupon
await page.goto(`${base}/product/${prod.slug}`);
await page.getByRole("button", { name: "Add to cart" }).first().click();
await page.goto(`${base}/checkout`);
await page.getByLabel("Coupon code").fill("NOPE-CODE");
await page.getByRole("button", { name: "Apply" }).click();
await page.getByText("That coupon code is not valid").waitFor({ timeout: 15000 });
await page.getByLabel("Coupon code").fill(code);
await page.getByRole("button", { name: "Apply" }).click();
await page.getByText(`Coupon ${code} applied`).waitFor({ timeout: 15000 });
ck("discount line shown after applying", (await page.getByText(/^Discount/).count()) >= 1);
if (shots) await page.screenshot({ path: `${shots}/10-checkout-coupon.png`, fullPage: true });
await page.getByLabel("Mobile number").fill("01766600001");
await page.getByLabel("Full address").fill("House 3, Road 4, Test Area");
await page.getByRole("button", { name: /Place order/ }).click();
await page.waitForURL(/\/order\?n=/, { timeout: 30000 });
await page.getByText(/Discount/).first().waitFor({ timeout: 15000 });
ck("order placed with coupon; discount on confirmation", true);

// ---- change password in UI
await page.goto(`${base}/account`);
await page.getByLabel("Current password").fill("password-one");
await page.getByLabel(/New password/).fill("password-two");
await page.getByRole("button", { name: "Change password" }).click();
await page.getByText("Password changed.").waitFor({ timeout: 15000 });
ck("change password from account page", true);

// ---- pause orders kill switch
await apage.goto(`${base}/admin/settings`);
await apage.waitForFunction(() => [...document.querySelectorAll("input")].some((i) => i.value.startsWith("We are not taking")), null, { timeout: 15000 }); // settings loaded
await apage.getByLabel(/Pause new orders/).check();
await apage.getByRole("button", { name: "Save" }).last().click();
await apage.getByText(/Orders are paused/).waitFor({ timeout: 20000 }).catch(async (e) => { if (shots) await apage.screenshot({ path: `${shots}/fail-pause.png`, fullPage: true }); throw e; });
// The snapshot sits behind a CDN (about a minute); wait until it carries the switch.
for (let i = 0; i < 60; i++) {
  const snap = await (await fetch(process.env.NEXT_PUBLIC_CATALOG_URL, { cache: "no-store" })).json();
  if (snap.store?.ordersPaused) break;
  await new Promise((r) => setTimeout(r, 3000));
}
const cdp = await ctx.newCDPSession(page);
await cdp.send("Network.clearBrowserCache"); // catalog.json is cached ~30s; the API itself refuses immediately
await page.goto(`${base}/product/${prod.slug}`);
await page.getByRole("button", { name: "Add to cart" }).first().click();
await page.goto(`${base}/checkout`);
await page.getByText(/not taking new orders/).waitFor({ timeout: 20000 }).catch(async (e) => { if (shots) await page.screenshot({ path: `${shots}/fail-checkout.png`, fullPage: true }); console.log("URL", page.url()); throw e; });
ck("checkout shows pause message and button disabled", await page.getByRole("button", { name: /Place order/ }).isDisabled());
const blocked = await api("POST", "/api/v1/orders", { items: [{ productId: prod.id, quantity: 1 }], customerName: "ZZ Paused", phone: "01766600002", address: "House 3, Road 4, Test Area", district: "Dhaka", paymentMethod: "cod" });
ck("API refuses orders while paused (503)", blocked.status === 503);
await apage.getByLabel(/Pause new orders/).uncheck();
await apage.getByRole("button", { name: "Save" }).last().click();
await apage.getByText("Orders are open.").waitFor({ timeout: 20000 });
ck("orders re-opened", (await api("POST", "/api/v1/orders", { items: [{ productId: prod.id, quantity: 1 }], customerName: "ZZ Paused", phone: "01766600002", address: "House 3, Road 4, Test Area", district: "Dhaka", paymentMethod: "cod" })).status === 201);

const unexpected = errors.filter((e) => !(/Failed to load resource.*404/.test(e) && expected404-- > 0));
ck("no console/page errors (incl. CSP violations)", unexpected.length === 0, unexpected.slice(0, 3).join(" | "));
await browser.close();
console.log("FAILS:", fails); process.exit(fails ? 1 : 0);
