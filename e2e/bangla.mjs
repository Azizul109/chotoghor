// Language switch: Bangla shows on the storefront, choice is remembered, no console errors.
import { chromium } from "playwright-core";
const base = process.env.BASE_URL ?? "http://localhost:3000";
const shots = process.env.SHOT_DIR;
let fails = 0;
const ck = (n, ok, x = "") => { console.log(`${ok ? "PASS" : "FAIL"} ${n} ${x}`); if (!ok) fails++; };
const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome", headless: true, args: ["--no-sandbox"] });
const p = await (await b.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
const errs = [];
p.on("pageerror", (e) => errs.push(e.message));
p.on("console", (m) => m.type() === "error" && !/Failed to load resource/.test(m.text()) && errs.push(m.text()));
const shot = (n) => shots && p.screenshot({ path: `${shots}/${n}.png`, fullPage: true });
const body = () => p.locator("body").innerText();

await p.goto(base + "/");
ck("starts in English", /Track order/.test(await body()) && (await p.locator("html").getAttribute("lang")) === "en");
await p.getByRole("button", { name: "বাংলা" }).first().click();
await p.waitForTimeout(400);
let t = await body();
ck("header switches to Bangla", /অর্ডার/.test(t) && !/Track order/.test(t));
ck("html lang is bn", (await p.locator("html").getAttribute("lang")) === "bn");
ck("category names are Bangla", /বেবি ফুটওয়্যার/.test(t));
await shot("home-bn");

await p.reload();
await p.waitForTimeout(600);
ck("choice survives reload", /অর্ডার/.test(await body()));

for (const [path, re, name] of [
  ["/shop", /পণ্য/, "shop"], ["/category/baby-footwear", /বেবি ফুটওয়্যার/, "category"],
  ["/product/soft-velvet-baby-shoes", /ভেলভেট বেবি জুতা/, "product"], ["/cart", /কার্ট/, "cart"], ["/checkout", /চেকআউট|ডেলিভারি/, "checkout"],
  ["/order", /ট্র্যাক|অর্ডার/, "tracking"], ["/login", /সাইন ইন/, "login"], ["/register", /অ্যাকাউন্ট/, "register"],
  ["/about", /ছোটঘর/, "about"], ["/contact", /যোগাযোগ/, "contact"], ["/shipping", /ডেলিভারি/, "shipping"],
  ["/returns", /রিটার্ন|ফেরত/, "returns"], ["/terms", /শর্ত/, "terms"], ["/privacy", /গোপনীয়তা/, "privacy"], ["/payment-methods", /পেমেন্ট/, "payment"],
]) {
  await p.goto(base + path);
  await p.waitForTimeout(700);
  const txt = await body();
  ck(`${name} page in Bangla`, re.test(txt));
  ck(`${name} has no stray 'undefined'`, !/undefined|NaN/.test(txt));
  await shot(name + "-bn");
}

await p.goto(base + "/shop");
await p.waitForTimeout(700);
ck("prices use Bangla digits", /৳[০-৯]/.test(await body()));
await p.getByRole("button", { name: "English" }).first().click();
await p.waitForTimeout(300);
ck("switching back to English works", /Track order/.test(await body()));
ck("no console/page errors", errs.length === 0, errs.slice(0, 3).join(" | "));
await b.close();
console.log("FAILS:", fails);
process.exit(fails ? 1 : 0);
