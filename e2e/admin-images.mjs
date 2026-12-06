// Browser test for admin image validation. Usage: ADMIN_EMAIL=.. ADMIN_PASSWORD=.. IMG_DIR=<dir> node e2e/admin-images.mjs
import { chromium } from "playwright-core";
const base = process.env.BASE_URL ?? "http://localhost:3000";
const dir = process.env.IMG_DIR;
let fails = 0;
const ck = (n, ok, x = "") => { console.log(`${ok ? "PASS" : "FAIL"} ${n} ${x}`); if (!ok) fails++; };
const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome", headless: true, args: ["--no-sandbox"] });
const page = await (await browser.newContext({ viewport: { width: 1280, height: 1000 } })).newPage();
await page.goto(`${base}/login`);
await page.getByLabel("Email").fill(process.env.ADMIN_EMAIL);
await page.getByLabel("Password").fill(process.env.ADMIN_PASSWORD);
await page.getByRole("button", { name: "Sign in" }).click();
await page.waitForURL("**/admin");
await page.getByText("Image storage").waitFor({ timeout: 20000 });
ck("dashboard shows storage meter", true, (await page.getByText(/MB used/).first().innerText()));

await page.goto(`${base}/admin/products/new`);
const input = page.locator('input[type=file]');
async function tryUpload(file) {
  await input.setInputFiles(`${dir}/${file}`);
  await page.waitForFunction(() => !document.body.innerText.includes("Uploading..."), null, { timeout: 60000 });
  await page.waitForTimeout(300);
}
const alertText = async () => { const l = page.locator("p[role=alert]"); return (await l.count()) ? await l.first().innerText() : ""; };

await tryUpload("anim.gif");
ck("GIF rejected", /only JPG, PNG or WebP/.test(await alertText()), await alertText());
await tryUpload("fake.jpg");
ck("non-image renamed .jpg rejected", /only JPG, PNG or WebP|not a valid image/.test(await alertText()), await alertText());
await tryUpload("huge.jpg");
ck("16 MB file rejected before upload", /Maximum is 15\.0 MB|not a valid image|only JPG/.test(await alertText()), await alertText());
await tryUpload("tiny.png");
ck("300px image rejected as too small", /too small/.test(await alertText()), await alertText());
ck("nothing was added after rejections", (await page.locator('img[src*="supabase.co"]').count()) === 0);

await tryUpload("good.png");
const note = await page.getByText(/^Uploaded:/).innerText();
ck("valid PNG accepted & converted", /good\.png.*->.*KB/.test(note), note);
await tryUpload("big-noisy.jpg");
const imgs = await page.locator('img[src*="supabase.co"]').evaluateAll((els) => els.map((e) => e.src));
const note2 = (await page.getByText(/^Uploaded:/).innerText());
ck("12 MP noisy photo compressed under hard cap", imgs.length === 2 && /big-noisy\.jpg/.test(note2), note2);
for (const u of imgs) {
  const r = await fetch(u); const len = (await r.arrayBuffer()).byteLength;
  ck(`stored image is WebP and <= 400 KB`, r.headers.get("content-type") === "image/webp" && len <= 400 * 1024, `${Math.round(len / 1024)} KB`);
}

// server-side enforcement (bypassing the browser check)
const res = await page.evaluate(async () => {
  const a = await fetch("/api/v1/admin/uploads", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ contentType: "image/webp", size: 5 * 1024 * 1024 }) });
  const b = await fetch("/api/v1/admin/uploads", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ contentType: "image/gif", size: 1000 }) });
  // ask for a legit URL, then try to push 2 MB through it (storage bucket limit must refuse)
  const c = await (await fetch("/api/v1/admin/uploads", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ contentType: "image/webp", size: 1000 }) })).json();
  const fd = new FormData(); fd.append("cacheControl", "3600"); fd.append("", new Blob([new Uint8Array(2 * 1024 * 1024)], { type: "image/webp" }));
  const d = await fetch(c.uploadUrl, { method: "PUT", body: fd });
  return { oversizeDeclared: a.status, badType: b.status, oversizeBypass: d.status };
});
ck("API rejects declared size 5 MB", res.oversizeDeclared === 400);
ck("API rejects GIF type", res.badType === 400);
ck("Supabase bucket itself refuses a 2 MB file sent around the check", res.oversizeBypass >= 400, String(res.oversizeBypass));

// remove an image from the form: it disappears
await page.getByRole("button", { name: "Remove image" }).first().click();
ck("remove image from form", (await page.locator('img[src*="supabase.co"]').count()) === 1);
await browser.close();
console.log("FAILS:", fails); process.exit(fails ? 1 : 0);
