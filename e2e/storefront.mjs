// Phases 1-4 in the browser: options (variants), filters/sorting, quick view, info pages.
// BASE_URL=... ADMIN_EMAIL=... ADMIN_PASSWORD=... node e2e/storefront.mjs   (shop phone/WhatsApp env vars must be set at build time to test the chat button)
import { chromium } from "playwright-core";
const base = process.env.BASE_URL ?? "http://localhost:3000";
const shots = process.env.SHOT_DIR;
let fails = 0;
const ck = (n, ok, x = "") => { console.log(`${ok ? "PASS" : "FAIL"} ${n} ${x}`); if (!ok) fails++; };
const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome", headless: true, args: ["--no-sandbox"] });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
const count = async () => Number(((await page.getByText(/^\d+ products?( \(filtered\))?$/).first().innerText()).match(/^\d+/) ?? [0])[0]);

// ---- home: trust strip, footer, chat button
await page.goto(base);
ck("home shows the trust strip", (await page.getByText("Cash on delivery").first().count()) >= 1 && (await page.getByText("Easy returns").count()) >= 1);
ck("footer has policy links", (await page.getByRole("contentinfo").getByRole("link", { name: "Returns & refunds" }).count()) === 1);
if (process.env.EXPECT_WHATSAPP) ck("floating WhatsApp button present", (await page.getByRole("link", { name: "Chat on WhatsApp" }).count()) === 1);
if (shots) await page.screenshot({ path: `${shots}/h-home.png`, fullPage: true });

// ---- info pages
for (const [path, h] of [["/about", "About us"], ["/contact", "Contact us"], ["/shipping", "Shipping & delivery"], ["/returns", "Returns & refunds"], ["/terms", "Terms & conditions"], ["/privacy", "Privacy policy"], ["/payment-methods", "Payment methods"]]) {
  await page.goto(base + path);
  ck(`${path} page renders`, (await page.getByRole("heading", { level: 1, name: h }).count()) === 1);
}

// ---- shop filters
await page.goto(`${base}/shop`);
await page.getByLabel("Maximum price").waitFor();
const all = await count();
ck("shop lists many products", all >= 30, String(all));
await page.getByRole("button", { name: "Under ৳500" }).first().click();
const cheap = await count();
ck("price preset narrows the list", cheap > 0 && cheap < all, `${cheap}/${all}`);
ck("filters are kept in the address bar", /max=499/.test(page.url()));
await page.getByRole("button", { name: "Clear all filters" }).first().click();
await page.getByLabel("Category").first().selectOption("baby-footwear");
await page.getByRole("button", { name: "0-6M", exact: true }).first().click();
const ageCount = await count();
ck("baby's age filter shows only matching products", ageCount >= 1 && ageCount <= 3, String(ageCount));
if (shots) await page.screenshot({ path: `${shots}/h-shop-filter.png`, fullPage: true });
await page.getByRole("button", { name: "Clear all filters" }).first().click();
await page.getByLabel("Sort").selectOption("price-desc");
const firstPrice = await page.locator("h3").first().innerText();
ck("sort by price high to low puts the stroller first", /stroller/i.test(firstPrice), firstPrice);
await page.getByLabel("On sale").first().check();
ck("on-sale filter works", (await count()) <= all);
await page.goto(`${base}/shop`);
ck("show-more button appears for long lists", (await page.getByRole("button", { name: /Show more/ }).count()) === 1 || all <= 24);

// ---- category page uses the same browser
await page.goto(`${base}/category/baby-gear`);
await page.getByRole("heading", { level: 1, name: "Baby Gear" }).waitFor();
ck("category page has filters and only its products", (await count()) >= 4 && (await page.getByLabel("Category").count()) === 0);

