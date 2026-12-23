// Admin order management in the browser: list, filters, status steps, courier, invoice, customer view/cancel.
import { chromium } from "playwright-core";
const base = process.env.BASE_URL ?? "http://localhost:3000";
const shots = process.env.SHOT_DIR;
let fails = 0;
const ck = (n, ok, x = "") => { console.log(`${ok ? "PASS" : "FAIL"} ${n} ${x}`); if (!ok) fails++; };
const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome", headless: true, args: ["--no-sandbox"] });
const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => m.type() === "error" && !/favicon|Failed to load resource/.test(m.text()) && errors.push(m.text()));

// need a product to order
const products = (await (await fetch(`${base}/shop`)).text()) && (await (await fetch(process.env.NEXT_PUBLIC_CATALOG_URL ?? `${base}/catalog.json`)).json()).products;
const prod = products.find((p) => p.slug === "soft-plush-teddy-bear");
async function placeOrder(phone, name) {
  const r = await fetch(`${base}/api/v1/orders`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ items: [{ productId: prod.id, quantity: 1 }], customerName: name, phone, address: "House 8, Road 3, Test Area", district: "Dhaka", paymentMethod: "cod" }) });
  return (await r.json()).order.number;
}
const n1 = await placeOrder("01788800001", "ZZ Flow One");
const n2 = await placeOrder("01788800002", "ZZ Flow Two");

await page.goto(`${base}/login`);
await page.getByLabel("Email").fill(process.env.ADMIN_EMAIL);
await page.getByLabel("Password").fill(process.env.ADMIN_PASSWORD);
await page.getByRole("button", { name: "Sign in" }).click();
await page.waitForURL("**/admin");
await page.getByText("Orders today").waitFor({ timeout: 20000 });
await page.getByText("waiting to be confirmed").first().waitFor({ timeout: 15000 });
ck("dashboard shows the new-orders-waiting alert", (await page.getByText("waiting to be confirmed").count()) >= 1);
await page.getByText("Sales, last 7 days").waitFor();
if (shots) await page.screenshot({ path: `${shots}/5-dashboard.png`, fullPage: true });

await page.goto(`${base}/admin/orders`);
await page.getByRole("button", { name: /^Pending/ }).click();
await page.getByText(n1).waitFor();
ck("status tab filters the list", (await page.getByText(n1).count()) === 1);
await page.getByPlaceholder("Order no., name or phone").fill("01788800002");
await page.getByRole("button", { name: "Search" }).click();
await page.getByText(n2).waitFor();
await page.getByText(n1).waitFor({ state: "detached", timeout: 10000 }).catch(() => {});
ck("search by phone narrows to one order", (await page.getByText(n1).count()) === 0);

await page.getByRole("link", { name: n2 }).click();
await page.getByRole("heading", { name: n2 }).waitFor();
await page.getByRole("button", { name: "Confirm order" }).click();
await page.getByText('Order is now "Confirmed".').waitFor();
ck("Confirm order works", true);
await page.getByRole("button", { name: "Mark packed" }).click();
await page.getByText('Order is now "Packed".').waitFor();
await page.getByLabel("Courier").fill("Steadfast");
await page.getByLabel("Tracking code").fill("SF-TEST-99");
await page.getByRole("button", { name: "Mark shipped" }).click();
await page.getByText('Order is now "Shipped".').waitFor();
await page.getByText("SF-TEST-99", { exact: true }).waitFor({ timeout: 15000 });
ck("ship with courier and tracking code", true);
await page.waitForTimeout(500);
ck("no Cancel button once shipped", (await page.getByRole("button", { name: "Cancel order" }).count()) === 0);
if (shots) await page.screenshot({ path: `${shots}/6-order-detail.png`, fullPage: true });

// invoice + packing slip
const [inv] = await Promise.all([page.context().waitForEvent("page"), page.getByRole("link", { name: "Invoice" }).click()]);
await inv.getByText("Print preview").waitFor({ timeout: 15000 });
ck("invoice page shows order number and totals", (await inv.getByText(n2).count()) >= 1 && (await inv.getByText("Total").count()) >= 1);
if (shots) await inv.screenshot({ path: `${shots}/7-invoice.png` });
await inv.close();
const [pk] = await Promise.all([page.context().waitForEvent("page"), page.getByRole("link", { name: "Packing slip" }).click()]);
await pk.getByText("COLLECT CASH").waitFor({ timeout: 15000 });
ck("packing slip shows cash to collect and no prices", (await pk.getByText("Price").count()) === 0);
await pk.close();

await page.getByRole("button", { name: "Mark delivered" }).click();
await page.getByText('Order is now "Delivered".').waitFor();
ck("delivered; COD now paid", (await page.getByText("paid").count()) >= 1);

// customer view of that order: courier + timeline
const cust = await (await browser.newContext()).newPage();
await cust.goto(`${base}/order?n=${n2}`);
await cust.getByLabel("Mobile number").first().fill("01788800002");
await cust.getByRole("button", { name: "Track order" }).click();
await cust.getByText("SF-TEST-99", { exact: true }).waitFor({ timeout: 15000 });
ck("customer sees courier and tracking code", (await cust.getByText("Steadfast").count()) >= 1);
ck("customer cannot cancel a delivered order", (await cust.getByRole("button", { name: "Cancel this order" }).count()) === 0);

// customer cancels the other (pending) order from the website
await cust.goto(`${base}/order`);
await cust.getByLabel("Order number").fill(n1);
await cust.getByLabel("Mobile number").first().fill("01788800001");
await cust.getByRole("button", { name: "Track order" }).click();
await cust.getByRole("button", { name: "Cancel this order" }).waitFor({ timeout: 15000 });
await cust.getByRole("button", { name: "Cancel this order" }).click();
await cust.getByRole("alertdialog").getByRole("button", { name: "Yes, cancel order" }).click();
await cust.getByText("Your order has been cancelled.").waitFor({ timeout: 15000 });
ck("customer cancels a pending order", (await cust.getByRole("button", { name: "Cancel this order" }).count()) === 0);

// admin sees it cancelled
await page.goto(`${base}/admin/orders`);
await page.getByRole("button", { name: /^Cancelled/ }).click();
await page.getByText(n1).waitFor({ timeout: 15000 });
ck("admin sees the customer-cancelled order", true);
ck("no console/page errors", errors.length === 0, errors.slice(0, 3).join(" | "));
await browser.close();
console.log("FAILS:", fails); process.exit(fails ? 1 : 0);
