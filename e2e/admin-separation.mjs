// Admin accounts must not behave like customers (orders, wishlist, reviews, customer pages).
import { chromium } from "playwright-core";
const base = process.env.BASE_URL ?? "http://localhost:3000";
let fails = 0;
const ck = (n, ok, x = "") => { console.log(`${ok ? "PASS" : "FAIL"} ${n} ${x}`); if (!ok) fails++; };
async function call(method, path, body, cookie) {
  const r = await fetch(base + path, { method, headers: { ...(body ? { "Content-Type": "application/json" } : {}), ...(cookie ? { cookie } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, data: await r.json().catch(() => ({})), cookie: r.headers.getSetCookie?.().find((c) => c.startsWith("session="))?.split(";")[0] };
}
const A = (await call("POST", "/api/v1/auth/login", { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD })).cookie;
const prod = (await (await fetch(process.env.NEXT_PUBLIC_CATALOG_URL)).json()).products.find((p) => p.slug === "soft-plush-teddy-bear");
const order = { items: [{ productId: prod.id, quantity: 1 }], customerName: "ZZ Admin", phone: "01711100001", address: "House 1, Road 2, Test Area", district: "Dhaka", paymentMethod: "cod" };
ck("admin cannot place an order", (await call("POST", "/api/v1/orders", order, A)).status === 403);
ck("guest can still order", (await call("POST", "/api/v1/orders", order)).status === 201);
ck("admin cannot add to wishlist", (await call("POST", "/api/v1/wishlist", { productId: prod.id }, A)).status === 403);
ck("admin wishlist is empty", (await call("GET", "/api/v1/wishlist", null, A)).data.productIds.length === 0);
ck("admin cannot review", (await call("POST", "/api/v1/reviews", { productId: prod.id, rating: 5, body: "Great product, really." }, A)).status === 403);
ck("admin cannot claim orders", (await call("POST", "/api/v1/orders/claim", { number: "CH-000000-AAAAA", phone: "01711100001" }, A)).status === 403);
ck("admin 'my orders' is empty", (await call("GET", "/api/v1/orders/mine", null, A)).data.orders.length === 0);
ck("admin can still manage orders", (await call("GET", "/api/v1/admin/orders", null, A)).status === 200);

const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome", headless: true, args: ["--no-sandbox"] });
const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
await page.goto(`${base}/login`);
await page.getByLabel("Email").fill(process.env.ADMIN_EMAIL);
await page.getByLabel("Password").fill(process.env.ADMIN_PASSWORD);
await page.getByRole("button", { name: "Sign in" }).click();
await page.waitForURL("**/admin");
await page.goto(`${base}/product/soft-plush-teddy-bear`);
await page.getByRole("button", { name: "Account menu" }).waitFor();
ck("admin sees no wishlist button on products", (await page.getByRole("button", { name: /wishlist/i }).count()) === 0);
ck("admin sees no review form", (await page.getByRole("heading", { name: "Write a review" }).count()) === 0);
await page.getByRole("button", { name: "Account menu" }).click();
const menu = page.getByRole("menu");
ck("admin menu: panel, orders, profile - no customer links", (await menu.getByRole("menuitem", { name: "Admin panel" }).count()) === 1 && (await menu.getByRole("menuitem", { name: "My orders" }).count()) === 0 && (await menu.getByRole("menuitem", { name: "Wishlist" }).count()) === 0 && (await menu.getByRole("menuitem", { name: "Profile & password" }).count()) === 1);
await page.goto(`${base}/account/orders`);
await page.waitForURL(`${base}/account`, { timeout: 15000 });
ck("customer pages send an admin to the profile page", true);
await page.getByRole("heading", { name: "Change password" }).waitFor({ timeout: 15000 });
ck("profile page has password change but no orders list", (await page.getByRole("heading", { name: "Change password" }).count()) === 1 && (await page.getByText("Recent orders").count()) === 0);
await page.goto(`${base}/product/soft-plush-teddy-bear`);
await page.getByRole("button", { name: "Add to cart" }).first().click();
await page.goto(`${base}/checkout`);
await page.getByRole("heading", { name: "Admins cannot place orders" }).waitFor({ timeout: 15000 });
ck("checkout explains admins cannot order", true);
await browser.close();
console.log("FAILS:", fails); process.exit(fails ? 1 : 0);
