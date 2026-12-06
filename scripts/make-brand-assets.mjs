// Renders the logo PNGs (social/OG image, Apple icon, print-ready lockups) with headless Chrome.
//   node scripts/make-brand-assets.mjs
import { readFileSync } from "node:fs";
import { chromium } from "playwright-core";

const font = readFileSync("src/app/fonts/brand-bn.woff2").toString("base64");
const mark = (s) => `<svg width="${s}" height="${s}" viewBox="0 0 48 48"><rect width="48" height="48" rx="12" fill="#1f3a5f"/><path d="M9 25.5 24 11.5l15 14" fill="none" stroke="#fff" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M13.5 24.5 24 15l10.5 9.5V36a2 2 0 0 1-2 2h-17a2 2 0 0 1-2-2z" fill="#fff"/><path d="M20.2 38v-6.3a3.8 3.8 0 0 1 7.6 0V38z" fill="#e07b2e"/><circle cx="35" cy="14" r="2" fill="#e07b2e"/></svg>`;
const css = `@font-face{font-family:BN;src:url(data:font/woff2;base64,${font})}*{margin:0;box-sizing:border-box}body{font-family:system-ui,"Segoe UI",Arial,sans-serif}.bn{font-family:BN,"Noto Sans Bengali",sans-serif;font-weight:700;color:#e07b2e}`;
const lockup = (s, light) => `<div style="display:inline-flex;align-items:center;gap:${s * 0.28}px">${mark(s)}<div style="line-height:1"><div style="font-size:${s * 0.62}px;font-weight:800;letter-spacing:-0.02em;color:${light ? "#fff" : "#1f3a5f"}">Chotoghor</div><div class="bn" style="font-size:${s * 0.46}px;margin-top:${s * 0.1}px">ছোটঘর</div></div></div>`;

const pages = [
  { out: "public/brand/logo-horizontal.png", w: 900, h: 260, transparent: true, html: `<div style="width:900px;height:260px;display:grid;place-items:center">${lockup(150, false)}</div>` },
  { out: "public/brand/logo-horizontal-light.png", w: 900, h: 260, transparent: true, html: `<div style="width:900px;height:260px;display:grid;place-items:center;background:#1f3a5f">${lockup(150, true)}</div>` },
  { out: "public/brand/logo-mark-512.png", w: 512, h: 512, transparent: true, html: mark(512) },
  { out: "src/app/apple-icon.png", w: 180, h: 180, transparent: false, html: mark(180) },
  { out: "src/app/opengraph-image.png", w: 1200, h: 630, transparent: false, html: `<div style="width:1200px;height:630px;background:linear-gradient(135deg,#1f3a5f,#2b4d7d);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:34px">${lockup(190, true)}<div style="color:rgba(255,255,255,.85);font-size:32px">Home decor, lifestyle and baby essentials</div></div>` },
];

const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome", headless: true, args: ["--no-sandbox"] });
for (const p of pages) {
  const page = await browser.newPage({ viewport: { width: p.w, height: p.h } });
  await page.setContent(`<style>${css}</style>${p.html}`);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: p.out, omitBackground: p.transparent, clip: { x: 0, y: 0, width: p.w, height: p.h } });
  console.log("wrote", p.out);
}
await browser.close();
