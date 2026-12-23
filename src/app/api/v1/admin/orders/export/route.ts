import { desc, eq, inArray } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { json, requireAdmin } from "@/lib/server/auth";
import { statuses } from "@/lib/order-status";

// Spreadsheet apps run text that starts with = + - @ as a formula, so neutralise it.
const cell = (v: unknown) => {
  let s = v === null || v === undefined ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
};

export async function GET(req: Request) {
  const a = await requireAdmin(req, "orders.export");
  if (a instanceof Response) return a;
  const status = new URL(req.url).searchParams.get("status");
  const db = getDb();
  const where = status && (statuses as readonly string[]).includes(status) ? eq(schema.orders.status, status as (typeof statuses)[number]) : undefined;
  const rows = await db.select().from(schema.orders).where(where).orderBy(desc(schema.orders.createdAt)).limit(5000);
  const items = rows.length ? await db.select().from(schema.orderItems).where(inArray(schema.orderItems.orderId, rows.map((r) => r.id))) : [];
  const head = ["Order", "Date", "Status", "Payment method", "Payment status", "Customer", "Phone", "Email", "District", "Address", "Items", "Subtotal", "Delivery", "Discount", "Total", "Courier", "Tracking code", "Note"];
  const lines = rows.map((o) =>
    [o.number, o.createdAt.toISOString(), o.status, o.paymentMethod, o.paymentStatus, o.customerName, o.phone, o.email, o.district, o.address,
      items.filter((i) => i.orderId === o.id).map((i) => `${i.name} x${i.quantity}`).join("; "), o.subtotal, o.deliveryFee, o.discount, o.total, o.courierName, o.trackingCode, o.note].map(cell).join(","));
  const csv = "﻿" + [head.map(cell).join(","), ...lines].join("\r\n");
  return new Response(csv, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="orders-${new Date().toISOString().slice(0, 10)}.csv"`, "Cache-Control": "no-store" },
  });
}