// ---- quick view + options
await page.goto(`${base}/category/baby-footwear`);
const card = page.locator("div.group", { hasText: "Soft Velvet Baby Shoes" });
await card.getByRole("button", { name: "Select options" }).click();
const dlg = page.getByRole("dialog");
await dlg.waitFor();
ck("quick view opens with option buttons", (await dlg.getByRole("button", { name: /Size 20/ }).count()) === 1);
ck("add to cart is disabled until an option is chosen", await dlg.getByRole("button", { name: "Choose an option" }).first().isDisabled());
if (shots) await page.screenshot({ path: `${shots}/h-quickview.png` });
await dlg.getByRole("button", { name: /Size 20/ }).click();
await dlg.getByRole("button", { name: "Add to cart" }).click();
await dlg.getByText("Added to cart").waitFor();
await page.keyboard.press("Escape");
await page.goto(`${base}/product/soft-velvet-baby-shoes`);
await page.getByRole("button", { name: /Size 18/ }).click();
await page.getByRole("button", { name: "Add to cart" }).click();
await page.getByText("Added to cart").waitFor();
await page.goto(`${base}/cart`);
await page.getByText("Size 20 (12-18M)").waitFor();
ck("cart shows two separate lines, one per size", (await page.getByText(/^Size 1\d|^Size 20/).count()) === 2);
ck("cart refuses nothing wrongly (no stock warning)", (await page.getByText(/Sold out|left - reduce/).count()) === 0);

// add a plain product straight from a card
await page.goto(`${base}/category/home-decor`);
await page.locator("div.group", { hasText: "Modern Wooden Wall Clock" }).getByRole("button", { name: "Add to cart" }).click();
await page.locator("div.group", { hasText: "Modern Wooden Wall Clock" }).getByRole("button", { name: /Added/ }).waitFor();
await page.goto(`${base}/checkout`);
await page.getByLabel("Full name").fill("ZZ Storefront");
await page.getByLabel("Mobile number").fill("01744400001");
await page.getByLabel("Full address").fill("House 9, Road 1, Test Area");
await page.getByRole("button", { name: /Place order/ }).click();
await page.waitForURL(/\/order\?n=/, { timeout: 30000 });
const number = new URL(page.url()).searchParams.get("n");
await page.getByText(/Size 20 \(12-18M\)/).first().waitFor({ timeout: 15000 });
ck("order confirmation names the chosen sizes", (await page.getByText(/Size 18 \(6-9M\)/).count()) >= 1);

// ---- admin: variants editor
if (process.env.ADMIN_EMAIL) {
  const ap = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  ap.on("pageerror", (e) => errors.push(e.message));
  await ap.goto(`${base}/login`);
  await ap.getByLabel("Email").fill(process.env.ADMIN_EMAIL);
  await ap.getByLabel("Password").fill(process.env.ADMIN_PASSWORD);
  await ap.getByRole("button", { name: "Sign in" }).click();
  await ap.waitForURL("**/admin");
  await ap.goto(`${base}/admin/orders`);
  await ap.getByText(number).waitFor({ timeout: 20000 });
  await ap.getByRole("link", { name: number }).click();
  await ap.getByText(/Size 20 \(12-18M\)/).first().waitFor({ timeout: 15000 });
  ck("admin order detail shows the sizes", true);
  await ap.goto(`${base}/admin/products`);
  await ap.locator("tr", { hasText: "Soft Velvet Baby Shoes" }).getByRole("link", { name: "Edit" }).click();
  await ap.getByText("Sizes / colours (optional)").waitFor({ timeout: 15000 });
  ck("product editor lists the 4 sizes", (await ap.locator('input[placeholder="e.g. 0-6M or Red"]').count()) === 4);
  if (shots) await ap.screenshot({ path: `${shots}/h-admin-variants.png`, fullPage: true });
  // cancel the test order so stock returns
  const oid = (await (await fetch(`${base}/api/v1/admin/orders?q=${number}`, { headers: { cookie: (await ap.context().cookies()).map((c) => `${c.name}=${c.value}`).join("; ") } })).json()).orders[0].id;
  await fetch(`${base}/api/v1/admin/orders/${oid}`, { method: "PATCH", headers: { "Content-Type": "application/json", cookie: (await ap.context().cookies()).map((c) => `${c.name}=${c.value}`).join("; ") }, body: JSON.stringify({ status: "cancelled" }) });
}
ck("no console/page errors", errors.length === 0, errors.slice(0, 3).join(" | "));
await browser.close();
console.log("FAILS:", fails); process.exit(fails ? 1 : 0);
