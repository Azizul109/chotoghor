// Header structure, avatar dropdown, account area and mobile menu.
import { chromium } from "playwright-core";
const base = process.env.BASE_URL ?? "http://localhost:3000";
const shots = process.env.SHOT_DIR;
let fails = 0;
const ck = (n, ok, x = "") => { console.log(`${ok ? "PASS" : "FAIL"} ${n} ${x}`); if (!ok) fails++; };
const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome", headless: true, args: ["--no-sandbox"] });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => m.type() === "error" && !/favicon|Failed to load resource/.test(m.text()) && errors.push(m.text()));
const shot = (n) => shots && page.screenshot({ path: `${shots}/${n}.png` });

await page.goto(`${base}/`);
await page.getByRole("link", { name: "Sign in" }).first().waitFor();
ck("signed-out header: Sign in button + Track order link", (await page.getByRole("link", { name: "Track order" }).count()) >= 1);
const cats = page.getByRole("navigation", { name: "Product categories" });
ck("separate category row with All products + every category", (await cats.getByRole("link").count()) === 9 && (await cats.innerText()).startsWith("All products"), (await cats.innerText()).replace(/\n/g, " | "));
await page.goto(`${base}/category/baby-kids`);
ck("current category is highlighted", (await cats.locator('a[aria-current="page"]').innerText()) === "Baby & Kids");
await shot("1-signed-out");

// register
const tag = Math.random().toString(36).slice(2, 7);
await page.goto(`${base}/register`);
await page.getByLabel("Full name").fill("Md Azizul Test");
await page.getByLabel("Email").fill(`zz-${tag}@test.local`);
await page.getByLabel("Mobile number").fill("01744" + String(Math.floor(100000 + Math.random() * 899999)));
await page.getByLabel("Password").fill("password123");
await page.getByLabel("Answer 1").fill("Test School");
await page.getByLabel("Answer 2").fill("Tommy");
await page.getByRole("button", { name: "Create account" }).click();
await page.waitForURL(`${base}/`);
const menuBtn = page.getByRole("button", { name: "Account menu" });
await menuBtn.waitFor();
ck("after sign-up header shows avatar with initials (no page reload)", (await menuBtn.innerText()).includes("Md") && (await menuBtn.locator("span[aria-hidden]").first().innerText()) === "MT");
ck("'Sign in' button is gone", (await page.getByRole("link", { name: "Sign in" }).count()) === 0);

await menuBtn.click();
const menu = page.getByRole("menu");
await menu.waitFor();
ck("dropdown shows name and email", (await menu.innerText()).includes("Md Azizul Test") && (await menu.innerText()).includes(`zz-${tag}@test.local`));
const items = await menu.getByRole("menuitem").allInnerTexts();
ck("dropdown items: My account, My orders, Wishlist, Track an order, Sign out (no Admin for customers)", JSON.stringify(items) === JSON.stringify(["My account", "My orders", "Wishlist", "Track an order", "Sign out"]), items.join(" | "));
await shot("2-dropdown");
await page.keyboard.press("Escape");
ck("Escape closes the dropdown", (await menu.count()) === 0);
await menuBtn.click(); await page.mouse.click(600, 600);
ck("clicking outside closes the dropdown", (await menu.count()) === 0);

// account area
await menuBtn.click(); await menu.getByRole("menuitem", { name: "My account" }).click();
await page.waitForURL("**/account");
await page.getByRole("heading", { name: "Hello, Md" }).waitFor();
ck("account overview page", true);
await page.getByLabel("Full name").fill("Rahim Uddin");
await page.getByLabel(/Mobile number/).fill("12345");
await page.getByRole("button", { name: "Save changes" }).click();
await page.getByText("Enter a valid Bangladeshi mobile number").waitFor();
ck("invalid mobile rejected", true);
await page.getByLabel(/Mobile number/).fill("+8801755123456");
await page.getByRole("button", { name: "Save changes" }).click();
await page.getByText("Profile saved.").waitFor();
ck("profile saved and header name updates immediately", (await menuBtn.innerText()).includes("Rahim"));
await shot("3-account");
await page.reload();
await page.getByLabel(/Mobile number/).waitFor();
ck("mobile stored normalised (01755123456) after reload", (await page.getByLabel(/Mobile number/).inputValue()) === "01755123456");
ck("account sidebar tabs", (await page.getByRole("navigation", { name: "Account" }).getByRole("link").allInnerTexts()).join("|") === "Overview|My orders|Wishlist|Track an order");

// checkout prefill
await page.goto(`${base}/product/soft-plush-teddy-bear`);
await page.getByRole("button", { name: "Add to cart" }).first().click();
await page.goto(`${base}/checkout`);
await page.waitForFunction(() => document.querySelector('input[name=phone]')?.value === "01755123456", null, { timeout: 15000 });
ck("checkout pre-fills name, email and saved mobile", (await page.getByLabel("Full name").inputValue()) === "Rahim Uddin" && (await page.getByLabel("Email (optional)").inputValue()).includes("@test.local"));
await page.evaluate(() => localStorage.setItem("cart:v1", "[]"));

// sign out
await menuBtn.click(); await menu.getByRole("menuitem", { name: "Sign out" }).click();
await page.getByRole("link", { name: "Sign in" }).first().waitFor();
ck("sign out returns to signed-out header", true);
await page.goto(`${base}/account/orders`);
await page.waitForURL(/\/login\?next=/);
ck("signed-out visit to My orders redirects to login", true);

// mobile
const m = await (await browser.newContext({ viewport: { width: 390, height: 800 } })).newPage();
await m.goto(`${base}/`);
await m.getByRole("button", { name: "Open menu" }).click();
await m.getByText("Orders & account").waitFor();
ck("mobile menu has categories and account links", (await m.getByRole("link", { name: "Home Decor" }).count()) >= 1 && (await m.getByRole("link", { name: "Sign in" }).count()) >= 1);
await m.screenshot({ path: `${shots}/4-mobile-menu.png` });
ck("no console/page errors", errors.length === 0, errors.slice(0, 3).join(" | "));
await browser.close();
console.log("FAILS:", fails); process.exit(fails ? 1 : 0);
