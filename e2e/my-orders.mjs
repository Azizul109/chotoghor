// Browser test: signed-in "My orders" + guest "Lost your order number?" recovery.
import { chromium } from "playwright-core";
const base = process.env.BASE_URL ?? "http://localhost:3000";
let fails = 0;
const ck = (n, ok, x = "") => { console.log(`${ok ? "PASS" : "FAIL"} ${n} ${x}`); if (!ok) fails++; };
const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome", headless: true, args: ["--no-sandbox"] });
const tag = Math.random().toString(36).slice(2, 7);
const email = `zz-${tag}@test.local`;
const phone = "01733" + String(Math.floor(100000 + Math.random() * 899999));
const name = `ZZ Karim ${tag}`;

// 1) visiting My orders while signed out goes to login and comes back after sign-in
const ctx = await browser.newContext();
const page = await ctx.newPage();
await page.goto(`${base}/account/orders`);
await page.waitForURL(/\/login\?next=/);
ck("signed-out My orders redirects to login", true);
await page.getByRole("link", { name: "Create an account" }).click();
await page.waitForURL(/\/register\?next=/);
await page.getByLabel("Full name").fill(name);
await page.getByLabel("Email").fill(email);
await page.getByLabel("Password").fill("password123");
await page.getByLabel("Mobile number").fill("01712345678");
await page.getByLabel("Answer 1").fill("Test School");
await page.getByLabel("Answer 2").fill("Tommy");
await page.getByRole("button", { name: "Create account" }).click();
await page.waitForURL("**/account/orders");
ck("after registering you land back on My orders", true);
await page.getByText("No orders in this account yet").waitFor();

// 2) place an order while signed in
await page.goto(`${base}/product/soft-plush-teddy-bear`);
await page.getByRole("button", { name: "Add to cart" }).first().click();
await page.goto(`${base}/checkout`);
await page.getByLabel("Mobile number").fill(phone);
await page.getByLabel("Full address").fill("House 3, Road 5, Test Area");
await page.getByRole("button", { name: /Place order/ }).click();
await page.waitForURL("**/order?n=*");
const number = new URL(page.url()).searchParams.get("n");
await page.getByText("Your order is placed").waitFor({ timeout: 15000 });
ck("signed-in order placed", /^CH-/.test(number), number);

// 3) My orders shows it; header has the link; opening it needs no phone
await page.getByRole("button", { name: "Account menu" }).click();
await page.getByRole("menuitem", { name: "My orders" }).click();
await page.waitForURL("**/account/orders");
await page.getByText(number).waitFor({ timeout: 15000 });
ck("My orders lists the new order with its items", (await page.getByText("Soft Plush Teddy Bear x 1").count()) === 1);
await page.getByText(number).click();
await page.getByRole("heading", { name: `Order ${number}` }).waitFor({ timeout: 15000 });
ck("order opens from My orders without typing a phone", true);

// 4) a different browser (no memory, not signed in) recovers it with phone + name
const guest = await (await browser.newContext()).newPage();
await guest.goto(`${base}/order`);
await guest.getByText("Lost your order number?").waitFor();
await guest.getByLabel("Mobile number").nth(1).fill(phone);
await guest.getByLabel("Name used on the order").fill(name.toLowerCase());
await guest.getByRole("button", { name: "Find my orders" }).click();
await guest.getByText(number).waitFor({ timeout: 15000 });
ck("recovery lists the order number from phone + name", true);
ck("recovery list shows no address", (await guest.getByText("Test Area").count()) === 0);
await guest.getByText(number).click();
await guest.getByRole("heading", { name: `Order ${number}` }).waitFor({ timeout: 15000 });
ck("recovered order opens", true);
await guest.goto(`${base}/order`);
await guest.getByText("Your orders on this device").waitFor();
ck("recovered order is remembered on that device", (await guest.getByText(number).count()) >= 1);

// 5) wrong name finds nothing
const g2 = await (await browser.newContext()).newPage();
await g2.goto(`${base}/order`);
await g2.getByLabel("Mobile number").nth(1).fill(phone);
await g2.getByLabel("Name used on the order").fill("Someone Else");
await g2.getByRole("button", { name: "Find my orders" }).click();
await g2.getByText("No orders matched").waitFor({ timeout: 15000 });
ck("wrong name shows 'No orders matched'", true);
await browser.close();
console.log("FAILS:", fails); process.exit(fails ? 1 : 0);
