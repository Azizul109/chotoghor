// Phase 6 API checks: coupons, reviews, wishlist, change password, admin customers.
const base = process.env.BASE_URL ?? "http://localhost:3000";
let fails = 0;
const ck = (n, ok, x = "") => { console.log(`${ok ? "PASS" : "FAIL"} ${n} ${x}`); if (!ok) fails++; };
async function call(method, path, body, cookie) {
  const r = await fetch(base + path, { method, headers: { ...(body ? { "Content-Type": "application/json" } : {}), ...(cookie ? { cookie } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const ck2 = r.headers.getSetCookie?.().find((c) => c.startsWith("session="))?.split(";")[0];
  return { status: r.status, data: await r.json().catch(() => ({})), cookie: ck2 };
}
const admin = await call("POST", "/api/v1/auth/login", { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD });
const A = admin.cookie;
const stamp = Date.now().toString(36);
const email = `zz-${stamp}@test.local`;
const reg = await call("POST", "/api/v1/auth/register", { name: "ZZ Reviewer", phone: "01712345678", q1: "school", a1: "Test School", q2: "pet", a2: "Tommy", email, password: "password-one" });
const U = reg.cookie;
ck("customer registered", reg.status === 201 || reg.status === 200, String(reg.status));

const cat = (await (await fetch(process.env.NEXT_PUBLIC_CATALOG_URL)).json()).products;
const prod = cat.find((p) => p.slug === "soft-plush-teddy-bear");
const order = (extra = {}, cookie = U) => call("POST", "/api/v1/orders", { items: [{ productId: prod.id, quantity: 2 }], customerName: "ZZ Reviewer", phone: "01799900001", address: "House 1, Road 2, Test Area", district: "Dhaka", paymentMethod: "cod", ...extra }, cookie);

// --- coupons
const code = `ZZ${stamp}`.toUpperCase();
const mk = await call("POST", "/api/v1/admin/coupons", { code, type: "percent", value: 10, minSubtotal: 100, maxUses: 1, isActive: true }, A);
ck("admin creates coupon", mk.status === 201, JSON.stringify(mk.data));
ck("customer cannot create coupon", (await call("POST", "/api/v1/admin/coupons", { code: "NOPE1", type: "fixed", value: 5 }, U)).status === 403);
ck("percent over 100 rejected", (await call("POST", "/api/v1/admin/coupons", { code: "BAD100", type: "percent", value: 150 }, A)).status === 400);
const v = await call("POST", "/api/v1/coupons/validate", { code: code.toLowerCase(), subtotal: 1000 });
ck("validate previews discount (case-insensitive)", v.data.discount === 100, JSON.stringify(v.data));
ck("below minimum rejected", (await call("POST", "/api/v1/coupons/validate", { code, subtotal: 50 })).status === 400);
ck("unknown code 404", (await call("POST", "/api/v1/coupons/validate", { code: "NOSUCH", subtotal: 1000 })).status === 404);
const [o1, o2] = await Promise.all([order({ couponCode: code }), order({ couponCode: code })]);
const wins = [o1, o2].filter((o) => o.status === 201);
ck("single-use coupon spent exactly once under concurrency", wins.length === 1, `${o1.status}/${o2.status}`);
const placed = wins[0];
const sub = placed.data.order.subtotal;
ck("discount applied to total", placed.data.order.discount === Math.floor(sub * 0.1) && placed.data.order.total === sub + placed.data.order.deliveryFee - placed.data.order.discount, JSON.stringify(placed.data.order));
ck("exhausted coupon now rejected", (await call("POST", "/api/v1/coupons/validate", { code, subtotal: 1000 })).status === 400);
const num = placed.data.order.number;
const list = await call("GET", "/api/v1/admin/orders?q=" + num, null, A);
const oid = list.data.orders[0].id;
ck("cancel gives the coupon use back", (await call("PATCH", `/api/v1/admin/orders/${oid}`, { status: "cancelled" }, A)).status === 200 && (await call("POST", "/api/v1/coupons/validate", { code, subtotal: 1000 })).status === 200);
const disabled = await call("PATCH", `/api/v1/admin/coupons/${mk.data.coupon.id}`, { isActive: false }, A);
ck("disabled coupon rejected at checkout", disabled.status === 200 && (await order({ couponCode: code })).status === 400);

// --- reviews
const rv = (body, cookie = U) => call("POST", "/api/v1/reviews", { productId: prod.id, ...body }, cookie);
ck("review blocked before delivery", (await rv({ rating: 5, body: "Lovely product, really." })).status === 403);
ck("review needs sign-in", (await rv({ rating: 5, body: "Lovely product, really." }, null)).status === 401);
const ord = await order();
const id2 = (await call("GET", "/api/v1/admin/orders?q=" + ord.data.order.number, null, A)).data.orders[0].id;
for (const s of ["confirmed", "packed", "shipped", "delivered"]) await call("PATCH", `/api/v1/admin/orders/${id2}`, { status: s, courierName: "Steadfast", trackingCode: "T1" }, A);
ck("canReview true after delivery", (await call("GET", `/api/v1/reviews?productId=${prod.id}`, null, U)).data.canReview === true);
ck("short review rejected", (await rv({ rating: 5, body: "ok" })).status === 400);
const made = await rv({ rating: 4, body: "Soft and sturdy, my daughter loves it." });
ck("review submitted for moderation", made.status === 201);
ck("pending review hidden from public", (await call("GET", `/api/v1/reviews?productId=${prod.id}`)).data.reviews.every((r) => !r.body.includes("daughter")));
const pend = (await call("GET", "/api/v1/admin/reviews?status=pending", null, A)).data.reviews.find((r) => r.body.includes("daughter"));
ck("admin sees pending review", !!pend);
ck("admin approves", (await call("PATCH", `/api/v1/admin/reviews/${pend.id}`, { status: "approved" }, A)).status === 200);
const pub = (await call("GET", `/api/v1/reviews?productId=${prod.id}`)).data;
ck("approved review public with first name only", pub.reviews.some((r) => r.body.includes("daughter") && r.name === "ZZ"));
await new Promise((r) => setTimeout(r, 1500));
const snap = (await (await fetch(process.env.NEXT_PUBLIC_CATALOG_URL + "?t=" + Date.now())).json()).products.find((p) => p.id === prod.id);
ck("catalog snapshot carries the rating", snap.ratingCount >= 1 && snap.ratingAvg >= 1, JSON.stringify([snap.ratingAvg, snap.ratingCount]));
await call("DELETE", `/api/v1/admin/reviews/${pend.id}`, null, A);

// --- wishlist
ck("wishlist needs sign-in", (await call("GET", "/api/v1/wishlist")).status === 401);
await call("POST", "/api/v1/wishlist", { productId: prod.id }, U);
await call("POST", "/api/v1/wishlist", { productId: prod.id }, U); // idempotent
ck("wishlist add (idempotent)", (await call("GET", "/api/v1/wishlist", null, U)).data.productIds.length === 1);
await call("DELETE", "/api/v1/wishlist", { productId: prod.id }, U);
ck("wishlist remove", (await call("GET", "/api/v1/wishlist", null, U)).data.productIds.length === 0);

// --- password
ck("wrong current password rejected", (await call("PATCH", "/api/v1/account/password", { currentPassword: "nope", newPassword: "password-two" }, U)).status === 400);
ck("short new password rejected", (await call("PATCH", "/api/v1/account/password", { currentPassword: "password-one", newPassword: "short" }, U)).status === 400);
ck("password changed", (await call("PATCH", "/api/v1/account/password", { currentPassword: "password-one", newPassword: "password-two" }, U)).status === 200);
ck("old password no longer works", (await call("POST", "/api/v1/auth/login", { email, password: "password-one" })).status === 401);
ck("new password works", (await call("POST", "/api/v1/auth/login", { email, password: "password-two" })).status === 200);

// --- admin customers
const cs = await call("GET", "/api/v1/admin/customers?q=" + encodeURIComponent(email), null, A);
ck("admin finds customer with order count", cs.data.customers.length === 1 && cs.data.customers[0].orderCount >= 1);
ck("customer cannot list customers", (await call("GET", "/api/v1/admin/customers", null, U)).status === 403);
const rs = await call("POST", `/api/v1/admin/customers/${cs.data.customers[0].id}`, null, A);
ck("admin resets password", rs.status === 200 && rs.data.temporaryPassword?.length === 10);
ck("temporary password works", (await call("POST", "/api/v1/auth/login", { email, password: rs.data.temporaryPassword })).status === 200);
const adminRow = (await call("GET", "/api/v1/admin/customers?q=tmp-admin", null, A)).data.customers[0];
ck("admin accounts cannot be reset", (await call("POST", `/api/v1/admin/customers/${adminRow.id}`, null, A)).status === 403);
console.log("FAILS:", fails); process.exit(fails ? 1 : 0);
