// Phase 1 (variants) API checks. Needs ADMIN_EMAIL / ADMIN_PASSWORD and NEXT_PUBLIC_CATALOG_URL.
const base = process.env.BASE_URL ?? "http://localhost:3000";
let fails = 0;
const ck = (n, ok, x = "") => { console.log(`${ok ? "PASS" : "FAIL"} ${n} ${x}`); if (!ok) fails++; };
async function call(method, path, body, cookie) {
  const r = await fetch(base + path, { method, headers: { ...(body ? { "Content-Type": "application/json" } : {}), ...(cookie ? { cookie } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, data: await r.json().catch(() => ({})), cookie: r.headers.getSetCookie?.().find((c) => c.startsWith("session="))?.split(";")[0] };
}
const A = (await call("POST", "/api/v1/auth/login", { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD })).cookie;
const snap = async () => (await (await fetch(`${process.env.NEXT_PUBLIC_CATALOG_URL}?t=${Date.now()}`)).json()).products;
const shoes = (await snap()).find((p) => p.slug === "soft-velvet-baby-shoes");
ck("catalog lists variants and total stock", shoes.variants.length === 4 && shoes.stock === shoes.variants.reduce((n, v) => n + v.stock, 0));
const v21 = shoes.variants.find((v) => v.label.startsWith("Size 21"));
const order = (items) => call("POST", "/api/v1/orders", { items, customerName: "ZZ Variant", phone: "01788800077", address: "House 1, Road 2, Test Area", district: "Dhaka", paymentMethod: "cod" });
const q = (variantId, quantity) => ({ productId: shoes.id, variantId, quantity });

ck("order without choosing an option is refused", (await order([{ productId: shoes.id, quantity: 1 }])).status === 409);
ck("asking for more than an option has is refused", (await order([q(v21.id, v21.stock + 1)])).status === 409);
const half = Math.ceil((v21.stock + 1) / 2); // two of these can never both fit
const [a, b] = await Promise.all([order([q(v21.id, half)]), order([q(v21.id, half)])]);
const won = [a, b].filter((r) => r.status === 201);
ck("two buyers racing for the last sizes: exactly one wins", won.length === 1, `${a.status}/${b.status}`);
const after = (await call("GET", `/api/v1/admin/products/${shoes.id}`, null, A)).data;
const av = after.variants.find((v) => v.id === v21.id);
ck("variant stock reduced by the winning order", av.stock === v21.stock - half, `${av.stock}`);
ck("product stock stays equal to the sum of options", after.product.stock === after.variants.filter((v) => v.isActive).reduce((n, v) => n + v.stock, 0));
const o = won[0].data;
ck("order line names the option", o.items[0].name.includes("Size 21") && o.items[0].variantLabel === "Size 21 (18-24M)", o.items[0].name);
const oid = (await call("GET", "/api/v1/admin/orders?q=" + o.order.number, null, A)).data.orders[0].id;
await call("PATCH", `/api/v1/admin/orders/${oid}`, { status: "cancelled" }, A);
const back = (await call("GET", `/api/v1/admin/products/${shoes.id}`, null, A)).data;
ck("cancelling gives the stock back to that option", back.variants.find((v) => v.id === v21.id).stock === v21.stock && back.product.stock === shoes.stock);

// admin edits: add an option, remove it again
const body = (vs) => ({ ...after.product, categoryId: after.product.categoryId, variants: vs.map((v) => ({ id: v.id, label: v.label, sku: v.sku, price: v.price, stock: v.stock, isActive: v.isActive })), compareAtPrice: after.product.compareAtPrice });
const plus = await call("PUT", `/api/v1/admin/products/${shoes.id}`, body([...back.variants, { label: "Size 22", sku: "", price: 650, stock: 5, isActive: true }]), A);
ck("admin adds an option with its own price", plus.status === 200, JSON.stringify(plus.data).slice(0, 120));
const now = (await call("GET", `/api/v1/admin/products/${shoes.id}`, null, A)).data;
ck("new option saved, stock total updated", now.variants.length === 5 && now.product.stock === shoes.stock + 5);
await call("PUT", `/api/v1/admin/products/${shoes.id}`, body(back.variants), A);
const fin = (await call("GET", `/api/v1/admin/products/${shoes.id}`, null, A)).data;
ck("option removed again, back to original", fin.variants.length === 4 && fin.product.stock === shoes.stock);
console.log("FAILS:", fails); process.exit(fails ? 1 : 0);
