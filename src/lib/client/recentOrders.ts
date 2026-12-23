"use client";

export type RecentOrder = { number: string; phone: string; total: number; placedAt: string };
const KEY = "recentOrders:v1";

export function getRecentOrders(): RecentOrder[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

/** Remembers orders on this device (number + phone) so shoppers can find them again. */
export function saveRecentOrder(o: RecentOrder) {
  const list = [o, ...getRecentOrders().filter((x) => x.number !== o.number)].slice(0, 10);
  try { localStorage.setItem(KEY, JSON.stringify(list)); } catch {} // a full or blocked storage must not fail a placed order
}
